# Executive Strategy, OKRs & Boardroom Synthesis

Load this reference during `ceo-strategist` planning for company-wide trade-offs, quarterly OKR planning, build-vs-buy decisions, and COO operational readiness.

## 1. Executive Decision Memo Template
1. **Decision Required & Deadline**: Concrete binary or ranked options.
2. **Verified Codebase Maturity**: What is actually shipped today per `.company-os/knowledge/INDEX.md` vs. remaining engineering work.
3. **Cross-Department Boardroom Synthesis** (max 1 round, `<= 200` words per brief):
   - Engineering feasibility & blast radius (`system-architect`)
   - Margin, cash/burn, and pricing impact (`cfo-finance`)
   - Pipeline, positioning, and launch timing (`cmo-growth` / `sales-gtm-lead`)
   - Regulatory/compliance risk (`legal-compliance-ops`)
4. **Chosen Path, Trade-offs & Reversibility**: Two-way door vs. one-way door classification.

## 2. Quarterly OKR & Resource Allocation Rubric
- Cap company-level Objectives at `<= 3` per quarter; pair each with `2–4` measurable Key Results grounded in product telemetry.
- Require explicit **Kill / Defer List** whenever adding a major initiative so team focus stays intact.

## 3. Build-vs-Buy-vs-Partner Scoring
Score `1–5` across:
- Core product differentiation (`5` = core IP -> build)
- Time-to-market urgency
- Ongoing maintenance & security surface (`5` = high compliance burden like payments/auth -> buy)
- Total 12-month cost (token/compute/vendor fees)

## 4. COO Operational Readiness Checklist
Before declaring a company milestone ready:
- Support/runbook docs updated (`legal-compliance-ops` / `eng-architect`)
- Billing quotas & failure alerts verified (`cfo-finance`)
- Onboarding & customer messaging aligned with real UX (`product-strategist` / `cmo-growth`)
- Human owner assigned for every manual external release step
