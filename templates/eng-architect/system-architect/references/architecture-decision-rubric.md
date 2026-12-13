# Architecture Decision & Disjoint Wave Rubric

Use this playbook on demand during `system-architect` planning (`tier: reasoning`). Keep all discoveries grounded in `.company-os/knowledge/INDEX.md` and the 1–2 relevant `<feature>.md` maps.

## 1. Brownfield Integration Checklist
Before proposing new modules or dependencies:
1. Identify existing entrypoints, shared types, error formats, and storage layers in `.company-os/knowledge/<feature>.md`.
2. Reuse existing utilities and conventions instead of introducing duplicate patterns.
3. Explicitly list backward-compatibility boundaries (API payloads, DB columns, CLI flags, env vars).
4. Flag any touched `db_migration`, `auth`, `billing`, `secrets`, or `infra` paths in `handoff.json`.

## 2. Lightweight ADR Template (Embed in `plan.md`)
- **Context**: Concrete constraint or scaling/reliability bottleneck observed in inspected files.
- **Options Considered**: 2–3 viable designs with pros, cons, and token/infra cost trade-offs.
- **Decision**: Chosen option and why it minimizes blast radius in the current codebase.
- **Consequences & Rollback**: Reversible steps, feature flags, and fallback plan.

## 3. API & Data Contract Standards
- **Idempotency**: Require idempotency keys or deduplication IDs on webhook handlers, billing mutations, and background job retries.
- **Pagination & Limits**: Enforce explicit page size bounds on list endpoints; never return unbounded table scans.
- **Error Envelopes**: Preserve the codebase's existing HTTP/RPC error structure (`code`, `message`, safe `details` without stack traces in production).
- **Schema Evolution (Expand–Contract)**:
  1. Wave 1: Add nullable columns or backward-compatible readers/writers.
  2. Wave 2: Backfill or switch readers once verified.
  3. Wave 3 (separate human-approved migration): Remove legacy columns only after zero active references.

## 4. Disjoint-File Wave Decomposition (`handoff.json`)
- **Wave 1 (Contracts & Shared Types)**: Edit shared interfaces/schemas first so downstream workers compile cleanly.
- **Wave 2 (Disjoint Implementation)**: Split parallel workers by module/directory so no two tasks in the same wave share a file or directory prefix.
- **Wave 3 (Integration & Tests)**: Place cross-module tests and docs in a later wave with `readOnlyFiles` referencing Wave 1–2 outputs.
- **Model Routing**: Assign `tier: fast` to mechanical edits, docs, and unit test scaffolding; `tier: balanced` to multi-function feature implementation.
