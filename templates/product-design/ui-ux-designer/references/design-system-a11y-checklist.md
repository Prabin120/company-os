# Design System & WCAG 2.2 AA Accessibility Checklist

Load this reference when designing flows, layout specs, or UI component changes.

## 1. Complete UI State Matrix
Every screen or async widget specified in `plan.md` must define all relevant states:
- **Default / Populated**: Clear visual hierarchy, primary CTA prominence, concise scannable copy.
- **Loading**: Skeleton or non-jarring indicator preserving layout dimensions (avoid CLS).
- **Empty**: Actionable guidance + primary CTA explaining how to create or import the first item.
- **Error / Retry**: Human-readable recovery message + safe retry action (never expose raw stack traces).
- **Permission / Quota Blocked**: Clear explanation of missing role or plan limit with upgrade/contact path.

## 2. Accessibility (WCAG 2.2 AA) Verification
- **Semantic Landmarks & Headings**: One `<h1>` per view, logical heading order (`h1 -> h2 -> h3`), `<button>` for actions and `<a href>` for navigation.
- **Keyboard & Focus**: Every interactive element reachable via `Tab`, activatable via `Enter`/`Space`, and visibly focused (`focus-visible` ring). Escape closes modals/popovers and restores focus.
- **Contrast & Sizing**: Minimum `4.5:1` text contrast (`3:1` for large text and UI controls); `>= 44x44px` comfortable touch targets on mobile.
- **Forms & Live Regions**: Explicit `<label>` associations, inline `aria-describedby` error text, and `aria-live="polite"` for async status banners/toasts.

## 3. Existing Design-Token Reuse
- Inspect existing CSS variables, Tailwind config, or component primitives in `.company-os/knowledge/` before specifying new colors, fonts, spacing, or icon packs.
- Verify responsive behavior across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`).
