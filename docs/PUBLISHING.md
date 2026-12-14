# Publishing & Marketplace Release Guide

Company OS publishes as a zero-runtime-dependency npm package (`npx @prabin120/company-os`, installing the `company-os` binary) alongside marketplace manifests for Claude Code, Google Antigravity, and `skills.sh`.

## 1. Automated GitHub -> npm Release Sync (Recommended)

Releases are automated by [`.github/workflows/release.yml`](../.github/workflows/release.yml) using **npm Trusted Publishing (OIDC)** with provenance attestations.

### One-Time npmjs.com Setup
1. Open your package page on `npmjs.com`: **@prabin120/company-os** -> **Settings** -> **Trusted Publisher** -> **GitHub Actions**.
2. Enter:
   - **Organization or user**: `Prabin120`
   - **Repository**: `company-os`
   - **Workflow filename**: `release.yml`
   - **Environment name**: *(leave blank)*
3. Optional fallback: if you prefer classic token auth instead of OIDC, store a granular automation token as GitHub Actions secret `NPM_TOKEN`.

### Publishing a New Release
- **Option A — One-Click GitHub Actions Button**:
  1. Go to GitHub -> **Actions** -> **Release to npm** -> **Run workflow**.
  2. Pick `patch`, `minor`, or `major` and click **Run workflow**.
  3. GitHub automatically runs `typecheck`, `npm test`, bumps `package.json` + syncs all 3 `manifests/*.json` files, pushes the commit & `vX.Y.Z` tag, publishes to npm with `--provenance`, and creates a GitHub Release.
- **Option B — Local Tag Push**:
  ```bash
  npm version patch
  git push origin main --follow-tags
  ```

## 2. Manual Pre-Release Verification

Run all automated checks locally before tagging or publishing:

```bash
npm ci
npm run typecheck
npm test
npm run verify:pack
```

Verify that `npm pack --dry-run` includes `dist/`, `templates/`, `manifests/`, `docs/`, `README.md`, `LICENSE`, and `THIRD_PARTY_NOTICES.md`, and excludes `src/`, `tests/`, `.company-os/`, and `node_modules/`.

Verify installation in an isolated temporary directory after publishing:

```bash
npx --yes @prabin120/company-os@latest --version
```

## 3. Submit to `skills.sh`

- Point the `skills.sh` submission to `https://github.com/Prabin120/company-os` with index metadata in `manifests/skills-sh.json`.
- Confirm all 18 skills parse with valid `name`, `description`, and `tier` frontmatter and contain zero IDE-specific `$ARGUMENTS` placeholders.

## 4. Submit to Claude Code & Antigravity Marketplaces

- **Claude Code Marketplace**: Submit `manifests/claude-code-marketplace.json` referencing `.claude-plugin/plugin.json` generation and the `PreToolUse` safety hook.
- **Google Antigravity Marketplace**: Submit `manifests/antigravity-marketplace.json` referencing `.agents/skills` sync and `.company-os/adapters/antigravity/plugin.json`.
