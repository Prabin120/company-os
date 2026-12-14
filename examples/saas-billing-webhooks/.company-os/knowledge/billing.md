---
name: billing
description: Covers billing (5 files; key symbols: createCheckoutSession, recordUsageEvent, calculateOverageCents, getPlanRates, BillingLedgerError, StripeEventRow).
features:
  - checkout
  - idempotency-store
  - metering
  - plans
  - types
last_synced_commit: 4f8e21a
---

## Feature Details
- **checkout**: Creates Stripe checkout sessions and customer portal links for active workspaces.
- **idempotency-store**: Tracks processed Stripe event IDs to prevent duplicate usage credits or charges.
- **metering**: Aggregates billable API unit deltas and computes tiered overage line items.
- **plans**: Defines seat quotas, included API credits, and per-1k overage rates per plan tier.
- **types**: Shared TypeScript contracts for Stripe invoice items, metered events, and ledger entries.

## Covered Files
- `src/billing/checkout.ts` (118 lines) — Creates Stripe checkout sessions and customer portal links for active workspaces. Exports: `createCheckoutSession`, `createBillingPortalUrl`.
- `src/billing/idempotency-store.ts` (74 lines) — Tracks processed Stripe event IDs to prevent duplicate usage credits or charges. Exports: `claimStripeEvent`, `markStripeEventProcessed`.
- `src/billing/metering.ts` (146 lines) — Aggregates billable API unit deltas and computes tiered overage line items. Exports: `recordUsageEvent`, `calculateOverageCents`.
- `src/billing/plans.ts` (88 lines) — Defines seat quotas, included API credits, and per-1k overage rates per plan tier. Exports: `getPlanRates`, `PLAN_CATALOG`.
- `src/billing/types.ts` (62 lines) — Shared TypeScript contracts for Stripe invoice items, metered events, and ledger entries. Exports: `BillingLedgerError`, `StripeEventRow`, `UsageMeterDelta`.
