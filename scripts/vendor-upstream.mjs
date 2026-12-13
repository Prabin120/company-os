#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
    copyright: "Copyright (c) 2025 Jesse Vincent",
    attribution: "Jesse Vincent (obra) — obra/superpowers",
  },
  "wshobson/agents": {
    license: "MIT",
    copyright: "Copyright (c) 2024 Seth Hobson",
    attribution: "Seth Hobson (wshobson) — wshobson/agents",
  },
  "aj-geddes/claude-code-bmad-skills": {
    license: "MIT",
    copyright:
      "Copyright (c) 2025-2026 BMAD Method - Original methodology by BMAD Code Organization; Copyright (c) 2025-2026 Contributors - Claude Code plugin implementation",
    attribution:
      "AJ Geddes / BMAD Method Contributors — aj-geddes/claude-code-bmad-skills",
  },
  "anthropics/knowledge-work-plugins": {
    license: "Apache-2.0",
    copyright: "Copyright Anthropic (Apache-2.0)",
    attribution: "Anthropic — anthropics/knowledge-work-plugins",
  },
  "nextlevelbuilder/ui-ux-pro-max-skill": {
    license: "MIT",
    copyright: "Copyright (c) 2024 Next Level Builder",
    attribution: "NextLevelBuilder — nextlevelbuilder/ui-ux-pro-max-skill",
  },
  "coreyhaines31/marketingskills": {
    license: "MIT",
    copyright: "Copyright (c) 2025 Corey Haines",
    attribution: "Corey Haines — coreyhaines31/marketingskills",
  },
  "w95/awesome-claude-corporate-skills": {
    license: "MIT",
    copyright: "Copyright (c) 2026 Enrike",
    attribution: "w95 & contributors — w95/awesome-claude-corporate-skills",
  },
  "EveryInc/charlie-cfo-skill": {
    license: "MIT",
    copyright: "Copyright (c) 2026 Every",
    attribution: "Every, Inc. — EveryInc/charlie-cfo-skill",
  },
  "LeadMagic/gtm-skills": {
    license: "MIT",
    copyright: "Copyright (c) 2026 LeadMagic LLC",
    attribution: "LeadMagic — LeadMagic/gtm-skills",
  },
  "gtmagents/gtm-agents": {
    license: "Apache-2.0",
    copyright: "Copyright GTM Agents (Apache-2.0)",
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

const MIT_LICENSE_TEXT = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const APACHE_2_LICENSE_TEXT = `                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or
      Object form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS`;

function buildThirdPartyNotices(records) {
  const byRepo = new Map();
  for (const rec of records) {
    const list = byRepo.get(rec.repo) ?? [];
    list.push(rec);
    byRepo.set(rec.repo, list);
  }

  const noticesLines = [
    "# Third-Party Notices & Adapted Playbook Provenance",
    "",
    "Company OS (`@prabin120/company-os`, MIT) adapts domain playbooks under `templates/<suite>/<skill>/references/` strictly from permissive **MIT** and **Apache-2.0** open-source repositories.",
    "",
    "**Summary of Modifications (Apache-2.0 §4(b) & MIT Attribution)**: Every adapted file below had its original YAML frontmatter stripped, IDE-specific `$ARGUMENTS` and `.claude/skills/` syntax replaced with cross-IDE conventions, and a prominent `Company OS Adapted Playbook` header prepended enforcing brownfield `.company-os/knowledge/INDEX.md` grounding, read-only planning / disjoint `handoff.json` scoping, max 1-round `<= 200`-word Boardroom consultation, and `.company-os/SAFETY_POLICY.md` hard guardrails.",
    "",
    "## Excluded Reference Repositories (License Hygiene)",
    "- [`deanpeters/Product-Manager-Skills`](https://github.com/deanpeters/Product-Manager-Skills) (`CC BY-NC-SA 4.0` — non-commercial / ShareAlike incompatible with MIT distribution)",
    "- [`trailofbits/skills`](https://github.com/trailofbits/skills) (`CC-BY-SA-4.0` — ShareAlike incompatible with MIT distribution)",
    "- [`borghei/Claude-Skills`](https://github.com/borghei/Claude-Skills) (no verified permissive license assertion in repository root)",
    "",
    "## Included Permissive Upstream Repositories",
    "",
  ];

  for (const [repo, list] of byRepo.entries()) {
    const meta = REPO_META[repo];
    const commitSha = list[0]?.commit ?? "unknown";
    noticesLines.push(
      `### [${repo}](https://github.com/${repo})`,
      `- **License**: ${meta.license}`,
      `- **Copyright**: ${meta.copyright}`,
      `- **Attribution**: ${meta.attribution}`,
      `- **Pinned Commit**: \`${commitSha}\``,
      "- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.",
      `- **Adapted Playbooks (${list.length})**:`,
      ...list.map((item) => `  - \`${item.sourcePath}\` -> \`${item.destPath}\``),
      "",
    );
  }

  noticesLines.push(
    "---",
    "",
    "## Full License Texts",
    "",
    "### MIT License (Upstream Repositories)",
    "",
    "```text",
    MIT_LICENSE_TEXT,
    "```",
    "",
    "### Apache License, Version 2.0",
    "",
    "```text",
    APACHE_2_LICENSE_TEXT,
    "```",
    "",
  );

  return { markdown: noticesLines.join("\n"), repoCount: byRepo.size };
}

function main() {
  if (process.argv.includes("--notices-only")) {
    const sourcesPath = path.join(REPO_ROOT, "templates", "UPSTREAM_SOURCES.json");
    const parsed = JSON.parse(readFileSync(sourcesPath, "utf8"));
    const records = Array.isArray(parsed.sources) ? parsed.sources : [];
    const { markdown, repoCount } = buildThirdPartyNotices(records);
    writeFileSync(path.join(REPO_ROOT, "THIRD_PARTY_NOTICES.md"), markdown, "utf8");
    console.log(
      `Regenerated THIRD_PARTY_NOTICES.md for ${records.length} playbooks across ${repoCount} repositories.`,
    );
    return;
  }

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

  const { markdown, repoCount } = buildThirdPartyNotices(records);
  writeFileSync(path.join(REPO_ROOT, "THIRD_PARTY_NOTICES.md"), markdown, "utf8");

  console.log(
    `\nSuccessfully vendored and adapted ${records.length} upstream playbooks across ${repoCount} repositories.`,
  );
}

main();
