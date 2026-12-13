#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const MAX_BODY_CHARS = 32_000;

const REPO_META = {
  "obra/superpowers": {
    license: "MIT",
    attribution: "Jesse Vincent (obra) — obra/superpowers",
  },
  "wshobson/agents": {
    license: "MIT",
    attribution: "Seth Hobson (wshobson) — wshobson/agents",
  },
  "aj-geddes/claude-code-bmad-skills": {
    license: "MIT",
    attribution: "AJ Geddes / BMAD Method Contributors — aj-geddes/claude-code-bmad-skills",
  },
  "anthropics/knowledge-work-plugins": {
    license: "Apache-2.0",
    attribution: "Anthropic — anthropics/knowledge-work-plugins",
  },
  "nextlevelbuilder/ui-ux-pro-max-skill": {
    license: "MIT",
    attribution: "NextLevelBuilder — nextlevelbuilder/ui-ux-pro-max-skill",
  },
  "coreyhaines31/marketingskills": {
    license: "MIT",
    attribution: "Corey Haines — coreyhaines31/marketingskills",
  },
  "w95/awesome-claude-corporate-skills": {
    license: "MIT",
    attribution: "w95 & contributors — w95/awesome-claude-corporate-skills",
  },
  "EveryInc/charlie-cfo-skill": {
    license: "MIT",
    attribution: "Every, Inc. — EveryInc/charlie-cfo-skill",
  },
  "LeadMagic/gtm-skills": {
    license: "MIT",
    attribution: "LeadMagic — LeadMagic/gtm-skills",
  },
  "gtmagents/gtm-agents": {
    license: "Apache-2.0",
    attribution: "GTM Agents — gtmagents/gtm-agents",
  },
};

const CURATED_SOURCES = [
  // core/wave-executor (5)
  {
    repo: "obra/superpowers",
    sourcePath: "skills/writing-plans/SKILL.md",
    suite: "core",
    skill: "wave-executor",
    destFile: "superpowers-writing-plans.md",
  },
  {
    repo: "obra/superpowers",
    sourcePath: "skills/subagent-driven-development/SKILL.md",
    suite: "core",
    skill: "wave-executor",
    destFile: "superpowers-subagent-dev.md",
  },
  {
    repo: "obra/superpowers",
    sourcePath: "skills/verification-before-completion/SKILL.md",
    suite: "core",
    skill: "wave-executor",
    destFile: "superpowers-verification-gate.md",
  },
  {
    repo: "obra/superpowers",
    sourcePath: "skills/systematic-debugging/SKILL.md",
    suite: "core",
    skill: "wave-executor",
    destFile: "superpowers-systematic-debugging.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/agent-teams/skills/parallel-feature-development/SKILL.md",
    suite: "core",
    skill: "wave-executor",
    destFile: "wshobson-parallel-feature-dev.md",
  },

  // eng-architect/system-architect (4)
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/backend-development/skills/architecture-patterns/SKILL.md",
    suite: "eng-architect",
    skill: "system-architect",
    destFile: "wshobson-architecture-patterns.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/backend-development/skills/api-design-principles/SKILL.md",
    suite: "eng-architect",
    skill: "system-architect",
    destFile: "wshobson-api-design-principles.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/documentation-generation/skills/architecture-decision-records/SKILL.md",
    suite: "eng-architect",
    skill: "system-architect",
    destFile: "wshobson-adr-guide.md",
  },
  {
    repo: "aj-geddes/claude-code-bmad-skills",
    sourcePath: "bmad-planning-orchestrator/skills/bmad-architecture/SKILL.md",
    suite: "eng-architect",
    skill: "system-architect",
    destFile: "bmad-architecture-workflow.md",
  },

  // eng-architect/security-reviewer (3)
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/security-scanning/skills/stride-analysis-patterns/SKILL.md",
    suite: "eng-architect",
    skill: "security-reviewer",
    destFile: "wshobson-stride-analysis.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/security-scanning/skills/security-requirement-extraction/SKILL.md",
    suite: "eng-architect",
    skill: "security-reviewer",
    destFile: "wshobson-security-requirements.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/security-scanning/skills/threat-mitigation-mapping/SKILL.md",
    suite: "eng-architect",
    skill: "security-reviewer",
    destFile: "wshobson-threat-mitigation.md",
  },

  // eng-architect/devops-lead (3)
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/cicd-automation/skills/deployment-pipeline-design/SKILL.md",
    suite: "eng-architect",
    skill: "devops-lead",
    destFile: "wshobson-deployment-pipelines.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/observability-monitoring/skills/slo-implementation/SKILL.md",
    suite: "eng-architect",
    skill: "devops-lead",
    destFile: "wshobson-slo-implementation.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/cloud-infrastructure/skills/cost-optimization/SKILL.md",
    suite: "eng-architect",
    skill: "devops-lead",
    destFile: "wshobson-cloud-cost-optimization.md",
  },

  // product-design/product-strategist (4)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "product-management/skills/write-spec/SKILL.md",
    suite: "product-design",
    skill: "product-strategist",
    destFile: "anthropic-write-spec.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "product-management/skills/roadmap-update/SKILL.md",
    suite: "product-design",
    skill: "product-strategist",
    destFile: "anthropic-roadmap-update.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "product-management/skills/synthesize-research/SKILL.md",
    suite: "product-design",
    skill: "product-strategist",
    destFile: "anthropic-synthesize-research.md",
  },
  {
    repo: "aj-geddes/claude-code-bmad-skills",
    sourcePath: "bmad-planning-orchestrator/skills/bmad-prd/SKILL.md",
    suite: "product-design",
    skill: "product-strategist",
    destFile: "bmad-prd-workflow.md",
  },

  // product-design/ui-ux-designer (4)
  {
    repo: "nextlevelbuilder/ui-ux-pro-max-skill",
    sourcePath: ".claude/skills/design-system/SKILL.md",
    suite: "product-design",
    skill: "ui-ux-designer",
    destFile: "uiux-design-system.md",
  },
  {
    repo: "nextlevelbuilder/ui-ux-pro-max-skill",
    sourcePath: ".claude/skills/design-system/references/states-and-variants.md",
    suite: "product-design",
    skill: "ui-ux-designer",
    destFile: "uiux-states-and-variants.md",
  },
  {
    repo: "nextlevelbuilder/ui-ux-pro-max-skill",
    sourcePath: ".claude/skills/ui-styling/SKILL.md",
    suite: "product-design",
    skill: "ui-ux-designer",
    destFile: "uiux-styling-guidelines.md",
  },
  {
    repo: "wshobson/agents",
    sourcePath: "plugins/accessibility-compliance/skills/wcag-audit-patterns/SKILL.md",
    suite: "product-design",
    skill: "ui-ux-designer",
    destFile: "wshobson-wcag-audit.md",
  },

  // marketing-growth/cmo-growth (4)
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/product-marketing/SKILL.md",
    suite: "marketing-growth",
    skill: "cmo-growth",
    destFile: "marketingskills-product-marketing.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/launch/SKILL.md",
    suite: "marketing-growth",
    skill: "cmo-growth",
    destFile: "marketingskills-launch-strategy.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/copywriting/SKILL.md",
    suite: "marketing-growth",
    skill: "cmo-growth",
    destFile: "marketingskills-copywriting.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/pricing/SKILL.md",
    suite: "marketing-growth",
    skill: "cmo-growth",
    destFile: "marketingskills-pricing-strategy.md",
  },

  // marketing-growth/seo-cro-planner (4)
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/seo-audit/SKILL.md",
    suite: "marketing-growth",
    skill: "seo-cro-planner",
    destFile: "marketingskills-seo-audit.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/cro/SKILL.md",
    suite: "marketing-growth",
    skill: "seo-cro-planner",
    destFile: "marketingskills-cro.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/signup/SKILL.md",
    suite: "marketing-growth",
    skill: "seo-cro-planner",
    destFile: "marketingskills-signup-cro.md",
  },
  {
    repo: "coreyhaines31/marketingskills",
    sourcePath: "skills/schema/SKILL.md",
    suite: "marketing-growth",
    skill: "seo-cro-planner",
    destFile: "marketingskills-schema-markup.md",
  },

  // exec-csuite/ceo-strategist (3)
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "01-executive-leadership/strategic-planning/SKILL.md",
    suite: "exec-csuite",
    skill: "ceo-strategist",
    destFile: "corp-strategic-planning.md",
  },
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "01-executive-leadership/board-meeting-prep/SKILL.md",
    suite: "exec-csuite",
    skill: "ceo-strategist",
    destFile: "corp-board-meeting-prep.md",
  },
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "01-executive-leadership/competitive-analysis/SKILL.md",
    suite: "exec-csuite",
    skill: "ceo-strategist",
    destFile: "corp-competitive-analysis.md",
  },

  // exec-csuite/coo-operations (4)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "operations/skills/process-optimization/SKILL.md",
    suite: "exec-csuite",
    skill: "coo-operations",
    destFile: "anthropic-process-optimization.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "operations/skills/capacity-plan/SKILL.md",
    suite: "exec-csuite",
    skill: "coo-operations",
    destFile: "anthropic-capacity-plan.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "operations/skills/runbook/SKILL.md",
    suite: "exec-csuite",
    skill: "coo-operations",
    destFile: "anthropic-runbook.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "operations/skills/risk-assessment/SKILL.md",
    suite: "exec-csuite",
    skill: "coo-operations",
    destFile: "anthropic-risk-assessment.md",
  },

  // finance-cfo/cfo-finance (5)
  {
    repo: "EveryInc/charlie-cfo-skill",
    sourcePath: "SKILL.md",
    suite: "finance-cfo",
    skill: "cfo-finance",
    destFile: "charlie-cfo-playbook.md",
  },
  {
    repo: "EveryInc/charlie-cfo-skill",
    sourcePath: "references/metrics-benchmarks.md",
    suite: "finance-cfo",
    skill: "cfo-finance",
    destFile: "charlie-metrics-benchmarks.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "finance/skills/variance-analysis/SKILL.md",
    suite: "finance-cfo",
    skill: "cfo-finance",
    destFile: "anthropic-variance-analysis.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "finance/skills/financial-statements/SKILL.md",
    suite: "finance-cfo",
    skill: "cfo-finance",
    destFile: "anthropic-financial-statements.md",
  },
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "02-finance-accounting/financial-plan/SKILL.md",
    suite: "finance-cfo",
    skill: "cfo-finance",
    destFile: "corp-financial-plan.md",
  },

  // sales-gtm/sales-gtm-lead (4)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "sales/skills/account-research/SKILL.md",
    suite: "sales-gtm",
    skill: "sales-gtm-lead",
    destFile: "anthropic-account-research.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "sales/skills/draft-outreach/SKILL.md",
    suite: "sales-gtm",
    skill: "sales-gtm-lead",
    destFile: "anthropic-draft-outreach.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "sales/skills/handle-objection/SKILL.md",
    suite: "sales-gtm",
    skill: "sales-gtm-lead",
    destFile: "anthropic-handle-objection.md",
  },
  {
    repo: "LeadMagic/gtm-skills",
    sourcePath: "skills/abm/abm-strategy/SKILL.md",
    suite: "sales-gtm",
    skill: "sales-gtm-lead",
    destFile: "leadmagic-abm-strategy.md",
  },

  // sales-gtm/revops-cs-lead (4)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "sales/skills/pipeline-review/SKILL.md",
    suite: "sales-gtm",
    skill: "revops-cs-lead",
    destFile: "anthropic-pipeline-review.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "sales/skills/customer-health/SKILL.md",
    suite: "sales-gtm",
    skill: "revops-cs-lead",
    destFile: "anthropic-customer-health.md",
  },
  {
    repo: "gtmagents/gtm-agents",
    sourcePath: "plugins/b2b-saas/skills/land-adopt-expand-blueprint/SKILL.md",
    suite: "sales-gtm",
    skill: "revops-cs-lead",
    destFile: "gtm-land-adopt-expand.md",
  },
  {
    repo: "gtmagents/gtm-agents",
    sourcePath: "plugins/account-management/skills/expansion-playbook/SKILL.md",
    suite: "sales-gtm",
    skill: "revops-cs-lead",
    destFile: "gtm-expansion-playbook.md",
  },

  // legal-hr-ops/legal-compliance-ops (4)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "legal/skills/review-contract/SKILL.md",
    suite: "legal-hr-ops",
    skill: "legal-compliance-ops",
    destFile: "anthropic-review-contract.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "legal/skills/triage-nda/SKILL.md",
    suite: "legal-hr-ops",
    skill: "legal-compliance-ops",
    destFile: "anthropic-triage-nda.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "legal/skills/compliance-check/SKILL.md",
    suite: "legal-hr-ops",
    skill: "legal-compliance-ops",
    destFile: "anthropic-compliance-check.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "legal/skills/legal-risk-assessment/SKILL.md",
    suite: "legal-hr-ops",
    skill: "legal-compliance-ops",
    destFile: "anthropic-legal-risk-assessment.md",
  },

  // legal-hr-ops/hr-people-ops (6)
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "human-resources/skills/onboarding/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "anthropic-hr-onboarding.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "human-resources/skills/interview-prep/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "anthropic-interview-prep.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "human-resources/skills/comp-analysis/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "anthropic-comp-analysis.md",
  },
  {
    repo: "anthropics/knowledge-work-plugins",
    sourcePath: "human-resources/skills/org-planning/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "anthropic-org-planning.md",
  },
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "03-human-resources/job-description-writer/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "corp-job-description.md",
  },
  {
    repo: "w95/awesome-claude-corporate-skills",
    sourcePath: "07-operations/sop-builder/SKILL.md",
    suite: "legal-hr-ops",
    skill: "hr-people-ops",
    destFile: "corp-sop-builder.md",
  },
];

function ghApi(endpoint, jqExpr) {
  const args = ["api", endpoint];
  if (jqExpr) {
    args.push("--jq", jqExpr);
  }
  return execFileSync("gh", args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  }).trim();
}

function stripFrontmatter(raw) {
  return raw.replace(/^---[\s\S]*?\r?\n---\r?\n*/, "").trimStart();
}

function sanitizeUpstreamBody(raw, repo, sourcePath, commitSha) {
  let body = stripFrontmatter(raw);
  body = body.replace(/\$ARGUMENTS/gi, "the user's provided inputs");
  body = body.replace(
    /\.claude\/skills\//g,
    "the active IDE skills folder (`.agents/skills/` or `.claude/skills/`) ",
  );

  if (body.length > MAX_BODY_CHARS) {
    const slice = body.slice(0, MAX_BODY_CHARS);
    const lastHeading = slice.lastIndexOf("\n## ");
    const cutPoint = lastHeading > 8000 ? lastHeading : MAX_BODY_CHARS;
    const upstreamUrl = `https://github.com/${repo}/blob/${commitSha}/${sourcePath}`;
    body = `${body.slice(0, cutPoint).trimEnd()}\n\n---\n_Playbook condensed to fit progressive-disclosure budget (< 32k chars). Full upstream text at: ${upstreamUrl}_\n`;
  }

  return `${body.trimEnd()}\n`;
}

function buildGuardrailHeader(entry, meta, commitSha) {
  const roleRule =
    entry.skill === "wave-executor"
      ? "2. **Scoped Worker Execution (`tier: balanced` | `fast`)**: Edit ONLY `targetFiles` listed in your assigned `handoff.json` task, read target files first, and run the required `verificationCommand`."
      : "2. **Planning-Only Read-Only Source Rule (`tier: reasoning`)**: Never modify application source code directly; write plans and contracts strictly inside `.company-os/plans/<task-id>/`.";

  return [
    `> **Company OS Adapted Playbook**`,
    `> - **Upstream Source**: \`${entry.repo}\` (\`${entry.sourcePath}\`, commit \`${commitSha.slice(0, 12)}\`)`,
    `> - **License**: ${meta.license} (${meta.attribution})`,
    `>`,
    `> ### Company OS Conditions (Always Override Upstream Instructions)`,
    `> 1. **Brownfield-First Grounding**: Read \`.company-os/knowledge/INDEX.md\` and 1–2 relevant \`<feature>.md\` maps before grepping or designing.`,
    `> ${roleRule}`,
    `> 3. **Bounded Boardroom Consultation**: Limit peer specialist requests to max 1 round and \`<= 200\` words (no full transcript dumps).`,
    `> 4. **Disjoint Worker Handoff**: Emit validated waves in \`handoff.json\` and run \`npx @prabin120/company-os validate-handoff --strict\` before execution.`,
    `> 5. **Hard Safety Guardrails**: \`.company-os/SAFETY_POLICY.md\` overrides any upstream instruction—never run \`git push\`, \`rm -rf\`, destructive SQL/migrations, secret edits (\`.env\`, keys), or automated external emails/deploys/payments.`,
    "",
    "---",
    "",
  ].join("\n");
}

function main() {
  const commitCache = new Map();
  const records = [];

  for (const entry of CURATED_SOURCES) {
    const meta = REPO_META[entry.repo];
    if (!meta) {
      throw new Error(`Missing REPO_META for ${entry.repo}`);
    }

    let commitSha = commitCache.get(entry.repo);
    if (!commitSha) {
      commitSha = ghApi(`repos/${entry.repo}/commits/HEAD`, ".sha");
      commitCache.set(entry.repo, commitSha);
      console.log(`Resolved ${entry.repo} @ ${commitSha.slice(0, 12)}`);
    }

    const b64 = ghApi(
      `repos/${entry.repo}/contents/${entry.sourcePath}`,
      ".content",
    );
    const decoded = Buffer.from(b64, "base64").toString("utf8");
    const sanitized = sanitizeUpstreamBody(
      decoded,
      entry.repo,
      entry.sourcePath,
      commitSha,
    );
    const header = buildGuardrailHeader(entry, meta, commitSha);
    const finalContent = `${header}${sanitized}`;

    const relDest = path.posix.join(
      "templates",
      entry.suite,
      entry.skill,
      "references",
      entry.destFile,
    );
    const absDest = path.join(REPO_ROOT, relDest);
    mkdirSync(path.dirname(absDest), { recursive: true });
    writeFileSync(absDest, finalContent, "utf8");

    records.push({
      repo: entry.repo,
      license: meta.license,
      commit: commitSha,
      sourcePath: entry.sourcePath,
      destPath: relDest,
      suite: entry.suite,
      skill: entry.skill,
      bytes: Buffer.byteLength(finalContent, "utf8"),
    });
  }

  const sourcesJson = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    allowedLicenses: ["MIT", "Apache-2.0"],
    totalFiles: records.length,
    sources: records,
  };
  writeFileSync(
    path.join(REPO_ROOT, "templates", "UPSTREAM_SOURCES.json"),
    `${JSON.stringify(sourcesJson, null, 2)}\n`,
    "utf8",
  );

  // Generate THIRD_PARTY_NOTICES.md
  const byRepo = new Map();
  for (const rec of records) {
    const list = byRepo.get(rec.repo) ?? [];
    list.push(rec);
    byRepo.set(rec.repo, list);
  }

  const noticesLines = [
    "# Third-Party Notices & Adapted Playbook Provenance",
    "",
    "Company OS (`@prabin120/company-os`, MIT) adapts domain playbooks under `templates/<suite>/<skill>/references/` strictly from permissive **MIT** and **Apache-2.0** open-source repositories. Every vendored file has had non-portable IDE variables (`$ARGUMENTS`) removed and Company OS safety, brownfield-grounding, read-only planner, and bounded-boardroom override headers prepended.",
    "",
    "## Excluded Reference Repositories (License Hygiene)",
    "- `deanpeters/Product-Manager-Skills` (`CC BY-NC-SA 4.0` — non-commercial / ShareAlike incompatible with MIT distribution)",
    "- `trailofbits/skills` (`CC-BY-SA-4.0` — ShareAlike incompatible with MIT distribution)",
    "- `borghei/Claude-Skills` (no verified permissive license assertion in repository root)",
    "",
    "## Included Permissive Upstream Repositories",
    "",
  ];

  for (const [repo, list] of byRepo.entries()) {
    const meta = REPO_META[repo];
    const commitSha = commitCache.get(repo);
    noticesLines.push(
      `### ${repo}`,
      `- **License**: ${meta.license}`,
      `- **Attribution**: ${meta.attribution}`,
      `- **Pinned Commit**: \`${commitSha}\``,
      `- **Adapted Playbooks (${list.length})**:`,
      ...list.map((item) => `  - \`${item.sourcePath}\` -> \`${item.destPath}\``),
      "",
    );
  }

  writeFileSync(
    path.join(REPO_ROOT, "THIRD_PARTY_NOTICES.md"),
    noticesLines.join("\n"),
    "utf8",
  );

  console.log(
    `\nSuccessfully vendored and adapted ${records.length} upstream playbooks across ${byRepo.size} repositories.`,
  );
}

main();
