# Publishing & Marketplace Release Guide

Company OS publishes as a zero-runtime-dependency npm package (`npx @prabin120/company-os`, installing the `company-os` binary) alongside marketplace manifests for Claude Code, Google Antigravity, and `skills.sh`.

## 1. Pre-Release Verification

Run all automated checks locally before tagging or publishing:

```bash
npm ci
npm run typecheck
npm test
npm run verify:pack
```

Verify that `npm pack --dry-run` includes `dist/`, `templates/`, `manifests/`, `docs/`, `README.md`, `LICENSE`, and `THIRD_PARTY_NOTICES.md`, and excludes `src/`, `tests/`, `.company-os/`, and `node_modules/`.

## 2. Publish to npm (`npx @prabin120/company-os`)

Note: `npm publish` is intentionally hard-blocked by Company OS AI safety guardrails and must be executed manually by a maintainer:

```bash
npm login
npm publish --access public
```

Verify installation in an isolated temporary directory:

```bash
npx --yes @prabin120/company-os@latest --version
```

## 3. Submit to `skills.sh`

- Point the `skills.sh` submission to `https://github.com/Prabin120/company-os` with index metadata in `manifests/skills-sh.json`.
- Confirm all 13 skills parse with valid `name`, `description`, and `tier` frontmatter and contain zero IDE-specific `$ARGUMENTS` placeholders.

## 4. Submit to Claude Code & Antigravity Marketplaces

- **Claude Code Marketplace**: Submit `manifests/claude-code-marketplace.json` referencing `.claude-plugin/plugin.json` generation and the `PreToolUse` safety hook.
- **Google Antigravity Marketplace**: Submit `manifests/antigravity-marketplace.json` referencing `.agents/skills` sync and `.company-os/adapters/antigravity/plugin.json`.
