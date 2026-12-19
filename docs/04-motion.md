# Motion Specification

**Status:** Draft, awaiting approval

The brief asked for "the floating animations when the stuff load" — Apple's scroll-reveal, where content fades up into place as you move down the page. This document pins down exactly how, and more importantly when _not_ to.

Motion on apple.com works because it is uniform, short, and never repeats. Every element uses the same distance, the same duration, and the same curve, and it plays once. The moment an element re-animates on every scroll pass, or each section invents its own timing, the page feels cheap.

---

## 1. Principles

1. **Motion clarifies, it does not decorate.** Every animation answers a question: what just appeared, what did I just press, where did this panel come from.
2. **One vocabulary.** One reveal distance, one reveal duration, one curve. Variety comes from stagger, not from different animations.
3. **Play once.** A reveal fires the first time an element enters the viewport and then unobserves itself. Nothing re-animates when scrolling back up.
4. **Never animate what is already visible.** Above-the-fold content renders at final state. Animating the hero delays the thing the visitor came for and damages LCP.
5. **Never block interaction.** No animation gates a click. Direct-manipulation feedback stays at or under 200ms, which is the threshold at which a response still feels instantaneous.
6. **Compositor-only properties.** `opacity` and `transform` only. Animating `height`, `top`, `width` or `margin` forces layout on every frame and janks on mid-range phones.
7. **Reduced motion is a real mode, not a courtesy.** It is not "the same animation, faster". It is the absence of movement, with content fully visible.

---

## 2. Motion tokens

| Token                  | Value                               | Applies to                                       |
| ---------------------- | ----------------------------------- | ------------------------------------------------ |
| `--duration-instant`   | 100ms                               | Unused since `Button` was deleted (2026-12-04)   |
| `--duration-fast`      | 200ms                               | Hover, focus ring, colour transitions            |
| `--duration-base`      | 300ms                               | Lightbox open/close, small panels                |
| `--duration-menu`      | 400ms                               | Menu button glyph                                |
| `--duration-reveal`    | 600ms                               | Scroll reveal                                    |
| `--duration-theme`     | 800ms                               | The theme switch's circular reveal               |
| `--duration-signature` | 2200ms                              | The hero signature writing itself, in total      |
| `--ease-out`           | `cubic-bezier(0.16, 1, 0.3, 1)`     | Reveals and entrances                            |
| `--ease-in-out`        | `cubic-bezier(0.4, 0, 0.2, 1)`      | Reversible transitions: hover in and out         |
| `--ease-nav`           | `cubic-bezier(0.32, 0.08, 0.24, 1)` | Menu button glyph                                |
| `--ease-spring`        | `cubic-bezier(0.3, 1.15, 0.5, 1)`   | The mobile menu card opening: a slight overshoot |
| `--reveal-distance`    | 24px                                | Vertical travel on reveal                        |
| `--reveal-stagger`     | 80ms                                | Delay between siblings                           |

### On the easing curves

These are modelled on how Apple's interfaces feel, not copied from apple.com's stylesheet — the exact values there vary per component and are not published as a system.

`--ease-out` is a strong ease-out: it covers most of the distance early and settles slowly. That is what makes a reveal feel like an object arriving under its own momentum rather than a linear slide. It is the right curve for anything entering, and the wrong curve for anything leaving.

`--ease-in-out` is symmetric, which is what a reversible state change needs. A hover that eases out on the way in and on the way out feels sticky.

**Never use `linear`** for anything except an indeterminate spinner, and there are none on this site.

---

## 3. Scroll reveal

The signature effect. Implemented in `src/lib/reveal.ts`.

### Specification

| Property          | Value                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| From              | `opacity: 0`, `translateY(24px)`                                                                                                                |
| To                | `opacity: 1`, `translateY(0)`                                                                                                                   |
| Duration          | 600ms                                                                                                                                           |
| Easing            | `--ease-out`                                                                                                                                    |
| Trigger threshold | 15% of the element visible                                                                                                                      |
| Root margin       | `0px 0px -10% 0px` — fires slightly before the element reaches the bottom edge, so it is already settling by the time it is comfortably in view |
| Repeat            | Never. The observer unobserves the element on first intersection                                                                                |
| Stagger           | 80ms per sibling within one group, capped at 5 steps (400ms)                                                                                    |

### The stagger cap

Six rows at 80ms each take 480ms for the last to begin, and nearly 1.1s to finish. Past about five steps a stagger stops reading as "elegant sequence" and starts reading as "slow page". So the delay is `min(index, 4) * 80ms`: the first five rows cascade, and everything after shares the fifth delay. On the six-project list that means rows 5 and 6 arrive together, which is imperceptible.

### What reveals, and what does not

| Element                               | Reveals?                                                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Hero role line                        | **No** — above the fold, renders final                                                                                        |
| Hero signature                        | **Dots**, still on load, moved only by a mouse or pen, still on phones (§3a); the SVG write-on runs only without JS           |
| Nav, footer                           | No                                                                                                                            |
| Section headings below the fold       | Yes                                                                                                                           |
| Spec rows, year chapters              | Yes, staggered within their group                                                                                             |
| Work-strip slides (Home, `/projects`) | Yes, staggered; a slide off to the side reveals when the strip scrolls it in. The first `/projects` slide never reveals (LCP) |
| Project detail prose sections         | Yes, per section, not per paragraph                                                                                           |
| Images                                | Yes, but see the LCP note below                                                                                               |
| Anything inside an open lightbox      | No                                                                                                                            |

**The signature write-on is now the no-JavaScript fallback** (restyle, 2026-12-02). With JavaScript the hero shows the signature as dots (§3a), and nothing on Home animates on load. Without it, the SVG signature still writes itself once, as decided with Darya on 2026-11-24: **one continuous cursive stroke**, a mask holding a single pen stroke that never lifts, drawn with `stroke-dashoffset` over `--duration-signature` (2.2s) after a `--duration-base` pause, eased with `--ease-in-out` (details in [docs/03-components.md](03-components.md) §4.2a). CSS only. Under reduced motion it is drawn from the start.

**Per section, not per paragraph.** Revealing individual paragraphs makes reading feel like a slideshow, because the next paragraph is still invisible when you reach it.

### Implementation sketch

```ts
// src/lib/reveal.ts
const SELECTOR = "[data-reveal]";

export function initReveal(): void {
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const elements = document.querySelectorAll<HTMLElement>(SELECTOR);

  // No observer support, or the user asked for no motion: show everything now.
  if (prefersReduced || !("IntersectionObserver" in window)) {
    elements.forEach((el) => el.setAttribute("data-revealed", "true"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-revealed", "true");
        observer.unobserve(entry.target); // play once
      }
    },
    { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
  );

  elements.forEach((el) => observer.observe(el));
}
```

The CSS owns the actual animation, which keeps it off the main thread:

```css
@media (prefers-reduced-motion: no-preference) {
  [data-reveal] {
    opacity: 0;
    transform: translateY(var(--reveal-distance));
    transition:
      opacity var(--duration-reveal) var(--ease-out),
      transform var(--duration-reveal) var(--ease-out);
    transition-delay: var(--reveal-delay, 0ms);
  }
  [data-reveal][data-revealed="true"] {
    opacity: 1;
    transform: none;
  }
}
```

Two things to notice. First, the initial hidden state lives **inside** `prefers-reduced-motion: no-preference`, so a reduced-motion user never has `opacity: 0` applied at all — there is no dependency on JavaScript running to make content visible. Second, `transform: none` rather than `translateY(0)` so the element drops out of its own compositing layer when it is done.

### The no-JS and LCP safeguards

- `<html class="no-js">` is set in the markup, and an inline script in `<head>` removes it immediately. If scripts are blocked, the class stays and a `.no-js [data-reveal] { opacity: 1; transform: none; }` rule shows everything.
- `initReveal()` is called from a module with `is:inline` deferred until after first paint, so it never delays LCP.
- **No image that could be the LCP element is given a reveal.** The hero image on a project page renders at final state with `loading="eager"` and `fetchpriority="high"`. Fading in the largest image on the page is a direct, measurable hit to the Largest Contentful Paint score, and the performance budget is 2.0s.

---

## 3a. Hero dots (added 2026-12-02)

The Home hero draws Darya's signature as dots on one `<canvas>` that covers the band, over a faint dot grid. The pointer pushes dots away and they spring back. Rebuilt in `src/lib/hero-dots.ts` after the interaction on johnyvino.com's hero, with this site's own code and values.

| Parameter            | Value                                                                                                                                                                | Why                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Signature dot pitch  | 4 CSS px                                                                                                                                                             | Dense enough to read as letters at 36rem, sparse enough to see the dots                                                                                                              |
| Signature dot radius | 1 CSS px                                                                                                                                                             | Reads as a dot matrix, not a fill                                                                                                                                                    |
| Grid pitch           | 24 CSS px                                                                                                                                                            | `--space-6`; quiet at rest                                                                                                                                                           |
| Grid dot             | 1 CSS px, `--color-text-tertiary` at 0.35 opacity                                                                                                                    | Visible as texture, never as content                                                                                                                                                 |
| Repel radius         | 96 CSS px                                                                                                                                                            | About a fingertip-and-a-half; big enough to part a letter                                                                                                                            |
| Repel strength       | 6 px per frame² at the pointer, falling off linearly to 0 at the radius edge                                                                                         | Parts a letter by about 40px while the pointer rests on it                                                                                                                           |
| Return               | Spring: stiffness 0.08 per frame² at 60 Hz and a damping **ratio** of 0.86 (just under critical), integrated in half-frame substeps so any frame rate moves the same | Settles in about half a second with no visible overshoot ringing. Read as a velocity multiplier instead, 0.86 overshoots by 40% and fails the spring test in docs/07-test-plan.md §3 |
| Grid response        | Within 160px: opacity up to 1, nudged up to 4px away                                                                                                                 | The field reacts; the grid never moves far enough to look broken                                                                                                                     |
| Colours              | `--color-text-primary` (signature), `--color-text-tertiary` (grid), read from CSS                                                                                    | Recolours on `themechange` without resampling                                                                                                                                        |

**How it runs**

- **Sampling:** the SVG signature's filled paths are drawn once to an offscreen canvas at the signature's laid-out size, and every 4px cell whose centre is inside a letter becomes a dot. No font, no image file, no second copy of the letters.
- **The loop runs only when something moves.** `requestAnimationFrame` starts on `pointermove` over the band and stops when every dot is back within 0.1px and the pointer has left. At rest the page does no work.
- **Off screen, it stops.** An `IntersectionObserver` pauses everything when the hero is out of view.
- **Phones and touch: no effect at all** (Darya's call, 2026-12-03: it should behave the same every time). Unless the device has a real mouse or trackpad (`(hover: hover) and (pointer: fine)`; the fine pointer is required too because some Android phones claim hover), the module adds no pointer listeners, exactly as under reduced motion: the hero is a still dotted signature. Where hover exists, a finger is still ignored and only a mouse or pen moves the dots, because a finger on the hero is almost always starting a scroll: the browser cancels the pointer a few moves in, and the dots would jump and snap back while the page moved. The listener is passive and never calls `preventDefault`.
- **Device pixels:** the canvas is sized by `devicePixelRatio`, capped at 2.
- **Resize:** a `ResizeObserver` resamples after 150ms of quiet. Text zoom changes the signature's size, so it resamples too.
- **View transitions:** init on `astro:page-load`, idempotent, and tear down listeners and observers on `astro:before-swap`, like `reveal.ts`.
- **Failure:** the canvas is rendered `hidden` and the module shows it only when it starts. If the 2D context is unavailable or sampling throws, the canvas stays hidden and the module removes the `hero-signature` hiding class, so the SVG shows and writes itself.

**Reduced motion.** The dots are drawn once, at rest, and the module adds no pointer listeners. The hero looks the same and does not respond. This follows WCAG 2.3.3: motion started by interaction can be turned off.

**No effect on load.** The dots appear in place on the first frame; they do not fly in, fade in or assemble. A hero that animates on load costs LCP and reads as slowness (§1, rule 4).

**Performance budget.** Under 5 KB minified and gzipped. One canvas, no per-dot DOM. A 36rem signature at a 4px pitch is roughly 2,000–3,000 dots plus about 1,500 grid dots on a laptop screen; each frame is a single pass over two typed arrays. If a mid-range phone drops below 60 fps in the Phase 6 device check, raise the pitch to 5px before anything else.

## 3b. Page loader (added 2026-12-18)

On the first page of a visit, a dot grid covers the whole viewport with circular ripples rolling out from its centre. Once the page has loaded, one last wave sweeps out to the edges and washes the dots away behind it, revealing the page, and the nav's items spread out from the middle into place. Darya chose this ("Ripple wash") from a set of demos on 2026-12-18. Implemented in `src/lib/page-loader.ts`, with its CSS in `global.css`.

| Parameter    | Value                                                                                                                                                                                                                                                                        | Why                                                                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grid         | 16 CSS px pitch, `--color-text-primary` dots on `--color-surface`, read from CSS                                                                                                                                                                                             | Denser than the hero's 24px grid, so the rings read at a glance; follows the theme                                                                    |
| Ripple       | Wobbly water: rings 210px apart drifting outward at 70px a second, their radius bent by the angle and drifting over time so they are never quite circles, over a slow cross swell. Dots rise up to 5px on a crest and sink in a trough, growing and brightening as they rise | Darya found the first version (tight rings, 200px a second) too wavy and fast, then chose the "gentle" pace and the "wobbly water" look on 2026-12-18 |
| Minimum time | 1900ms                                                                                                                                                                                                                                                                       | Darya asked for a second more of ripple before the wash; a fast load never flashes                                                                    |
| Wash         | 1000ms with an ease-out, from the centre to the farthest corner; a bright rim on the front                                                                                                                                                                                   | The same circle-from-a-point idea as the theme switch (§4a)                                                                                           |
| Nav          | From 35% into the wash: items slide out from the centre, `--duration-reveal`, `--ease-out`, up to 200ms stagger by distance                                                                                                                                                  | The bar is where the eye lands as the page appears                                                                                                    |

**When it plays.** The inline script in `<head>` adds `loader` to `<html>` before first paint, so the page never flashes before the grid covers it. It does so only when all three hold:

- it is the first page of this tab's visit (`sessionStorage`'s `loader-seen` is unset; the module sets it when it finishes, and if storage is blocked it never plays);
- the reader has not asked for reduced motion;
- the browser is not automated (`navigator.webdriver`), so the e2e suite and Lighthouse measure the page itself.

Client-side navigations never show it: the router does not run the inline script again.

**Never in the way.** The overlay has `pointer-events: none`, so nothing under it is blocked, and `aria-hidden`, so screen readers go straight to the page. The page renders underneath as usual, so LCP is the hero's role line as before. If the module never runs (blocked script, error), CSS hides the overlay and shows the nav on its own after 5 seconds.

**Cost.** One canvas and about 1 KB of script, no library. The loop runs only while the loader is on screen and the canvas is removed when it ends. The device-pixel ratio is capped at 2.

## 4. Page transitions

Astro's `<ClientRouter />` from `astro:transitions`, added once in `BaseLayout`.

| Property           | Value                                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default transition | Cross-fade, 300ms, `--ease-in-out`                                                                                                                  |
| Persisted elements | Nav and footer carry `transition-persist`, so they do not flicker between pages                                                                     |
| Shared element     | A project row's thumbnail (Home or `/projects`) and its detail-page hero image share a `transition:name`, so the image appears to expand into place |
| Reduced motion     | Astro's built-in animations already respect `prefers-reduced-motion`; we additionally force `transition: none` on persisted elements to be certain  |

**The reveal-after-navigation problem.** View transitions swap the DOM without a full page load, so a reveal initialised on first load will not be wired up to the new page's elements. `initReveal()` must therefore run on `astro:page-load`, which fires both on the initial load and after every transition — not on `DOMContentLoaded`, which fires only once. The same applies to `initMenu()` and `initLightbox()`.

```ts
document.addEventListener("astro:page-load", () => {
  initReveal();
  initMenu();
  initLightbox();
});
```

Astro 7 removed the old `astro:transitions` internal helpers (`TRANSITION_*` constants, `isTransitionBeforePreparationEvent()`, `createAnimationScope()`), so we use the plain lifecycle event-name strings as above. Nothing here depends on the removed internals.

Each `init()` must be idempotent: re-running it on a page that has already been initialised must not double-bind listeners. The menu module guards with a `data-initialised` attribute.

### 4a. Theme switch (added 2026-12-02)

Pressing the nav's theme toggle reveals the new theme as a circle that grows out of the toggle until it covers the viewport.

| Property | Value                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Duration | `--duration-theme`, 800ms: slower than a scroll reveal, because the circle travels the whole viewport                  |
| Easing   | `--ease-out`                                                                                                           |
| Shape    | `clip-path: circle()` on `::view-transition-new(root)`, from radius 0 at the toggle's centre to the farthest corner    |
| Fallback | Instant, under reduced motion or where `document.startViewTransition` is missing; `setTheme()` is then called directly |

`revealTheme()` in `lib/theme.ts` wraps `setTheme()` in `document.startViewTransition()`. It sets `--reveal-x`, `--reveal-y` and `--reveal-radius` on `<html>`, and inside the update callback, after the old snapshot is taken, adds the `theme-reveal` class, which turns off the root cross-fade for this one transition and runs the `theme-reveal` keyframes in `global.css`; the class comes off when the transition finishes, so page navigations keep their cross-fade. A second press mid-reveal starts a new transition, which skips the running one, and only the latest takes the class away. No element other than the root has a `view-transition-name`, so the nav and footer are revealed with the rest of the page.

**The toggle's icon spins in with the circle** (added 2026-12-03, Darya's request). While `theme-reveal` is on `<html>`, the toggle's glyphs carry a `glyph-spin` animation over `--duration-theme` with `--ease-out`: from a half-turn back, half size and transparent, to rest. Only the incoming glyph plays it, because a glyph's animation starts when it goes from `display: none` to shown, and the page update runs inside the view transition, so the spin is drawn inside the growing circle. CSS only, in `ThemeToggle.astro`, inside `prefers-reduced-motion: no-preference`; a page load never has the class, so the icon never spins on load.

`clip-path` is not `opacity` or `transform` (principle 6), but here it clips one snapshot image, not live layout, so nothing reflows while it runs.

---

## 5. Interaction feedback

| Interaction           | Animation                                                    | Duration | Easing          |
| --------------------- | ------------------------------------------------------------ | -------- | --------------- |
| Chevron link hover    | Chevron `translateX(2px)`                                    | 200ms    | `--ease-in-out` |
| Row hover             | `--color-surface-sunken` fill fades in                       | 200ms    | `--ease-out`    |
| Link hover            | Underline appears                                            | 200ms    | `--ease-in-out` |
| Focus ring            | Appears instantly                                            | 0ms      | —               |
| Nav shadow on scroll  | Opacity fade                                                 | 200ms    | `--ease-in-out` |
| Mobile menu open      | Card `scale(0.4)` → `1` from the button, fades in; page dims | 300ms    | `--ease-spring` |
| Mobile menu close     | Card scales back and fades out; dim lifts                    | 200ms    | `--ease-in-out` |
| Menu button glyph     | Two bars → X: each moves to the middle and turns 45°         | 400ms    | `--ease-nav`    |
| Lightbox open         | Opacity 0→1, image `scale(0.98)`→`1`                         | 300ms    | `--ease-out`    |
| Lightbox image change | Opacity cross-fade                                           | 200ms    | `--ease-in-out` |

**The focus ring never animates.** A fading focus indicator is harder to locate, and for someone tabbing quickly through a page the ring needs to be at full strength the instant it lands.

---

## 6. Reduced motion

`prefers-reduced-motion: reduce` is honoured through a single global rule plus the structural choice described in section 3.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

This is the one place `!important` is permitted, and the reason is in the spec's "never" list with this exception noted: a user's accessibility preference must win over every component's local style, including any third-party CSS.

### What changes under reduced motion

| Element                | Normal                                                 | Reduced                                      |
| ---------------------- | ------------------------------------------------------ | -------------------------------------------- |
| Scroll reveal          | Fade + 24px lift                                       | No animation; content visible from the start |
| Page transition        | 300ms cross-fade                                       | Instant swap                                 |
| Theme switch           | 800ms circular reveal from the toggle, icon spins in   | Instant switch, no view transition           |
| Mobile menu            | Card grows from the button; the bars turn into an X    | Instant open/close; the glyph swaps at once  |
| Lightbox               | Fade + scale                                           | Instant                                      |
| Row hover              | Fill fades in                                          | Fill appears at once                         |
| `BackToTop`            | Smooth scroll                                          | Instant jump                                 |
| Hero dots              | Pushed by the pointer, spring back; grid dots brighten | Drawn once, static; no pointer response      |
| Page loader            | Ripple, then a wash that reveals the page              | Never shown                                  |
| Hero signature (no JS) | Draws once                                             | Already written                              |

Note that hover and focus **colour** changes are kept. Reduced motion means less movement, not less feedback — removing the hover state entirely would make the interface feel broken, and `prefers-reduced-motion` is specifically about motion, not about contrast or state indication.

Also note that the global rule sets durations to `0.01ms` rather than `0`. A zero-duration transition does not fire a `transitionend` event in some engines; `0.01ms` is visually instant but still fires, so any code that waits on `transitionend` continues to work.

### Testing it

Reduced motion is not an edge case; it is a system setting that a meaningful share of users have on, often because motion makes them physically unwell. It gets a dedicated pass in [docs/07-test-plan.md](07-test-plan.md), and Playwright runs a project with `reducedMotion: "reduce"` so this is covered automatically rather than by remembering to toggle an OS setting.

---

## 7. What we are deliberately not building

Recorded so these do not get added later without a decision:

| Effect                              | Why not                                                                                                                                                                                                                                                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parallax backgrounds                | Scroll-linked, so it janks on low-end devices, and it is a common trigger for motion sickness                                                                                                                                                                                                                  |
| Scroll-hijacking / pinned sections  | Takes control of scrolling away from the user, breaks keyboard paging and `Find in page`                                                                                                                                                                                                                       |
| Scale-on-scroll images              | Continuous scroll-linked transform on a large image; expensive and distracting on a portfolio                                                                                                                                                                                                                  |
| Text that animates in word by word  | Slows reading and plays badly with screen readers                                                                                                                                                                                                                                                              |
| Marquee / auto-scrolling tech logos | Auto-moving content needs a pause control under WCAG 2.2.2, and it adds nothing                                                                                                                                                                                                                                |
| Custom cursor                       | Breaks pointer affordances and accessibility expectations. The hero dots react to the real cursor; the cursor itself is never replaced or hidden                                                                                                                                                               |
| Loading spinners or skeletons       | A static site has nothing to wait for; a spinner would be theatre                                                                                                                                                                                                                                              |
| Preloader or whole-page blur-in     | Considered with Darya, 2026-11-24. Every page's text is in the first response, and hiding it until a script decides would delay LCP on every page. If real screenshots load slowly after Phase 8, the candidate is a build-time blurred placeholder per image that sharpens on load and is skipped when cached |

The brief chose "subtle Apple-style", and this table is what that choice excludes.
