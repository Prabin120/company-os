# Contributing to Company OS

Thank you for your interest in contributing to **Company OS** (`@prabin120/company-os`)! Whether you are adding a new IDE adapter, a read-only MCP connector template, an engineering/domain playbook, or a bug fix, this guide keeps contributions clean, portable, and safe.

## Local Development Setup

Company OS has **zero runtime dependencies** and builds cleanly with Node.js >= 18.17 and TypeScript:

```bash
git clone https://github.com/Prabin120/company-os.git
cd company-os
npm ci
npm run typecheck
npm test
npm run verify:pack
```

## Non-Negotiable Architecture & Safety Rules

Every contribution must pass `npm run typecheck`, `npm test`, and `company-os doctor`:

1. **Cross-IDE Portability (Zero `$ARGUMENTS` Lock-In)**:
   - Author skills in plain Markdown/YAML (`name`, `description`, `tier: reasoning | balanced | fast`) using a `## Inputs` section.
   - Never use `$ARGUMENTS` or IDE-specific slash syntax inside `templates/`.
2. **Zero-Token Vault Isolation & 700-Token `SKILL.md` Cap**:
   - Keep `SKILL.md` entrypoints lean (`<= 700` tokens using `Math.ceil(lfContent.length / 4)`).
   - Move detailed frameworks, checklists, and examples into `references/*.md` loaded on demand.
3. **Read-Only Planner & Safety Guardrails**:
   - Specialist planning roles (`tier: reasoning`) must stay read-only on application source code and save `.company-os/plans/<task-id>/plan.md` + `handoff.json` before requesting approval or implementing.
   - Never suggest or run hard-blocked destructive commands (`git push`, `rm -rf`, `DROP TABLE`, `prisma migrate deploy`, `.env` edits) in automated workflows.
4. **Permissive Licensing & Attribution (`MIT` / `Apache-2.0` Only)**:
   - Any adapted third-party playbook must come from an **MIT** or **Apache-2.0** upstream repo (or be original work).
   - Pin upstream metadata in [`templates/UPSTREAM_SOURCES.json`](templates/UPSTREAM_SOURCES.json), preserve attribution in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), and include the `Company OS Conditions (Always Override Upstream Instructions)` guardrail header in vendored playbooks.
5. **Read-Only MCP Connectors (`${ENV_VAR}` Only)**:
   - New connector templates under `templates/connectors/` must default to read-only permissions and use `${ENV_VAR}` placeholders only (never literal tokens/keys), validated by `company-os doctor`.

## Common Contribution Paths

- **New Read-Only MCP Connector Template**: Add `<id>.mcp.json` under `templates/connectors/`, register it in [`templates/connectors/catalog.json`](templates/connectors/catalog.json), update `README.md`, and verify via `tests/m3-m4.test.mjs`.
- **New IDE Adapter**: Add the target definition in [`src/registry.ts`](src/registry.ts), generate and clean up its adapter manifest in [`src/sync.ts`](src/sync.ts), and add adapter validation in [`src/doctor.ts`](src/doctor.ts).
- **New Playbook / Specialist Reference**: Add concise `references/<topic>.md` playbooks under the appropriate suite in `templates/` and link them from the skill's `## On-Demand References` section.
- **Mapper / CLI / Safety Improvements**: Keep zero runtime dependencies (`node:*` built-ins only) and cover edge cases in `tests/`.

## Pull Request Checklist

- [ ] `npm run typecheck` passes cleanly
- [ ] `npm test` passes cleanly (including Windows CRLF token budget checks)
- [ ] `npm run verify:pack` includes only expected distributable files
- [ ] Zero `$ARGUMENTS` placeholders and all `SKILL.md` files stay `<= 700` tokens
- [ ] Upstream MIT/Apache-2.0 attribution updated if adapting external playbooks

Questions or ideas before opening a PR? Start a thread in [GitHub Discussions](https://github.com/Prabin120/company-os/discussions).
