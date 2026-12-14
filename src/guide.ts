import { existsSync } from "node:fs";
import path from "node:path";
import { type CompanyOsConfig, configExists, getCompanyOsDir, loadConfig } from "./config.js";
import {
  PRESETS,
  SUITES,
  type SuiteId,
  estimateIdleTokens,
  getActiveSkillName,
  getActiveSkillNamesForSuites,
  getAllPresetIds,
  getAllSuiteIds,
  totalAllSuitesIdleTokens,
} from "./registry.js";
import { PACKAGE_VERSION } from "./version.js";

export type GuideTopic = "workflow" | "skills" | "presets" | "safety" | "cli";

export interface SkillGuideEntry {
  canonicalName: string;
  activeName: string;
  suiteId: SuiteId;
  role: string;
  whenToUse: string;
  examplePrompt: string;
}

export const VALID_GUIDE_TOPICS: GuideTopic[] = [
  "workflow",
  "skills",
  "presets",
  "safety",
  "cli",
];

const SKILL_GUIDE_DETAILS: Record<
  string,
  { role: string; whenToUse: string; examplePrompt: string }
> = {
  "company-help": {
    role: "Help Guide",
    whenToUse: "Explain how Company OS works, list active /company-* skills, and show prompt recipes.",
    examplePrompt: "/company-help How do I run a feature end-to-end in this repo?",
  },
  "company-router": {
    role: "Request Triage & Router",
    whenToUse: "Default entry point for any task: triggers fast-path bypass or routes to the best lead.",
    examplePrompt: "/company-router Review our auth flow and propose safe improvements.",
  },
  "repo-mapper": {
    role: "Codebase Mapper",
    whenToUse: "Build or refresh .company-os/knowledge/INDEX.md and <feature>.md without LLM cost.",
    examplePrompt: "/company-repo-mapper Refresh knowledge maps after our recent refactor.",
  },
  "wave-executor": {
    role: "Wave Executor",
    whenToUse: "Execute an approved handoff.json contract sequentially across disjoint parallel workers.",
    examplePrompt: "/company-wave-executor Execute the approved plan in .company-os/plans/billing-v2/.",
  },
  "system-architect": {
    role: "System Architect",
    whenToUse: "Design API/DB architecture, technical specs, and disjoint worker handoff.json waves.",
    examplePrompt: "/company-system-architect Plan webhook idempotency and rate limiting for billing.",
  },
  "security-reviewer": {
    role: "Security Reviewer",
    whenToUse: "Threat modeling, auth/RBAC audits, input validation, and secrets-safety remediation.",
    examplePrompt: "/company-security-reviewer Audit API routes for auth bypass and injection risks.",
  },
  "devops-lead": {
    role: "DevOps Lead",
    whenToUse: "CI/CD pipelines, health checks, observability SLOs, and rollback-safe release plans.",
    examplePrompt: "/company-devops-lead Audit GitHub Actions workflows and deployment readiness.",
  },
  "product-strategist": {
    role: "Product Strategist (CPO)",
    whenToUse: "Write brownfield-grounded PRDs, acceptance criteria, and phased MVP backlog cuts.",
    examplePrompt: "/company-product-strategist Scope an MVP PRD for team seats from our current user schema.",
  },
  "ui-ux-designer": {
    role: "UI/UX Designer",
    whenToUse: "Design accessible user flows, component specs, and empty/loading/error states.",
    examplePrompt: "/company-ui-ux-designer Redesign onboarding screens to match our existing design system.",
  },
  "cmo-growth": {
    role: "CMO / Growth Lead",
    whenToUse: "Plan launch positioning, messaging, landing copy, and growth loops from real features.",
    examplePrompt: "/company-cmo-growth Draft launch positioning grounded in features currently in this repo.",
  },
  "seo-cro-planner": {
    role: "SEO & CRO Planner",
    whenToUse: "Audit technical SEO metadata, structured schema, and signup/checkout funnel drop-offs.",
    examplePrompt: "/company-seo-cro-planner Audit public routes for metadata and signup conversion gaps.",
  },
  "ceo-strategist": {
    role: "CEO Strategist",
    whenToUse: "Synthesize company-wide strategy, resource allocation, and multi-department priorities.",
    examplePrompt: "/company-ceo-strategist Convene architecture, finance, and growth for Q2 priorities.",
  },
  "coo-operations": {
    role: "COO Operations",
    whenToUse: "Create operational runbooks, SOPs, capacity plans, and cross-team delivery cadences.",
    examplePrompt: "/company-coo-operations Create a repeatable incident and release runbook for our stack.",
  },
  "cfo-finance": {
    role: "CFO / FP&A",
    whenToUse: "Model pricing tiers, infra/API unit economics, burn/runway, and entitlement checks.",
    examplePrompt: "/company-cfo-finance Analyze AI API unit costs per user tier from existing endpoints.",
  },
  "sales-gtm-lead": {
    role: "Sales & GTM Lead",
    whenToUse: "Build ICP targeting, outbound sequences, qualification scripts, and objection playbooks.",
    examplePrompt: "/company-sales-gtm-lead Build an outbound ICP playbook tied to our shipped tiers.",
  },
  "revops-cs-lead": {
    role: "RevOps & CS Lead",
    whenToUse: "Design CRM funnel hygiene, onboarding activation metrics, and customer health scoring.",
    examplePrompt: "/company-revops-cs-lead Map onboarding activation events from our telemetry code.",
  },
  "legal-compliance-ops": {
    role: "Legal & Compliance Lead",
    whenToUse: "Privacy/ToS triage and SOC2/GDPR gap checklists grounded in actual schemas & SDKs.",
    examplePrompt: "/company-legal-compliance-ops Check PII and GDPR readiness across our database schema.",
  },
  "hr-people-ops": {
    role: "HR & People Ops",
    whenToUse: "Build hiring scorecards, structured interview rubrics, onboarding plans, and team SOPs.",
    examplePrompt: "/company-hr-people-ops Create a founding engineer scorecard and 30-60-90 onboarding plan.",
  },
};

export function generateCompanyHelpSkill(config: CompanyOsConfig): string {
  const allSuites = getAllSuiteIds();
  const enabledSet = new Set<SuiteId>(config.enabledSuites);
  const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));

  const suiteLines = config.enabledSuites.map((suiteId) => {
    const slashSkills = SUITES[suiteId].skills
      .map((s) => `\`/${getActiveSkillName(s)}\``)
      .join(", ");
    return `- **${suiteId}**: ${slashSkills}`;
  });

  const dormantLine =
    dormantSuites.length > 0
      ? `Dormant suites (0 idle tokens): \`${dormantSuites.join("`, `")}\` — run \`npx @prabin120/company-os enable <suite>\` when needed.`
      : "Dormant suites: none (all 8 suites enabled).";

  return [
    "---",
    "name: company-help",
    "description: Company OS (core) — Interactive guide explaining how to use Company OS in this project, active /company-* slash skills, example prompts, workflow steps, and CLI commands.",
    "tier: fast",
    "read_only_source: true",
    "---",
    "",
    "# Company OS Guide (`/company-help`)",
    "",
    "When the user asks how to use Company OS, what skills are installed, or why something is missing, explain clearly using this project's live configuration below.",
    "For detailed prompt recipes and troubleshooting, read [references/usage-guide.md](references/usage-guide.md).",
    "",
    "## Live Project Settings",
    `- **IDEs**: ${config.ides.join(", ")}`,
    `- **Approval Mode**: \`${config.approvalMode}\` (hard safety guardrails: ON)`,
    `- **Fast Path**: \`${String(config.fastPathBypass)}\``,
    "",
    "## Active `/company-*` Slash Skills",
    ...suiteLines,
    "",
    dormantLine,
    "",
    "## 4-Step Usage Flow",
    "1. **Start**: Type `/company-router <your goal>` (or invoke any active `/company-*` skill directly).",
    "2. **Plan (Save Trace First)**: Lead specialist reads `.company-os/knowledge/INDEX.md` + 1–2 `<feature>.md` files and saves `.company-os/plans/<task-id>/plan.md` (with analysis trace) + `handoff.json` before approval.",
    "3. **Approve**: Review the saved `plan.md` and reply `approve` (`manual` default; high-risk edits still ask in `auto`).",
    "4. **Execute**: `/company-wave-executor` runs disjoint parallel workers, verifies tests, and runs `npx @prabin120/company-os map --incremental`.",
    "",
    "## Essential CLI Commands",
    "- `npx @prabin120/company-os guide` — Interactive project guide & example prompts",
    "- `npx @prabin120/company-os status` — Active suites, `/company-*` skills & idle tokens",
    "- `npx @prabin120/company-os enable <suite>` — Activate a dormant suite from vault",
    "- `npx @prabin120/company-os sync` — Refresh IDE skills under `/company-*` after upgrades",
    "- `npx @prabin120/company-os doctor` — Verify cross-IDE sync, safety & zero-token isolation",
    "",
  ].join("\n");
}

export interface GuideData {
  version: string;
  initialized: boolean;
  projectRoot: string;
  ides: string[];
  approvalMode: string;
  fastPathBypass: boolean;
  enabledSuites: SuiteId[];
  dormantSuites: SuiteId[];
  estimatedIdleTokens: number;
  allSuitesVaultTokens: number;
  activeSkills: SkillGuideEntry[];
  dormantSkills: SkillGuideEntry[];
  hasKnowledgeIndex: boolean;
}

function buildSkillEntry(suiteId: SuiteId, canonicalName: string): SkillGuideEntry {
  const details = SKILL_GUIDE_DETAILS[canonicalName] ?? {
    role: canonicalName,
    whenToUse: SUITES[suiteId].description,
    examplePrompt: `/${getActiveSkillName(canonicalName)} Help with ${suiteId}.`,
  };
  return {
    canonicalName,
    activeName: getActiveSkillName(canonicalName),
    suiteId,
    role: details.role,
    whenToUse: details.whenToUse,
    examplePrompt: details.examplePrompt,
  };
}

export function buildGuideData(projectRoot: string): GuideData {
  const resolvedRoot = path.resolve(projectRoot);
  const initialized = configExists(resolvedRoot);
  const allSuites = getAllSuiteIds();

  if (initialized) {
    const config = loadConfig(resolvedRoot);
    const enabledSet = new Set<SuiteId>(config.enabledSuites);
    const dormantSuites = allSuites.filter((id) => !enabledSet.has(id));
    const activeSkills: SkillGuideEntry[] = [];
    const dormantSkills: SkillGuideEntry[] = [];

    for (const suiteId of allSuites) {
      for (const skillName of SUITES[suiteId].skills) {
        const entry = buildSkillEntry(suiteId, skillName);
        if (enabledSet.has(suiteId)) {
          activeSkills.push(entry);
        } else {
          dormantSkills.push(entry);
        }
      }
    }

    return {
      version: PACKAGE_VERSION,
      initialized: true,
      projectRoot: resolvedRoot,
      ides: config.ides,
      approvalMode: config.approvalMode,
      fastPathBypass: config.fastPathBypass,
      enabledSuites: config.enabledSuites,
      dormantSuites,
      estimatedIdleTokens: estimateIdleTokens(config.enabledSuites),
      allSuitesVaultTokens: totalAllSuitesIdleTokens(),
      activeSkills,
      dormantSkills,
      hasKnowledgeIndex: existsSync(
        path.join(getCompanyOsDir(resolvedRoot), "knowledge", "INDEX.md"),
      ),
    };
  }

  const defaultSuites = PRESETS.build.suites;
  const activeSkills: SkillGuideEntry[] = [];
  const dormantSkills: SkillGuideEntry[] = [];
  const defaultSet = new Set<SuiteId>(defaultSuites);

  for (const suiteId of allSuites) {
    for (const skillName of SUITES[suiteId].skills) {
      const entry = buildSkillEntry(suiteId, skillName);
      if (defaultSet.has(suiteId)) {
        activeSkills.push(entry);
      } else {
        dormantSkills.push(entry);
      }
    }
  }

  return {
    version: PACKAGE_VERSION,
    initialized: false,
    projectRoot: resolvedRoot,
    ides: [],
    approvalMode: "manual",
    fastPathBypass: true,
    enabledSuites: defaultSuites,
    dormantSuites: allSuites.filter((id) => !defaultSet.has(id)),
    estimatedIdleTokens: estimateIdleTokens(defaultSuites),
    allSuitesVaultTokens: totalAllSuitesIdleTokens(),
    activeSkills,
    dormantSkills,
    hasKnowledgeIndex: false,
  };
}

export function isValidGuideTopic(value: string): value is GuideTopic {
  return (VALID_GUIDE_TOPICS as string[]).includes(value);
}

export function formatCliGuide(projectRoot: string, rawTopic?: string): string {
  const topic = rawTopic?.trim().toLowerCase();
  if (topic && !isValidGuideTopic(topic)) {
    throw new Error(
      `Unknown guide topic "${rawTopic}". Valid topics: ${VALID_GUIDE_TOPICS.join(", ")}.`,
    );
  }

  const data = buildGuideData(projectRoot);
  const lines: string[] = [];

  lines.push(`Company OS v${data.version} — User Guide`);
  lines.push("");

  if (data.initialized) {
    lines.push(`Project: ${data.projectRoot}`);
    lines.push(
      `Status:  Initialized | IDEs: ${data.ides.join(", ")} | Approval: ${data.approvalMode} | Idle: ~${data.estimatedIdleTokens} / ${data.allSuitesVaultTokens} vault tokens`,
    );
  } else {
    lines.push(`Project: ${data.projectRoot} (not initialized yet)`);
    lines.push("Quick Setup:");
    lines.push("  npx @prabin120/company-os init");
    lines.push(
      "  npx @prabin120/company-os init --yes --preset solo-founder --ides antigravity",
    );
  }
  lines.push("");

  const showSection = (name: GuideTopic): boolean => !topic || topic === name;

  if (showSection("workflow")) {
    lines.push("1. How to Use Company OS in Your AI IDE");
    lines.push(
      "  Step 1 — Type `/company` in your AI IDE chat (Antigravity, Claude Code, Cursor, Codex, Copilot).",
    );
    lines.push(
      "           Every active Company OS skill starts with `/company-` so they all appear together.",
    );
    lines.push(
      "  Step 2 — Pick `/company-help` anytime inside chat, or `/company-router <goal>` to triage work.",
    );
    lines.push(
      "           Trivial 1-file fixes take the fast-path; larger tasks invoke a read-only Lead Specialist.",
    );
    lines.push(
      "  Step 3 — During analysis, the Lead saves `.company-os/plans/<task-id>/plan.md` (with traces) + `handoff.json` on disk; review and reply `approve`.",
    );
    lines.push(
      "  Step 4 — `/company-wave-executor` runs disjoint parallel workers, runs tests, and syncs the repo map.",
    );
    lines.push("");
    lines.push("  Tip: Upgraded from v0.1.0/v0.1.1 and only seeing `/company-router`?");
    lines.push("       Run: npx @prabin120/company-os@latest sync   (then reload your IDE window)");
    lines.push("");
  }

  if (showSection("skills")) {
    const label = data.initialized
      ? `2. Active /company-* Slash Skills (${data.activeSkills.length} enabled)`
      : "2. Example /company-* Slash Skills (after init with default `build` preset)";
    lines.push(label);
    for (const skill of data.activeSkills) {
      lines.push(
        `  /${skill.activeName.padEnd(28)} [${skill.suiteId}] ${skill.whenToUse}`,
      );
      if (topic === "skills") {
        lines.push(`    Try: ${skill.examplePrompt}`);
      }
    }
    lines.push("");
    if (data.dormantSuites.length > 0) {
      lines.push(
        `  Dormant suites (0 idle tokens): ${data.dormantSuites.join(", ")}`,
      );
      lines.push(
        `  Enable any suite: npx @prabin120/company-os enable ${data.dormantSuites[0]}`,
      );
      lines.push("");
    }
    if (!topic) {
      lines.push(
        "  Run `npx @prabin120/company-os guide skills` to see copy-paste example prompts for every active skill.",
      );
      lines.push("");
    }
  }

  if (showSection("presets")) {
    lines.push("3. Starter Presets & Token Budgets (Zero-Token Vault)");
    for (const presetId of getAllPresetIds()) {
      const preset = PRESETS[presetId];
      const tokens = estimateIdleTokens(preset.suites);
      const count = getActiveSkillNamesForSuites(preset.suites).length;
      lines.push(
        `  - ${presetId.padEnd(13)} (~${String(tokens).padStart(4)} tokens, ${String(count).padStart(2)} skills): ${preset.suites.join(", ")}`,
      );
    }
    lines.push("  Switch preset: npx @prabin120/company-os preset solo-founder");
    lines.push("");
  }

  if (showSection("safety")) {
    lines.push("4. Approval Modes & 3-Layer Hard Safety Guardrails");
    lines.push("  - manual (default): Plans pause until you explicitly reply `approve`.");
    lines.push(
      "  - auto: Executes safe plans directly, but high-risk flags (db_migration, auth, billing, secrets, infra) still pause.",
    );
    lines.push(
      "  - Hard-Blocked (exit 2, ALWAYS ON): git push, git reset --hard, rm -rf, SQL DROP/TRUNCATE/DELETE/ALTER, .env/.key edits, npm publish.",
    );
    lines.push("  Test a command: npx @prabin120/company-os check-cmd \"git push origin main\"");
    lines.push("");
  }

  if (showSection("cli")) {
    lines.push("5. Essential CLI Commands");
    lines.push("  npx @prabin120/company-os init                  Interactive setup wizard");
    lines.push("  npx @prabin120/company-os guide [topic]         Show this guide (workflow|skills|presets|safety|cli)");
    lines.push("  npx @prabin120/company-os status                Show IDEs, active suites, /company-* skills & idle tokens");
    lines.push("  npx @prabin120/company-os sync                  Re-sync vault skills to active IDE dirs cleanly");
    lines.push("  npx @prabin120/company-os enable <suite>        Enable a dormant suite");
    lines.push("  npx @prabin120/company-os disable <suite>       Disable a suite back to 0 idle tokens");
    lines.push("  npx @prabin120/company-os preset <id>           Apply preset (build|launch|board|solo-founder|minimal)");
    lines.push("  npx @prabin120/company-os map --incremental     Update .company-os/knowledge/ via git diff");
    lines.push("  npx @prabin120/company-os doctor                Verify sync, references, licenses & adapters");
    lines.push("  npx @prabin120/company-os --help                Show full CLI reference including M2 planning commands");
    lines.push("");
  }

  return `${lines.join("\n")}`;
}
