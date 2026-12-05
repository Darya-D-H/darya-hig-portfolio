# Test and Verification Plan

**Status:** Draft, awaiting approval

A static portfolio has almost no business logic, so a line-coverage target would be a vanity number. What can actually break here is different: layout at odd widths, keyboard paths, focus visibility, motion preferences, image weight, and content that is longer than the designer imagined. The plan is built around those.

---

## 1. The verification gate

```bash
npm run verify
```

Runs, in order, stopping at the first failure:

1. `prettier --check .`
2. `eslint .`
3. `astro check && tsc --noEmit`
4. `vitest run`
5. `astro build`

Nothing is committed unless this passes. CI runs the same command on every push and pull request, so local and CI results cannot diverge.

E2E, accessibility, visual and Lighthouse suites are separate because they need a built site and a browser. They run on pull requests and before any release. In CI, the `e2e` job runs the full Playwright matrix, axe scans included, on every pull request and every push to `main`, beside the `verify` job.

---

## 2. Static analysis

| Check          | Tool                                          | Catches                                                             |
| -------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| Formatting     | Prettier + `prettier-plugin-astro`            | Inconsistent formatting, unsorted Tailwind classes                  |
| Linting        | ESLint + `eslint-plugin-astro`                | Unused code, bad patterns                                           |
| Markup a11y    | `eslint-plugin-jsx-a11y` via the Astro plugin | Missing `alt`, click handlers on non-interactive elements, bad ARIA |
| Types          | `astro check`, `tsc --noEmit`                 | Prop mismatches, content-schema violations                          |
| Content schema | Zod, at build time                            | Missing or mistyped front-matter fields, bad image paths            |
| Dead links     | `astro build`                                 | Broken `getStaticPaths` references                                  |

### Custom checks

Two small scripts, because these are project-specific rules that no off-the-shelf linter knows about:

**`npm run check:tokens`** — greps the component tree for Tailwind arbitrary-value syntax (`text-[`, `p-[`, `bg-[#`, `duration-[`, `rounded-[`) and fails if any is found. This is the mechanical enforcement of the no-arbitrary-values rule from [ADR-0002](adr/ADR-0002-tailwind-v4-tokens.md); without it the rule depends entirely on a human noticing.

**`npm run check:todo`** — fails when `TODO:` appears in `src/content/` or `src/pages/` **and** the `--prod` flag is set. Without the flag it lists every placeholder by file and line and passes. Placeholder copy is meant to exist during the build phase and never to ship. Part of the release checklist, not of `verify`. `npm run check:todo --prod` hands the flag to npm rather than the script; the script reads it from npm's `npm_config_prod` as well, so that form and `npm run check:todo -- --prod` both work.

---

## 3. Unit tests — Vitest

Lives in `tests/unit/`. There are only a handful of pure functions, and each gets tests for its edge cases rather than its happy path.

| Module            | Cases                                                                                                                                                                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/seo.ts`      | Title composition; a title already ending in the suffix is not doubled; a description longer than 160 characters is truncated at a word boundary, not mid-word; special characters pass through unchanged, because Astro escapes attribute values and escaping them in `seo.ts` as well would double-escape |
| `lib/reveal.ts`   | Stagger delay is `min(index, 4) * 80`; index 0 → 0ms; index 5 and index 9 both → 320ms (the cap)                                                                                                                                                                                                            |
| `lib/menu.ts`     | Focus-trap index arithmetic: wrapping forward from the last element, wrapping backward from the first, behaviour with a single focusable element                                                                                                                                                            |
| `lib/lightbox.ts` | Index clamping at both ends; `next` at the last index does not advance; the announcement string is 1-based (`Image 1 of 6`, never `Image 0 of 6`)                                                                                                                                                           |
| Content images    | Every image path in every content file's front matter exists. Astro only resolves an `image()` path when a page renders it, so without this a draft's broken path would build cleanly                                                                                                                       |
| `lib/projects.ts` | `getAdjacent`: first project has no `prev`, last has no `next`, a middle one has both; a single-project list has neither; drafts are skipped as neighbours; an unknown slug throws. Duplicate `order` values throw and name both files                                                                      |

| `lib/hero-dots.ts` (2026-12-02) | Sampling: a filled square of side 40 at pitch 4 gives 100 dots, an empty shape gives none; repel: a dot at the pointer moves, a dot exactly at the radius does not; spring: a displaced dot settles within 0.1px in under 60 steps and never overshoots by more than 1px; frame-time scaling: two 8ms steps ≈ one 16ms step |
| `lib/theme.ts` (2026-12-02) | A toggle stores the choice and dispatches `themechange`; `localStorage` throwing still toggles; `aria-pressed` and the `theme-color` metas follow the toggle; the button is unhidden and bound once however often `initTheme` runs. `revealTheme` calls `setTheme` directly under reduced motion and without `startViewTransition`; otherwise it centres the circle on the toggle with the farthest corner as radius, and a second switch mid-reveal keeps the `theme-reveal` class until the latest finishes. The first theme (stored `dark` beats a light system, no stored value follows the system) is chosen by the inline head script, so `theme.spec.ts` checks it in a browser |
| `usedIn()` in `lib/projects.ts` (2026-12-02) | Per docs/06 §3: case, whitespace, near miss, drafts, order |
| `scripts/contrast.mjs` (2026-12-02) | The dark block's values stay out of the light palette; dark lays them over light, so `--color-white` keeps its value; a missing dark block throws instead of passing |

The off-by-one cases are listed explicitly because they are the bugs that actually occur in focus traps and carousels.

---

## 4. End-to-end tests — Playwright

Lives in `tests/e2e/`. Run against the built site via `npm run preview`. Set `E2E_BASE_URL` to run the same suite against a deployed site instead, with no local build (for example `E2E_BASE_URL=https://darya-dler.com`, roadmap task 7.6).

### Projects (browser × preference matrix)

| Project            | Browser  | Viewport   | Notes                                      |
| ------------------ | -------- | ---------- | ------------------------------------------ |
| `desktop-chromium` | Chromium | 1440 × 900 |                                            |
| `desktop-webkit`   | WebKit   | 1440 × 900 | Closest available proxy for Safari         |
| `desktop-firefox`  | Firefox  | 1440 × 900 |                                            |
| `tablet`           | WebKit   | 768 × 1024 | Lands between the 735 and 1069 breakpoints |
| `mobile`           | WebKit   | 390 × 844  | iPhone-class                               |
| `mobile-small`     | WebKit   | 320 × 568  | The Reflow floor                           |
| `reduced-motion`   | Chromium | 1440 × 900 | `reducedMotion: "reduce"`                  |
| `dark`             | Chromium | 1440 × 900 | `colorScheme: "dark"` (added 2026-12-02)   |
| `dark-mobile`      | WebKit   | 390 × 844  | `colorScheme: "dark"`                      |

Running reduced motion as a Playwright project rather than a manual toggle is what makes it get tested at all. It is otherwise the first thing forgotten.

### Specs

**`navigation.spec.ts`**

- Every nav link reaches the right page.
- The wordmark returns to Home from every page.
- The active page's nav link carries `aria-current="page"`.
- The footer nav matches the header nav.
- The 404 page renders with nav and footer intact. Its `h1` is the plain-language message, not the code. `Go to Home` is an `<a href="/">` (not a `<button>`, and not styled with the `Button` component) that reaches Home and is at least 44px tall. `Error 404` comes after the button in DOM order. The page carries `noindex` and is absent from the sitemap.
- Contact and Footer social links point at exactly the URLs in `src/site.config.ts`, so neither page hardcodes them.

**`mobile-menu.spec.ts`** — at 390px:

- The trigger has `aria-expanded="false"` initially.
- Clicking opens the panel and sets `aria-expanded="true"`.
- Focus lands on the first link in the panel.
- The open menu fills the viewport below the nav bar, and the menu button, now an X, is still a 44 × 44px target.
- `Tab` from the last link wraps to the wordmark; `Shift+Tab` from the wordmark wraps to the last link.
- Tapping the X closes the menu and leaves focus on the button.
- `Escape` closes the panel **and returns focus to the trigger**.
- Background content is inert while open, apart from the nav bar: a `Tab` press does not land on anything outside the bar and the panel.
- `<body>` does not scroll while open.
- Resizing above 735px while open closes the panel.

**`lightbox.spec.ts`** — on a project page with a gallery:

- Clicking a thumbnail opens the dialog at that index.
- Focus moves to the close button.
- `ArrowRight` / `ArrowLeft` move between images.
- Prev is disabled at the first image, next at the last.
- The live region announces `Image N of M`.
- `Escape` closes **and returns focus to the thumbnail that was clicked**, not to the top of the page.
- Clicking the scrim closes it.
- A project with no gallery renders no gallery section and no empty band.

**`reveal.spec.ts`**

- Elements below the fold start at opacity 0 and reach opacity 1 after scrolling into view.
- An element that has revealed does not re-animate when scrolled away from and back.
- **Hero content is at full opacity on load**, never animated; the signature is the one exception and is checked as drawn under reduced motion.
- In the `reduced-motion` project, every `[data-reveal]` element is at opacity 1 immediately, without scrolling.
- With JavaScript disabled, all content is visible.

**`view-transitions.spec.ts`**

- Navigating Home → Projects → a project detail page and back leaves the nav and footer in place.
- **Scroll reveal still works after a client-side navigation.** This is the specific bug that `astro:page-load` exists to prevent, and it is invisible on a hard reload.
- The menu still opens after a client-side navigation (listeners re-bound, and not double-bound).

**`targets.spec.ts`**

- Every `a`, `button` and `[role="button"]` on every page has a bounding box of at least 44 × 44 px.
- Adjacent interactive elements are at least 8px apart.
- Measured the way WCAG 2.5.8 allows: a link inside a sentence is exempt (its size is the line of text); a row's title link is measured by the row, which its `::after` covers; a `Used in` project link on the Skills page is measured on its own and must reach 44px through padding; a visually hidden element is skipped, and the skip link is measured separately, when focused.

**`content.spec.ts`**

- All six projects have a detail page reachable from the `/projects` list.
- Home shows exactly three featured rows, the hero contains only the signature and the role line inside the `<h1>`, and the `<h1>`'s accessible name is `Darya, Software Developer`.
- Every project detail page shows the Challenge, Solution and Outcome rows, each a `<section>` labelled by its h2; optional rows are absent, not empty, when their data is missing.
- The Skills page lists `Used in` links only for skills a published project actually uses, in list order, and each link resolves to that project's page; an unused skill shows its name alone. Home's skills teaser is plain text: its only link is `All skills ›`.
- Home renders exactly three featured projects.
- Home's work strip: from 735px its buttons step one slide at a time and are disabled at their ends, including after two quick presses. `/projects` shows every project in the same strip, slide titles as `h2`s.
- Experience: roles and education are two `<ol>`s of year chapters; each chapter's large year is its start year and `aria-hidden`.
- A project without a live link renders no live link, and no stray separator.
- A project without `designSystem` renders no design-system heading.
- The sparse project (`cli-toolkit`) renders only the rows it has data for (Challenge, Solution, Outcome, Stack, Gallery), with no Overview row and no empty wrapper.
- Prev/next: the first project in list order has only a _Next_ link, the last only a _Previous_ link, and following _Next_ from the first project visits all six in list order.
- The pager sits inside `nav[aria-label="More projects"]`, and each link's text includes the neighbour's title.

**`fonts.spec.ts`** — guards the rules in [docs/02-design-tokens.md](02-design-tokens.md) §2:

- No page contains `<link rel="preload">` for a font.
- In every engine in the matrix (all Linux, so none has SF), `document.fonts.check('16px Inter')` resolves true after load and `body`'s computed `font-family` is not a serif.
- The computed `font-family` lists `-apple-system` before the Inter family, and the Inter family before `system-ui`.

**`responsive.spec.ts`** — at each viewport in the matrix:

- `document.scrollWidth` does not exceed the viewport width, on every page. This single assertion catches most horizontal-overflow bugs.
- No element overflows its container.

**`theme.spec.ts`** (added 2026-12-02)

- First load follows the emulated `colorScheme` in both directions, with no flash: `data-theme` is set before first paint (checked on the response's first frame).
- Toggling switches `data-theme`, flips `aria-pressed`, survives a reload and a view-transition navigation.
- Where `startViewTransition` exists and motion is allowed, the toggle runs the `theme-reveal` animation on `::view-transition-new(root)` for `--duration-theme` and takes the class off afterwards, while the incoming sun spins in (`glyph-spin`, `--duration-theme`) and nothing spins on load; a double click leaves the theme, `aria-pressed` and the stored choice in agreement. Under reduced motion, and with `startViewTransition` removed, the switch has happened before the click returns.
- With JavaScript disabled, the toggle is not visible and the dark values still apply under a dark `colorScheme`.

**`hero-dots.spec.ts`** (added 2026-12-02)

- The h1's accessible name is `Darya, Software Developer`; the canvas is `aria-hidden`.
- Moving the mouse over the signature changes canvas pixels; after the mouse leaves, the canvas returns to its at-rest drawing (within 5s: a loaded CI runner draws the 2x canvas slowly, and the half-second settle is held by the unit spring test in frames).
- With JavaScript disabled, the SVG signature is visible and the canvas is not.
- In the `reduced-motion` project, mouse movement changes no canvas pixels.
- A touch drag over the signature changes no canvas pixels, while the same moves as a mouse do (so the check cannot pass on a broken drag).
- On a device without a mouse or trackpad (the `mobile` and `mobile-small` projects), the dots stay still under the mouse too; the mouse checks above are skipped there.
- No `requestAnimationFrame` callback runs while the page is at rest (checked by counting calls over 2s with the pointer outside the hero).

### Why focus-return is asserted three times

Returning focus to the triggering element after closing a menu or dialog is the most commonly omitted part of a modal implementation, and its absence is invisible to a mouse user. It is asserted for the menu, for the lightbox, and after view transitions.

---

## 5. Accessibility testing

### Automated — `tests/e2e/a11y.spec.ts`, tagged `@a11y`

axe-core via `@axe-core/playwright`, with `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` rule tags, run against:

| Target                                    | Why                                                              |
| ----------------------------------------- | ---------------------------------------------------------------- |
| All six page types, desktop               | Baseline                                                         |
| All six page types, mobile                | Different DOM: the menu trigger replaces the nav list            |
| Home with the mobile menu **open**        | A closed menu tests nothing about the menu                       |
| A project page with the lightbox **open** | Same reasoning                                                   |
| The 404 page                              | Routinely forgotten                                              |
| Every row above, in the dark theme        | Contrast is per theme; a pass in light proves nothing about dark |

Zero violations is the gate. Not "zero serious violations".

**What automated testing does not catch**, and therefore what the manual passes are for: a heading level that is valid but illogical, alt text that describes the wrong thing, a focus order that is legal but confusing, a focus ring hidden behind the sticky nav, a link whose text makes no sense out of context, and whether the page is actually usable with a screen reader. Expect axe to find roughly a third of real issues.

### Manual passes — each one a release gate

Two of these have automated stand-ins that run in CI on every pull request: `keyboard.spec.ts` (every Tab stop has a visible ring, clear of the sticky nav, with no trap; Chromium and Firefox) and `resilience.spec.ts` (200% and 400% zoom, a 20px default font and the text-spacing overrides, on every page). They catch regressions; they do not replace the manual passes, which judge things a script cannot, such as whether an order or a label makes sense. Results are recorded in [docs/accessibility-report.md](accessibility-report.md).

**Keyboard-only.** Mouse unplugged. Per page: `Tab` from the top through every element; confirm the focus ring is always visible and never clipped by the sticky nav (this is WCAG 2.4.11, new in 2.2, and the sticky nav is a direct threat to it); operate the menu with `Enter` and `Escape`; open the lightbox, navigate with arrows, close with `Escape`; confirm focus returns correctly each time; confirm no element becomes a trap.

**Screen reader.** VoiceOver + Safari on macOS, and VoiceOver on iOS.

- `VO+U` heading list reads as a sensible table of contents for each page.
- The links list has no duplicates and no meaningless entries ("read more" ×6).
- Images are described usefully, or correctly skipped.
- The year chapters read as an ordered list of roles with dates, and the large year is not announced (it is `aria-hidden`; the dates line carries it).
- The lightbox announces its position.
- The nav announces the current page.

**Reduced motion.** OS setting on. Every page: nothing moves on scroll, all content visible, hover and focus colour feedback still present.

**Zoom and text size.**

- 200% browser zoom, every page: no clipping, no overlap, no horizontal scroll.
- 400% zoom at a 1280px window (WCAG 1.4.10 Reflow).
- Browser default font size raised to 20px: layout holds. This is the test that `px` font sizes fail and `rem` passes, and it is the reason for that token decision.

**Text spacing.** Apply the WCAG 1.4.12 overrides (line-height 1.5×, paragraph spacing 2×, letter-spacing 0.12em, word-spacing 0.16em) via bookmarklet. No content is lost or clipped.

**Non-Apple typography.** Load the site on Windows or Android. Confirm the letter-spacing values, which were tuned for SF, do not read as too loose or too tight on Segoe UI / Roboto. This is the cost of [ADR-0003](adr/ADR-0003-typography-and-sf-pro-licensing.md) and the only way to see it.

**Real iPhone, Safari.** The only reliable way to catch: safe-area inset problems on a notched device, `backdrop-filter` scroll performance, momentum-scroll jank, the dynamic-viewport (`100vh`) issue, and whether the mobile menu actually feels right under a thumb.

### Contrast verification

Any new or changed colour is checked before it lands. The `verify` CI job runs the script on every pull request and push to `main`, and fails if any ratio or verdict differs from the table in [docs/02-design-tokens.md](02-design-tokens.md). The script used for those ratios:

```js
// scripts/contrast.mjs — node scripts/contrast.mjs
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const L = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * lin((n >> 16) & 255) +
    0.7152 * lin((n >> 8) & 255) +
    0.0722 * lin(n & 255)
  );
};
export const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)];
  const [hi, lo] = [Math.max(x, y), Math.min(x, y)];
  return (hi + 0.05) / (lo + 0.05);
};
```

Thresholds: 4.5:1 normal text, 3:1 large text (≥24px, or ≥19px at weight 600), 3:1 for focus indicators and meaningful UI boundaries.

This script is how the `#0077ed` hover problem was found — a value copied straight from apple.com that fails AA. Check, do not assume.

---

## 6. Visual regression

`tests/e2e/visual.spec.ts`, Playwright screenshots at 1440, 1068, 734 and 375 widths, full page, for each of the six page types and the 404, in both themes (since 2026-12-02). The Home hero canvas is masked; its at-rest drawing is covered by a separate unmasked 1440 shot per theme with reduced motion on. Chromium only, in the `desktop-chromium` and `dark` projects (`npm run test:visual`, which the baselines workflow runs too), and only on Linux, which is where the baselines are made.

Baselines are committed. A diff fails the run and must be reviewed and either accepted or fixed. To accept, regenerate them with `.github/workflows/visual-baselines.yml`: push a commit whose message contains `[update-visual-baselines]` (or start it from the Actions tab once the workflow is on `main`). It renders on Linux and commits the new images to the same branch, authored as Darya.

Both the `e2e` job and the baselines workflow run inside Playwright's own image (`mcr.microsoft.com/playwright`, Ubuntu `resolute`), so the browsers and their system packages come with it instead of being installed from the Ubuntu mirror on every run, and the baselines are drawn with the same fonts and libraries they are compared under (2026-12-03, after a slow mirror used up the e2e timeout twice). The image tag must match the installed `@playwright/test` version; `tests/unit/ci-image.test.ts` fails when they drift. Moving to a new image can shift anti-aliasing, so a change of tag goes with `[update-visual-baselines]`. Look at the images in that commit before merging, because an update accepts whatever the page looks like at that moment.

**Flakiness controls**, because without them screenshot tests get deleted within a week:

- Animations disabled for screenshot runs (`animations: "disabled"`).
- Reveal elements at their revealed state: the run uses reduced motion, so a screenshot never catches a mid-transition frame.
- Fixed placeholder images, never remote ones, and masked in the screenshot: their boxes still show the layout, but the baselines stay small.
- `maxDiffPixelRatio: 0.01` to absorb font-rendering noise between machines.
- Baselines generated in CI, not locally, so the platform is consistent.

The 1068px shot matters most: it is exactly the breakpoint named in the brief, and the boundary where the type scale changes.

---

## 7. Performance

Lighthouse CI against the built site, mobile profile, three runs with the median taken. The `lighthouse` CI job runs it on every pull request and push to `main` with `lighthouserc.json`, over seven representative pages: Home, Projects, a full and a sparse project, Skills, Experience and Contact. Reports are kept as a CI artifact, never uploaded to public storage. It cannot run on the Windows development machine, where the browser it needs is blocked, so CI is where it is measured.

The JS budget is checked against what is actually transferred (`resource-summary:script:size`) by the built site. The scripts Cloudflare adds on the live domain (Web Analytics, Speed Brain, bot detection; [ADR-0005](adr/ADR-0005-defer-hosting-decision.md)) are not in it. The page-weight budget is checked against everything a page loads (`resource-summary:total:size`). Lazy images below the fold do not count until they load, which is the point of making them lazy.

After every run, `scripts/lighthouse-summary.mjs` posts one annotation per page with its median LCP, each run's value, the LCP element and the time split into server response, load delay, load time and render delay. Annotations are public on the run page; the report and log need a GitHub sign-in.

**Margins on 2026-11-23** (median of three, mobile): Projects 1.81s on its first card image, the slowest page; Invoice Tracker 1.66s; Home 1.58s; every other page under 1.6s. On every page about 0.9 to 1.1s of LCP is render delay, waiting on render-blocking CSS and the font before first paint, not image download. That is the lever to pull first if a budget gets tight, for example once real screenshots replace the placeholders.

Two findings from getting Projects under budget: content above the fold must not be revealed (an element at opacity 0 does not count as painted), and row thumbnails need a candidate near what a phone needs, because a 412px phone at 1.75x wants about 644px and was being sent 960w.

| Metric                | Budget   | Fails if        |
| --------------------- | -------- | --------------- |
| Performance           | ≥ 95     | —               |
| Accessibility         | 100      | any violation   |
| Best practices        | ≥ 95     | —               |
| SEO                   | ≥ 95     | —               |
| LCP                   | < 2.0s   | —               |
| CLS                   | < 0.05   | —               |
| TBT                   | < 150ms  | —               |
| JS transferred (gzip) | < 15 KB  | —               |
| Page weight           | < 500 KB | any single page |

### Specific things to watch

- **The LCP element must not be animated.** The hero image on a project page is `loading="eager"` with `fetchpriority="high"` and no reveal. Fading in the largest element is a direct LCP cost.
- **Every image needs explicit dimensions.** Guaranteed by `image()` in the content schema; verified by the CLS budget.
- **`backdrop-filter` is a compositing cost.** If TBT or scroll smoothness suffers on a real mid-range phone, reduce the blur radius rather than adding layers.
- **Images are the only realistic way to blow the page-weight budget.** Placeholder images are deliberately realistic in size so the budget is tested against something representative — a 2 KB placeholder makes the score meaningless.

---

## 8. Test matrix summary

| Page           | Types | Lint | Unit | E2E | a11y | Visual | Lighthouse | Manual |
| -------------- | ----- | ---- | ---- | --- | ---- | ------ | ---------- | ------ |
| Home           | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| Projects       | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| Project detail | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| Skills         | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| Experience     | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| Contact        | ✓     | ✓    | —    | ✓   | ✓    | ✓      | ✓          | ✓      |
| 404            | ✓     | ✓    | —    | ✓   | ✓    | ✓      | —          | —      |
| `lib/*`        | ✓     | ✓    | ✓    | ✓   | —    | —      | —          | —      |

---

## 9. Release checklist

Run in order before any deploy:

- [ ] `npm run verify` passes from a clean clone (`rm -rf node_modules dist && npm ci`)
- [ ] `npm run test:e2e` passes across the full project matrix
- [ ] `npm run test:a11y` reports zero violations
- [ ] Visual baselines reviewed; no unexplained diffs
- [ ] Lighthouse meets every budget
- [ ] `npm run check:tokens` passes
- [ ] `npm run check:todo --prod` passes — **no placeholder copy ships**
- [ ] Keyboard-only pass complete on every page
- [ ] VoiceOver pass complete on macOS and iOS
- [ ] Reduced-motion pass complete
- [ ] 200% zoom, 400% reflow, and 20px default font size all pass
- [ ] Tested on a physical iPhone in Safari
- [ ] Tested on a non-Apple platform for typography (Inter tracking reads correctly)
- [ ] On a real Mac and iPhone, the Network panel shows **no** Inter font request
- [ ] Tested in the last two major versions of each supported browser (spec §3)
- [ ] `LICENSE` present; Inter's OFL notice included in the build
- [ ] `site` is set to the real origin; sitemap and canonical URLs are correct
- [ ] `base` resolved for the chosen host, and the deployed site re-verified ([ADR-0005](adr/ADR-0005-defer-hosting-decision.md))
- [ ] Clicking the address on Contact copies darya.dler.contact@gmail.com and shows "Copied"; with JavaScript off it is a `mailto:` link that opens a message to it; GitHub and LinkedIn URLs resolve (not a 404 on either site)
- [ ] The host returns status `404`, not `200`, for an unknown path (`curl -I <site>/nope`)
- [ ] `robots.txt` and `og-image.png` present
- [ ] `docs/accessibility-report.md` written with date, tools and findings
- [ ] Every doc in `/docs` matches what the code does
