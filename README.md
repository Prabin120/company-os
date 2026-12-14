# Company OS (`@prabin120/company-os`)

[![npm version](https://img.shields.io/npm/v/@prabin120/company-os?color=cb3837&logo=npm)](https://www.npmjs.com/package/@prabin120/company-os)
[![CI](https://github.com/Prabin120/company-os/actions/workflows/ci.yml/badge.svg)](https://github.com/Prabin120/company-os/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.17-339933?logo=node.js&logoColor=white)](package.json)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Cross-IDE AI Company Suite for Claude Code, Google Antigravity, Cursor, OpenAI Codex, and GitHub Copilot.**

Company OS equips your coding agent with **18 specialized roles across 8 company departments** and **73 on-demand `references/` playbooks**, while slashing idle system-prompt bloat, preventing merge conflicts across parallel subagents, grounding both technical and business decisions in your actual codebase, and enforcing **3-layer hard safety guardrails**.

<p align="center">
  <img src="https://raw.githubusercontent.com/Prabin120/company-os/main/assets/demo.gif" alt="Company OS CLI demo: init --preset build, 0-token vault status, PreToolUse hard block on git push --force, and doctor passing" width="840" />
</p>

---

## Why Company OS?

| Dimension | Typical Impact | How Company OS Enforces It |
| --- | --- | --- |
| **Idle System-Prompt Tax** | **85–95% reduction** (~420–1,550 tokens vs. 15k–50k+) | Unused suites stay inside `.company-os/suites/` (**0 idle tokens**); heavy frameworks live in `references/` |
| **Codebase Discovery** | **40–70% fewer input tokens** on 200+ file repos | Deterministic zero-LLM `repo-mapper` maintains `.company-os/knowledge/INDEX.md` + `<feature>.md` via `git diff` |
| **Planner vs. Worker Split** | **50–75% lower API/quota cost** on multi-file work | Frontier `reasoning` models plan read-only; disjoint `balanced`/`fast` workers execute; 1-file fixes take the fast path |
| **Reliability & Safety** | Fewer regressions, zero conflict edits, safe automation | Disjoint-file wave validator (`handoff.json`), `manual` approval default, and `PreToolUse` hard blocks (`exit 2`) |

---

## Measured Benchmark (`honojs/hono`, 392 Files)

Measured directly with `company-os` on [`honojs/hono`](https://github.com/honojs/hono) at commit `0466006` (**392 mapped code files**, **97,138 lines**, **15 features**, **764,902 raw source tokens**):

| Metric | Before (Unvaulted / Full Scan) | With Company OS (`build` preset) | Measured Change |
| --- | ---: | ---: | ---: |
| **Idle Prompt / Vault Overhead** | 15,000 baseline (155,898 total across all 16 `SKILL.md` + 73 playbooks) | **1,030 tokens** (9 active skills; 5 suites dormant at **0 tokens**) | **-93.1%** vs. 15k baseline (**99.3%** of full playbook corpus deferred) |
| **Repo Index + 2 Feature Maps** | 764,902 raw repo tokens (186,574 tokens in `middleware` + `router`) | **3,738 tokens** (`INDEX.md`: 293 + `middleware.md`: 2,438 + `router.md`: 1,007) | **-99.5%** vs. full repo (**-98.2%** vs. raw feature files) |
| **Planner Context + 3 Target Files** | 764,902 raw repo tokens | **10,796 tokens** (`INDEX.md` + 2 maps + 3 scoped auth files) | **-98.6%** input scope |
| **Incremental Map (`1` file edited)** | 299 ms full scan (15/15 features) | **193 ms** (`middleware` updated; **14/15 features skipped**) | **93.3%** of features untouched (0 LLM calls) |

Verbatim output from `company-os telemetry report` after logging a 1-planner (`reasoning`) + 3-worker (`balanced`/`fast`) + 1-`safety_block` feature workflow grounded in those measured map and file token counts:

```text
Company OS Telemetry Report
===========================
Idle Prompt Overhead: 1030 tokens (saves 1260 vs. full vault [55%], 93.1% vs. 15k baseline)
Logged Events: 8 (maps: 1 full / 1 incremental, plans: 1, workers: 3, fast-path: 0, safety blocks: 1)
Execution Tokens: 23344 input / 4650 output
Worker Tier Share (balanced+fast): 51.3%
Estimated Cost: $0.3655 vs. $0.6989 all-reasoning (47.7% savings)
```

<details>
<summary>Methodology &amp; reproducibility notes</summary>

1. **Token estimator**: Uses Company OS's built-in `Math.ceil(lfChars / 4)` estimator across LF-normalized files (`templates/` and `honojs/hono` commit `0466006`).
2. **Commands executed**:
   - `company-os init --yes --preset build --ides claude-code,antigravity,cursor,codex,copilot --skip-map` (128 ms)
   - `company-os map` (299 ms; 392 files -> 15 features)
   - Edited 1 tracked file (`src/middleware/basic-auth/index.ts`) -> `company-os map --incremental` (193 ms; updated `middleware`, skipped 14 features)
   - Logged 1 `plan` (`reasoning`: 11,826 in / 1,800 out = `1,030` idle + `3,738` maps + `7,058` across 3 inspected files), 2 `balanced` workers (`1,966` + `2,745` in / `1,100` + `950` out), and 1 `fast` test worker (`4,807` in / `800` out).
3. **Reference tier pricing**: Built-in `src/telemetry.ts` benchmark rates (`reasoning` $15/$75, `balanced` $3/$15, `fast` $0.25/$1.25 per 1M input/output tokens).

</details>

---

## See Real Output Without Installing

Inspect a complete, strict-validated end-to-end workspace under [`examples/`](examples/README.md) before installing anything:

- **[`INDEX.md`](examples/saas-billing-webhooks/.company-os/knowledge/INDEX.md)** — compact (~330-token) deterministic repo index generated by `company-os map`
- **[`billing.md`](examples/saas-billing-webhooks/.company-os/knowledge/billing.md)** — per-feature map listing sub-features, line counts, and exported TypeScript symbols
- **[`plan.md`](examples/saas-billing-webhooks/.company-os/plans/usage-webhook-metering/plan.md)** — saved Architect plan + analysis trace with bounded Round-1 **CFO (`cfo-finance`)** unit-economics and **Security (`security-reviewer`)** Boardroom Advisory Notes
- **[`handoff.json`](examples/saas-billing-webhooks/.company-os/plans/usage-webhook-metering/handoff.json)** — 3-wave disjoint worker contract (passes `validate-handoff --strict` with 0 errors and 0 warnings)

Verify it directly with the CLI:

```bash
npx @prabin120/company-os validate-handoff examples/saas-billing-webhooks/.company-os/plans/usage-webhook-metering/handoff.json --strict
```

---

## Architecture & Execution Flow

```text
User Request
   │
   ▼
[/company-router] ──(1-file trivial fix?)──► Fast-Path Bypass (direct safe edit)
   │
   ▼ (complex / multi-file / strategic work)
[Lead Specialist /company-*] (tier: reasoning, read-only on source)
   ├── Reads .company-os/knowledge/INDEX.md (~300–500 tokens) + 1–2 <feature>.md maps
   ├── Optional Boardroom Consultation (max 1 round, <= 200 words per brief)
   └── Saves .company-os/plans/<task-id>/plan.md (analysis trace + plan) + handoff.json before approval
          │
          ▼
   [validate-handoff --strict]  (plan.md present/populated + JSON Schema + disjoint targetFiles + safety)
          │
          ▼
   [Human Verification Gate]  (manual default; auto skips unless high-risk flags trigger)
          │
          ▼
   [/company-wave-executor]  (sequential waves; parallel disjoint balanced/fast workers)
          │
          ▼
   [company-os map --incremental]  (git-diff sync of affected knowledge/*.md files)
```

---

## Quick Start

Run inside your target project repository with `npx`:

```bash
npx @prabin120/company-os init
```

Or initialize non-interactively with a preset and target IDEs:

```bash
npx @prabin120/company-os init --yes --preset solo-founder --ides claude-code,antigravity,cursor,codex,copilot
```

Or install globally to invoke the `company-os` CLI directly:

```bash
npm install -g @prabin120/company-os
company-os init
company-os guide
company-os doctor
```

---

## How to Use Company OS (Step-by-Step)

### 1. Initialize Your Repository
Run `npx @prabin120/company-os init` inside your project root. The wizard:
1. Detects your IDE folders (`.claude/`, `.agents/`, `.cursor/`, `.codex/`, `.github/`).
2. Syncs **only your selected preset's skills** into active IDE directories (keeping unused suites in `.company-os/suites/` at **0 idle tokens**).
3. Generates `.company-os/knowledge/INDEX.md` and per-feature maps deterministically with zero LLM cost.

### 2. Type `/company` in Your AI IDE Chat
Open your chat panel in **Antigravity, Claude Code, Cursor, Codex, or GitHub Copilot** and type `/company`:
- **Every active Company OS skill starts with `/company-`**, so all installed department leads show up grouped together in your slash menu (for example, `solo-founder` gives you `/company-help`, `/company-router`, `/company-system-architect`, `/company-cfo-finance`, `/company-product-strategist`, `/company-cmo-growth`, and more).
- Need help inside chat anytime? Run **`/company-help`** (or in your terminal run **`npx @prabin120/company-os guide`**).

### 3. Copy-Paste Example Prompts

| Goal | Example Prompt to Paste in Your IDE Chat |
| --- | --- |
| **Ask how to use it** | `/company-help What skills are active in this repo and how do I build a feature?` |
| **Auto-route any task** | `/company-router Review our auth & billing code and recommend the safest improvements.` |
| **1-file bug fix (fast path)** | `/company-router Fix the off-by-one bug in src/api/users.ts and run unit tests.` |
| **Architecture + CFO review** | `/company-system-architect Plan usage-based webhook metering and consult /company-cfo-finance on unit economics.` |
| **Security audit** | `/company-security-reviewer Threat-model our authentication, session handling, and webhook verification.` |
| **Product PRD / UX** | `/company-product-strategist Scope an MVP PRD for team invitations grounded in existing models.` |
| **Marketing / SEO** | `/company-cmo-growth Draft launch positioning anchored strictly in shipped codebase features.` |

> Need more prompt recipes per skill? Run **`npx @prabin120/company-os guide skills`** in your terminal.

### 4. Review Plan -> Reply `approve` -> Execute Waves
1. When invoked on multi-file or strategic work, your Lead Specialist stays **read-only on application code**, reads `.company-os/knowledge/INDEX.md` + 1–2 relevant `<feature>.md` files, and creates & saves `.company-os/plans/<task-id>/plan.md` (with the analysis trace) + `handoff.json` on disk **during analysis, before requesting approval or implementing**.
2. In `manual` mode (default), review the saved `plan.md` summary (goal, consulted Advisory Notes, exact files to touch, risk flags) and reply **`approve`** (or ask to adjust scope).
3. Run `/company-wave-executor` (or confirm execution) to run disjoint parallel worker waves, execute automated tests, and refresh the codebase map via `npx @prabin120/company-os map --incremental`.

### Troubleshooting & Upgrading
- **Upgraded from `v0.1.0`/`v0.1.1` and only see `/company-router` when typing `/compa`?**
  Earlier versions placed skills without the `company-` prefix (`system-architect`, `cfo-finance`, etc.). Run:
  ```bash
  npx @prabin120/company-os@latest sync
  ```
  Then reload your IDE window—all enabled skills automatically migrate to `/company-*` (plus `/company-help`), while your own custom skills stay untouched.
- **Missing a department (like CFO or Legal)?**
  Run `npx @prabin120/company-os status` to check dormant suites and activate one anytime with `npx @prabin120/company-os enable finance-cfo`.

---

## Cross-IDE Compatibility

Skills are authored once in portable Markdown/YAML (`tier: reasoning | balanced | fast`, plain-language `## Inputs`, **zero** `$ARGUMENTS` syntax) and synced cleanly to every selected platform under `.claude/skills/company-*/` and `.agents/skills/company-*/`:

| IDE / Agent | Active Skills Folder | Generated Native Adapter | Safety Hook Support |
| --- | --- | --- | --- |
| **Claude Code** | `.claude/skills/` | `.claude-plugin/plugin.json` | `PreToolUse` hook (`Bash\|Edit\|Write\|MultiEdit`) |
| **Google Antigravity** | `.agents/skills/` | `.company-os/adapters/antigravity/plugin.json` | `PreToolUse` hook + multi-tier routing |
| **Cursor** | `.agents/skills/` | `.cursor/rules/company-os.mdc` | Behavioral `.company-os/SAFETY_POLICY.md` |
| **OpenAI Codex** | `.agents/skills/` | `.company-os/adapters/codex/agents.toml` | TOML agent permissions + policy directive |
| **GitHub Copilot** | `.agents/skills/` | `.company-os/adapters/copilot/copilot-instructions.md` | Workspace policy + `handoff.json` gate |

> Company OS tracks only its own managed skill directories in `.company-os/.sync-manifest.json`—any custom skills you already keep in `.claude/skills/` or `.agents/skills/` are never overwritten or deleted.

---

## Starter Presets & Zero-Token Vault

All 8 department suites live inside `.company-os/suites/`, which no IDE scans automatically. Enabling or disabling a suite copies or removes only that suite's `/company-*` folders from active IDE directories, dropping unused overhead to **0 tokens**:

| Preset | Included Suites | Active Skills | Est. Idle Tokens | Best For |
| --- | --- | ---: | ---: | --- |
| `build` | `core`, `eng-architect`, `product-design` | 9 | ~1,030 | Day-to-day feature engineering & UX design |
| `launch` | `core`, `marketing-growth`, `sales-gtm`, `product-design` | 10 | ~1,240 | Product launches, positioning, SEO/CRO & outbound |
| `board` | `core`, `exec-csuite`, `finance-cfo`, `legal-hr-ops` | 9 | ~1,150 | Strategy, unit economics, compliance & hiring |
| `solo-founder` | `core`, `eng-architect`, `product-design`, `marketing-growth`, `finance-cfo` | 12 | ~1,550 | End-to-end technical founder workflow |
| `minimal` | `core` | 4 | ~420 | Help guide, router, repo mapper & wave executor only |

Toggle suites dynamically at any time:

```bash
npx @prabin120/company-os enable finance-cfo    # Syncs /company-cfo-finance into active IDE folders
npx @prabin120/company-os disable finance-cfo   # Removes from active IDE folders (0 idle tokens; stays in vault)
npx @prabin120/company-os preset solo-founder   # Switches preset and refreshes company-router & company-help
```

---

## Full Company Roster (8 Suites, 18 Skills, 73 Playbooks)

Every suite pairs lean `SKILL.md` entrypoints (`<= 700` tokens) with rich on-demand playbooks under `references/` adapted strictly from permissive **MIT** and **Apache-2.0** upstream projects (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). Company OS brownfield grounding, read-only planner isolation, bounded Boardroom rules, and `.company-os/SAFETY_POLICY.md` **always override** upstream prose.

| Suite ID | Slash Skills (`/company-*`) | Roles Covered | Est. Idle Tokens | Playbooks |
| --- | --- | --- | ---: | ---: |
| `core` | `/company-help`, `/company-router`, `/company-repo-mapper`, `/company-wave-executor` | Help Guide, Router, Repo Mapper, Wave Executor, Safety Guard | ~420 | 6 |
| `eng-architect` | `/company-system-architect`, `/company-security-reviewer`, `/company-devops-lead` | System Architect, Security Reviewer, DevOps Lead | ~320 | 13 |
| `product-design` | `/company-product-strategist`, `/company-ui-ux-designer` | Product Strategist (CPO), UI/UX Designer | ~290 | 10 |
| `marketing-growth` | `/company-cmo-growth`, `/company-seo-cro-planner` | CMO / Growth Lead, SEO & CRO Planner | ~280 | 10 |
| `exec-csuite` | `/company-ceo-strategist`, `/company-coo-operations` | CEO Strategist, COO Operations | ~240 | 8 |
| `finance-cfo` | `/company-cfo-finance` | CFO / Unit Economics / FP&A | ~240 | 6 |
| `sales-gtm` | `/company-sales-gtm-lead`, `/company-revops-cs-lead` | CRO / Outbound / RevOps / Customer Success | ~250 | 9 |
| `legal-hr-ops` | `/company-legal-compliance-ops`, `/company-hr-people-ops` | Legal Triage, SOC2/GDPR Compliance, HR & SOPs | ~250 | 11 |

---

## Living Codebase Knowledge Base

`company-os map` builds a deterministic, zero-LLM map of your repository in `.company-os/knowledge/`:

- **`INDEX.md`** (~300–500 tokens): Feature index table read first by every specialist.
- **`<feature>.md`**: Per-feature summary listing sub-features, line counts, docstrings, and exported symbols:

```markdown
---
name: billing
description: Covers billing (3 files; key symbols: createCheckoutSession, handleWebhook, checkQuota).
features:
  - checkout
  - webhooks
  - limits
last_synced_commit: a1b2c3d
---

## Feature Details
- **checkout**: Creates Stripe checkout sessions for active plans.
- **webhooks**: Verifies Stripe signatures and syncs subscription status.
- **limits**: Enforces per-tier usage quotas across API routes.
```

Keep maps current after commits or worker waves without touching an LLM:

```bash
npx @prabin120/company-os map --incremental
```

---

## 3-Layer Hard Safety Guardrails

Company OS enforces three independent layers—**least-privilege planner rules**, **deterministic `PreToolUse` hooks** (`exit 2`), and **behavioral `SAFETY_POLICY.md` + `handoff.json` validation**:

| Action Category | Examples | `manual` Mode (Default) | `auto` Mode |
| --- | --- | --- | --- |
| **Safe Local Work** | Reading files, editing scoped `targetFiles` in `handoff.json`, unit tests, linters, `git status` / `git diff` | Allowed within worker scope | Allowed within worker scope |
| **High-Impact Local** | `git commit`, `npm install`, `prisma migrate dev`, touching `migrations/`, `auth/`, `billing/`, `infra/` | Pauses for `approve` | **Still requires explicit approval** when high-risk paths trigger |
| **Destructive / External** | `git push`, `git reset --hard`, `rm -rf`, `DROP`/`TRUNCATE`/`DELETE FROM`/`ALTER TABLE`, `prisma migrate deploy`, `drizzle-kit push`, `psql`/`mysql`/`mongosh` writes, `.env`/`.key`/`.pem` writes, `terraform apply`, `kubectl delete`, `npm publish`, external mutating `curl`, `sendmail` | **Hard-blocked** (`exit 2`) — agent outputs command for manual user review | **Hard-blocked** (`exit 2`) — never bypassed |

Test any command or file path deterministically via CLI:

```bash
npx @prabin120/company-os check-cmd "git status"                # exit 0 (allow)
npx @prabin120/company-os check-cmd "git commit -m 'feat: x'"   # exit 1 (require_approval)
npx @prabin120/company-os check-cmd "git push origin main"      # exit 2 (block)
npx @prabin120/company-os check-cmd --file ".env"               # exit 2 (block)
npx @prabin120/company-os check-cmd --file ".env.example"       # exit 0 (allow)
```

---

## Planning, Boardroom, Handoff Validation & Telemetry

```bash
# 1. Scaffold a grounded plan workspace + bounded peer requests
npx @prabin120/company-os plan-init billing-v2 \
  --title "Add Billing Webhooks" \
  --lead system-architect \
  --consult cfo-finance,security-reviewer \
  --knowledge billing,auth

# 2. Enforce the <=200-word anti-bloat brief limit for peer consultation
npx @prabin120/company-os boardroom-brief \
  --from system-architect \
  --to cfo-finance \
  --task billing-v2 \
  --brief "Assess unit-cost and idempotency risks for per-seat webhook metering." \
  --knowledge billing

# 3. Validate JSON Schema, disjoint targetFiles per wave, and safety/risk flags
npx @prabin120/company-os validate-handoff .company-os/plans/billing-v2/handoff.json --strict

# 4. Log token telemetry and inspect planner vs. worker cost savings
npx @prabin120/company-os telemetry log --type worker --tier balanced --input-tokens 6000 --output-tokens 1500
npx @prabin120/company-os telemetry report
```

---

## Optional Read-Only MCP Connectors

Install opt-in MCP server configs into `.company-os/connectors/` with zero hardcoded secrets (strictly `${ENV_VAR}` placeholders, verified by `company-os doctor`):

| Connector ID | Target Suites | Required Environment Variables |
| --- | --- | --- |
| `postgres-readonly` | `eng-architect`, `finance-cfo` | `${DATABASE_READONLY_URL}` |
| `stripe-readonly` | `finance-cfo`, `sales-gtm` | `${STRIPE_RESTRICTED_READONLY_KEY}` |
| `github-ops` | `eng-architect`, `product-design` | `${GITHUB_TOKEN}` |
| `analytics-posthog` | `product-design`, `marketing-growth` | `${POSTHOG_API_KEY}`, `${POSTHOG_HOST}` |
| `crm-hubspot` | `sales-gtm`, `exec-csuite` | `${HUBSPOT_PRIVATE_APP_TOKEN}` |

```bash
npx @prabin120/company-os connectors list
npx @prabin120/company-os connectors add stripe-readonly
npx @prabin120/company-os connectors remove stripe-readonly
```

---

## CLI Reference

| Command | Description |
| --- | --- |
| `company-os init` | Interactive wizard or flag-driven setup (`--yes`, `--preset`, `--suites`, `--ides`, `--approval`, `--no-fast-path`, `--skip-map`) |
| `company-os guide [topic]` | Interactive usage guide for this project (`workflow`, `skills`, `presets`, `safety`, `cli`) |
| `company-os help [topic]` | Quick-start guide with active `/company-*` prompt examples (use `--help` for raw CLI flags) |
| `company-os sync` | Re-sync vault suites to active IDE `/company-*` folders & adapters (cleans up legacy unprefixed names) |
| `company-os map [--incremental]` | Deterministic zero-LLM codebase feature map generator and git-diff updater |
| `company-os enable <suite...>` | Sync suite(s) from `.company-os/suites/` vault into active IDE directories |
| `company-os disable <suite...>` | Remove suite(s) from active IDE directories (0 idle tokens; `core` cannot be disabled) |
| `company-os preset <preset-id>` | Apply a starter preset (`build`, `launch`, `board`, `solo-founder`, `minimal`) |
| `company-os approval <manual\|auto>` | Switch default plan verification mode (hard safety guardrails stay ON) |
| `company-os status` | Display active IDEs, enabled/dormant suites, `/company-*` skills, idle tokens & safety mode |
| `company-os check-cmd <cmd...>` | Evaluate command or `--file <path>` safety policy (`0` allow, `1` approval, `2` block) |
| `company-os safety-hook` | Stdin JSON `PreToolUse` safety hook for Claude Code and Antigravity (`exit 2` on block) |
| `company-os plan-init <task-id>` | Scaffold `.company-os/plans/<task-id>/` (`plan.md`, `handoff.json`, and advisory briefs) |
| `company-os boardroom-brief` | Enforce `<= 200`-word peer brief limit and render a compact advisory request |
| `company-os validate-handoff <path>` | Validate `handoff.json` + saved `plan.md` presence/population (`--strict`), disjoint waves & safety |
| `company-os telemetry log \| report` | Record execution events and inspect idle/worker token & cost savings |
| `company-os doctor` | Audit cross-IDE sync, zero-token isolation, skill budgets, `references/`, adapters & connectors |
| `company-os connectors <subcmd>` | `list`, `add <id>`, or `remove <id>` for optional read-only MCP connector templates |

Global flags: `--cwd <dir>`, `--json`, `--help` (`-h`), `--version` (`-v`).

---

## Runtime Project Layout

After running `company-os init`, your repository contains:

```text
.company-os/
├── config.json                     # Enabled suites, IDEs, approvalMode, safety & boardroom rules
├── SAFETY_POLICY.md                # Active behavioral safety policy across all IDEs
├── UPSTREAM_SOURCES.json           # Pinned provenance for adapted MIT/Apache-2.0 playbooks
├── knowledge/
│   ├── INDEX.md                    # Compact codebase map index (< 500 tokens)
│   └── <feature>.md                # Per-feature symbol & file summaries
├── plans/<task-id>/
│   ├── plan.md                     # Human-readable plan + bounded Advisory Notes
│   └── handoff.json                # Validated disjoint worker wave contract
├── suites/                         # Local vault storing ALL 8 suites (0 idle tokens when disabled)
├── connectors/                     # Opt-in read-only MCP connector templates (when added)
├── telemetry/events.jsonl          # Token/cost & safety telemetry log
├── schemas/handoff.schema.json     # JSON Schema Draft 2020-12 contract
└── adapters/                       # Native manifests for Antigravity, Codex, and Copilot
.claude-plugin/plugin.json          # Native Claude Code plugin + PreToolUse safety hook
.claude/skills/company-*/           # Active skills for Claude Code (enabled suites only)
.agents/skills/company-*/           # Active skills for Antigravity, Cursor, Codex & Copilot
.cursor/rules/company-os.mdc        # Native Cursor workspace rule
```

---

## Credits & Acknowledgements

Company OS builds on playbooks and engineering methodologies from the open-source AI agent community.

### Adapted Playbook Sources (MIT & Apache-2.0)

| Repository | License | Adapted Playbooks | Target Suites |
| --- | --- | ---: | --- |
| [`obra/superpowers`](https://github.com/obra/superpowers) | MIT | 4 | `core` |
| [`wshobson/agents`](https://github.com/wshobson/agents) | MIT | 11 | `core`, `eng-architect`, `product-design` |
| [`aj-geddes/claude-code-bmad-skills`](https://github.com/aj-geddes/claude-code-bmad-skills) | MIT | 2 | `eng-architect`, `product-design` |
| [`anthropics/knowledge-work-plugins`](https://github.com/anthropics/knowledge-work-plugins) | Apache-2.0 | 22 | `product-design`, `exec-csuite`, `finance-cfo`, `sales-gtm`, `legal-hr-ops` |
| [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | 3 | `product-design` |
| [`coreyhaines31/marketingskills`](https://github.com/coreyhaines31/marketingskills) | MIT | 8 | `marketing-growth` |
| [`w95/awesome-claude-corporate-skills`](https://github.com/w95/awesome-claude-corporate-skills) | MIT | 6 | `exec-csuite`, `finance-cfo`, `legal-hr-ops` |
| [`EveryInc/charlie-cfo-skill`](https://github.com/EveryInc/charlie-cfo-skill) | MIT | 2 | `finance-cfo` |
| [`LeadMagic/gtm-skills`](https://github.com/LeadMagic/gtm-skills) | MIT | 1 | `sales-gtm` |
| [`gtmagents/gtm-agents`](https://github.com/gtmagents/gtm-agents) | Apache-2.0 | 2 | `sales-gtm` |

### Architectural Inspiration (Concepts Only)

- [`bmad-code-org/BMAD-METHOD`](https://github.com/bmad-code-org/BMAD-METHOD) — interactive setup wizard and structured role-based planning concepts
- [`Graphify-Labs/graphify`](https://github.com/Graphify-Labs/graphify) — deterministic local codebase knowledge mapping concepts
- [`vercel-labs/skills`](https://github.com/vercel-labs/skills) — open cross-IDE `SKILL.md` packaging and discovery conventions

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for exact pinned upstream commits, copyright statements, modification summaries, and full MIT / Apache-2.0 license texts.

---

## Contributing & Community

Contributions are welcome — from new read-only MCP connectors and IDE adapters to deterministic `repo-mapper` symbol extractors and playbooks:

- Read **[CONTRIBUTING.md](CONTRIBUTING.md)** for local setup, the 700-token `SKILL.md` budget, zero-`$ARGUMENTS` rules, and MIT/Apache-2.0 attribution guidelines.
- Browse **[Good First Issues](https://github.com/Prabin120/company-os/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)** to jump in.
- Ask questions, share ideas, or showcase workflows in **[GitHub Discussions](https://github.com/Prabin120/company-os/discussions)**.

---

## Development, Releases & License

```bash
git clone https://github.com/Prabin120/company-os.git
cd company-os
npm install
npm run typecheck
npm test
npm run verify:pack
```

- **Automated Releases**: Pushes of `v*` tags or GitHub Actions **Run workflow** (`release.yml`) run full CI tests, bump versions + sync `manifests/`, publish to npm with **OIDC Provenance**, and create a GitHub Release. See [docs/PUBLISHING.md](docs/PUBLISHING.md).
- **Third-Party Attribution**: See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [templates/UPSTREAM_SOURCES.json](templates/UPSTREAM_SOURCES.json).
- **License**: [MIT](LICENSE)
