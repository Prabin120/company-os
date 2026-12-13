# Technical SEO & Conversion Rate Optimization (CRO) Audit

Load this reference when auditing web pages, routing, metadata, or signup/checkout conversion flows.

## 1. Technical SEO Checklist (Codebase Audit)
Inspect layout templates, route handlers, and static/public configs for:
- **Metadata**: Unique `<title>` (~50–60 chars), `<meta name="description">` (~140–160 chars), canonical URLs (`<link rel="canonical">`), and OpenGraph/Twitter cards.
- **Crawl & Index Controls**: Valid `robots.txt`, dynamic or static `sitemap.xml`, `noindex` on private/auth/admin routes, clean 301 vs 302 redirects.
- **Structured Data**: Valid JSON-LD (`Organization`, `SoftwareApplication`, `FAQPage`, `Article`) matching visible page content.
- **Semantic & Performance Risks**: Server-rendered primary copy for indexable pages, `alt` attributes on meaningful images, explicit image dimensions, and avoiding render-blocking third-party scripts.

## 2. CRO Funnel Friction Checklist
Audit key conversion surfaces (Landing Hero, Pricing Page, Signup/Onboarding, Checkout):
1. **Above-the-Fold Clarity**: Does the headline state who it's for, what it does, and the primary outcome in under 5 seconds?
2. **Friction Audit**: Count required fields before first value ("aha" moment); eliminate non-essential fields or defer them post-signup.
3. **Trust & Risk Reversal**: Surface transparent pricing, quota limits (verified against billing code), security/privacy guarantees, and clear error feedback.
4. **CTA Hierarchy**: One unambiguous primary action per viewport; secondary actions visually subordinate.

## 3. Experiment Specification
For every recommended copy or funnel change:
- Map edits to disjoint `targetFiles` in `handoff.json`.
- Pair each change with automated build/link/HTML validation as `verificationCommand`.
- List unverified traffic/conversion baselines under **Data Assumptions**.
