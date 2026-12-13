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
import { HANDOFF_JSON_SCHEMA } from "./handoff.js";
import {
  SUITES,
  type SuiteId,
  estimateIdleTokens,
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

function generateCompanyRouterSkill(config: CompanyOsConfig): string {
  const allSuites = getAllSuiteIds();
  const enabledSet = new Set<SuiteId>(config.enabledSuites);
  const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));

  const routingRows = config.enabledSuites
    .map((suiteId) => {
      const suite = SUITES[suiteId];
      const specialists = suite.skills.join(", ");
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
    "description: Triage incoming requests, apply fast-path bypass for trivial edits, route complex work to enabled department leads, and prompt to enable dormant suites.",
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
    `- Current configuration: approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`.`,
    "",
    "## Active Suites",
    "| Suite | Roles | Skills |",
    "| --- | --- | --- |",
    routingRows,
    "",
    "## Dormant Suites",
    dormantLine,
    "",
    "## Triage Decision Tree",
    `1. **Fast-Path Check**: ${fastPathRule}`,
    "2. **Codebase Grounding**: Always read `.company-os/knowledge/INDEX.md` before grepping; run `npx company-os map --incremental` if stale.",
    "3. **Specialist Routing**: Route multi-file engineering, product, design, growth, finance, GTM, or legal work to one matching active planning specialist (`tier: reasoning`).",
    `4. **Boardroom Limit**: Consulted peer specialists are capped at ${config.boardroom.maxRoundsPerSpecialist} round and <=${config.boardroom.maxBriefWords} words per brief.`,
    `5. **Execution & Safety Gate**: Workers execute validated \`handoff.json\` contracts under \`.company-os/SAFETY_POLICY.md\` (hard safety guardrails always active; approvalMode=\`${config.approvalMode}\`).`,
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
      reasoning: getAllSpecialistNames(),
      balanced: ["company-router", "wave-executor"],
      fast: ["repo-mapper"],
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
    "- **Codebase Knowledge First**: Read `.company-os/knowledge/INDEX.md` before grepping; load only 1-2 relevant `<feature>.md` files.",
    `- **Routing & Execution**: Start from \`.agents/skills/company-router/SKILL.md\` (approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`).`,
    `- **Enabled Suites**: ${config.enabledSuites.join(", ")}.`,
    `- **Dormant Suites (0 idle tokens)**: ${dormantSuites.length > 0 ? dormantSuites.join(", ") : "none"} — prompt user to run \`npx @prabin120/company-os enable <suite>\` if needed.`,
    "",
  ].join("\n");
}

function getSkillTierAndMode(
  suiteId: SuiteId,
  skillName: string,
): { tier: string; readOnlySource: boolean } {
  if (skillName === "repo-mapper") {
    return { tier: "fast", readOnlySource: true };
  }
  if (skillName === "company-router") {
    return { tier: "balanced", readOnlySource: true };
  }
  if (skillName === "wave-executor") {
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
      const meta = getSkillTierAndMode(suiteId, skillName);
      lines.push(
        `[agents."${skillName}"]`,
        `suite = "${suiteId}"`,
        `tier = "${meta.tier}"`,
        `skill_path = ".agents/skills/${skillName}/SKILL.md"`,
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
    `3. **Router & Skills**: Discover enabled skills in \`.agents/skills/\` starting with \`company-router\` (approvalMode=\`${config.approvalMode}\`, fastPathBypass=\`${String(config.fastPathBypass)}\`).`,
    `4. **Active Suites**: ${config.enabledSuites.join(", ")}.`,
    `5. **Dormant Suites (0 idle tokens)**: ${dormantSuites.length > 0 ? dormantSuites.join(", ") : "none"} — ask the user to run \`npx @prabin120/company-os enable <suite>\` rather than improvising out-of-scope advice.`,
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

  // 3. Dynamically generate company-router inside vault core/
  const routerDir = path.join(vaultDir, "core", "company-router");
  mkdirSync(routerDir, { recursive: true });
  writeFileSync(
    path.join(routerDir, "SKILL.md"),
    generateCompanyRouterSkill(config),
    "utf8",
  );

  // 4. Determine desired active skills from enabled suites only
  const desiredSkills: Array<{ suiteId: SuiteId; skillName: string }> = [];
  const desiredSkillNames = new Set<string>();
  for (const suiteId of config.enabledSuites) {
    for (const skillName of SUITES[suiteId].skills) {
      desiredSkills.push({ suiteId, skillName });
      desiredSkillNames.add(skillName);
    }
  }

  const activeSkillDirs = resolveActiveSkillDirs(config.ides);
  const activeSkillDirSet = new Set(activeSkillDirs);
  const removedSkillsSet = new Set<string>();

  // Remove previously managed skills from removed IDE directories or disabled suites
  for (const [prevDirRel, prevSkills] of Object.entries(
    prevManifest.managedSkillsByDir,
  )) {
    const absPrevDir = path.join(projectRoot, prevDirRel);
    for (const prevSkillName of prevSkills) {
      if (!activeSkillDirSet.has(prevDirRel) || !desiredSkillNames.has(prevSkillName)) {
        const targetSkillDir = path.join(absPrevDir, prevSkillName);
        if (existsSync(targetSkillDir)) {
          rmSync(targetSkillDir, { recursive: true, force: true });
        }
        removedSkillsSet.add(`${prevDirRel}/${prevSkillName}`);
      }
    }
  }

  // Sync enabled skills into each active IDE skills directory
  const managedSkillsByDir: Record<string, string[]> = {};
  for (const relSkillDir of activeSkillDirs) {
    const absSkillDir = path.join(projectRoot, relSkillDir);
    mkdirSync(absSkillDir, { recursive: true });

    const syncedNames: string[] = [];
    for (const { suiteId, skillName } of desiredSkills) {
      const srcSkill = path.join(vaultDir, suiteId, skillName);
      const destSkill = path.join(absSkillDir, skillName);
      if (existsSync(srcSkill)) {
        rmSync(destSkill, { recursive: true, force: true });
        cpSync(srcSkill, destSkill, { recursive: true, force: true });
        syncedNames.push(skillName);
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
    syncedSkills: [...desiredSkillNames],
    removedSkills: [...removedSkillsSet],
    generatedAdapters,
    estimatedIdleTokens: estimateIdleTokens(config.enabledSuites),
  };
}
