# Component Specifications

**Status:** Draft, awaiting approval

Every component here is specified across four axes: **variants**, **states**, **accessibility contract**, and **tokens used**. A component is not finished until all four are implemented.

The state list is not boilerplate. The most common failure in a portfolio build is designing only the default state and discovering at review time that focus is invisible, the hover is missing on touch, and the empty case renders a blank box.

---

## 1. Component inventory

| Component          | Folder   | Ships JS                   | Used on                                |
| ------------------ | -------- | -------------------------- | -------------------------------------- |
| `Nav`              | layout   | no                         | all                                    |
| `MobileMenu`       | layout   | yes                        | all, below 735px                       |
| `Footer`           | layout   | no                         | all                                    |
| `Container`        | layout   | no                         | all                                    |
| `Section`          | layout   | no                         | all                                    |
| `SkipLink`         | layout   | no                         | all                                    |
| `TextLink`         | ui       | no                         | most                                   |
| `Card`             | ui       | —                          | deleted in R.8; see §3.3               |
| `Tag`              | ui       | —                          | deleted in R.8; see §3.4               |
| `Eyebrow`          | ui       | no                         | most                                   |
| `Divider`          | ui       | no                         | project detail                         |
| `Chevron`          | ui       | no                         | `TextLink`, back link, pager, lightbox |
| `Reveal`           | ui       | yes (shared module)        | all below the fold                     |
| `Hero`             | sections | yes (`hero-dots.ts`)       | home                                   |
| `ThemeToggle`      | ui       | yes (`theme.ts`)           | all (in `Nav`)                         |
| `AboutSection`     | sections | no                         | home                                   |
| `FeaturedProjects` | sections | no (uses `WorkStrip`)      | home                                   |
| `WorkStrip`        | sections | yes (`featured-scroll.ts`) | home, projects                         |
| `ProjectSlide`     | sections | no                         | home, projects                         |
| `SpecRow`          | sections | no                         | project detail                         |
| `ResumeList`       | sections | no (native `<details>`)    | résumé (one list per section)          |
| `Signature`        | ui       | no (CSS animation)         | home hero                              |
| `ProjectPager`     | sections | no                         | project detail                         |
| `ErrorPage`        | sections | no                         | 404                                    |
| `PageHeader`       | sections | no                         | résumé, terms                          |
| `Gallery`          | sections | yes (lightbox)             | project detail                         |
| `Lightbox`         | sections | yes                        | project detail                         |
| `ContactPanel`     | sections | yes (`copy-email.ts`)      | contact                                |
| `BackToTop`        | ui       | no                         | all (in footer)                        |

Eight client-side modules in total: `menu.ts`, `reveal.ts`, `lightbox.ts`, since the 2026-12 restyle `theme.ts` (the toggle) and `hero-dots.ts` (the Home hero, loaded on Home only), since 2026-12-04 `copy-email.ts` (Contact's click-to-copy address, loaded on Contact only), and since 2026-12-05 `featured-scroll.ts` (the work strip buttons, loaded on Home and `/projects` only), and since 2026-12-18 `page-loader.ts` (the first-visit ripple loader, docs/04-motion.md §3b, loaded on every page from `BaseLayout`), plus the sub-1 KB inline theme script in `<head>`. `BackToTop` is a plain anchor to `#main` with `scroll-behavior: smooth` in CSS, so it needs no JavaScript. The budget stays 15 KB for any one page; `hero-dots.ts` has a 5 KB share of it (minified and gzipped).

---

## 2. Layout components

### 2.1 `Section`

The band primitive. Owns vertical padding and background colour so no page ever hand-rolls either.

**Props**

| Prop         | Type                            | Default     | Notes                                                             |
| ------------ | ------------------------------- | ----------- | ----------------------------------------------------------------- |
| `tone`       | `"white" \| "grey"`             | `"white"`   | Maps to `--color-canvas` / `--color-section`                      |
| `labelledBy` | `string?`                       | —           | ID of the heading that names this section; sets `aria-labelledby` |
| `width`      | `"content" \| "wide"`           | `"content"` | 980px vs 1280px inner column                                      |
| `as`         | `"section" \| "div"`            | `"section"` | `div` for a band that has no heading of its own                   |
| `padding`    | `"default" \| "hero" \| "none"` | `"default"` | Hero gets the larger scale                                        |

**Rules**

- A `<section>` without an accessible name is just a `<div>` to assistive technology. If `as="section"` and no `labelledBy` is given, the build warns. Use `as="div"` when the band genuinely has no heading.
- Never nest a `Section` inside a `Section`.

### 2.2 `Container`

Max-width plus gutters. Nothing else — no padding, no background. Separating it from `Section` means the hero image on a project page can break out to `wide` while the prose around it stays at `content`.

### 2.3 `Nav`

Sticky translucent bar, 44px tall.

**Structure**

```html
<header class="sticky top-0 z-sticky">
  <nav aria-label="Main">
    <a href="/">Darya</a>
    <!-- wordmark, links home -->
    <ul>
      <!-- 4 links, hidden below 735px -->
      <li><a href="/projects">Projects</a></li>
      …
    </ul>
    <button type="button" hidden aria-pressed="false">
      <!-- ThemeToggle (§2.3a), at every width; 8px from its neighbours -->
      <span class="sr-only">Dark theme</span>
    </button>
    <button aria-expanded="false" aria-controls="mobile-menu">
      <!-- shown below 735px; two bars that turn into an X while open -->
      <span class="sr-only">Menu</span>
    </button>
  </nav>
</header>
```

**States**

| State                 | Appearance                                                           |
| --------------------- | -------------------------------------------------------------------- |
| Default (top of page) | `--color-nav-bg` with `--blur-nav`, no shadow                        |
| Scrolled (> 0px)      | Same, plus `--shadow-nav` hairline                                   |
| Link hover            | Link colour moves from `--color-ink` to full black, 200ms            |
| Link current page     | `aria-current="page"`, rendered at weight 600 and full `--color-ink` |
| Link focus-visible    | 2px `--color-accent` outline, 2px offset                             |

**Accessibility contract**

- `<nav aria-label="Main">`, since there is a second nav in the footer and both need distinguishing.
- The current page is marked with `aria-current="page"`, not just a colour. Colour alone is not a state a screen reader can perceive.
- Every link's hit area is at least 44px tall, achieved with padding even though the text is 14–17px.
- The nav does not trap focus and is reachable by keyboard before the main content.
- The scrolled shadow is applied by a CSS-only technique where possible. If a scroll listener is needed, it is passive and throttled to `requestAnimationFrame`.

### 2.3a `ThemeToggle` (added 2026-12-02)

One `<button>` at the right end of the nav, and in the bar beside the menu button below 735px.

| Aspect    | Spec                                                                                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Markup    | `<button type="button" aria-pressed="false">` (or `"true"` in dark) with visually hidden text `Dark theme`                                                                                                                 |
| Glyph     | A drawn moon in light and a sun in dark (the theme a click switches to), inline SVG, `aria-hidden`, 20px, `currentColor`. Drawn for this site, not SF Symbols. During the reveal the incoming glyph spins in (docs/04 §4a) |
| Target    | 44 × 44px, like every nav control                                                                                                                                                                                          |
| Behaviour | Toggles `data-theme` on `<html>`, saves `light` or `dark` to `localStorage` `theme`, updates the `theme-color` metas, dispatches a `themechange` event on `document`                                                       |
| Initial   | `aria-pressed` matches the theme the inline head script chose                                                                                                                                                              |
| No JS     | The button is rendered `hidden` and `theme.ts` unhides it, so a control that cannot work is never shown                                                                                                                    |

`localStorage` access is wrapped in `try`/`catch`: a browser that refuses storage still toggles for the current page. Two states only, light and dark. "Follow the system" is what happens until the first click; there is no third button state to explain.

**A note on sticky nav and anchor links:** a 44px sticky header will cover the top of any element scrolled to via a fragment link. `scroll-margin-top: calc(var(--size-nav-height) + var(--space-4))` goes on every heading that can be an anchor target. This is a one-line fix that is almost always forgotten.

### 2.4 `MobileMenu`

Pull-down menu below 735px (changed from a full-screen panel on 2026-12-18): a small frosted card, `--size-menu-width` wide, pinned under the menu button and lined up with its right edge, over a lightly dimmed page. It uses the nav's material (`--color-nav-bg` with `--blur-nav`), so it reads as part of the bar, the way a pull-down menu grows out of its button on iOS. The bar stays on top with its menu button drawn as an X. Links sit on hairlines, 44px tall, in body text; the current page is semibold with a checkmark.

**Behaviour**

| Trigger                       | Result                                                                                                                                                                                                                                                                                              |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tap the menu button           | The card grows out of the button, `scale(0.4)` to `1` over 300ms with `--ease-spring` (a slight overshoot), and fades in over 200ms; the page behind dims to `--color-menu-scrim`. The button's two bars turn into an X over 400ms, `--ease-nav` (CSS, off `aria-expanded`). `aria-expanded="true"` |
| Tap a link                    | Menu closes, navigation proceeds                                                                                                                                                                                                                                                                    |
| Tap the X (the same button)   | Menu closes (200ms, `--ease-in-out`, no overshoot), the X turns back into two bars, focus stays on the button                                                                                                                                                                                       |
| Tap the dimmed page           | Menu closes, focus returns to the menu button                                                                                                                                                                                                                                                       |
| Press `Escape`                | Menu closes, focus returns to the menu button                                                                                                                                                                                                                                                       |
| Resize above 735px while open | Menu closes immediately, so the desktop nav is never shown behind an open overlay                                                                                                                                                                                                                   |

**Accessibility contract**

This is the single most failure-prone component on the site. The contract:

- The trigger is a real `<button type="button">` with `aria-expanded` and `aria-controls`.
- While open, focus is **trapped** inside the bar and the panel, in DOM order: the wordmark, the ThemeToggle, the X, then the menu links. `Tab` from the last link wraps to the wordmark, `Shift+Tab` from the wordmark wraps to the last link. Controls hidden at this width are skipped.
- On open, focus moves to the first link in the panel. On close, focus returns to the trigger button. Returning focus is what keyboard users rely on and what gets missed.
- While open, the rest of the page except the nav bar is `inert` (with an `aria-hidden` fallback where `inert` is unsupported), and `overflow: hidden` is set on `<body>` to stop background scroll. The card scrolls on its own if its links outgrow a short (landscape) viewport, with `overscroll-behavior: contain`. `scrollbar-gutter: stable` on `<html>` keeps the scrollbar's lane reserved meanwhile, so where scrollbars take up room (Windows, Linux) the page does not shift when the menu opens.
- There is no second close button: the X is the menu button itself, a 44 × 44px target in the same place in both states. The dimmed page around the card is a pointer-only way to close it; keyboard users have `Escape` and the X.
- The button keeps its visually hidden label `Menu` in both states; `aria-expanded` says whether it is open.

**Reduced motion:** the card and the dim appear and disappear with no scale or fade, and the glyph swaps between the bars and the X at once — an instant state change. It does not merely animate faster.

### 2.5 `SkipLink`

First focusable element in the document. Visually hidden until focused, then pinned top-left above everything at `--z-skip-link`, at least 44px tall. Its padding is applied on focus: Tailwind's `not-sr-only` resets padding to 0, which once left it 20px tall. Targets `#main`, which carries `tabindex="-1"` so focus actually lands there in every browser.

### 2.6 `Footer`

Grey band. Four nav links in a `<nav aria-label="Footer">`, social links, `BackToTop`, and the copyright line, `Copyright © <year> Darya. All rights reserved.`, then a `Terms of Use` link to `/terms`. That link sits outside the footer nav, is 44px tall, and gets `aria-current` on `/terms` like the nav links. Social links open in a new tab and say so via visually hidden text.

---

## 3. UI primitives

### 3.1 `Button` (deleted)

Deleted on 2026-12-04. Its last use was the `Email me` pill on Contact, which went with the Contact redesign (§4.4). Every action on the site is now a link (`TextLink`) or a purpose-built control (the theme toggle, the menu button, the lightbox controls, Contact's copy button). The numbering below is kept so existing references stay valid.

### 3.2 `TextLink`

Inline link within prose. `--color-link`, no underline at rest, underline on hover and on focus.

**The underline question:** WCAG 1.4.1 (Use of Color) says colour must not be the only means of conveying information — which includes distinguishing a link from surrounding text. `#0066cc` against `#1d1d1f` body text has a contrast ratio between the two _text colours_ of well under 3:1, so colour alone is not sufficient. Therefore **links inside paragraphs are always underlined at rest.** Links that stand alone (nav items, card titles, CTA rows) are not, because there is no surrounding body text to confuse them with. apple.com makes the same distinction.

### 3.3 The whole-row link (was `Card`)

`Card` is deleted in the restyle (R.8): nothing on the site is a card any more. Its one piece of real behaviour, the stretched link, moves to a `.row-link` rule in `global.css` (`@layer components`), used by `ProjectSlide`. The row contains exactly one link marked `data-row-link`, normally the title; the row has no `href` of its own.

**States**

| State         | Appearance                                                          |
| ------------- | ------------------------------------------------------------------- |
| Default       | No fill, no border of its own (the sheet's hairlines separate rows) |
| Hover         | `--color-surface-sunken` fill, `--duration-fast`, `--ease-out`      |
| Focus-visible | 2px accent outline, 2px offset, on the row, plus the hover fill     |
| Active        | Fill stays; no scale, no translate                                  |

**The whole-row-link problem.** A row whose entire surface is clickable but which contains a title, a summary and a stack line has a hard accessibility question: what is the link's accessible name? Three approaches, and the one we use:

- ~~Wrap everything in an `<a>`~~ — the accessible name becomes the concatenation of title, summary and every tag, which is read aloud as one long run-on string.
- ~~`<div onclick>`~~ — not focusable, not a link, invisible to keyboard and screen reader users. Never.
- **Used here:** the row is an `<article>`; the **title** is the `<a>`; a `::after` pseudo-element on the anchor is stretched over the whole row to capture pointer clicks. The accessible name is exactly the title, the whole row is clickable with a mouse, and the focus ring is drawn on the row (via `:has(:focus-visible)`) rather than on the title text alone. Nothing else in the row is a link, so there is no nested-interactive problem.

One consequence to accept: text inside the row is not selectable by dragging, because the overlay captures the drag. For a project row that is an acceptable trade.

### 3.4 `Tag` (deleted in the restyle)

The chip is gone (R.8). A non-interactive pill that looks like a button or a filter was the clearest template tell in the first version, and the HIG asks every element to have one explicit purpose. Stacks and skills are now set as text: `·`-joined lines or comma-separated lists.

### 3.5 `Eyebrow`

The small coloured label above a heading. `--text-eyebrow`, `--color-link` (not `--color-accent`, because eyebrows appear on grey bands).

An eyebrow is **not** a heading. It is a `<p>` that sits before the `<h1>`/`<h2>`. Marking it as a heading level would break the hierarchy and make the real heading look like a subheading.

### 3.6 `Reveal`

Wrapper that fades and lifts its children when they scroll into view. Full spec in [docs/04-motion.md](04-motion.md).

**Props:** `delay` (ms; use `staggerDelay(index)` from `lib/reveal.ts` for a group, which applies the cap), `as` (element to render). There is no `distance` prop: one reveal distance site-wide ([docs/04-motion.md](04-motion.md) §1).

**Contract:** the content is in the DOM and in the accessibility tree from the start. It is not `display: none` and not `visibility: hidden` — only `opacity` and `transform` change, so a screen reader reads it immediately and a search engine indexes it. If JavaScript never runs, a `.no-js` class on `<html>` leaves everything at full opacity. **Content is never hidden behind a script.**

---

## 4. Section components

### 4.1 Project slides and the work strip (2026-12-05)

`ProjectCard` and `ProjectGrid` were replaced by rows in the restyle (2026-12-02); on 2026-12-05 both lists became work strips of slides, Darya's pick after the work section on johnyvino.com (the idea only; none of that site's code, words or look). `ProjectRow` is deleted; `FeaturedRow` is renamed `ProjectSlide`. Neither uses `Card` or `Tag`.

**`ProjectSlide`** (one project in a strip):

| Element | Token                                           | Notes                                                                                                   |
| ------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Image   | 16:10, `--radius-card`, the slide's full width  | Lazy, except the first slide on `/projects` (`priority`): eager with `fetchpriority="high"`, as the LCP |
| Caption | `text-body`, `mt-4`, `max-w-content-md`         | One line that may wrap: the title, then the summary                                                     |
| Title   | inline, semibold, primary ink                   | The `<a>`, stretched over the slide (`data-row-link`, §3.3). `h3` on Home, `h2` on `/projects`          |
| Summary | Secondary ink, after the title on the same line | Not clamped                                                                                             |

No eyebrow, no stack line and no `Read the case study ›` cue: the image and the title already say "open this"; the stack lives on the detail page. The slide keeps `.row-link` for the stretched link and the focus ring, but not its hover fill, which would box the image in like a card; hover underlines the title instead.

**`WorkStrip`** lays slides in one horizontal strip. Its `header` slot sits on the content column: `Selected work` on Home (`FeaturedProjects`, three featured projects, then `See all projects ›` in the default slot), and the page's eyebrow, `h1` and intro on `/projects` (every project, `first` so the first slide loads at once and never reveals). The strip is a `<ul>` as wide as the page, padded by `--column-inset` (global.css) so the first slide starts on the content column and the next one peeks in from the right. Slides are 5/6 of the column on phones and 3/4 from 735px, `gap-4` then `gap-6`, and snap to the column edge (`scroll-snap-type: x mandatory`, `scroll-padding-inline: --column-inset`). It scrolls natively by swipe, trackpad and keyboard focus. From 735px, at the header's bottom right, a previous and a next button (44px round, `--color-surface-sunken`, `Chevron`) step one slide at a time and are disabled at their ends, with a 64px hairline bar between them whose thumb shows the part of the strip in view. `featured-scroll.ts` runs them; a second press during the smooth scroll steps on from where the first was heading. Smooth scrolling is off under reduced motion. Each slide is a `Reveal` (`as="li"`, staggered by `staggerDelay`), so it fades up the first time it comes into view, whether down the page or along the strip. Without JavaScript the buttons are hidden and the native scrollbar stays; with it, the scrollbar is hidden. A `class` prop takes layout classes for the band: `/projects` passes `flex-1` so the band reaches the footer on tall screens, since the strip's `<script>`, not the band, is `main`'s last child.

**Empty/missing states:** thumbnail, alt text and summary are required by the schema, so a slide can never be missing one.

**Phone slides and looping previews (2026-12-19).** A project with a `phone` screenshot shows it in `PhoneFrame` instead of the 16:10 image, as johnyvino.com mixes portrait and wide cards in one strip. `PhoneFrame` draws an iPhone 16 Pro in CSS around the bare screenshot: a titanium band (`--color-phone-*`, black titanium in dark), side buttons, the glass edge, the Dynamic Island and a home indicator; every size is a share of its width (`cqw`). In `WorkStrip` a phone slide (`.slide-phone`, global.css) is exactly as tall as a 16:10 slide (`.slide-wide`). From 735px the card is 3/4 of the strip and the phone follows from it. Below 735px, in a strip that has a phone, the phone takes 35% of the strip (6.5rem to 10rem) and the 16:10 slides grow wider than the screen to the phone's height, never cropped; the strip scrolls further. No panel or fill behind either. The previous and next buttons step to each slide's own snap point, since slides now differ in width (`nextStop`). A project with a `video` (in `public/videos/`) plays it in either shape: `muted loop playsinline preload="none"`, the phone screenshot (else the thumbnail) as its poster. `preview-video.ts` plays a clip only while a quarter of it is on screen and pauses it off screen; a 44px play/pause button sits beside the caption (WCAG 2.2.2), labelled `Pause <title> preview` or `Play <title> preview`. Under reduced motion nothing plays until the button is pressed; without JavaScript the poster stays and the button is hidden.

### 4.1a `SpecRow`

One labelled row of a tech-specs sheet: the project detail rows.

| Prop    | Type           | Notes                                                                                      |
| ------- | -------------- | ------------------------------------------------------------------------------------------ |
| `id`    | `string`       | Heading id, for `aria-labelledby`. Required, so two sheets on a page can never share an id |
| `label` | `string`       | Rendered as the row's heading                                                              |
| `level` | `"h2" \| "h3"` | Default `h2`                                                                               |
| `note`  | `string?`      | One line under the label, `text-body-sm`, secondary ink                                    |
| `delay` | `number?`      | Reveal delay in ms; `staggerDelay(index)` for a group. The detail page's rows pass none    |

Markup: a `<section aria-labelledby={id}>` with a hairline `border-top`. Above 734px a four-column grid: the label (`text-subhead`, secondary ink) in column 1, the default slot in columns 2–4. At 734px and below the label sits above the content with `--space-4` between. Vertical padding `--space-8`. Reveals as one unit.

### 4.1b `SkillsSheet` — removed

Removed with the Skills page and Home's skills band on 2026-12-17.

### 4.2 `ResumeList` — one line per entry

Replaced `Timeline` and `TimelineNode` on 2026-12-19 (Résumé redesign, [docs/01-information-architecture.md](01-information-architecture.md) §6). Props: `id`, `heading` and `entries`, a `ResumeEntry[]` built by `fromRole`, `fromEducation` and `fromCertificate` in `src/lib/resume.ts`; the years come from `formatYearRange` in `src/lib/dates.ts`.

A visible h2 (`text-eyebrow`, secondary ink) over an `<ol>` with a hairline above it and one below each `<li>`. Each entry is a `<details class="resume-row" name="resume">`:

| Element | Token                         | Notes                                                                   |
| ------- | ----------------------------- | ----------------------------------------------------------------------- |
| Years   | `text-body-sm`, secondary ink | `2022 – 2024`, `2024 – now`, or the issue year of a certificate         |
| Title   | `text-body`, semibold         | `<h3>` inside the `<summary>`, followed by `· place`                    |
| Result  | `text-body`                   | The one-line `summary`; omitted when absent                             |
| Meta    | `text-body-sm`, secondary ink | `<time>` dates or "Issued", location, credential ID                     |
| Links   | `TextLink` standalone         | "Show credential" (external) and the organisation, when they have a URL |

The row is at least `--size-touch` tall. Hover reveals the panel only under `(hover: hover) and (pointer: fine)`; under `(hover: none)` a chevron shows instead and a tap opens it. The shared `name` keeps one row open across the page. Styles live in `global.css` (`.resume-*`), because `::details-content` and the open/hover states can't be written as Tailwind utilities without arbitrary values.

### 4.2a `Signature`

Darya's signature, `darya`, the Home hero's main element (restyle, 2026-12-02): an inline `<svg role="img">`, `--size-signature` (36rem, capped at the container) wide, in primary ink (`currentColor`). It takes a `label` prop: in the hero it sits inside the `<h1>` with the label `Darya,` (the comma is part of the label, because browsers put a space between an image and the text after it), so the heading reads `Darya, Software Developer`; anywhere else it defaults to `Darya's signature`.

- **The letters** are "darya" set in Yellowtail (Astigmatic, Apache License 2.0) and converted once to filled paths, so no font file is requested. Darya chose this over a hand-drawn SVG (2026-11-24).
- **The writing** is a mask holding **one continuous pen stroke**, traced by hand over the letters, that never lifts (Darya's call, 2026-11-24: a signature is one cursive stroke, not letters drawn one at a time). It runs through the letters in the order a hand would, along the joins from one letter into the next, and doubles back over its own line where a pen would: up the bowl of each "a" and back down it, back up the tail of the "y" into the final "a". Drawn with `stroke-dashoffset` (`pathLength="1"`, dash `1 2`, so nothing shows before the pen starts, not even a round cap).
- **It must stay one subpath.** A second `M` would be a pen lift, and browsers restart a dash pattern at every subpath, so the two parts would draw at the same time.
- **Inline, not an `<img>`**, so it takes the text colour and is never an LCP candidate.

To change the word or the font, the letter shapes and the strokes are regenerated together, and the stroke re-checked for coverage: a stroke that misses part of a letter leaves that part permanently hidden. Motion in [docs/04-motion.md](04-motion.md) §3.

**Since the 2026-12 restyle the SVG is the hero's source and fallback, not what most visitors see.** `hero-dots.ts` samples these same filled letter shapes into dots (docs/04 §3a). With JavaScript, the `js` class on `<html>` hides the SVG visually from first paint (it stays in the accessibility tree and gives the h1 its name), and the canvas draws the dots. Without JavaScript, or if the canvas fails to start, the class is absent or removed and the SVG writes itself as described above. Changing the signature therefore changes the dots too, with no second asset to update.

### 4.3 `Gallery` and `Lightbox`

The gallery is a grid of 2–6 thumbnails; each is a `<button>` that opens the lightbox at that index.

**Phone galleries (2026-12-19).** When every gallery image is taller than wide, the gallery is one swipeable, snapping row of `PhoneFrame` iPhones (`clamp(8.5rem, 30%, 12rem)` each) instead of the cropped 16:10 grid, and the lightbox shows the screenshot whole, in portrait. No new field: the shape is read from the images. Phones in the row use the tighter `--shadow-phone-sm`, because a scroll box clips shadows.

**Phone project pages (2026-12-19).** A project with a `phone` screenshot opens with its iPhone as the hero instead of the 16:10 image, beside its facts (Year, Role, then each stack group joined with `·`), so the Overview and Stack rows are left out of the sheet; Description, Notes, Gallery and Links stay as on any project (Links lists, in order and only when set, `links.live`, `links.appStore` as View on the App Store, `links.googlePlay` as Get it on Google Play, and `links.source`). Below 735px the phone is centred at half the column with the facts under it, Year and Role sharing a line. A `video` plays in the hero phone with the same play/pause button and rules as the work strip (`PreviewToggle`, `preview-video.ts`).

**Lightbox interaction spec**

| Trigger                  | Result                                                               |
| ------------------------ | -------------------------------------------------------------------- |
| Click/tap a thumbnail    | Lightbox opens at that image, fades in 300ms, image scales from 0.98 |
| `Escape`                 | Closes                                                               |
| `←` / `→`                | Previous / next image                                                |
| Click the scrim          | Closes                                                               |
| Click the close button   | Closes                                                               |
| Swipe left/right (touch) | Previous / next                                                      |

**Accessibility contract**

- Implemented with the native `<dialog>` element and `showModal()`, which gives focus trapping, `Escape` handling, the top layer, and backdrop inerting from the platform rather than from hand-written JavaScript. This is the single biggest reduction in bug surface available here.
- `aria-label` on the dialog: `Image viewer`.
- On open, focus moves to the close button. On close, focus returns to the thumbnail that was activated — not to the top of the page.
- Prev/next are real `<button>`s with visually hidden labels, and they are `disabled` at the ends rather than wrapping. Wrapping silently is disorienting when you cannot see the carousel.
- A live region announces `Image 3 of 6` on each change.
- The thumbnail grid is a `<ul>`; each trigger button's accessible name is the image's alt text, so the list is navigable by screen reader.
- Images inside the lightbox get the same real alt text as the thumbnails. If a screenshot is genuinely decorative it does not belong in a gallery.

**Reduced motion:** no fade, no scale, no slide between images. The image simply changes.

**No-JS behaviour:** without JavaScript the thumbnails are plain links to the full-size image file. Degrading to "nothing happens" is not acceptable; degrading to "you see the image" is. So the gallery is rendered as links, and `lightbox.ts` replaces each with a real `<button>` (same content, so the image's alt text names it) when it initialises.

**Focus ring on the lightbox controls:** white, not the accent. The blue ring measures about 1.2:1 against the grey scrim, below the 3:1 a focus indicator needs; white measures about 3.7:1. The controls sit on the nav material, the control layer.

### 4.4 `ContactPanel`

Redesigned 2026-12-04 at Darya's request: more minimal, no button. The band fills the screen below the nav (`min-h-hero`), like Home's hero. In its middle: a quiet `h1` (`Let's talk.`, `--text-body`, secondary ink); the email address as the page's one large element (`--text-headline` on phones, `--text-title` from 480px, `--text-display` above 1068px; primary ink, easing to the secondary grey on hover over 300ms, with a pointer cursor; it breaks before the `@` on narrow screens); and a caption hint, `Click to copy` (`Tap to copy` on touch screens), which reads `Copied` for 2 seconds after a copy. At the foot of the band: `Based in <location>`, the phone number (a standalone `tel:` TextLink), then the GitHub and LinkedIn links, stacked in that order on phones and on one line from 735px. Every detail comes from `src/site.config.ts`.

The address is a `<button>` that `copy-email.ts` wires to the clipboard. Its name is the address, its description is `Copies the address` (visually hidden), and a hidden `role="status"` region says `Email address copied`. If the clipboard is refused, the click opens the mail app instead. Without JavaScript (`html.no-js`) the button and hint are hidden and the address is a plain `mailto:` link. The behaviour, not the code or words, takes its cue from the contact section on johnyvino.com, which Darya pointed to.

### 4.5 `ProjectPager`

Previous / next links at the end of a project detail page. Rules for which neighbours appear are in [docs/01-information-architecture.md](01-information-architecture.md) §4.

**Props**

| Prop   | Type                                           | Notes                       |
| ------ | ---------------------------------------------- | --------------------------- |
| `prev` | `{ slug: string; title: string } \| undefined` | Absent on the first project |
| `next` | `{ slug: string; title: string } \| undefined` | Absent on the last project  |

Neighbours are computed at build time in `[slug].astro` by `getAdjacent()` in `src/lib/projects.ts` — a pure function, unit-tested. The component ships no JavaScript.

**Structure**

```html
<nav aria-label="More projects">
  <a href="/projects/alpha" rel="prev">
    <span class="eyebrow"
      ><span aria-hidden="true">‹ </span>Previous project</span
    >
    <span class="title">Alpha Dashboard</span>
  </a>
  <a href="/projects/gamma" rel="next">
    <span class="eyebrow">Next project<span aria-hidden="true"> ›</span></span>
    <span class="title">Gamma CLI</span>
  </a>
</nav>
```

| Element             | Token                                     | Notes                               |
| ------------------- | ----------------------------------------- | ----------------------------------- |
| Eyebrow             | `--text-caption`, secondary ink           | Direction label                     |
| Title               | `--text-body`, weight 600, `--color-link` | Underlines on hover, per `TextLink` |
| Gap between the two | `--space-6`                               |                                     |

**Layout:** two equal columns at ≥ 735px — _Previous_ left-aligned in the left column, _Next_ right-aligned in the right column. When one side is absent its column stays empty, so _Next_ never drifts to the left. Below 735px the links stack full-width, _Previous_ first, matching DOM order.

**Accessibility contract**

- A second `<nav>` landmark, distinguished from the site nav by `aria-label="More projects"`.
- The accessible name is the visible text ("Previous project Alpha Dashboard"), so no `aria-label` overrides it and WCAG 2.5.3 Label in Name holds.
- Chevrons are `aria-hidden`; the word carries the meaning.
- Each link's hit area is the whole tile, at least 44px tall.
- Not wrapped in `Reveal`: it is navigation, and navigation is never hidden waiting for a scroll.

**Empty state:** if a project has no neighbours at all (a collection of one), the component renders nothing — no empty `<nav>`.

### 4.6 `ErrorPage`

The body of an HTTP error page. Content rules and copy are in [docs/01-information-architecture.md](01-information-architecture.md) §8.

| Prop      | Type                                        | Example                                          |
| --------- | ------------------------------------------- | ------------------------------------------------ |
| `code`    | `number`                                    | `404`                                            |
| `message` | `string`                                    | `The page you're looking for can't be found.`    |
| `cta`     | `{ label: string; href: string }`, optional | defaults to `{ label: "Go to Home", href: "/" }` |

**Structure**

```html
<section aria-labelledby="error-title" class="error-page">
  <h1 id="error-title">The page you're looking for can't be found.</h1>
  <a class="text-link--standalone text-link" href="/"
    >Go to Home<span aria-hidden="true"> ›</span></a
  >
  <p class="error-code">Error 404</p>
</section>
```

- The message is the `<h1>`. The status code is a plain `<p>` after the button, and is never a heading. Screen readers hear the explanation first and the code last, matching the visual order.
- `Go to Home` is a standalone `TextLink` in `--color-link`, not a `Button`. It is a real `<a>`, so middle-click and "open in new tab" work without JavaScript. The chevron is `aria-hidden`, so the accessible name is just "Go to Home". Vertical padding brings the hit area to at least 44px.
- Focus is not moved programmatically. On a client-side navigation, the router's normal focus handling applies.
- No `Reveal` and no entrance animation. The message is the whole page and the LCP element.

---

## 5. States checklist

Before any component is marked done, every row that applies to it is verified in a browser:

- [ ] Default
- [ ] Hover (pointer devices only — never the _only_ way to reveal information)
- [ ] Focus-visible, with a ring at ≥ 3:1 against its background
- [ ] Active / pressed
- [ ] Disabled, where applicable
- [ ] Current page, where applicable
- [ ] Empty / missing content
- [ ] Long content: a 60-character project title, a 12-word role name
- [ ] 200% browser zoom
- [ ] `prefers-reduced-motion: reduce`
- [ ] Keyboard-only operation, start to finish
- [ ] Touch: nothing depends on hover, every target ≥ 44px

**On hover-only information:** any detail revealed solely on hover is invisible on every touch device and to every keyboard user. In this design nothing is hover-revealed — hover only adds emphasis to something already visible. Keep it that way.

---

## 6. Component documentation convention

Each `.astro` component opens with a comment block:

```astro
---
/**
 * ProjectSlide
 *
 * One project as a slide in a work strip. The title is the link; the whole
 * slide is clickable via a stretched ::after overlay so the accessible name
 * stays short. See docs/03-components.md §3.3 and §4.1.
 *
 * @example
 * <ProjectSlide project={entry} headingLevel="h2" priority />
 */
---
```

If a component's behaviour diverges from this document, the document is updated in the same commit. A doc that describes something the code no longer does is worse than no doc.
