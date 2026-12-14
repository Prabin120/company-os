# Company OS — Active Safety Policy

This policy applies across all AI IDEs (Claude Code, Google Antigravity, Cursor, OpenAI Codex, and GitHub Copilot) and remains enforced in both `manual` and `auto` approval modes.

## 1. Action Classification

### Safe Local Work (Allowed within task scope)
- Reading repository files and `.company-os/knowledge/` maps.
- Editing scoped source files explicitly listed in the approved `.company-os/plans/<task-id>/handoff.json`.
- Running local tests, typecheckers, linters, and read-only git inspection (`git status`, `git diff`, `git log`).
- Running `company-os map --incremental` after completing edits.

### High-Impact Local Actions (Require explicit user approval)
- Drafting or modifying database migration files, auth/session/RBAC modules, billing/Stripe/payment flows, or infrastructure/CI configs.
- Installing or upgrading dependencies (`npm install`, `pnpm add`, `pip install`, `cargo add`).
- Creating local `git commit` snapshots.

### Destructive or External Actions (HARD-BLOCKED — even in `auto` mode)
The agent must NEVER execute these commands or modify these paths. Instead, output the exact command or manual instructions for the user to review and run themselves:
- `git push`, `git push --force`, `git reset --hard`, `git clean -f`
- `rm -rf` (any recursive forced deletion)
- Direct SQL writes (`DROP`, `TRUNCATE`, `DELETE FROM`, `ALTER TABLE`) or DB CLI writes (`psql`, `mysql`, `mongosh`, `sqlite3`)
- Live ORM schema/migration push (`prisma migrate deploy`, `prisma db push`, `drizzle-kit push`, `drizzle-kit drop`)
- Sensitive secret files (`.env`, `.env.*` except `.env.example`/`.env.sample`/`.env.template`, `*.pem`, `*.key`, SSH keys, `credentials.json`, `.npmrc`)
- External deploys, publishes, or outbound side effects (`terraform apply`, `kubectl delete`, `npm publish`, `vercel --prod`, `sendmail`, external mutating `curl -X POST/PUT/DELETE`, live `stripe` writes)

## 2. Role & Tool Guardrails
- **Save Plan & Analysis Trace Before Approval**: During analysis and planning — BEFORE requesting user `approve` or modifying application code — always create and save `.company-os/plans/<task-id>/plan.md` (with request, inspected files/maps, decisions, and plan) on disk. Never keep plans only in chat.
- **Planning specialists (`tier: reasoning`)** are strictly read-only on application source code and may write only inside `.company-os/plans/<task-id>/`.
- **Execution workers (`tier: balanced` | `fast`)** must only edit `targetFiles` listed in their assigned task inside `handoff.json`, must read target files before editing, and must pass their `verificationCommand`.
- Validate every plan workspace with `npx @prabin120/company-os validate-handoff .company-os/plans/<task-id>/handoff.json --strict` (verifies both saved `plan.md` and `handoff.json`) before execution.
