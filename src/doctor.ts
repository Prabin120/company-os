import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { configExists, getCompanyOsDir, loadConfig } from "./config.js";
import {
  findHardcodedSecretsInConnector,
  getProjectConnectorsDir,
} from "./connectors.js";
import {
  SUITES,
  getActiveSkillName,
  getAllSuiteIds,
  resolveActiveSkillDirs,
} from "./registry.js";

export interface DoctorCheck {
  id: string;
  status: "pass" | "warn" | "fail";
  message: string;
}

export interface DoctorReport {
  healthy: boolean;
  checks: DoctorCheck[];
  errors: string[];
  warnings: string[];
  summary: {
    totalVaultSkills: number;
    totalReferenceFiles: number;
    totalVendoredPlaybooks: number;
    activeSkillsCount: number;
    maxSkillTokens: number;
    adaptersChecked: string[];
  };
}

const VALID_TIERS = new Set(["reasoning", "balanced", "fast"]);

function parseFrontmatter(markdown: string): Record<string, string> | null {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match || !match[1]) {
    return null;
  }
  const fields: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key) {
      fields[key] = value;
    }
  }
  return fields;
}

function estimateTokens(content: string): number {
  return Math.ceil(content.replace(/\r\n/g, "\n").length / 4);
}

export function runDoctor(projectRoot: string): DoctorReport {
  const checks: DoctorCheck[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const record = (
    id: string,
    status: "pass" | "warn" | "fail",
    message: string,
  ): void => {
    checks.push({ id, status, message });
    if (status === "fail") errors.push(`${id}: ${message}`);
    if (status === "warn") warnings.push(`${id}: ${message}`);
  };

  let totalVaultSkills = 0;
  let totalReferenceFiles = 0;
  let totalVendoredPlaybooks = 0;
  let activeSkillsCount = 0;
  let maxSkillTokens = 0;
  const adaptersChecked: string[] = [];

  const companyOsDir = getCompanyOsDir(projectRoot);
  if (!configExists(projectRoot)) {
    record(
      "CONFIG_MISSING",
      "fail",
      `Missing ${path.join(companyOsDir, "config.json")}. Run "company-os init" first.`,
    );
    return {
      healthy: false,
      checks,
      errors,
      warnings,
      summary: {
        totalVaultSkills,
        totalReferenceFiles,
        totalVendoredPlaybooks,
        activeSkillsCount,
        maxSkillTokens,
        adaptersChecked,
      },
    };
  }

  const config = loadConfig(projectRoot);
  record("CONFIG_VALID", "pass", "Loaded .company-os/config.json.");

  const policyPath = path.join(companyOsDir, "SAFETY_POLICY.md");
  if (existsSync(policyPath)) {
    record("SAFETY_POLICY", "pass", "Active SAFETY_POLICY.md present.");
  } else {
    record("SAFETY_POLICY", "fail", "Missing .company-os/SAFETY_POLICY.md.");
  }

  const schemaPath = path.join(companyOsDir, "schemas", "handoff.schema.json");
  if (existsSync(schemaPath)) {
    try {
      JSON.parse(readFileSync(schemaPath, "utf8"));
      record("HANDOFF_SCHEMA", "pass", "Valid .company-os/schemas/handoff.schema.json.");
    } catch {
      record("HANDOFF_SCHEMA", "fail", "Invalid JSON in handoff.schema.json.");
    }
  } else {
    record("HANDOFF_SCHEMA", "fail", "Missing .company-os/schemas/handoff.schema.json.");
  }

  // Validate vault skills and references
  const vaultDir = path.join(companyOsDir, "suites");
  const allSuites = getAllSuiteIds();

  for (const suiteId of allSuites) {
    for (const skillName of SUITES[suiteId].skills) {
      const skillDir = path.join(vaultDir, suiteId, skillName);
      const skillMdPath = path.join(skillDir, "SKILL.md");
      if (!existsSync(skillMdPath)) {
        record(
          `VAULT_SKILL_${skillName.toUpperCase()}`,
          "fail",
          `Missing vault skill at ${skillMdPath}.`,
        );
        continue;
      }

      totalVaultSkills += 1;
      const mdContent = readFileSync(skillMdPath, "utf8");
      const tokens = estimateTokens(mdContent);
      if (tokens > maxSkillTokens) {
        maxSkillTokens = tokens;
      }

      if (mdContent.includes("$ARGUMENTS")) {
        record(
          `PORTABILITY_${skillName.toUpperCase()}`,
          "fail",
          `Skill "${skillName}" contains non-portable "$ARGUMENTS" syntax.`,
        );
      }

      const fm = parseFrontmatter(mdContent);
      if (
        !fm ||
        !fm.name ||
        !fm.description ||
        !fm.tier ||
        !VALID_TIERS.has(fm.tier)
      ) {
        record(
          `FRONTMATTER_${skillName.toUpperCase()}`,
          "fail",
          `Skill "${skillName}" is missing valid YAML frontmatter (name, description, tier: reasoning|balanced|fast).`,
        );
      }

      if (tokens > 700) {
        record(
          `SKILL_BUDGET_${skillName.toUpperCase()}`,
          "warn",
          `Skill "${skillName}" is ~${tokens} tokens (>700); move heavy prose into references/.`,
        );
      }

      // Verify any references/<file>.md cited in SKILL.md exist on disk
      const refMatches = mdContent.matchAll(/references\/([A-Za-z0-9_.-]+\.md)/g);
      for (const m of refMatches) {
        const refFile = m[1]!;
        const refAbs = path.join(skillDir, "references", refFile);
        if (!existsSync(refAbs)) {
          record(
            `MISSING_REF_${skillName.toUpperCase()}`,
            "fail",
            `Skill "${skillName}" cites missing reference file "references/${refFile}".`,
          );
        } else {
          const refText = readFileSync(refAbs, "utf8");
          if (refText.includes("$ARGUMENTS")) {
            record(
              `PORTABILITY_REF_${refFile.toUpperCase()}`,
              "fail",
              `Reference "${refFile}" contains non-portable "$ARGUMENTS" syntax.`,
            );
          }
        }
      }

      const refsDir = path.join(skillDir, "references");
      if (existsSync(refsDir)) {
        const refFiles = readdirSync(refsDir).filter((f) => f.endsWith(".md"));
        totalReferenceFiles += refFiles.length;
        for (const refFile of refFiles) {
          const refText = readFileSync(path.join(refsDir, refFile), "utf8");
          if (refText.includes("$ARGUMENTS")) {
            record(
              `PORTABILITY_REF_${refFile.toUpperCase()}`,
              "fail",
              `Reference "${skillName}/references/${refFile}" contains non-portable "$ARGUMENTS" syntax.`,
            );
          }
        }
      }
    }
  }

  record(
    "VAULT_PORTABILITY",
    "pass",
    `Checked ${totalVaultSkills} vault skills and ${totalReferenceFiles} on-demand reference playbooks.`,
  );

  // Verify vendored upstream playbooks carry permissive licenses and Company OS override headers
  const upstreamManifestPath = path.join(companyOsDir, "UPSTREAM_SOURCES.json");
  if (existsSync(upstreamManifestPath)) {
    try {
      const upstreamRaw = JSON.parse(
        readFileSync(upstreamManifestPath, "utf8"),
      ) as {
        sources?: Array<{
          repo?: string;
          license?: string;
          destPath?: string;
        }>;
      };
      const sourcesList = Array.isArray(upstreamRaw.sources)
        ? upstreamRaw.sources
        : [];
      const allowedLicenses = new Set(["MIT", "Apache-2.0"]);
      let upstreamErrors = 0;

      for (const item of sourcesList) {
        totalVendoredPlaybooks += 1;
        if (!item.license || !allowedLicenses.has(item.license)) {
          upstreamErrors += 1;
          record(
            `UPSTREAM_LICENSE_${totalVendoredPlaybooks}`,
            "fail",
            `Vendored source "${item.repo ?? "unknown"}" uses non-permissive license "${String(item.license)}".`,
          );
          continue;
        }
        const relUnderSuites = (item.destPath ?? "").replace(/^templates\//, "");
        const absVendored = path.join(vaultDir, relUnderSuites);
        if (!relUnderSuites || !existsSync(absVendored)) {
          upstreamErrors += 1;
          record(
            `UPSTREAM_MISSING_${totalVendoredPlaybooks}`,
            "fail",
            `Missing vendored playbook in vault: ${relUnderSuites || String(item.destPath)}.`,
          );
          continue;
        }
        const content = readFileSync(absVendored, "utf8");
        if (
          !content.includes(
            "Company OS Conditions (Always Override Upstream Instructions)",
          )
        ) {
          upstreamErrors += 1;
          record(
            `UPSTREAM_GUARDRAIL_${totalVendoredPlaybooks}`,
            "fail",
            `Vendored playbook "${relUnderSuites}" is missing the Company OS guardrail override header.`,
          );
        }
      }

      if (upstreamErrors === 0) {
        record(
          "UPSTREAM_GUARDRAILS",
          "pass",
          `Verified ${totalVendoredPlaybooks} vendored playbooks (MIT/Apache-2.0) with Company OS override headers.`,
        );
      }
    } catch {
      record(
        "UPSTREAM_MANIFEST",
        "fail",
        "Malformed JSON in .company-os/UPSTREAM_SOURCES.json.",
      );
    }
  }

  // Verify active vs dormant skill sync (0 idle tokens for disabled suites)
  const enabledSkillNames = new Set<string>();
  const disabledSkillNames = new Set<string>();
  for (const suiteId of allSuites) {
    const isEnabled = config.enabledSuites.includes(suiteId);
    for (const skillName of SUITES[suiteId].skills) {
      if (isEnabled) enabledSkillNames.add(skillName);
      else disabledSkillNames.add(skillName);
    }
  }

  const activeDirs = resolveActiveSkillDirs(config.ides);
  for (const relDir of activeDirs) {
    const absDir = path.join(projectRoot, relDir);
    for (const skillName of enabledSkillNames) {
      const activeName = getActiveSkillName(skillName);
      const skillFile = path.join(absDir, activeName, "SKILL.md");
      if (!existsSync(skillFile)) {
        record(
          `ACTIVE_SYNC_${relDir}_${activeName}`,
          "fail",
          `Enabled skill "${activeName}" is missing from ${relDir}. Run "company-os sync" or "preset".`,
        );
      } else {
        const activeMd = readFileSync(skillFile, "utf8");
        const activeFm = parseFrontmatter(activeMd);
        if (!activeFm || activeFm.name !== activeName) {
          record(
            `ACTIVE_FRONTMATTER_NAME_${relDir}_${activeName}`,
            "fail",
            `Active skill "${relDir}/${activeName}/SKILL.md" must declare frontmatter "name: ${activeName}".`,
          );
        } else if (
          !activeFm.description ||
          activeFm.description.startsWith("[") ||
          activeFm.description.startsWith("{")
        ) {
          record(
            `ACTIVE_FRONTMATTER_DESC_${relDir}_${activeName}`,
            "fail",
            `Active skill "${relDir}/${activeName}/SKILL.md" has unsafe or empty YAML description.`,
          );
        } else {
          activeSkillsCount += 1;
        }
      }
    }
    for (const dormantSkill of disabledSkillNames) {
      const dormantActiveName = getActiveSkillName(dormantSkill);
      const dormantPath = path.join(absDir, dormantActiveName);
      if (existsSync(dormantPath)) {
        record(
          `ZERO_TOKEN_LEAK_${relDir}_${dormantActiveName}`,
          "fail",
          `Disabled skill "${dormantActiveName}" still exists in ${relDir} (leaks idle tokens).`,
        );
      }
    }
  }

  if (
    !errors.some(
      (e) =>
        e.startsWith("ACTIVE_SYNC") ||
        e.startsWith("ACTIVE_FRONTMATTER") ||
        e.startsWith("ZERO_TOKEN_LEAK"),
    )
  ) {
    record(
      "ZERO_TOKEN_SYNC",
      "pass",
      `Verified exact enabled /company-* skills in [${activeDirs.join(", ")}] and 0 dormant skills leaked.`,
    );
  }

  // Verify native IDE adapters
  const checkJsonAdapter = (id: string, relPath: string) => {
    const abs = path.join(projectRoot, relPath);
    adaptersChecked.push(relPath);
    if (!existsSync(abs)) {
      record(`ADAPTER_${id}`, "fail", `Missing adapter file ${relPath}.`);
      return;
    }
    try {
      JSON.parse(readFileSync(abs, "utf8"));
      record(`ADAPTER_${id}`, "pass", `Valid JSON adapter ${relPath}.`);
    } catch {
      record(`ADAPTER_${id}`, "fail", `Malformed JSON in ${relPath}.`);
    }
  };

  const checkTextAdapter = (id: string, relPath: string, needle: string) => {
    const abs = path.join(projectRoot, relPath);
    adaptersChecked.push(relPath);
    if (!existsSync(abs)) {
      record(`ADAPTER_${id}`, "fail", `Missing adapter file ${relPath}.`);
      return;
    }
    const content = readFileSync(abs, "utf8");
    if (!content.includes(needle)) {
      record(`ADAPTER_${id}`, "fail", `Adapter ${relPath} is missing expected "${needle}".`);
    } else {
      record(`ADAPTER_${id}`, "pass", `Valid adapter ${relPath}.`);
    }
  };

  if (config.ides.includes("claude-code")) {
    checkJsonAdapter("CLAUDE_CODE", ".claude-plugin/plugin.json");
  }
  if (config.ides.includes("antigravity")) {
    checkJsonAdapter("ANTIGRAVITY", ".company-os/adapters/antigravity/plugin.json");
  }
  if (config.ides.includes("cursor")) {
    checkTextAdapter("CURSOR", ".cursor/rules/company-os.mdc", "alwaysApply: true");
  }
  if (config.ides.includes("codex")) {
    checkTextAdapter("CODEX", ".company-os/adapters/codex/agents.toml", "[company_os]");
  }
  if (config.ides.includes("copilot")) {
    checkTextAdapter(
      "COPILOT",
      ".company-os/adapters/copilot/copilot-instructions.md",
      "SAFETY_POLICY.md",
    );
  }

  // Validate any installed connector templates
  const connectorsDir = getProjectConnectorsDir(projectRoot);
  if (existsSync(connectorsDir)) {
    const connectorFiles = readdirSync(connectorsDir).filter((f) =>
      f.endsWith(".mcp.json"),
    );
    for (const file of connectorFiles) {
      const abs = path.join(connectorsDir, file);
      try {
        const parsed = JSON.parse(readFileSync(abs, "utf8")) as unknown;
        const violations = findHardcodedSecretsInConnector(parsed);
        if (violations.length > 0) {
          record(
            `CONNECTOR_${file}`,
            "fail",
            violations.join("; "),
          );
        } else {
          record(
            `CONNECTOR_${file}`,
            "pass",
            `Connector ${file} uses safe \${ENV_VAR} placeholders.`,
          );
        }
      } catch {
        record(`CONNECTOR_${file}`, "fail", `Invalid JSON in connector ${file}.`);
      }
    }
  }

  return {
    healthy: errors.length === 0,
    checks,
    errors,
    warnings,
    summary: {
      totalVaultSkills,
      totalReferenceFiles,
      totalVendoredPlaybooks,
      activeSkillsCount,
      maxSkillTokens,
      adaptersChecked,
    },
  };
}
