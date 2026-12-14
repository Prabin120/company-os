# Company OS End-to-End Example (`saas-billing-webhooks`)

Browse a real, validated Company OS workspace output without installing anything first.

This folder shows what `company-os` produces across planning, knowledge mapping, bounded boardroom consultation, and disjoint worker wave validation for a Stripe usage-based webhook metering rollout in a TypeScript SaaS repository:

| Artifact | Produced By | Purpose |
| --- | --- | --- |
| [`INDEX.md`](saas-billing-webhooks/.company-os/knowledge/INDEX.md) | `company-os map` (0 LLM cost) | Compact (~330-token) repository index read first by specialists instead of scanning every source file |
| [`billing.md`](saas-billing-webhooks/.company-os/knowledge/billing.md) | `company-os map` (0 LLM cost) | Per-feature symbol and file summary opened on demand when planning billing changes |
| [`plan.md`](saas-billing-webhooks/.company-os/plans/usage-webhook-metering/plan.md) | `/company-system-architect` + Boardroom (`cfo-finance`, `security-reviewer`) | Analysis trace, Architect plan, bounded 1-round CFO unit-economics & Security Advisory Notes, and risk gates saved before approval |
| [`handoff.json`](saas-billing-webhooks/.company-os/plans/usage-webhook-metering/handoff.json) | `/company-system-architect` | Machine-validated execution contract with disjoint parallel worker waves (`balanced` / `fast` tiers) and safe verification commands |

## Verify Locally

You can run the strict Company OS contract validator directly against this example:

```bash
npx @prabin120/company-os validate-handoff examples/saas-billing-webhooks/.company-os/plans/usage-webhook-metering/handoff.json --strict
```

What `--strict` verifies here:
- JSON Schema conformance (`taskId`, `leadSpecialist`, `approvalMode`, `waves`, `advisoryNotes`)
- Presence and populated non-placeholder content of sibling `plan.md`
- **Zero disjoint write/prefix conflicts** and **zero intra-wave read/write hazards** across parallel tasks in Wave 1
- **1-round / `<= 200`-word** Boardroom brief bounds for `cfo-finance` and `security-reviewer`
- Automatic high-risk flag detection (`billing`, `auth`) forcing human `approve` even if `approvalMode` were `auto`
- Safe `verificationCommand` checks against `.company-os/SAFETY_POLICY.md` rules
