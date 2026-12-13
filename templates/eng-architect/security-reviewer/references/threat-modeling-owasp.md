# Threat Modeling & OWASP Codebase Review Checklist

Load this reference during `security-reviewer` audits or when `system-architect` touches `auth`, `billing`, `db_migration`, or external input handling.

## 1. STRIDE Threat Matrix (Quick Pass)
For each new endpoint, webhook, or data flow, inspect:
- **Spoofing**: Can caller identity, JWT issuer/audience, API key, or webhook HMAC signature be forged or skipped?
- **Tampering**: Are request bodies, path params, and client-supplied IDs validated server-side with strict schemas?
- **Repudiation**: Are sensitive mutations (role changes, billing updates, deletions) audit-logged with actor ID and timestamp?
- **Information Disclosure**: Can error responses, logs, verbose stack traces, or over-fetching leak PII, secrets, or cross-tenant rows?
- **Denial of Service**: Are payload sizes, rate limits, regex backtracking, and pagination bounds enforced?
- **Elevation of Privilege**: Are both authentication (who are you?) AND authorization/ownership (can you access this tenant/resource?) checked on every handler?

## 2. High-Priority Codebase Checks
1. **Broken Access Control / IDOR**: Verify queries filter by authenticated `orgId`/`userId`, not just record `id`.
2. **Injection (SQL / Command / XSS / SSRF)**:
   - Require parameterized queries/ORM bindings; forbid string-interpolated SQL.
   - Avoid shell interpolation (`exec`/`sh -c`) with untrusted input; use `execFile` argument arrays.
   - Validate outbound user-supplied URLs against private/metadata IP ranges (`127.0.0.1`, `169.254.169.254`, RFC1918) to prevent SSRF.
3. **Crypto & Secrets Hygiene**:
   - Use constant-time comparison (`timingSafeEqual`) for webhook HMAC signatures and tokens.
   - Never read, print, or edit `.env`, private keys, or credentials files.
4. **Supply Chain**: Flag new package installs as `require_approval`, prefer zero/minimal dependencies, and inspect lockfile diffs.

## 3. Severity Rubric for `plan.md`
- **Critical**: Unauthenticated access, cross-tenant data leak, RCE/SQLi, or exposed credentials.
- **High**: Missing authz check on privileged route, missing webhook signature verification, SSRF.
- **Medium**: Missing rate limit, weak validation bounds, overly broad CORS.
- **Low**: Hardening headers, verbose debug logging in dev paths.
