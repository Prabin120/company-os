# Company OS Codebase Knowledge Index

last_synced_commit: 4f8e21a | features: 6 | files: 24

Read this index first (~300-500 tokens), then open only the 1-2 `.company-os/knowledge/<feature>.md` files relevant to the current task.

| Feature | Files | Key Symbols | Map |
| --- | ---: | --- | --- |
| auth | 4 | verifySession, requireOrgRole, verifyWebhookHmac | `auth.md` |
| billing | 5 | createCheckoutSession, recordUsageEvent, calculateOverageCents | `billing.md` |
| orgs | 4 | getOrgQuota, inviteMember, resolveTenantTier | `orgs.md` |
| tests | 6 | createTestOrg, mockStripeSignature, assertIdempotent | `tests.md` |
| usage | 3 | flushMeterBatch, getMonthlyRollup, enforceHardCap | `usage.md` |
| webhooks | 2 | handleStripeWebhook, dispatchWebhookRetry | `webhooks.md` |
