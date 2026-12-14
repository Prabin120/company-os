import { existsSync } from "node:fs";
import path from "node:path";

export type IdeTarget =
  | "claude-code"
  | "antigravity"
  | "cursor"
  | "codex"
  | "copilot";

export type SuiteId =
  | "core"
  | "eng-architect"
  | "product-design"
  | "marketing-growth"
  | "exec-csuite"
  | "finance-cfo"
  | "sales-gtm"
  | "legal-hr-ops";

export type PresetId =
  | "build"
  | "launch"
  | "board"
  | "solo-founder"
  | "minimal";

export type ModelTier = "reasoning" | "balanced" | "fast";

export type ApprovalMode = "manual" | "auto";

export interface SuiteDefinition {
  id: SuiteId;
  name: string;
  description: string;
  roles: string[];
  skills: string[];
  estimatedIdleTokens: number;
  required: boolean;
  defaultTier: ModelTier;
}

export interface PresetDefinition {
  id: PresetId;
  name: string;
  description: string;
  suites: SuiteId[];
}

export interface IdeDefinition {
  id: IdeTarget;
  name: string;
  skillsDir: string;
  detectPaths: string[];
  nativeAdapter:
    | "claude-plugin"
    | "antigravity"
    | "cursor-mdc"
    | "codex-toml"
    | "copilot-instructions";
}

export const SUITES: Record<SuiteId, SuiteDefinition> = {
  core: {
    id: "core",
    name: "Core Orchestration",
    description:
      "Help guide, router, deterministic repo-mapper, wave-executor, and hard safety guardrails.",
    roles: ["Help Guide", "Router", "Repo Mapper", "Wave Executor", "Safety Guard"],
    skills: ["company-help", "company-router", "repo-mapper", "wave-executor"],
    estimatedIdleTokens: 420,
    required: true,
    defaultTier: "balanced",
  },
  "eng-architect": {
    id: "eng-architect",
    name: "Engineering & Architecture",
    description:
      "System architecture, API/DB design, security review, and DevOps planning.",
    roles: ["System Architect", "Security Reviewer", "DevOps Lead"],
    skills: ["system-architect", "security-reviewer", "devops-lead"],
    estimatedIdleTokens: 320,
    required: false,
    defaultTier: "reasoning",
  },
  "product-design": {
    id: "product-design",
    name: "Product & UI/UX Design",
    description:
      "Product strategy, prioritization, PRDs, user flows, and interface design.",
    roles: ["Product Strategist (CPO)", "UI/UX Designer"],
    skills: ["product-strategist", "ui-ux-designer"],
    estimatedIdleTokens: 290,
    required: false,
    defaultTier: "reasoning",
  },
  "marketing-growth": {
    id: "marketing-growth",
    name: "Marketing & Growth",
    description:
      "Positioning, GTM campaigns, landing copy, SEO architecture, and CRO.",
    roles: ["CMO / Growth Lead", "SEO & CRO Planner"],
    skills: ["cmo-growth", "seo-cro-planner"],
    estimatedIdleTokens: 280,
    required: false,
    defaultTier: "reasoning",
  },
  "exec-csuite": {
    id: "exec-csuite",
    name: "Executive C-Suite",
    description:
      "CEO strategy, company priorities, boardroom synthesis, and COO operations.",
    roles: ["CEO Strategist", "COO Operations"],
    skills: ["ceo-strategist", "coo-operations"],
    estimatedIdleTokens: 240,
    required: false,
    defaultTier: "reasoning",
  },
  "finance-cfo": {
    id: "finance-cfo",
    name: "Finance & CFO",
    description:
      "Pricing models, unit economics, burn/runway modeling, and FP&A review.",
    roles: ["CFO / Unit Economics / FP&A"],
    skills: ["cfo-finance"],
    estimatedIdleTokens: 240,
    required: false,
    defaultTier: "reasoning",
  },
  "sales-gtm": {
    id: "sales-gtm",
    name: "Sales & GTM",
    description:
      "Outbound sequences, ICP playbooks, RevOps funnel design, and CS retention.",
    roles: ["CRO / Outbound / RevOps / CS"],
    skills: ["sales-gtm-lead", "revops-cs-lead"],
    estimatedIdleTokens: 250,
    required: false,
    defaultTier: "reasoning",
  },
  "legal-hr-ops": {
    id: "legal-hr-ops",
    name: "Legal, Compliance & HR Ops",
    description:
      "Privacy/ToS triage, SOC2/GDPR readiness checklists, hiring plans, and SOPs.",
    roles: ["Legal Triage", "Compliance (SOC2/GDPR)", "HR & Docs"],
    skills: ["legal-compliance-ops", "hr-people-ops"],
    estimatedIdleTokens: 250,
    required: false,
    defaultTier: "reasoning",
  },
};

export const PRESETS: Record<PresetId, PresetDefinition> = {
  build: {
    id: "build",
    name: "Build",
    description: "Product engineering and UX design without GTM/board overhead.",
    suites: ["core", "eng-architect", "product-design"],
  },
  launch: {
    id: "launch",
    name: "Launch",
    description: "Product polish, marketing growth, and sales GTM execution.",
    suites: ["core", "marketing-growth", "sales-gtm", "product-design"],
  },
  board: {
    id: "board",
    name: "Boardroom",
    description: "Executive strategy, finance/unit economics, and legal/ops.",
    suites: ["core", "exec-csuite", "finance-cfo", "legal-hr-ops"],
  },
  "solo-founder": {
    id: "solo-founder",
    name: "Solo Founder",
    description:
      "End-to-end builder stack: engineering, product, growth, and CFO.",
    suites: [
      "core",
      "eng-architect",
      "product-design",
      "marketing-growth",
      "finance-cfo",
    ],
  },
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Core router, repo-mapper, and wave-executor only.",
    suites: ["core"],
  },
};

export const IDE_DEFINITIONS: Record<IdeTarget, IdeDefinition> = {
  "claude-code": {
    id: "claude-code",
    name: "Claude Code",
    skillsDir: ".claude/skills",
    detectPaths: [".claude", ".claude-plugin", "CLAUDE.md"],
    nativeAdapter: "claude-plugin",
  },
  antigravity: {
    id: "antigravity",
    name: "Google Antigravity",
    skillsDir: ".agents/skills",
    detectPaths: [".agents", ".gemini"],
    nativeAdapter: "antigravity",
  },
  cursor: {
    id: "cursor",
    name: "Cursor",
    skillsDir: ".agents/skills",
    detectPaths: [".cursor", ".cursorrules"],
    nativeAdapter: "cursor-mdc",
  },
  codex: {
    id: "codex",
    name: "OpenAI Codex",
    skillsDir: ".agents/skills",
    detectPaths: [".codex", "AGENTS.md"],
    nativeAdapter: "codex-toml",
  },
  copilot: {
    id: "copilot",
    name: "GitHub Copilot",
    skillsDir: ".agents/skills",
    detectPaths: [".github/copilot-instructions.md", ".github/skills", ".github"],
    nativeAdapter: "copilot-instructions",
  },
};

const SUITE_ORDER: SuiteId[] = [
  "core",
  "eng-architect",
  "product-design",
  "marketing-growth",
  "exec-csuite",
  "finance-cfo",
  "sales-gtm",
  "legal-hr-ops",
];

const PRESET_ORDER: PresetId[] = [
  "build",
  "launch",
  "board",
  "solo-founder",
  "minimal",
];

const IDE_ORDER: IdeTarget[] = [
  "claude-code",
  "antigravity",
  "cursor",
  "codex",
  "copilot",
];

export function getAllSuiteIds(): SuiteId[] {
  return [...SUITE_ORDER];
}

export function getAllPresetIds(): PresetId[] {
  return [...PRESET_ORDER];
}

export function getAllIdeTargets(): IdeTarget[] {
  return [...IDE_ORDER];
}

export function isValidSuiteId(value: string): value is SuiteId {
  return Object.prototype.hasOwnProperty.call(SUITES, value);
}

export function isValidPresetId(value: string): value is PresetId {
  return Object.prototype.hasOwnProperty.call(PRESETS, value);
}

export function isValidIdeTarget(value: string): value is IdeTarget {
  return Object.prototype.hasOwnProperty.call(IDE_DEFINITIONS, value);
}

export function normalizeSuites(suites: Iterable<SuiteId>): SuiteId[] {
  const set = new Set<SuiteId>(suites);
  set.add("core");
  return SUITE_ORDER.filter((id) => set.has(id));
}

export function estimateIdleTokens(suites: Iterable<SuiteId>): number {
  const normalized = normalizeSuites(suites);
  return normalized.reduce(
    (sum, suiteId) => sum + SUITES[suiteId].estimatedIdleTokens,
    0,
  );
}

export function totalAllSuitesIdleTokens(): number {
  return SUITE_ORDER.reduce(
    (sum, suiteId) => sum + SUITES[suiteId].estimatedIdleTokens,
    0,
  );
}

export function detectProjectIdes(projectRoot: string): IdeTarget[] {
  const detected: IdeTarget[] = [];
  for (const ide of IDE_ORDER) {
    const def = IDE_DEFINITIONS[ide];
    const found = def.detectPaths.some((relPath) =>
      existsSync(path.join(projectRoot, relPath)),
    );
    if (found) {
      detected.push(ide);
    }
  }
  return detected;
}

export function resolveActiveSkillDirs(ides: Iterable<IdeTarget>): string[] {
  const dirs = new Set<string>();
  for (const ide of ides) {
    const def = IDE_DEFINITIONS[ide];
    if (def) {
      dirs.add(def.skillsDir);
    }
  }
  return [...dirs];
}

export function getActiveSkillName(skillName: string): string {
  return skillName.startsWith("company-") ? skillName : `company-${skillName}`;
}

export function getCanonicalSkillName(skillName: string): string {
  if (skillName === "company-router" || skillName === "company-help") {
    return skillName;
  }
  return skillName.startsWith("company-")
    ? skillName.slice("company-".length)
    : skillName;
}

export function getActiveSkillNamesForSuites(
  suites: Iterable<SuiteId>,
): string[] {
  const normalized = normalizeSuites(suites);
  const names: string[] = [];
  for (const suiteId of normalized) {
    for (const skill of SUITES[suiteId].skills) {
      names.push(getActiveSkillName(skill));
    }
  }
  return names;
}

export function getAllSpecialistNames(): string[] {
  const names: string[] = [];
  for (const suiteId of SUITE_ORDER) {
    for (const skill of SUITES[suiteId].skills) {
      if (
        skill !== "company-help" &&
        skill !== "repo-mapper" &&
        skill !== "company-router" &&
        skill !== "wave-executor"
      ) {
        names.push(skill);
      }
    }
  }
  return names;
}
