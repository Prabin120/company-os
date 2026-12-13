# Brownfield PRD & Prioritization Frameworks

Load this reference when scoping new features, writing PRDs, or cutting scope for fast execution.

## 1. Brownfield-First Lean PRD Structure (Embed in `plan.md`)
1. **Problem & Evidence**: Specific user pain or business bottleneck + files/routes currently affected (from `.company-os/knowledge/`).
2. **Codebase Reality Check**: Existing data models, endpoints, UI components, and quotas that already exist vs. true gaps.
3. **Non-Goals (Explicit Cuts)**: 3–5 adjacent capabilities intentionally excluded from this phase to prevent scope creep.
4. **User Stories & Acceptance Criteria**:
   - Format: `Given <state>, When <user action>, Then <observable outcome>`.
   - Cover unhappy paths: invalid input, quota exceeded, permission denied, empty state.
5. **Instrumentation & Success Metrics**: Exact analytics/telemetry events to verify adoption without fabricating baseline metrics (note missing actuals under **Data Assumptions**).

## 2. RICE Prioritization Rubric (Codebase-Grounded)
Score candidate initiatives `1–5` (or realistic estimates) and rank by `(Reach * Impact * Confidence) / Effort`:
- **Reach**: Estimated affected users/accounts in a release cycle.
- **Impact**: `3` massive, `2` high, `1` medium, `0.5` low.
- **Confidence**: `1.0` confirmed in code/user data, `0.8` strong hypothesis, `0.5` unvalidated assumption.
- **Effort (Grounded in `knowledge/`)**: Count affected feature modules, DB/auth risk flags, and wave count—never guess effort without checking `.company-os/knowledge/INDEX.md`.

## 3. MVP Scope-Cutting Heuristics
- Ship manual or CLI/admin triggers before building full self-serve settings UIs if user count is small.
- Reuse existing auth/billing entitlements before inventing new plan tiers.
- Split risky migrations or third-party integrations into a dedicated gated wave.
