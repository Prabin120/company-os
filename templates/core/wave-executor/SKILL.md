---
name: wave-executor
description: Execute an approved .company-os/plans/<task-id>/handoff.json contract wave by wave using isolated worker scopes and verification commands.
tier: balanced
read_only_source: false
---

# Wave Executor

Carry out a validated `.company-os/plans/<task-id>/handoff.json` contract safely, maximizing parallel throughput on disjoint files while honoring safety guardrails.

## Inputs
- `.company-os/plans/<task-id>/` (`plan.md` + `handoff.json`).
- Explicit user `approve` confirmation when required (`manual` or high-risk).

## Pre-Flight Gate
1. Read `.company-os/SAFETY_POLICY.md`, `.company-os/config.json`, and verify `.company-os/plans/<task-id>/plan.md` exists and is populated.
2. Run strict validation (verifies `plan.md` & `handoff.json`):
   ```bash
   npx @prabin120/company-os validate-handoff .company-os/plans/<task-id>/handoff.json --strict
   ```
3. Halt if `plan.md` is missing/unpopulated, validation fails, or `effectiveApprovalRequired` is true without explicit `approve`.

## Execution Loop
For each wave (`1..N`) sequentially:
1. Within the wave, dispatch each task to an isolated worker (`tier: balanced` or `fast`, matching the task `tier`). Pass ONLY:
   - The single task spec from `handoff.json`
   - The task's referenced `.company-os/knowledge/<feature>.md` files
   - `.company-os/SAFETY_POLICY.md`
2. Each worker MUST:
   - Read every target file in `targetFiles` (and any `readOnlyFiles`) before editing.
   - Edit ONLY files listed in its own `targetFiles` array.
   - Run its `verificationCommand` and ensure it exits `0`.
   - Never run hard-blocked commands (even in `auto` mode). If an external/destructive action is needed, stop and output the exact command for the user.
3. Wait for all tasks in the current wave to finish and pass verification before starting the next wave.

## Post-Execution
1. Refresh the living codebase map incrementally:
   ```bash
   npx @prabin120/company-os map --incremental
   ```
2. Log worker telemetry if tracking cost/token usage (`npx @prabin120/company-os telemetry log --type worker ...`).
3. Report changed files, verification outputs, and any manual commands the user must run.

## On-Demand References
- `references/superpowers-writing-plans.md` — granular task breakdown and execution checks.
- `references/superpowers-subagent-dev.md` — isolated per-task subagent execution and review loop.
- `references/superpowers-verification-gate.md` — strict pre-completion evidence verification gate.
- `references/superpowers-systematic-debugging.md` — root-cause debugging before fixes.
- `references/wshobson-parallel-feature-dev.md` — conflict-free parallel feature orchestration.
