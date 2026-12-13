# Company OS

A zero-dependency TypeScript CLI and cross-IDE AI Company Suite for **Claude Code**, **Google Antigravity**, **Cursor**, **OpenAI Codex**, and **GitHub Copilot**.

Company OS replaces repeated codebase grepping with a deterministic living feature map, keeps disabled department suites at **0 idle tokens** via a Vault + Sync architecture, enforces bounded peer Boardroom consultation (`<= 200` words, max 1 round), validates disjoint parallel worker waves (`handoff.json`), and enforces 3-layer safety guardrails in both `manual` and `auto` modes.

## Quick Start

```bash
npx company-os init
```

Or non-interactively with a starter preset:

```bash
npx company-os init --yes --preset build --ides claude-code,antigravity
```

## Starter Presets

| Preset | Enabled Suites | Est. Idle Tokens |
| --- | --- | ---: |
| `build` | `core`, `eng-architect`, `product-design` | ~1,030 |
| `launch` | `core`, `marketing-growth`, `sales-gtm`, `product-design` | ~1,240 |
| `board` | `core`, `exec-csuite`, `finance-cfo`, `legal-hr-ops` | ~1,150 |
| `solo-founder` | `core`, `eng-architect`, `product-design`, `marketing-growth`, `finance-cfo` | ~1,550 |
| `minimal` | `core` | ~420 |

## CLI Reference

- `company-os init`: Interactive or flag-driven setup wizard (`--yes`, `--preset`, `--suites`, `--ides`, `--approval`, `--no-fast-path`, `--skip-map`).
- `company-os map [--incremental]`: Deterministic zero-LLM codebase feature map generator (`.company-os/knowledge/INDEX.md` + `<feature>.md`).
- `company-os enable <suite...>` / `disable <suite...>`: Move suites between `.company-os/suites/` vault (0 idle tokens) and active IDE skill directories (`.claude/skills/`, `.agents/skills/`).
- `company-os preset <preset-id>`: Switch active suites to a preset.
- `company-os approval <manual|auto>`: Configure default execution verification mode (hard safety guardrails remain ON in both).
- `company-os status`: Inspect enabled/dormant suites, IDE targets, and idle token budget.
- `company-os check-cmd <cmd...>` / `--file <path>`: Evaluate deterministic safety policy (`0` allow, `1` require approval, `2` block).
- `company-os safety-hook`: PreToolUse stdin JSON hook runner for Claude Code and Antigravity (`exit 2` on block).
- `company-os plan-init <task-id> --title <title> --lead <specialist>`: Scaffold `.company-os/plans/<task-id>/` (`plan.md`, `handoff.json`, and Boardroom request templates).
- `company-os boardroom-brief --from <lead> --to <peer> --task <id> --brief <text>`: Enforce the 200-word brief budget and generate a compact advisory request.
- `company-os validate-handoff <path> [--strict]`: Validate `handoff.json` against the JSON Schema, check disjoint file scopes per wave, enforce Boardroom limits, and flag high-risk paths.
- `company-os telemetry log` / `telemetry report`: Track planner vs. worker token routing, idle prompt savings, and estimated cost savings.

## Development & Tests

```bash
npm install
npm run typecheck
npm test
```
