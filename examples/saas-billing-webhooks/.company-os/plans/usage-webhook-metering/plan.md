# Execution Plan: Usage-Based Stripe Webhook Metering

- **Task ID**: `usage-webhook-metering`
- **Lead Specialist**: `system-architect` (`tier: reasoning`, read-only on source)
- **Status**: `awaiting-approval` (saved during analysis — before approval & implementation)
- **Created At**: `2026-12-14T08:00:00.000Z`
- **Approval Mode**: `manual`
- **Knowledge Maps**: `.company-os/knowledge/INDEX.md`, `.company-os/knowledge/billing.md`, `.company-os/knowledge/auth.md`

## Goal & Scope

Add idempotent usage-based metering on incoming Stripe `invoice.created` and `customer.subscription.updated` webhooks so API overages are billed accurately without double-counting retries or trusting unverified payloads.

- **In Scope**: Atomic Stripe `event.id` idempotency claim, tiered overage cent calculation (`calculateOverageCents`), raw-body HMAC signature + timestamp replay verification, webhook routing in `stripe-handler.ts`, and unit/integration tests.
- **Non-Goals**: Changing existing Stripe checkout flows, altering database schema migrations, or running live `stripe` CLI / `git push` commands.

## Analysis & Planning Trace

- **Request**: `/company-system-architect Plan usage-based webhook metering and consult /company-cfo-finance and /company-security-reviewer.`
- **Inspected Maps & Files**:
  - `.company-os/knowledge/INDEX.md` (~330 tokens) -> narrowed scope from 24 repo files down to `billing.md` and `auth.md`
  - `.company-os/knowledge/billing.md` + `src/billing/types.ts` (`UsageMeterDelta`, `StripeEventRow`)
  - `src/billing/metering.ts`, `src/billing/idempotency-store.ts`, `src/auth/webhook-signature.ts`, `src/webhooks/stripe-handler.ts` (read-only inspection)
- **Key Findings & Decisions**:
  1. `stripe-handler.ts` currently parses JSON before verifying signatures and lacks an atomic claim step prior to `recordUsageEvent`, creating both replay and double-billing risks on Stripe webhook retries.
  2. Splitting raw HMAC verification (`src/auth/webhook-signature.ts`) from metering + idempotency (`src/billing/metering.ts`, `src/billing/idempotency-store.ts`) lets Wave 1 workers implement both modules in parallel with strictly disjoint `targetFiles`.
  3. Because `src/billing/*`, `src/webhooks/*`, and `src/auth/*` match `billing` and `auth` high-risk categories, human `approve` is mandatory even under `auto` approval mode.

## Consulted Specialist Advisory Notes

### Advisory Note — `cfo-finance` (Round 1)

- **Consulted By**: `system-architect`
- **Task ID**: `usage-webhook-metering`
- **Brief Word Count**: 38 / 200
- **Knowledge Grounding**: `.company-os/knowledge/billing.md`, `.company-os/knowledge/usage.md`

#### Constraints
- Never emit negative or fractional-cent Stripe invoice line items; round billed overages upward only after aggregating daily `UsageMeterDelta` batches so minimum Stripe processing fees ($0.30 + 2.9%) never exceed micro-invoice revenue.
- Persist an immutable `billingPeriodKey` + `stripeEventId` tuple before reporting usage so webhook retries cannot cause silent double-billing or uncollectible dispute chargebacks.

#### Risks
- Metering unbilled trial or internal test accounts creates artificial usage spikes in MRR/usage dashboards.
- Uncapped per-request Stripe invoice-item calls degrade gross margin if small overages (< $1.00) trigger standalone charges instead of rolling onto the monthly subscription invoice.

#### Recommendations
- Accumulate metered usage into the open monthly `invoice.created` window and skip `recordUsageEvent` when net overage < 100 cents unless the customer closes the billing cycle.
- Record `grossBilledCents` and `estimatedComputeCostCents` in the billing ledger entry for downstream gross-margin attribution.

#### Data Assumptions
- Plan catalog rates in `src/billing/plans.ts` (`PLAN_CATALOG`) remain the single source of truth; zero live Stripe API calls were made during planning.

### Advisory Note — `security-reviewer` (Round 1)

- **Consulted By**: `system-architect`
- **Task ID**: `usage-webhook-metering`
- **Brief Word Count**: 34 / 200
- **Knowledge Grounding**: `.company-os/knowledge/auth.md`, `.company-os/knowledge/webhooks.md`

#### Constraints
- Verify Stripe `Stripe-Signature` HMAC-SHA256 against the **raw** request `Buffer` using constant-time comparison (`crypto.timingSafeEqual`) before JSON parsing.
- Enforce a maximum `300`-second timestamp tolerance window (`toleranceSeconds <= 300`) to block replay attacks.

#### Risks
- Re-serializing `JSON.parse(body)` invalidates signature checks or masks whitespace tampering.
- Returning verbose signature mismatch internals leaks signing-window behavior to unauthenticated callers.

#### Recommendations
- Return generic `401 Unauthorized` on malformed, expired, or mismatched signatures without echoing expected timestamps or secret suffixes.
- Mark failed claims as `failed` cleanly so legitimate transient errors remain retryable while duplicate `succeeded` events short-circuit with HTTP `200`.

#### Data Assumptions
- `STRIPE_WEBHOOK_SECRET` is loaded strictly from runtime environment config (no `.env` edits permitted).

## Worker Waves & Target Files

See `handoff.json` in this directory. Validate before execution:
```bash
npx @prabin120/company-os validate-handoff .company-os/plans/usage-webhook-metering/handoff.json --strict
```

- **Wave 1 (Parallel, Disjoint Files)**:
  - `wave-1-billing-metering` (`tier: balanced`) -> `src/billing/metering.ts`, `src/billing/idempotency-store.ts`
  - `wave-1-webhook-auth` (`tier: fast`) -> `src/auth/webhook-signature.ts`
- **Wave 2 (Sequential Integration)**:
  - `wave-2-stripe-handler` (`tier: balanced`) -> `src/webhooks/stripe-handler.ts`
- **Wave 3 (Verification Tests)**:
  - `wave-3-metering-tests` (`tier: fast`) -> `tests/billing-webhooks.test.mjs`

## Risks & Verification

- **High-Risk Triggers**: `billing`, `auth` — explicit user `approve` is mandatory before Wave 1 executes.
- **Hard Safety Guardrails**: No `git push`, `rm -rf`, `.env` edits, `DROP TABLE`, or live `stripe` mutations per `.company-os/SAFETY_POLICY.md`.
- **Post-Wave Sync**: Run `npx @prabin120/company-os map --incremental` after Wave 3 passes `npm test`.
