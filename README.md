# Company OS (`@prabin120/company-os`)

A zero-dependency TypeScript CLI and cross-IDE AI Company Suite (**17 skills across 8 departments** + **72 on-demand `references/` playbooks**) for **Claude Code**, **Google Antigravity**, **Cursor**, **OpenAI Codex**, and **GitHub Copilot**.

Company OS replaces repeated codebase grepping with a deterministic living feature map, keeps disabled department suites at **0 idle tokens** via a Vault + Sync architecture, enforces bounded peer Boardroom consultation (`<= 200` words, max 1 round), validates disjoint parallel worker waves (`handoff.json`), and enforces 3-layer safety guardrails in both `manual` and `auto` modes.

## Quick Start

```bash
npx @prabin120/company-os init
```

Or non-interactively across all 5 target IDEs:

```bash
npx @prabin120/company-os init --yes --preset build --ides claude-code,antigravity,cursor,codex,copilot
```

Or install globally/locally to invoke the `company-os` binary directly:

```bash
npm install -g @prabin120/company-os
company-os init
```

## Cross-IDE Adapters

| IDE / Agent | Active Skills Directory | Generated Adapter |
| --- | --- | --- |
| Claude Code | `.claude/skills/` | `.claude-plugin/plugin.json` (with `PreToolUse` hook) |
| Google Antigravity | `.agents/skills/` | `.company-os/adapters/antigravity/plugin.json` |
| Cursor | `.agents/skills/` | `.cursor/rules/company-os.mdc` |
| OpenAI Codex | `.agents/skills/` | `.company-os/adapters/codex/agents.toml` |
| GitHub Copilot | `.agents/skills/` | `.company-os/adapters/copilot/copilot-instructions.md` |

## Starter Presets

| Preset | Enabled Suites | Est. Idle Tokens |
| --- | --- | ---: |
| `build` | `core`, `eng-architect`, `product-design` | ~1,030 |
| `launch` | `core`, `marketing-growth`, `sales-gtm`, `product-design` | ~1,240 |
| `board` | `core`, `exec-csuite`, `finance-cfo`, `legal-hr-ops` | ~1,150 |
| `solo-founder` | `core`, `eng-architect`, `product-design`, `marketing-growth`, `finance-cfo` | ~1,550 |
| `minimal` | `core` | ~420 |

## Department Suites (17 Skills) & Adapted `references/` (72 Playbooks)

All 8 suites are stored locally in `.company-os/suites/` (0 idle tokens when disabled). Only enabled suites sync to active IDE folders. Each suite includes Company OS rubrics plus curated MIT / Apache-2.0 upstream playbooks (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)) adapted so Company OS brownfield grounding, read-only planning, bounded Boardroom consultation, and `.company-os/SAFETY_POLICY.md` **always override** upstream prose:

- `core`: `repo-mapper`, `company-router`, `wave-executor` (5 adapted execution/debugging playbooks)
- `eng-architect`: `system-architect`, `security-reviewer`, `devops-lead` (13 architecture, OWASP/STRIDE, CI/CD, SLO & cost playbooks)
- `product-design`: `product-strategist`, `ui-ux-designer` (10 PRD, research synthesis, design-system & WCAG playbooks)
- `marketing-growth`: `cmo-growth`, `seo-cro-planner` (10 positioning, launch, pricing, SEO & CRO playbooks)
- `exec-csuite`: `ceo-strategist`, `coo-operations` (8 strategy, board prep, capacity, runbook & risk playbooks)
- `finance-cfo`: `cfo-finance` (6 SaaS/AI unit economics, variance, financial statements & runway playbooks)
- `sales-gtm`: `sales-gtm-lead`, `revops-cs-lead` (9 ICP/ABM, objection, pipeline & land-adopt-expand playbooks)
- `legal-hr-ops`: `legal-compliance-ops`, `hr-people-ops` (11 contract/NDA/GDPR/SOC2, hiring, comp & SOP playbooks)

## CLI Reference

- `company-os init`: Interactive or flag-driven setup wizard (`--yes`, `--preset`, `--suites`, `--ides`, `--approval`, `--no-fast-path`, `--skip-map`).
- `company-os map [--incremental]`: Deterministic zero-LLM codebase feature map generator (`.company-os/knowledge/INDEX.md` + `<feature>.md`).
- `company-os enable <suite...>` / `disable <suite...>`: Toggle suites between `.company-os/suites/` vault (0 idle tokens) and active IDE skill directories.
- `company-os preset <preset-id>`: Switch active suites to a preset.
- `company-os approval <manual|auto>`: Configure default execution verification mode (hard safety guardrails remain ON in both).
- `company-os status`: Inspect enabled/dormant suites, IDE targets, and idle token budget.
- `company-os check-cmd <cmd...>` / `--file <path>`: Evaluate deterministic safety policy (`0` allow, `1` require approval, `2` block).
- `company-os safety-hook`: PreToolUse stdin JSON hook runner for Claude Code and Antigravity (`exit 2` on block).
- `company-os plan-init <task-id> --title <title> --lead <specialist>`: Scaffold `.company-os/plans/<task-id>/` (`plan.md`, `handoff.json`, and Boardroom request templates).
- `company-os boardroom-brief --from <lead> --to <peer> --task <id> --brief <text>`: Enforce the 200-word brief budget and generate a compact advisory request.
- `company-os validate-handoff <path> [--strict]`: Validate `handoff.json` against the JSON Schema, check disjoint file scopes per wave, enforce Boardroom limits, and flag high-risk paths.
- `company-os telemetry log` / `telemetry report`: Track planner vs. worker token routing, idle prompt savings, and estimated cost savings.
- `company-os doctor [--json]`: Validate cross-IDE sync, zero-token isolation, skill portability, `references/` integrity, upstream guardrail compliance, adapters, and connector templates.
- `company-os connectors list | add <id> | remove <id>`: Manage optional read-only MCP connector templates (`${ENV_VAR}` placeholders only).

## Marketplace, Provenance & Publishing

- Third-party attribution & license hygiene: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [templates/UPSTREAM_SOURCES.json](templates/UPSTREAM_SOURCES.json)
- Registry manifests: [manifests/](manifests) (`claude-code-marketplace.json`, `antigravity-marketplace.json`, `skills-sh.json`)
- Release guide: [docs/PUBLISHING.md](docs/PUBLISHING.md)

## Development & Tests

```bash
npm install
npm run typecheck
npm test
npm run verify:pack
```
