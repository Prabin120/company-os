# SOC 2, GDPR/Privacy & Legal Ops Triage Playbook

Load this reference during `legal-compliance-ops` planning. **Disclaimer**: All outputs provide operational engineering/compliance triage and require review by qualified legal counsel before binding commitments.

## 1. Data-Flow & Privacy Audit (GDPR / CCPA)
Using `.company-os/knowledge/` schema and API maps, inventory:
1. **PII Collection**: User emails, names, IP addresses, billing IDs, logs, and analytics payloads.
2. **Subprocessors**: Third-party SDKs/APIs receiving user data (LLM providers, Stripe, analytics, email, error tracking).
3. **Data Subject Rights**: Existence and correctness of account export, deletion/anonymization, consent/cookie opt-out, and webhook cascade deletion.
4. **Retention**: TTLs on logs, sessions, backups, and soft-deleted records.

## 2. SOC 2 Trust Services Criteria Gap Matrix
Check technical controls against codebase evidence:
- **Access Control (CC6)**: MFA/SSO support, least-privilege RBAC, tenant isolation checks, key rotation docs.
- **Change Management (CC8)**: PR reviews, CI test gates, immutable audit logs, separated prod deploy permissions.
- **Availability & Recovery (A1)**: Health checks, automated backups, tested restore runbook.
- **Confidentiality**: Encryption in transit (TLS) and at rest, no secrets committed to git or logs.

## 3. OSS License & HR/Ops SOP Templates
- Flag copyleft licenses (`GPL`, `AGPL`) in dependencies when shipping proprietary commercial code.
- For HR/hiring plans: structure role scorecards around Role Outcomes (30/60/90 days), Technical/Domain Competencies, and Structured Interview Rubric.
- Never inspect live production customer PII, `.env`, or key files.
