# Third-Party Notices & Adapted Playbook Provenance

Company OS (`@prabin120/company-os`, MIT) adapts domain playbooks under `templates/<suite>/<skill>/references/` strictly from permissive **MIT** and **Apache-2.0** open-source repositories. Every vendored file has had non-portable IDE variables (`$ARGUMENTS`) removed and Company OS safety, brownfield-grounding, read-only planner, and bounded-boardroom override headers prepended.

## Excluded Reference Repositories (License Hygiene)
- `deanpeters/Product-Manager-Skills` (`CC BY-NC-SA 4.0` — non-commercial / ShareAlike incompatible with MIT distribution)
- `trailofbits/skills` (`CC-BY-SA-4.0` — ShareAlike incompatible with MIT distribution)
- `borghei/Claude-Skills` (no verified permissive license assertion in repository root)

## Included Permissive Upstream Repositories

### obra/superpowers
- **License**: MIT
- **Attribution**: Jesse Vincent (obra) — obra/superpowers
- **Pinned Commit**: `522986dabe61efd8bee711a6ffe30df679cf6195`
- **Adapted Playbooks (4)**:
  - `skills/writing-plans/SKILL.md` -> `templates/core/wave-executor/references/superpowers-writing-plans.md`
  - `skills/subagent-driven-development/SKILL.md` -> `templates/core/wave-executor/references/superpowers-subagent-dev.md`
  - `skills/verification-before-completion/SKILL.md` -> `templates/core/wave-executor/references/superpowers-verification-gate.md`
  - `skills/systematic-debugging/SKILL.md` -> `templates/core/wave-executor/references/superpowers-systematic-debugging.md`

### wshobson/agents
- **License**: MIT
- **Attribution**: Seth Hobson (wshobson) — wshobson/agents
- **Pinned Commit**: `36715e2bc3094d584612ec4cf91d290bfb526ac8`
- **Adapted Playbooks (11)**:
  - `plugins/agent-teams/skills/parallel-feature-development/SKILL.md` -> `templates/core/wave-executor/references/wshobson-parallel-feature-dev.md`
  - `plugins/backend-development/skills/architecture-patterns/SKILL.md` -> `templates/eng-architect/system-architect/references/wshobson-architecture-patterns.md`
  - `plugins/backend-development/skills/api-design-principles/SKILL.md` -> `templates/eng-architect/system-architect/references/wshobson-api-design-principles.md`
  - `plugins/documentation-generation/skills/architecture-decision-records/SKILL.md` -> `templates/eng-architect/system-architect/references/wshobson-adr-guide.md`
  - `plugins/security-scanning/skills/stride-analysis-patterns/SKILL.md` -> `templates/eng-architect/security-reviewer/references/wshobson-stride-analysis.md`
  - `plugins/security-scanning/skills/security-requirement-extraction/SKILL.md` -> `templates/eng-architect/security-reviewer/references/wshobson-security-requirements.md`
  - `plugins/security-scanning/skills/threat-mitigation-mapping/SKILL.md` -> `templates/eng-architect/security-reviewer/references/wshobson-threat-mitigation.md`
  - `plugins/cicd-automation/skills/deployment-pipeline-design/SKILL.md` -> `templates/eng-architect/devops-lead/references/wshobson-deployment-pipelines.md`
  - `plugins/observability-monitoring/skills/slo-implementation/SKILL.md` -> `templates/eng-architect/devops-lead/references/wshobson-slo-implementation.md`
  - `plugins/cloud-infrastructure/skills/cost-optimization/SKILL.md` -> `templates/eng-architect/devops-lead/references/wshobson-cloud-cost-optimization.md`
  - `plugins/accessibility-compliance/skills/wcag-audit-patterns/SKILL.md` -> `templates/product-design/ui-ux-designer/references/wshobson-wcag-audit.md`

### aj-geddes/claude-code-bmad-skills
- **License**: MIT
- **Attribution**: AJ Geddes / BMAD Method Contributors — aj-geddes/claude-code-bmad-skills
- **Pinned Commit**: `27dca0e28960f4bb2db474837a14122ae83ab160`
- **Adapted Playbooks (2)**:
  - `bmad-planning-orchestrator/skills/bmad-architecture/SKILL.md` -> `templates/eng-architect/system-architect/references/bmad-architecture-workflow.md`
  - `bmad-planning-orchestrator/skills/bmad-prd/SKILL.md` -> `templates/product-design/product-strategist/references/bmad-prd-workflow.md`

### anthropics/knowledge-work-plugins
- **License**: Apache-2.0
- **Attribution**: Anthropic — anthropics/knowledge-work-plugins
- **Pinned Commit**: `ac1fedc80c3113d3e2dee55b7c5a17ff887d0c25`
- **Adapted Playbooks (22)**:
  - `product-management/skills/write-spec/SKILL.md` -> `templates/product-design/product-strategist/references/anthropic-write-spec.md`
  - `product-management/skills/roadmap-update/SKILL.md` -> `templates/product-design/product-strategist/references/anthropic-roadmap-update.md`
  - `product-management/skills/synthesize-research/SKILL.md` -> `templates/product-design/product-strategist/references/anthropic-synthesize-research.md`
  - `operations/skills/process-optimization/SKILL.md` -> `templates/exec-csuite/coo-operations/references/anthropic-process-optimization.md`
  - `operations/skills/capacity-plan/SKILL.md` -> `templates/exec-csuite/coo-operations/references/anthropic-capacity-plan.md`
  - `operations/skills/runbook/SKILL.md` -> `templates/exec-csuite/coo-operations/references/anthropic-runbook.md`
  - `operations/skills/risk-assessment/SKILL.md` -> `templates/exec-csuite/coo-operations/references/anthropic-risk-assessment.md`
  - `finance/skills/variance-analysis/SKILL.md` -> `templates/finance-cfo/cfo-finance/references/anthropic-variance-analysis.md`
  - `finance/skills/financial-statements/SKILL.md` -> `templates/finance-cfo/cfo-finance/references/anthropic-financial-statements.md`
  - `sales/skills/account-research/SKILL.md` -> `templates/sales-gtm/sales-gtm-lead/references/anthropic-account-research.md`
  - `sales/skills/draft-outreach/SKILL.md` -> `templates/sales-gtm/sales-gtm-lead/references/anthropic-draft-outreach.md`
  - `sales/skills/handle-objection/SKILL.md` -> `templates/sales-gtm/sales-gtm-lead/references/anthropic-handle-objection.md`
  - `sales/skills/pipeline-review/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/anthropic-pipeline-review.md`
  - `sales/skills/customer-health/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/anthropic-customer-health.md`
  - `legal/skills/review-contract/SKILL.md` -> `templates/legal-hr-ops/legal-compliance-ops/references/anthropic-review-contract.md`
  - `legal/skills/triage-nda/SKILL.md` -> `templates/legal-hr-ops/legal-compliance-ops/references/anthropic-triage-nda.md`
  - `legal/skills/compliance-check/SKILL.md` -> `templates/legal-hr-ops/legal-compliance-ops/references/anthropic-compliance-check.md`
  - `legal/skills/legal-risk-assessment/SKILL.md` -> `templates/legal-hr-ops/legal-compliance-ops/references/anthropic-legal-risk-assessment.md`
  - `human-resources/skills/onboarding/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/anthropic-hr-onboarding.md`
  - `human-resources/skills/interview-prep/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/anthropic-interview-prep.md`
  - `human-resources/skills/comp-analysis/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/anthropic-comp-analysis.md`
  - `human-resources/skills/org-planning/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/anthropic-org-planning.md`

### nextlevelbuilder/ui-ux-pro-max-skill
- **License**: MIT
- **Attribution**: NextLevelBuilder — nextlevelbuilder/ui-ux-pro-max-skill
- **Pinned Commit**: `dc798091282c826f85948d65968ac75492e62b9d`
- **Adapted Playbooks (3)**:
  - `.claude/skills/design-system/SKILL.md` -> `templates/product-design/ui-ux-designer/references/uiux-design-system.md`
  - `.claude/skills/design-system/references/states-and-variants.md` -> `templates/product-design/ui-ux-designer/references/uiux-states-and-variants.md`
  - `.claude/skills/ui-styling/SKILL.md` -> `templates/product-design/ui-ux-designer/references/uiux-styling-guidelines.md`

### coreyhaines31/marketingskills
- **License**: MIT
- **Attribution**: Corey Haines — coreyhaines31/marketingskills
- **Pinned Commit**: `64d38bd2457a813a7c8db1f2f7d0a0cd87bdecb1`
- **Adapted Playbooks (8)**:
  - `skills/product-marketing/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-product-marketing.md`
  - `skills/launch/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-launch-strategy.md`
  - `skills/copywriting/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-copywriting.md`
  - `skills/pricing/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-pricing-strategy.md`
  - `skills/seo-audit/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-seo-audit.md`
  - `skills/cro/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-cro.md`
  - `skills/signup/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-signup-cro.md`
  - `skills/schema/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-schema-markup.md`

### w95/awesome-claude-corporate-skills
- **License**: MIT
- **Attribution**: w95 & contributors — w95/awesome-claude-corporate-skills
- **Pinned Commit**: `78dbc7c719920610d5b1c60bd13d9bb52d711c7a`
- **Adapted Playbooks (6)**:
  - `01-executive-leadership/strategic-planning/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-strategic-planning.md`
  - `01-executive-leadership/board-meeting-prep/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-board-meeting-prep.md`
  - `01-executive-leadership/competitive-analysis/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-competitive-analysis.md`
  - `02-finance-accounting/financial-plan/SKILL.md` -> `templates/finance-cfo/cfo-finance/references/corp-financial-plan.md`
  - `03-human-resources/job-description-writer/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/corp-job-description.md`
  - `07-operations/sop-builder/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/corp-sop-builder.md`

### EveryInc/charlie-cfo-skill
- **License**: MIT
- **Attribution**: Every, Inc. — EveryInc/charlie-cfo-skill
- **Pinned Commit**: `429f61bc0eb728cbc88db22cb1b1b1be6f21cafb`
- **Adapted Playbooks (2)**:
  - `SKILL.md` -> `templates/finance-cfo/cfo-finance/references/charlie-cfo-playbook.md`
  - `references/metrics-benchmarks.md` -> `templates/finance-cfo/cfo-finance/references/charlie-metrics-benchmarks.md`

### LeadMagic/gtm-skills
- **License**: MIT
- **Attribution**: LeadMagic — LeadMagic/gtm-skills
- **Pinned Commit**: `2b7ec0f9e7044f46e4c77b536f486303fd863e28`
- **Adapted Playbooks (1)**:
  - `skills/abm/abm-strategy/SKILL.md` -> `templates/sales-gtm/sales-gtm-lead/references/leadmagic-abm-strategy.md`

### gtmagents/gtm-agents
- **License**: Apache-2.0
- **Attribution**: GTM Agents — gtmagents/gtm-agents
- **Pinned Commit**: `78e0419f4440bcb43bc80127e174ecf5adef1753`
- **Adapted Playbooks (2)**:
  - `plugins/b2b-saas/skills/land-adopt-expand-blueprint/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/gtm-land-adopt-expand.md`
  - `plugins/account-management/skills/expansion-playbook/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/gtm-expansion-playbook.md`
