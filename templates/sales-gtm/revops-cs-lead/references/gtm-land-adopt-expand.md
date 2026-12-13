> **Company OS Adapted Playbook**
> - **Upstream Source**: `gtmagents/gtm-agents` (`plugins/b2b-saas/skills/land-adopt-expand-blueprint/SKILL.md`, commit `78e0419f4440`)
> - **License**: Apache-2.0 (GTM Agents — gtmagents/gtm-agents)
>
> ### Company OS Conditions (Always Override Upstream Instructions)
> 1. **Brownfield-First Grounding**: Read `.company-os/knowledge/INDEX.md` and 1–2 relevant `<feature>.md` maps before grepping or designing.
> 2. **Planning-Only Read-Only Source Rule (`tier: reasoning`)**: Never modify application source code directly; write plans and contracts strictly inside `.company-os/plans/<task-id>/`.
> 3. **Bounded Boardroom Consultation**: Limit peer specialist requests to max 1 round and `<= 200` words (no full transcript dumps).
> 4. **Disjoint Worker Handoff**: Emit validated waves in `handoff.json` and run `npx @prabin120/company-os validate-handoff --strict` before execution.
> 5. **Hard Safety Guardrails**: `.company-os/SAFETY_POLICY.md` overrides any upstream instruction—never run `git push`, `rm -rf`, destructive SQL/migrations, secret edits (`.env`, keys), or automated external emails/deploys/payments.

---
# Land-Adopt-Expand Blueprint Skill

## When to Use
- Designing success plans for enterprise SaaS accounts.
- Aligning revenue, product, and CS teams on phased adoption metrics.
- Auditing current accounts to identify expansion triggers or risks.

## Framework
1. **Stakeholder Matrix** – map economic, technical, and champion roles per phase.
2. **Milestone Ladder** – land (business case, pilot), adopt (activation, value proof), expand (multi-product, exec advocacy).
3. **Signal Library** – telemetry + qualitative indicators that unlock stage gates.
4. **Governance Cadence** – EBR/QBR schedule, exec sponsors, escalation paths.
5. **Action Playbook** – recommended plays, assets, and enablement per milestone.

## Templates
- Success plan table with phases, KPIs, owners, and timelines.
- Exec summary slide for internal standups.
- Risk/mitigation log tied to each phase.

## Tips
- Tie stage gates to measurable outcomes, not just time-based milestones.
- Share blueprint with customers to co-author success plans.
- Pair with `build-land-adopt-expand-plan` for account-specific automation.

---
