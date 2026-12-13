# Unit Economics, AI COGS & Pricing Model Playbook

Load this reference during `cfo-finance` analysis or Boardroom cost consultations. Ground every cost driver in real endpoints, queues, and billing checks mapped in `.company-os/knowledge/`.

## 1. SaaS & AI-Native Unit Economics Formulas
- **Gross Margin %**: `(Revenue - Variable COGS) / Revenue`
  - Include LLM/API token cost, background compute, third-party API fees, payment processing (~2.9% + $0.30), and storage/egress per active tenant.
- **CAC Payback (Months)**: `CAC / (ARPA * Gross Margin %)`
- **LTV / CAC**: `(ARPA * Gross Margin % / Monthly Logo Churn) / CAC` (healthy SaaS benchmark >= `3x`; flag assumptions explicitly).
- **Net Revenue Retention (NRR)**: `(Starting ARR + Expansion - Contraction - Churn) / Starting ARR`

## 2. Codebase Billing & Quota Audit
Inspect billing, webhook, and rate-limit modules in `.company-os/knowledge/` to verify:
1. Every expensive endpoint (LLM calls, exports, jobs) enforces plan entitlement and usage caps server-side.
2. Webhook handlers handle upgrades, downgrades, cancellations, past-due states, and idempotency.
3. Pricing page copy matches enforced hard/soft limits in code.

## 3. Sensitivity & Burn/Runway Table
Present three scenarios (**Conservative**, **Base**, **Upside**) showing Monthly Burn, Net New ARR, and Runway Months.

## 4. Mandatory Data Assumptions Block
If actual revenue, COGS, CAC, churn, or cash balance are not present in the repo or user prompt:
- Never invent historical actuals.
- Clearly label every placeholder metric under **Data Assumptions** and request human finance inputs before sign-off.
