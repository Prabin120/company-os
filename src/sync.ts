import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type CompanyOsConfig, getCompanyOsDir } from "./config.js";
import { generateCompanyHelpSkill } from "./guide.js";
import { HANDOFF_JSON_SCHEMA } from "./handoff.js";
import {
  SUITES,
  type SuiteId,
  estimateIdleTokens,
  getActiveSkillName,
  getAllSpecialistNames,
  getAllSuiteIds,
  resolveActiveSkillDirs,
} from "./registry.js";
import { PACKAGE_VERSION } from "./version.js";

export interface SyncManifest {
  version: number;
  updatedAt: string;
  managedSkillsByDir: Record<string, string[]>;
  generatedAdapters: string[];
}

export interface SyncResult {
  vaultDir: string;
  vaultSuites: SuiteId[];
  activeSkillDirs: string[];
  syncedSkills: string[];
  removedSkills: string[];
  generatedAdapters: string[];
  estimatedIdleTokens: number;
}

function getTemplatesDir(): string {
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(thisDir, "..", "templates");
}

function getManifestPath(projectRoot: string): string {
  return path.join(getCompanyOsDir(projectRoot), ".sync-manifest.json");
}

function loadSyncManifest(projectRoot: string): SyncManifest {
  const manifestPath = getManifestPath(projectRoot);
  if (!existsSync(manifestPath)) {
    return {
      version: 1,
      updatedAt: "",
      managedSkillsByDir: {},
      generatedAdapters: [],
    };
  }
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as SyncManifest;
    return {
      version: parsed.version ?? 1,
      updatedAt: parsed.updatedAt ?? "",
      managedSkillsByDir: parsed.managedSkillsByDir ?? {},
      generatedAdapters: parsed.generatedAdapters ?? [],
    };
  } catch {
    return {
      version: 1,
      updatedAt: "",
      managedSkillsByDir: {},
      generatedAdapters: [],
    };
  }
}

export function transformActiveSkillMarkdown(
  markdown: string,
  suiteId: SuiteId,
  activeName: string,
): string {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match || !match[1]) {
    return markdown;
  }

  const lineEnding = markdown.includes("\r\n") ? "\r\n" : "\n";
  const fmLines = match[1].split(/\r?\n/).map((line) => {
    if (line.startsWith("name:")) {
      return `name: ${activeName}`;
    }
    if (line.startsWith("description:")) {
      const origDesc = line.slice("description:".length).trim();
      if (origDesc && !origDesc.startsWith("Company OS")) {
        return `description: Company OS (${suiteId}) — ${origDesc}`;
      }
      return `description: ${origDesc}`;
    }
    return line;
  });

  const rebuiltFm = `---${lineEnding}${fmLines.join(lineEnding)}${lineEnding}---`;
  return `${rebuiltFm}${markdown.slice(match[0].length)}`;
}

function generateCompanyRouterSkill(config: CompanyOsConfig): string {
  const allSuites = getAllSuiteIds();
  const enabledSet = new Set<SuiteId>(config.enabledSuites);
  const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));

  const routingRows = config.enabledSuites
    .map((suiteId) => {
      const suite = SUITES[suiteId];
      const specialists = suite.skills
        .map((skill) => `/${getActiveSkillName(skill)}`)
        .join(", ");
      return `| \`${suiteId}\` | ${suite.roles.join(", ")} | \`${specialists}\` |`;
    })
    .join("\n");

  const dormantLine =
    dormantSuites.length > 0
      ? `Dormant suites (0 idle tokens): ${dormantSuites.join(", ")} — if a request needs one, tell the user to run \`npx @prabin120/company-os enable <suite>\` instead of giving generic advice.`
      : "Dormant suites (0 idle tokens): none (all suites active).";

  const fastPathRule = config.fastPathBypass
    ? "Enabled: trivial single-file fixes, typos, or direct lookups bypass specialist planning and execute directly under safety guardrails."
    : "Disabled: route all edits through a planning specialist and `handoff.json`.";

  return [
    "---",
    "name: company-router",
    "description: Company OS (core) — Triage requests, fast-path trivial edits, route complex work to /company-* leads, and surface dormant suites.",
    "tier: balanced",
    "read_only_source: true",
    "---",
    "",
    "# Company Router",
    "",
    "Route every request to the lowest-cost safe workflow grounded in `.company-os/knowledge/INDEX.md`.",
    "",
    "## Inputs",
    "- User request or goal.",
    `- Config: approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`.`,
    "- Usage help: point to `/company-help` or `npx @prabin120/company-os guide`.",
    "",
    "## Active Suites",
    "| Suite | Roles | Slash Skills |",
    "| --- | --- | --- |",
    routingRows,
    "",
    "## Dormant Suites",
    dormantLine,
    "",
    "## Triage Decision Tree",
    `1. **Fast-Path Check**: ${fastPathRule}`,
    "2. **Codebase Grounding**: Read `.company-os/knowledge/INDEX.md` before grepping; run `npx @prabin120/company-os map --incremental` if stale.",
    "3. **Specialist Routing**: Route multi-file work to one matching active `/company-*` planning specialist (`tier: reasoning`).",
    "4. **Save Plan During Analysis (Before Approval)**: Write `.company-os/plans/<task-id>/plan.md` (analysis trace: inspected maps/files, findings, decisions, and plan) on disk BEFORE approval or implementation—never chat-only.",
    `5. **Boardroom Limit**: Peer consultations max ${config.boardroom.maxRoundsPerSpecialist} round and <=${config.boardroom.maxBriefWords} words per brief.`,
    `6. **Execution & Safety Gate**: Workers execute validated \`handoff.json\` + saved \`plan.md\` under \`.company-os/SAFETY_POLICY.md\` (hard guardrails ON; approvalMode=\`${config.approvalMode}\`).`,
    "",
  ].join("\n");
}

function buildClaudePluginManifest(config: CompanyOsConfig): Record<string, unknown> {
  return {
    name: "company-os",
    version: PACKAGE_VERSION,
    description:
      "Cross-IDE AI Company Suite with living codebase map, disjoint worker waves, and deterministic PreToolUse safety guardrails.",
    skills: "./.claude/skills",
    companyOs: {
      enabledSuites: config.enabledSuites,
      approvalMode: config.approvalMode,
      fastPathBypass: config.fastPathBypass,
    },
    hooks: {
      PreToolUse: [
        {
          matcher: "Bash|Edit|Write|MultiEdit",
          hooks: [
            {
              type: "command",
              command: "npx --no-install company-os safety-hook",
            },
          ],
        },
      ],
    },
  };
}

function buildAntigravityPluginManifest(
  config: CompanyOsConfig,
): Record<string, unknown> {
  return {
    name: "company-os",
    version: PACKAGE_VERSION,
    description:
      "Company OS Antigravity adapter with multi-tier routing and deterministic PreToolUse safety hooks.",
    skillsDir: ".agents/skills",
    safetyPolicy: ".company-os/SAFETY_POLICY.md",
    knowledgeIndex: ".company-os/knowledge/INDEX.md",
    enabledSuites: config.enabledSuites,
    approvalMode: config.approvalMode,
    fastPathBypass: config.fastPathBypass,
    modelTiers: {
      reasoning: getAllSpecialistNames().map(getActiveSkillName),
      balanced: ["company-router", "company-wave-executor"],
      fast: ["company-help", "company-repo-mapper"],
    },
    hooks: {
      PreToolUse: [
        {
          matcher: "Bash|Edit|Write|MultiEdit",
          command: "npx --no-install company-os safety-hook",
        },
      ],
    },
  };
}

function buildCursorRuleMdc(config: CompanyOsConfig): string {
  const allSuites = getAllSuiteIds();
  const enabledSet = new Set<SuiteId>(config.enabledSuites);
  const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));

  return [
    "---",
    "description: Company OS progressive-disclosure routing, living codebase map, and hard safety rules.",
    "alwaysApply: true",
    "---",
    "",
    "# Company OS (Cursor Rule)",
    "",
    "- **Safety Policy (Always Enforced)**: Read and obey `.company-os/SAFETY_POLICY.md` in both `manual` and `auto` modes.",
    "- **Save Plan Before Approval**: During analysis/planning, always create and save `.company-os/plans/<task-id>/plan.md` (with the analysis trace) on disk BEFORE asking for approval or implementing.",
    "- **Codebase Knowledge First**: Read `.company-os/knowledge/INDEX.md` before grepping; load only 1-2 relevant `<feature>.md` files.",
    `- **Routing & Skills**: Discover enabled \`/company-*\` skills under \`.agents/skills/company-*/\` — start with \`/company-help\` or \`/company-router\` (\`.agents/skills/company-router/SKILL.md\`, approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`).`,
    `- **Enabled Suites**: ${config.enabledSuites.join(", ")}.`,
    `- **Dormant Suites (0 idle tokens)**: ${dormantSuites.length > 0 ? dormantSuites.join(", ") : "none"} — prompt user to run \`npx @prabin120/company-os enable <suite>\` if needed.`,
    "",
  ].join("\n");
}

function getSkillTierAndMode(
  suiteId: SuiteId,
  skillName: string,
): { tier: string; readOnlySource: boolean } {
  if (skillName === "repo-mapper" || skillName === "company-repo-mapper" || skillName === "company-help") {
    return { tier: "fast", readOnlySource: true };
  }
  if (skillName === "company-router") {
    return { tier: "balanced", readOnlySource: true };
  }
  if (skillName === "wave-executor" || skillName === "company-wave-executor") {
    return { tier: "balanced", readOnlySource: false };
  }
  return { tier: SUITES[suiteId].defaultTier, readOnlySource: true };
}

function buildCodexAgentsToml(config: CompanyOsConfig): string {
  const lines: string[] = [
    "# Generated by Company OS for OpenAI Codex",
    "[company_os]",
    `version = "${PACKAGE_VERSION}"`,
    'skills_dir = ".agents/skills"',
    'safety_policy = ".company-os/SAFETY_POLICY.md"',
    'knowledge_index = ".company-os/knowledge/INDEX.md"',
    `approval_mode = "${config.approvalMode}"`,
    `fast_path_bypass = ${String(config.fastPathBypass)}`,
    `enabled_suites = [${config.enabledSuites.map((s) => `"${s}"`).join(", ")}]`,
    "",
  ];

  for (const suiteId of config.enabledSuites) {
    for (const skillName of SUITES[suiteId].skills) {
      const activeName = getActiveSkillName(skillName);
      const meta = getSkillTierAndMode(suiteId, skillName);
      lines.push(
        `[agents."${activeName}"]`,
        `suite = "${suiteId}"`,
        `tier = "${meta.tier}"`,
        `skill_path = ".agents/skills/${activeName}/SKILL.md"`,
        `read_only_source = ${String(meta.readOnlySource)}`,
        'safety_policy = ".company-os/SAFETY_POLICY.md"',
        "",
      );
    }
  }

  return lines.join("\n");
}

function buildCopilotInstructions(config: CompanyOsConfig): string {
  const allSuites = getAllSuiteIds();
  const enabledSet = new Set<SuiteId>(config.enabledSuites);
  const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));

  return [
    "# Company OS — GitHub Copilot Workspace Adapter",
    "",
    "Use this adapter alongside `.agents/skills/` (never overwriting custom `.github/copilot-instructions.md` rules unless merged by the user).",
    "",
    "## Core Directives",
    "1. **Hard Safety Guardrails**: Follow `.company-os/SAFETY_POLICY.md` at all times—even in `auto` mode.",
    "2. **Progressive Discovery**: Read `.company-os/knowledge/INDEX.md` first, then open only 1-2 relevant `.company-os/knowledge/<feature>.md` files.",
    `3. **Router & Skills**: Discover enabled \`/company-*\` skills under \`.agents/skills/company-*/\` starting with \`/company-help\` or \`/company-router\` (approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`).`,
    "4. **Save Plan Before Approval**: During analysis/planning, always create and save `.company-os/plans/<task-id>/plan.md` (with the analysis trace) on disk BEFORE requesting approval or implementing.",
    `5. **Active Suites**: ${config.enabledSuites.join(", ")}.`,
    `6. **Dormant Suites (0 idle tokens)**: ${dormantSuites.length > 0 ? dormantSuites.join(", ") : "none"} — ask the user to run \`npx @prabin120/company-os enable <suite>\` rather than improvising out-of-scope advice.`,
    "",
  ].join("\n");
}

function syncManagedAdapterFile(
  projectRoot: string,
  relPath: string,
  enabled: boolean,
  contentBuilder: () => string,
  prevAdapters: string[],
  generatedAdapters: string[],
): void {
  const absPath = path.join(projectRoot, relPath);
  if (enabled) {
    mkdirSync(path.dirname(absPath), { recursive: true });
    writeFileSync(absPath, contentBuilder(), "utf8");
    generatedAdapters.push(relPath);
  } else if (prevAdapters.includes(relPath) && existsSync(absPath)) {
    rmSync(absPath, { force: true });
  }
}

export function syncProject(
  projectRoot: string,
  config: CompanyOsConfig,
): SyncResult {
  const templatesDir = getTemplatesDir();
  if (!existsSync(templatesDir)) {
    throw new Error(`Company OS templates directory not found at ${templatesDir}`);
  }

  const companyOsDir = getCompanyOsDir(projectRoot);
  const vaultDir = path.join(companyOsDir, "suites");
  const prevManifest = loadSyncManifest(projectRoot);

  mkdirSync(companyOsDir, { recursive: true });
  mkdirSync(vaultDir, { recursive: true });

  // 1. Copy SAFETY_POLICY.md, boardroom templates, and handoff schema into .company-os/
  cpSync(
    path.join(templatesDir, "SAFETY_POLICY.md"),
    path.join(companyOsDir, "SAFETY_POLICY.md"),
    { force: true },
  );

  const boardroomSrc = path.join(templatesDir, "boardroom");
  if (existsSync(boardroomSrc)) {
    cpSync(boardroomSrc, path.join(companyOsDir, "templates", "boardroom"), {
      recursive: true,
      force: true,
    });
  }

  const schemasDir = path.join(companyOsDir, "schemas");
  mkdirSync(schemasDir, { recursive: true });
  writeFileSync(
    path.join(schemasDir, "handoff.schema.json"),
    `${JSON.stringify(HANDOFF_JSON_SCHEMA, null, 2)}\n`,
    "utf8",
  );

  const upstreamSourcesSrc = path.join(templatesDir, "UPSTREAM_SOURCES.json");
  if (existsSync(upstreamSourcesSrc)) {
    cpSync(
      upstreamSourcesSrc,
      path.join(companyOsDir, "UPSTREAM_SOURCES.json"),
      { force: true },
    );
  }

  // 2. Copy ALL suites into Vault (.company-os/suites/)
  const allSuites = getAllSuiteIds();
  for (const suiteId of allSuites) {
    const srcSuiteDir = path.join(templatesDir, suiteId);
    const destSuiteDir = path.join(vaultDir, suiteId);
    if (existsSync(srcSuiteDir)) {
      cpSync(srcSuiteDir, destSuiteDir, { recursive: true, force: true });
    }
  }

  // 3. Dynamically generate company-router & company-help inside vault core/
  const routerDir = path.join(vaultDir, "core", "company-router");
  mkdirSync(routerDir, { recursive: true });
  writeFileSync(
    path.join(routerDir, "SKILL.md"),
    generateCompanyRouterSkill(config),
    "utf8",
  );

  const helpDir = path.join(vaultDir, "core", "company-help");
  mkdirSync(helpDir, { recursive: true });
  writeFileSync(
    path.join(helpDir, "SKILL.md"),
    generateCompanyHelpSkill(config),
    "utf8",
  );

  // 4. Determine desired active skills from enabled suites only (all prefixed with company-*)
  const desiredSkills: Array<{
    suiteId: SuiteId;
    skillName: string;
    activeSkillName: string;
  }> = [];
  const desiredActiveSkillNames = new Set<string>();
  for (const suiteId of config.enabledSuites) {
    for (const skillName of SUITES[suiteId].skills) {
      const activeSkillName = getActiveSkillName(skillName);
      desiredSkills.push({ suiteId, skillName, activeSkillName });
      desiredActiveSkillNames.add(activeSkillName);
    }
  }

  const activeSkillDirs = resolveActiveSkillDirs(config.ides);
  const activeSkillDirSet = new Set(activeSkillDirs);
  const removedSkillsSet = new Set<string>();

  // Remove previously managed skills from removed IDE directories, disabled suites, or legacy pre-prefix names
  for (const [prevDirRel, prevSkills] of Object.entries(
    prevManifest.managedSkillsByDir,
  )) {
    const absPrevDir = path.join(projectRoot, prevDirRel);
    for (const prevSkillName of prevSkills) {
      if (
        !activeSkillDirSet.has(prevDirRel) ||
        !desiredActiveSkillNames.has(prevSkillName)
      ) {
        const targetSkillDir = path.join(absPrevDir, prevSkillName);
        if (existsSync(targetSkillDir)) {
          rmSync(targetSkillDir, { recursive: true, force: true });
        }
        removedSkillsSet.add(`${prevDirRel}/${prevSkillName}`);
      }
    }
  }

  // Sync enabled skills into each active IDE skills directory under company-*
  const managedSkillsByDir: Record<string, string[]> = {};
  for (const relSkillDir of activeSkillDirs) {
    const absSkillDir = path.join(projectRoot, relSkillDir);
    mkdirSync(absSkillDir, { recursive: true });

    const syncedNames: string[] = [];
    for (const { suiteId, skillName, activeSkillName } of desiredSkills) {
      const srcSkill = path.join(vaultDir, suiteId, skillName);
      const destSkill = path.join(absSkillDir, activeSkillName);
      if (existsSync(srcSkill)) {
        rmSync(destSkill, { recursive: true, force: true });
        cpSync(srcSkill, destSkill, { recursive: true, force: true });
        const destSkillMd = path.join(destSkill, "SKILL.md");
        if (existsSync(destSkillMd)) {
          const transformed = transformActiveSkillMarkdown(
            readFileSync(destSkillMd, "utf8"),
            suiteId,
            activeSkillName,
          );
          writeFileSync(destSkillMd, transformed, "utf8");
        }
        syncedNames.push(activeSkillName);
      }
    }
    managedSkillsByDir[relSkillDir] = syncedNames;
  }

  // 5. Generate native IDE plugin adapters for all 5 supported platforms
  const generatedAdapters: string[] = [];
  const prevAdapters = prevManifest.generatedAdapters;

  syncManagedAdapterFile(
    projectRoot,
    ".claude-plugin/plugin.json",
    config.ides.includes("claude-code"),
    () => `${JSON.stringify(buildClaudePluginManifest(config), null, 2)}\n`,
    prevAdapters,
    generatedAdapters,
  );

  syncManagedAdapterFile(
    projectRoot,
    ".company-os/adapters/antigravity/plugin.json",
    config.ides.includes("antigravity"),
    () => `${JSON.stringify(buildAntigravityPluginManifest(config), null, 2)}\n`,
    prevAdapters,
    generatedAdapters,
  );

  syncManagedAdapterFile(
    projectRoot,
    ".cursor/rules/company-os.mdc",
    config.ides.includes("cursor"),
    () => buildCursorRuleMdc(config),
    prevAdapters,
    generatedAdapters,
  );

  syncManagedAdapterFile(
    projectRoot,
    ".company-os/adapters/codex/agents.toml",
    config.ides.includes("codex"),
    () => buildCodexAgentsToml(config),
    prevAdapters,
    generatedAdapters,
  );

  syncManagedAdapterFile(
    projectRoot,
    ".company-os/adapters/copilot/copilot-instructions.md",
    config.ides.includes("copilot"),
    () => buildCopilotInstructions(config),
    prevAdapters,
    generatedAdapters,
  );

  // 6. Persist manifest
  const nextManifest: SyncManifest = {
    version: 1,
    updatedAt: new Date().toISOString(),
    managedSkillsByDir,
    generatedAdapters,
  };
  writeFileSync(
    getManifestPath(projectRoot),
    `${JSON.stringify(nextManifest, null, 2)}\n`,
    "utf8",
  );

  return {
    vaultDir,
    vaultSuites: allSuites,
    activeSkillDirs,
    syncedSkills: [...desiredActiveSkillNames],
    removedSkills: [...removedSkillsSet],
    generatedAdapters,
    estimatedIdleTokens: estimateIdleTokens(config.enabledSuites),
  };
}
