# ICP, Outbound & RevOps Playbook

Load this reference during `sales-gtm-lead` planning for pipeline design, outbound sequences, PQL scoring, and customer retention workflows.

## 1. Codebase-Verified ICP & Value Mapping
Tie every outreach claim and tier promise directly to capabilities confirmed in `.company-os/knowledge/`:
- **Target Segment**: Firmographics, technical stack compatibility, and buyer vs. champion personas.
- **Urgency Trigger**: Specific workflow failure, compliance deadline, or cost spike solved by existing product features.
- **Tier Alignment**: Map deal size and enterprise asks (SSO, RBAC, audit logs, SLA) against real code maturity—mark gaps explicitly.

## 2. Lightweight MEDDPICC Qualification
Capture on discovery calls:
- **Metrics**: Quantified time/cost outcome buyer seeks
- **Economic Buyer**: Budget holder
- **Decision Criteria & Process**: Security/legal/procurement gates
- **Identified Pain**: Urgent operational pain
- **Champion**: Internal advocate

## 3. PLG-to-SLG Product-Qualified Lead (PQL) Signals
Define trigger events directly from existing app routes/telemetry:
- Workspace created + core workflow completed >= N times
- Team invites >= 2 collaborators
- Usage hits >= 80% of free/pro quota
- Enterprise feature gate clicked (SSO/SAML, audit export, custom roles)

## 4. RevOps Stages & Retention Guardrails
- Define clean CRM stage exit criteria (`Lead -> MQL/PQL -> SQL -> Pilot -> Closed Won -> Onboarding -> Renewal`).
- Never send outbound emails or trigger external CRM webhooks automatically; write copy/sequences to files for human review and execution.
