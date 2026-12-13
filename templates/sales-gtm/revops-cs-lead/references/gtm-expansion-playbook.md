> **Company OS Adapted Playbook**
> - **Upstream Source**: `gtmagents/gtm-agents` (`plugins/account-management/skills/expansion-playbook/SKILL.md`, commit `78e0419f4440`)
> - **License**: Apache-2.0 (GTM Agents — gtmagents/gtm-agents)
>
> ### Company OS Conditions (Always Override Upstream Instructions)
> 1. **Brownfield-First Grounding**: Read `.company-os/knowledge/INDEX.md` and 1–2 relevant `<feature>.md` maps before grepping or designing.
> 2. **Planning-Only Read-Only Source Rule (`tier: reasoning`)**: Never modify application source code directly; write plans and contracts strictly inside `.company-os/plans/<task-id>/`.
> 3. **Bounded Boardroom Consultation**: Limit peer specialist requests to max 1 round and `<= 200` words (no full transcript dumps).
> 4. **Disjoint Worker Handoff**: Emit validated waves in `handoff.json` and run `npx @prabin120/company-os validate-handoff --strict` before execution.
> 5. **Hard Safety Guardrails**: `.company-os/SAFETY_POLICY.md` overrides any upstream instruction—never run `git push`, `rm -rf`, destructive SQL/migrations, secret edits (`.env`, keys), or automated external emails/deploys/payments.

---
# Expansion Playbook Library Skill

## When to Use
- Preparing QBRs/EBRs where growth plays should be highlighted.
- Running account reviews to recommend upsell/cross-sell motions.
- Equipping AEs/CSMs with talk tracks and proof aligned to success milestones.

## Framework
1. **Trigger Mapping** – link product usage, milestone completion, or executive asks to specific plays.
2. **Value Narrative** – outline business impact, ROI proof, and reference customers per play.
3. **Commercial Guardrails** – specify packaging, pricing, approvals, and compensation cues.
4. **Enablement Kit** – include decks, ROI calculators, success stories, and objection handling.
5. **Measurement** – track attach rate, win rate, and cycle time for each play.

## Templates
- Play card (trigger, narrative, assets, owners, KPIs).
- Executive talking points for expansion proposals.
- Post-play follow-up checklist with success metrics.

## Tips
- Keep plays prioritized (top 3 per segment) to avoid overwhelm.
- Pair with `account-health-framework` to time plays when risk is low.
- Capture learnings after each motion to refine triggers + messaging.

---
