# Third-Party Notices & Adapted Playbook Provenance

Company OS (`@prabin120/company-os`, MIT) adapts domain playbooks under `templates/<suite>/<skill>/references/` strictly from permissive **MIT** and **Apache-2.0** open-source repositories.

**Summary of Modifications (Apache-2.0 §4(b) & MIT Attribution)**: Every adapted file below had its original YAML frontmatter stripped, IDE-specific `$ARGUMENTS` and `.claude/skills/` syntax replaced with cross-IDE conventions, and a prominent `Company OS Adapted Playbook` header prepended enforcing brownfield `.company-os/knowledge/INDEX.md` grounding, read-only planning / disjoint `handoff.json` scoping, max 1-round `<= 200`-word Boardroom consultation, and `.company-os/SAFETY_POLICY.md` hard guardrails.

## Excluded Reference Repositories (License Hygiene)
- [`deanpeters/Product-Manager-Skills`](https://github.com/deanpeters/Product-Manager-Skills) (`CC BY-NC-SA 4.0` — non-commercial / ShareAlike incompatible with MIT distribution)
- [`trailofbits/skills`](https://github.com/trailofbits/skills) (`CC-BY-SA-4.0` — ShareAlike incompatible with MIT distribution)
- [`borghei/Claude-Skills`](https://github.com/borghei/Claude-Skills) (no verified permissive license assertion in repository root)

## Included Permissive Upstream Repositories

### [obra/superpowers](https://github.com/obra/superpowers)
- **License**: MIT
- **Copyright**: Copyright (c) 2025 Jesse Vincent
- **Attribution**: Jesse Vincent (obra) — obra/superpowers
- **Pinned Commit**: `522986dabe61efd8bee711a6ffe30df679cf6195`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (4)**:
  - `skills/writing-plans/SKILL.md` -> `templates/core/wave-executor/references/superpowers-writing-plans.md`
  - `skills/subagent-driven-development/SKILL.md` -> `templates/core/wave-executor/references/superpowers-subagent-dev.md`
  - `skills/verification-before-completion/SKILL.md` -> `templates/core/wave-executor/references/superpowers-verification-gate.md`
  - `skills/systematic-debugging/SKILL.md` -> `templates/core/wave-executor/references/superpowers-systematic-debugging.md`

### [wshobson/agents](https://github.com/wshobson/agents)
- **License**: MIT
- **Copyright**: Copyright (c) 2024 Seth Hobson
- **Attribution**: Seth Hobson (wshobson) — wshobson/agents
- **Pinned Commit**: `36715e2bc3094d584612ec4cf91d290bfb526ac8`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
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

### [aj-geddes/claude-code-bmad-skills](https://github.com/aj-geddes/claude-code-bmad-skills)
- **License**: MIT
- **Copyright**: Copyright (c) 2025-2026 BMAD Method - Original methodology by BMAD Code Organization; Copyright (c) 2025-2026 Contributors - Claude Code plugin implementation
- **Attribution**: AJ Geddes / BMAD Method Contributors — aj-geddes/claude-code-bmad-skills
- **Pinned Commit**: `27dca0e28960f4bb2db474837a14122ae83ab160`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (2)**:
  - `bmad-planning-orchestrator/skills/bmad-architecture/SKILL.md` -> `templates/eng-architect/system-architect/references/bmad-architecture-workflow.md`
  - `bmad-planning-orchestrator/skills/bmad-prd/SKILL.md` -> `templates/product-design/product-strategist/references/bmad-prd-workflow.md`

### [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins)
- **License**: Apache-2.0
- **Copyright**: Copyright Anthropic (Apache-2.0)
- **Attribution**: Anthropic — anthropics/knowledge-work-plugins
- **Pinned Commit**: `ac1fedc80c3113d3e2dee55b7c5a17ff887d0c25`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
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

### [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- **License**: MIT
- **Copyright**: Copyright (c) 2024 Next Level Builder
- **Attribution**: NextLevelBuilder — nextlevelbuilder/ui-ux-pro-max-skill
- **Pinned Commit**: `dc798091282c826f85948d65968ac75492e62b9d`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (3)**:
  - `.claude/skills/design-system/SKILL.md` -> `templates/product-design/ui-ux-designer/references/uiux-design-system.md`
  - `.claude/skills/design-system/references/states-and-variants.md` -> `templates/product-design/ui-ux-designer/references/uiux-states-and-variants.md`
  - `.claude/skills/ui-styling/SKILL.md` -> `templates/product-design/ui-ux-designer/references/uiux-styling-guidelines.md`

### [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
- **License**: MIT
- **Copyright**: Copyright (c) 2025 Corey Haines
- **Attribution**: Corey Haines — coreyhaines31/marketingskills
- **Pinned Commit**: `64d38bd2457a813a7c8db1f2f7d0a0cd87bdecb1`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (8)**:
  - `skills/product-marketing/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-product-marketing.md`
  - `skills/launch/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-launch-strategy.md`
  - `skills/copywriting/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-copywriting.md`
  - `skills/pricing/SKILL.md` -> `templates/marketing-growth/cmo-growth/references/marketingskills-pricing-strategy.md`
  - `skills/seo-audit/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-seo-audit.md`
  - `skills/cro/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-cro.md`
  - `skills/signup/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-signup-cro.md`
  - `skills/schema/SKILL.md` -> `templates/marketing-growth/seo-cro-planner/references/marketingskills-schema-markup.md`

### [w95/awesome-claude-corporate-skills](https://github.com/w95/awesome-claude-corporate-skills)
- **License**: MIT
- **Copyright**: Copyright (c) 2026 Enrike
- **Attribution**: w95 & contributors — w95/awesome-claude-corporate-skills
- **Pinned Commit**: `78dbc7c719920610d5b1c60bd13d9bb52d711c7a`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (6)**:
  - `01-executive-leadership/strategic-planning/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-strategic-planning.md`
  - `01-executive-leadership/board-meeting-prep/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-board-meeting-prep.md`
  - `01-executive-leadership/competitive-analysis/SKILL.md` -> `templates/exec-csuite/ceo-strategist/references/corp-competitive-analysis.md`
  - `02-finance-accounting/financial-plan/SKILL.md` -> `templates/finance-cfo/cfo-finance/references/corp-financial-plan.md`
  - `03-human-resources/job-description-writer/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/corp-job-description.md`
  - `07-operations/sop-builder/SKILL.md` -> `templates/legal-hr-ops/hr-people-ops/references/corp-sop-builder.md`

### [EveryInc/charlie-cfo-skill](https://github.com/EveryInc/charlie-cfo-skill)
- **License**: MIT
- **Copyright**: Copyright (c) 2026 Every
- **Attribution**: Every, Inc. — EveryInc/charlie-cfo-skill
- **Pinned Commit**: `429f61bc0eb728cbc88db22cb1b1b1be6f21cafb`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (2)**:
  - `SKILL.md` -> `templates/finance-cfo/cfo-finance/references/charlie-cfo-playbook.md`
  - `references/metrics-benchmarks.md` -> `templates/finance-cfo/cfo-finance/references/charlie-metrics-benchmarks.md`

### [LeadMagic/gtm-skills](https://github.com/LeadMagic/gtm-skills)
- **License**: MIT
- **Copyright**: Copyright (c) 2026 LeadMagic LLC
- **Attribution**: LeadMagic — LeadMagic/gtm-skills
- **Pinned Commit**: `2b7ec0f9e7044f46e4c77b536f486303fd863e28`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (1)**:
  - `skills/abm/abm-strategy/SKILL.md` -> `templates/sales-gtm/sales-gtm-lead/references/leadmagic-abm-strategy.md`

### [gtmagents/gtm-agents](https://github.com/gtmagents/gtm-agents)
- **License**: Apache-2.0
- **Copyright**: Copyright GTM Agents (Apache-2.0)
- **Attribution**: GTM Agents — gtmagents/gtm-agents
- **Pinned Commit**: `78e0419f4440bcb43bc80127e174ecf5adef1753`
- **Modifications Made**: Stripped upstream frontmatter, sanitized non-portable `$ARGUMENTS`/`.claude/skills/` syntax, and prepended Company OS safety, brownfield-grounding, and bounded-boardroom override header.
- **Adapted Playbooks (2)**:
  - `plugins/b2b-saas/skills/land-adopt-expand-blueprint/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/gtm-land-adopt-expand.md`
  - `plugins/account-management/skills/expansion-playbook/SKILL.md` -> `templates/sales-gtm/revops-cs-lead/references/gtm-expansion-playbook.md`

---

## Full License Texts

### MIT License (Upstream Repositories)

```text
Permission is hereby granted, free of charge, to any person obtaining a copy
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
SOFTWARE.
```

### Apache License, Version 2.0

```text
                                 Apache License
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

   END OF TERMS AND CONDITIONS
```
