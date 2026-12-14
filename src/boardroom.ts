import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type CompanyOsConfig, getCompanyOsDir } from "./config.js";
import type { HandoffContract } from "./handoff.js";
import type { ApprovalMode } from "./registry.js";

export interface RenderAdvisoryRequestOptions {
  taskId: string;
  fromSpecialist: string;
  toSpecialist: string;
  brief: string;
  knowledgeRefs?: string[];
  maxBriefWords?: number;
}

export interface RenderedAdvisoryRequest {
  wordCount: number;
  markdown: string;
}

export interface RenderAdvisoryNoteOptions {
  taskId: string;
  leadSpecialist: string;
  specialist: string;
  knowledgeRefs?: string[];
  constraints: string[];
  risks: string[];
  recommendations: string[];
  dataAssumptions?: string[];
}

export interface ScaffoldPlanOptions {
  taskId: string;
  title: string;
  leadSpecialist: string;
  consultSpecialists?: string[];
  knowledgeRefs?: string[];
  approvalMode?: ApprovalMode;
  config?: CompanyOsConfig;
}

export interface ScaffoldPlanResult {
  planDir: string;
  planPath: string;
  handoffPath: string;
  advisoryRequestPaths: string[];
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function renderAdvisoryRequest(
  opts: RenderAdvisoryRequestOptions,
): RenderedAdvisoryRequest {
  const limit = opts.maxBriefWords ?? 200;
  const wordCount = countWords(opts.brief);

  if (wordCount === 0) {
    throw new Error("Boardroom advisory brief cannot be empty.");
  }
  if (wordCount > limit) {
    throw new Error(
      `Boardroom advisory brief is ${wordCount} words, exceeding the ${limit}-word anti-bloat limit.`,
    );
  }

  const refs =
    opts.knowledgeRefs && opts.knowledgeRefs.length > 0
      ? opts.knowledgeRefs.map((r) => `- \`.company-os/knowledge/${r.replace(/\.md$/, "")}.md\``)
      : ["- `.company-os/knowledge/INDEX.md`"];

  const markdown = [
    `# Boardroom Advisory Request: ${opts.fromSpecialist} -> ${opts.toSpecialist}`,
    "",
    `- **Task ID**: \`${opts.taskId}\``,
    `- **Round**: 1 of 1`,
    `- **Brief Word Count**: ${wordCount} / ${limit}`,
    "",
    "## Knowledge Pointers",
    ...refs,
    "",
    "## Compact Brief",
    opts.brief.trim(),
    "",
    "## Requested Advisory Note Format",
    "- **Constraints**",
    "- **Risks**",
    "- **Recommendations**",
    "- **Data Assumptions**",
    "",
  ].join("\n");

  return { wordCount, markdown };
}

export function renderAdvisoryNote(opts: RenderAdvisoryNoteOptions): string {
  const refs =
    opts.knowledgeRefs && opts.knowledgeRefs.length > 0
      ? opts.knowledgeRefs.map((r) => `\`.company-os/knowledge/${r.replace(/\.md$/, "")}.md\``).join(", ")
      : "`.company-os/knowledge/INDEX.md`";

  const formatBullets = (items: string[], fallback: string): string[] =>
    items.length > 0 ? items.map((item) => `- ${item}`) : [`- ${fallback}`];

  return [
    `### Advisory Note — ${opts.specialist} (Round 1)`,
    "",
    `- **Consulted By**: \`${opts.leadSpecialist}\``,
    `- **Task ID**: \`${opts.taskId}\``,
    `- **Knowledge Grounding**: ${refs}`,
    "",
    "#### Constraints",
    ...formatBullets(opts.constraints, "None identified beyond baseline safety policy."),
    "",
    "#### Risks",
    ...formatBullets(opts.risks, "No critical risks identified."),
    "",
    "#### Recommendations",
    ...formatBullets(opts.recommendations, "Proceed with scoped verification checks."),
    "",
    "#### Data Assumptions",
    ...formatBullets(opts.dataAssumptions ?? [], "Grounded in local repository knowledge maps only."),
    "",
  ].join("\n");
}

export const PLAN_PLACEHOLDER_MARKER =
  "_Summarize the problem, non-goals, and acceptance criteria grounded in inspected files._";

export function scaffoldPlanWorkspace(
  projectRoot: string,
  opts: ScaffoldPlanOptions,
): ScaffoldPlanResult {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(opts.taskId)) {
    throw new Error(
      `Invalid taskId "${opts.taskId}". Use kebab-case (lowercase letters, digits, hyphens).`,
    );
  }

  const planDir = path.join(getCompanyOsDir(projectRoot), "plans", opts.taskId);
  mkdirSync(planDir, { recursive: true });

  const planPath = path.join(planDir, "plan.md");
  const handoffPath = path.join(planDir, "handoff.json");
  const approvalMode = opts.approvalMode ?? opts.config?.approvalMode ?? "manual";
  const createdAt = new Date().toISOString();
  const knowledgeList =
    opts.knowledgeRefs && opts.knowledgeRefs.length > 0
      ? opts.knowledgeRefs.map((k) => `.company-os/knowledge/${k.replace(/\.md$/, "")}.md`)
      : [".company-os/knowledge/INDEX.md"];

  const consulted = opts.consultSpecialists ?? [];
  const advisoryRequestPaths: string[] = [];

  if (consulted.length > 0) {
    const reqDir = path.join(planDir, "advisory-requests");
    mkdirSync(reqDir, { recursive: true });
    for (const peer of consulted) {
      const reqPath = path.join(reqDir, `${peer}.md`);
      const briefPlaceholder = `Review "${opts.title}" for ${peer} constraints, risks, and acceptance criteria grounded in the mapped codebase.`;
      const rendered = renderAdvisoryRequest({
        taskId: opts.taskId,
        fromSpecialist: opts.leadSpecialist,
        toSpecialist: peer,
        brief: briefPlaceholder,
        knowledgeRefs: opts.knowledgeRefs,
        maxBriefWords: opts.config?.boardroom.maxBriefWords ?? 200,
      });
      writeFileSync(reqPath, rendered.markdown, "utf8");
      advisoryRequestPaths.push(reqPath);
    }
  }

  const advisorySection =
    consulted.length > 0
      ? consulted
          .map((peer) =>
            renderAdvisoryNote({
              taskId: opts.taskId,
              leadSpecialist: opts.leadSpecialist,
              specialist: peer,
              knowledgeRefs: opts.knowledgeRefs,
              constraints: ["Pending peer specialist consultation (max 1 round)."],
              risks: ["Pending peer risk review."],
              recommendations: ["Embed returned constraints before approval."],
            }),
          )
          .join("\n")
      : "_No peer specialists consulted._\n";

  const planMarkdown = [
    `# Execution Plan: ${opts.title}`,
    "",
    `- **Task ID**: \`${opts.taskId}\``,
    `- **Lead Specialist**: \`${opts.leadSpecialist}\` (\`tier: reasoning\`, read-only on source)`,
    `- **Status**: \`draft\` (saved during analysis — before approval & implementation)`,
    `- **Created At**: \`${createdAt}\``,
    `- **Approval Mode**: \`${approvalMode}\``,
    `- **Knowledge Maps**: ${knowledgeList.map((k) => `\`${k}\``).join(", ")}`,
    "",
    "## Goal & Scope",
    PLAN_PLACEHOLDER_MARKER,
    "",
    "## Analysis & Planning Trace",
    "- **Request**: _Original user request / goal._",
    "- **Inspected Maps & Files**: _List `.company-os/knowledge/` maps and source files read during analysis._",
    "- **Key Findings & Decisions**: _Record constraints, trade-offs, and rationale before approval._",
    "",
    "## Consulted Specialist Advisory Notes",
    advisorySection,
    "## Worker Waves & Target Files",
    "See `handoff.json` in this directory. Validate before execution:",
    `\`\`\`bash`,
    `npx @prabin120/company-os validate-handoff .company-os/plans/${opts.taskId}/handoff.json --strict`,
    `\`\`\``,
    "",
    "## Risks & Verification",
    "- High-risk triggers (`db_migration`, `auth`, `billing`, `secrets`, `infra`) always pause for explicit `approve`.",
    "- Hard safety guardrails remain active per `.company-os/SAFETY_POLICY.md`.",
    "",
  ].join("\n");

  if (!existsSync(planPath)) {
    writeFileSync(planPath, planMarkdown, "utf8");
  }

  const starterHandoff: HandoffContract = {
    schemaVersion: 1,
    taskId: opts.taskId,
    title: opts.title,
    leadSpecialist: opts.leadSpecialist,
    approvalMode,
    fastPathEligible: false,
    highRiskFlags: [],
    advisoryNotes: consulted.map((peer) => ({
      specialist: peer,
      round: 1,
      briefWords: 20,
      summary: `Pending advisory note from ${peer}.`,
      knowledgeRefs: knowledgeList,
    })),
    waves: [
      {
        waveId: 1,
        description: "Primary implementation wave (replace targetFiles before executing)",
        tasks: [
          {
            id: `${opts.taskId}-task-1`,
            title: opts.title,
            tier: "balanced",
            summary: `Implement scoped changes for ${opts.title}.`,
            targetFiles: ["REPLACE_WITH_TARGET_FILE"],
            readOnlyFiles: [],
            knowledgeRefs: knowledgeList,
            verificationCommand: "npm test",
          },
        ],
      },
    ],
    verificationSummary: "Run task verification commands and company-os map --incremental.",
  };

  if (!existsSync(handoffPath)) {
    writeFileSync(
      handoffPath,
      `${JSON.stringify(starterHandoff, null, 2)}\n`,
      "utf8",
    );
  }

  return {
    planDir,
    planPath,
    handoffPath,
    advisoryRequestPaths,
  };
}
