# ADR-0006: Add a dark theme with a nav toggle

**Status:** Accepted
**Date:** 2026-12-02
**Deciders:** Darya

---

## Context

v1 was light only; dark mode was a recorded non-goal, with the token layer built so it could be added later as a value swap ([ADR-0002](ADR-0002-tailwind-v4-tokens.md)). The 2026-12 restyle gave Home an interactive dot-matrix hero after johnyvino.com, whose hero is black. Darya chose to add a dark theme to the whole site rather than paint one black band on a light site.

## Decision

- Two themes, light and dark. The dark palette is apple.com's own dark values, checked for contrast in [docs/02-design-tokens.md](../02-design-tokens.md) §1a.
- `data-theme` on `<html>` decides. It is set before first paint by a sub-1 KB inline script in `<head>`: the visitor's stored choice if any, otherwise `prefers-color-scheme`.
- A two-state toggle in the nav (`theme.ts`) switches and stores the choice in `localStorage`.
- Without JavaScript the dark values still apply under `prefers-color-scheme: dark`, and the toggle is hidden.
- Switching is instant; nothing transitions colour.

## Alternatives considered

- **Follow the system only, no toggle.** No JavaScript, but a visitor on a light system cannot see the dark hero Darya chose. Rejected.
- **Three-state toggle (system / light / dark).** More faithful to OS settings, but a third state needs a menu or a cycling button that has to explain itself. Following the system until the first click covers the need.
- **Black hero band on a light-only site.** Cheapest, but the hero would be the only dark surface, and the nav's translucent white over black reads badly.

## Consequences

- Two more client modules (`theme.ts` and the hero's `hero-dots.ts`) and one inline script. The per-page JS budget stays 15 KB.
- Every contrast pair, axe run and visual baseline now exists twice. The test matrix gains `dark` and `dark-mobile` Playwright projects.
- Screenshots in project pages are not swapped per theme.
- The "exactly three client modules" rule in the project's working notes becomes five. (A sixth, `copy-email.ts` on Contact, came on 2026-12-04, and a seventh, `featured-scroll.ts` on Home and `/projects`, on 2026-12-05; see docs/03-components.md §4.1 and §4.4. An eighth, `page-loader.ts`, came on 2026-12-18; see docs/04-motion.md §3b.)
