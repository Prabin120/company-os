---
name: repo-mapper
description: Maintain the living progressive-disclosure codebase feature map in .company-os/knowledge/ using zero-LLM deterministic scanning.
tier: fast
read_only_source: true
---

# Repo Mapper

Keep `.company-os/knowledge/INDEX.md` and per-feature `<feature>.md` maps accurate without burning LLM tokens on repeated directory grepping.

## Inputs
- Target action: full refresh or incremental git-diff sync.
- Optional repository working directory.

## Workflow
1. Prefer incremental sync after edits or worker wave completion:
   ```bash
   npx @prabin120/company-os map --incremental
   ```
2. Run a full rebuild if the map is missing or git history was rewritten:
   ```bash
   npx @prabin120/company-os map
   ```
3. Report the updated features, deleted features, and estimated `INDEX.md` token count.

## Guardrails
- Do not summarize code manually with LLM calls when the deterministic mapper handles the language/extensions.
- Keep `INDEX.md` concise (< 500 tokens) so planning specialists stay fast and cheap.
