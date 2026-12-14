# Company OS Usage Guide & Prompt Recipes

Company OS turns your AI coding agent into a coordinated team of department specialists while keeping idle context tiny and enforcing deterministic safety guardrails.

---

## 1. The 4-Step Execution Workflow

1. **Discover & Route (`/company-router` or a direct `/company-*` skill)**
   - In your AI IDE chat (Antigravity, Claude Code, Cursor, Codex, or Copilot), type **`/company`** to see every active Company OS skill in one grouped list.
   - For day-to-day requests, invoke **`/company-router <your goal>`**.
   - Trivial 1-file fixes or quick questions automatically take the **fast-path bypass** (when enabled) so planning ceremony is skipped.
2. **Codebase-Grounded Planning (Read-Only `tier: reasoning`)**
   - The Lead Specialist reads `.company-os/knowledge/INDEX.md` (~300–500 tokens) and only the 1–2 relevant `<feature>.md` files.
   - If another department's input helps (e.g., Architecture + CFO cost review), the Lead conducts a **bounded Boardroom consultation** (max 1 round, `<= 200` words per brief).
   - Always creates and saves `.company-os/plans/<task-id>/plan.md` (with the analysis trace: inspected files, findings, decisions, and plan) and `handoff.json` **on disk during analysis — before requesting approval or implementing** (verified with `validate-handoff --strict`).
3. **Human Verification Gate (`manual` Default / `auto` Option)**
   - You receive a concise summary pointing to the saved `plan.md` (goal, consulted Advisory Notes, exact files to touch, risk flags, and worker waves).
   - Reply **`approve`** (or adjust constraints) before source edits happen in `manual` mode.
   - In `auto` mode, safe plans run immediately—but high-risk changes (`db_migration`, `auth`, `billing`, `secrets`, `infra`) still pause for explicit approval.
4. **Disjoint Worker Execution & Map Sync (`/company-wave-executor`)**
   - Executes waves sequentially; parallel workers inside each wave touch strictly **disjoint `targetFiles`** so parallel edits never collide.
   - Runs verification commands (typecheck/lint/tests) and updates the living codebase map via `npx @prabin120/company-os map --incremental`.

---

## 2. Copy-Paste Prompt Recipes

- **Triage Anything (Recommended Starting Point)**:
  > `/company-router Audit our checkout flow and suggest what to improve next based on the existing codebase.`
- **1-File Quick Fix (Fast-Path)**:
  > `/company-router Fix the off-by-one pagination bug in src/api/users.ts and run tests.`
- **Architecture + Finance Boardroom Feature Plan**:
  > `/company-system-architect Design multi-workspace billing quotas. Consult /company-cfo-finance on Stripe metering unit economics before writing handoff.json.`
- **Security Threat Model & Audit**:
  > `/company-security-reviewer Threat-model our authentication, session handling, and webhook verification endpoints.`
- **DevOps & CI/CD Release Planning**:
  > `/company-devops-lead Review CI workflows, health checks, and deployment rollback safety for this repository.`
- **Product Strategy / PRD Scoping**:
  > `/company-product-strategist Scope an MVP PRD for team invitations grounded in our existing user and org models.`
- **UI/UX Design Review**:
  > `/company-ui-ux-designer Design the responsive onboarding flow and empty/loading/error states using our current UI components.`
- **Marketing & SEO/CRO**:
  > `/company-cmo-growth Draft a launch campaign and landing-page positioning grounded only in shipped features.`
  > `/company-seo-cro-planner Audit route metadata, structured data, and signup funnel conversion bottlenecks.`
- **Legal, Compliance & Operations (when `exec-csuite` / `legal-hr-ops` / `sales-gtm` enabled)**:
  > `/company-legal-compliance-ops Check GDPR/SOC2 data-handling obligations across our telemetry and database schemas.`

---

## 3. Suite Toggling, Safety Guardrails & Upgrading

- **Toggle Suites (0 Idle Tokens When Off)**:
  - Check what is active: `npx @prabin120/company-os status`
  - Enable a dormant suite: `npx @prabin120/company-os enable finance-cfo` (or `exec-csuite`, `sales-gtm`, `legal-hr-ops`, `marketing-growth`, `eng-architect`, `product-design`)
  - Disable an unused suite: `npx @prabin120/company-os disable marketing-growth` (`core` stays active)
  - Switch presets cleanly: `npx @prabin120/company-os preset solo-founder` (`build`, `launch`, `board`, `solo-founder`, `minimal`)
- **Hard Safety Guardrails (Always ON, Even in `auto` Mode)**:
  - Never allows `git push`, `git push --force`, `git reset --hard`, `rm -rf`, SQL destructive writes (`DROP`, `TRUNCATE`, `DELETE FROM`, `ALTER TABLE`), `prisma migrate deploy`, `drizzle-kit push`, `.env`/`.key`/`.pem` edits, `terraform apply`, `kubectl delete`, or `npm publish`.
  - Test any command or path deterministically: `npx @prabin120/company-os check-cmd "git status"`
- **Troubleshooting**:
  - **Only `/company-router` shows up when typing `/company` or `/compa`?**
    Earlier releases synced specialist skills without the `company-` prefix (e.g., `system-architect`, `cfo-finance`), so typing `/company` hid them in IDE slash menus. Run:
    ```bash
    npx @prabin120/company-os@latest sync
    ```
    Then reload/reopen your IDE window so all active skills refresh under `/company-*`.
  - **Need a quick terminal refresher anytime?**
    Run `npx @prabin120/company-os guide` (or `npx @prabin120/company-os guide skills`).
