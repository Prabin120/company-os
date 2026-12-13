# Positioning & Go-To-Market Launch Playbook

Load this reference during `cmo-growth` planning to align messaging, launch tiers, and growth experiments with actual shipped features.

## 1. Codebase-Grounded Positioning Canvas
Complete each field strictly from inspected `.company-os/knowledge/` capabilities:
1. **Competitive Alternatives**: What the ICP uses today (spreadsheets, manual scripts, legacy tools).
2. **Unique Shipped Capabilities**: Concrete features verified in code (e.g., API endpoints, automations, integrations—never roadmap vaporware).
3. **Customer Value**: Quantifiable time saved, risk reduced, or revenue unlocked by those capabilities.
4. **Best-Fit ICP**: Team size, role, stack, and trigger event where value is immediate.
5. **Market Category**: Clear frame of reference buyers already search for.

## 2. Launch Tiering & Channel Plan
- **Tier 1 (Flagship Launch)**: Positioning memo, landing page hero/pricing updates, changelog/blog, demo script, lifecycle emails (drafted to files; never auto-sent).
- **Tier 2 (Feature Release)**: Release note, docs update, targeted customer segment announcement, in-app banner copy.
- **Tier 3 (Incremental Improvement)**: Changelog entry and customer-success enablement snippet.

## 3. Growth Experiment Card & Data Assumptions
Every growth plan must separate **Verified Repo Facts** from **Data Assumptions** (CAC, traffic, conversion rates, LTV) and define:
- **Hypothesis**: `Changing <element/channel> for <ICP> will lift <activation/conversion metric> because <mechanism>.`
- **Instrumentation**: Exact in-app events (`targetFiles` in `handoff.json`) needed to measure outcome.
- **Safety Boundary**: Agents output copy, landing PRs, and manual publish steps—never send mass emails, publish social posts, or launch paid ads autonomously.
