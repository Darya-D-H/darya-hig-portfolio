# Component Specifications

**Status:** Draft, awaiting approval

Every component here is specified across four axes: **variants**, **states**, **accessibility contract**, and **tokens used**. A component is not finished until all four are implemented.

The state list is not boilerplate. The most common failure in a portfolio build is designing only the default state and discovering at review time that focus is invisible, the hover is missing on touch, and the empty case renders a blank box.

---

## 1. Component inventory

| Component          | Folder   | Ships JS              | Used on                                          |
| ------------------ | -------- | --------------------- | ------------------------------------------------ |
| `Nav`              | layout   | no                    | all                                              |
| `MobileMenu`       | layout   | yes                   | all, below 735px                                 |
| `Footer`           | layout   | no                    | all                                              |
| `Container`        | layout   | no                    | all                                              |
| `Section`          | layout   | no                    | all                                              |
| `SkipLink`         | layout   | no                    | all                                              |
| `Button`           | ui       | no                    | most                                             |
| `TextLink`         | ui       | no                    | most                                             |
| `Card`             | ui       | —                     | deleted in R.8; see §3.3                         |
| `Tag`              | ui       | —                     | deleted in R.8; see §3.4                         |
| `Eyebrow`          | ui       | no                    | most                                             |
| `Divider`          | ui       | no                    | project detail                                   |
| `Chevron`          | ui       | no                    | `Button`, `TextLink`, back link, pager, lightbox |
| `Reveal`           | ui       | yes (shared module)   | all below the fold                               |
| `Hero`             | sections | yes (`hero-dots.ts`)  | home                                             |
| `ThemeToggle`      | ui       | yes (`theme.ts`)      | all (in `Nav`)                                   |
| `AboutSection`     | sections | no                    | home                                             |
| `FeaturedProjects` | sections | no                    | home                                             |
| `FeaturedRow`      | sections | no                    | home                                             |
| `ProjectRow`       | sections | no                    | projects                                         |
| `SpecRow`          | sections | no                    | project detail, skills, home skills teaser       |
| `SkillsSheet`      | sections | no                    | home, skills                                     |
| `Timeline`         | sections | no                    | experience (year chapters)                       |
| `TimelineNode`     | sections | no                    | experience (one chapter)                         |
| `Signature`        | ui       | no (CSS animation)    | home hero                                        |
| `ProjectPager`     | sections | no                    | project detail                                   |
| `ErrorPage`        | sections | no                    | 404                                              |
| `PageHeader`       | sections | no                    | projects, skills, experience                     |
| `Gallery`          | sections | yes (lightbox)        | project detail                                   |
| `Lightbox`         | sections | yes                   | project detail                                   |
| `ContactPanel`     | sections | yes (`copy-email.ts`) | contact                                          |
| `BackToTop`        | ui       | no                    | all (in footer)                                  |

Six client-side modules in total: `menu.ts`, `reveal.ts`, `lightbox.ts`, since the 2026-12 restyle `theme.ts` (the toggle) and `hero-dots.ts` (the Home hero, loaded on Home only), and since 2026-12-04 `copy-email.ts` (Contact's click-to-copy address, loaded on Contact only), plus the sub-1 KB inline theme script in `<head>`. `BackToTop` is a plain anchor to `#main` with `scroll-behavior: smooth` in CSS, so it needs no JavaScript. The budget stays 15 KB for any one page; `hero-dots.ts` has a 5 KB share of it (minified and gzipped).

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

Full-screen menu below 735px, matching apple.com's pattern: it fills the viewport under the nav bar, and the bar stays on top with its menu button drawn as an X.

**Behaviour**

| Trigger                       | Result                                                                                                                                                                                                               |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tap the menu button           | Panel slides down from under the bar and fills the viewport below it, 400ms, `--ease-nav`. The button's two bars turn into an X over the same 400ms, `--ease-nav` (CSS, off `aria-expanded`). `aria-expanded="true"` |
| Tap a link                    | Panel closes, navigation proceeds                                                                                                                                                                                    |
| Tap the X (the same button)   | Panel closes, the X turns back into two bars, focus stays on the button                                                                                                                                              |
| Press `Escape`                | Panel closes, focus returns to the menu button                                                                                                                                                                       |
| Resize above 735px while open | Panel closes immediately, so the desktop nav is never shown behind an open overlay                                                                                                                                   |

**Accessibility contract**

This is the single most failure-prone component on the site. The contract:

- The trigger is a real `<button type="button">` with `aria-expanded` and `aria-controls`.
- While open, focus is **trapped** inside the bar and the panel, in DOM order: the wordmark, the ThemeToggle, the X, then the menu links. `Tab` from the last link wraps to the wordmark, `Shift+Tab` from the wordmark wraps to the last link. Controls hidden at this width are skipped.
- On open, focus moves to the first link in the panel. On close, focus returns to the trigger button. Returning focus is what keyboard users rely on and what gets missed.
- While open, the rest of the page except the nav bar is `inert` (with an `aria-hidden` fallback where `inert` is unsupported), and `overflow: hidden` is set on `<body>` to stop background scroll. The panel scrolls on its own if its links outgrow a short (landscape) viewport, with `overscroll-behavior: contain`. `scrollbar-gutter: stable` on `<html>` keeps the scrollbar's lane reserved meanwhile, so where scrollbars take up room (Windows, Linux) the page does not shift when the menu opens.
- There is no scrim and no second close button: the menu covers everything below the bar, and the X is the menu button itself, a 44 × 44px target in the same place in both states.
- The button keeps its visually hidden label `Menu` in both states; `aria-expanded` says whether it is open.

**Reduced motion:** the panel appears and disappears with no slide, and the glyph swaps between the bars and the X at once — an instant state change. It does not merely animate faster.

### 2.5 `SkipLink`

First focusable element in the document. Visually hidden until focused, then pinned top-left above everything at `--z-skip-link`, at least 44px tall. Its padding is applied on focus: Tailwind's `not-sr-only` resets padding to 0, which once left it 20px tall. Targets `#main`, which carries `tabindex="-1"` so focus actually lands there in every browser.

### 2.6 `Footer`

Grey band. Four nav links in a `<nav aria-label="Footer">`, social links, `BackToTop`, and the copyright line, `Copyright © <year> Darya. All rights reserved.`, then a `Terms of Use` link to `/terms`. That link sits outside the footer nav, is 44px tall, and gets `aria-current` on `/terms` like the nav links. Social links open in a new tab and say so via visually hidden text.

---

## 3. UI primitives

### 3.1 `Button`

**Variants**

| Variant  | Appearance                                                                                              | Use                                          |
| -------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `filled` | `--color-accent` background, `--color-white` label in both themes, `--radius-pill`, 12px × 24px padding | One primary action per view                  |
| `tinted` | accent at 0.10 background (0.16 in dark), `--color-link` label, pill                                    | Secondary action on a white band             |
| `plain`  | No background, `--color-link` label with a trailing chevron                                             | Tertiary; this is apple.com's `Learn more ›` |

**States**

| State         | filled                                                      | tinted                     | plain                           |
| ------------- | ----------------------------------------------------------- | -------------------------- | ------------------------------- |
| Default       | accent bg                                                   | tinted bg                  | link colour                     |
| Hover         | `--color-accent-hover`                                      | tint deepens to 0.14 alpha | chevron slides 2px right, 200ms |
| Active        | scale 0.97, 100ms                                           | scale 0.97                 | —                               |
| Focus-visible | 2px accent outline, 2px offset                              | same                       | same                            |
| Disabled      | 40% opacity, `pointer-events: none`, `aria-disabled="true"` | same                       | same                            |
| Loading       | not applicable — this site has no async actions             | —                          | —                               |

**Accessibility contract**

- Renders `<a>` when `href` is present, `<button>` otherwise. A link that performs navigation must never be a `<button>`, and an action must never be an `<a href="#">`.
- Minimum 44 × 44px hit area including padding.
- The chevron on `plain` is a CSS pseudo-element or an inline SVG with `aria-hidden="true"`, never a text character that a screen reader reads as "greater than".
- Label text is meaningful on its own. `View projects`, not `Click here`. A screen reader user listing links hears only the link text.
- `active` uses `scale`, which is a compositor-only transform — it never triggers layout. It is removed under reduced motion.

### 3.2 `TextLink`

Inline link within prose. `--color-link`, no underline at rest, underline on hover and on focus.

**The underline question:** WCAG 1.4.1 (Use of Color) says colour must not be the only means of conveying information — which includes distinguishing a link from surrounding text. `#0066cc` against `#1d1d1f` body text has a contrast ratio between the two _text colours_ of well under 3:1, so colour alone is not sufficient. Therefore **links inside paragraphs are always underlined at rest.** Links that stand alone (nav items, card titles, CTA rows) are not, because there is no surrounding body text to confuse them with. apple.com makes the same distinction.

### 3.3 The whole-row link (was `Card`)

`Card` is deleted in the restyle (R.8): nothing on the site is a card any more. Its one piece of real behaviour, the stretched link, moves to a `.row-link` rule in `global.css` (`@layer components`), used by `FeaturedRow` and `ProjectRow`. The row contains exactly one link marked `data-row-link`, normally the title; the row has no `href` of its own.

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

### 4.1 Project rows (restyle, 2026-12-02)

`ProjectCard` and `ProjectGrid` are replaced by two row components. Neither uses `Card` or `Tag`.

**`FeaturedRow`** (Home, three of them):

| Element | Token                                          | Notes                                                               |
| ------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| Image   | 16:10, full content width, `--radius-card`     | `loading="lazy"`: Home's featured section is below the fold         |
| Eyebrow | `text-eyebrow`, secondary ink                  | `projectType · year`, each part only if present; nothing if neither |
| Title   | `text-headline`                                | The `<a>`, stretched over the row (`data-row-link`, §3.3)           |
| Summary | `text-body-lg`, secondary ink                  | Not clamped                                                         |
| Cue     | `TextLink` styling with chevron, `aria-hidden` | `Read the case study ›`; visual only, the row is already the link   |

The row's fill and focus ring reach 16px past its content (24px from 735px), with `--radius-card` corners, so hover and focus have room around the image; negative margins of the same size keep the content on the column edge. The cue underlines while the row is hovered.

**`ProjectRow`** (`/projects`, one per project):

| Element    | Token                                  | Notes                                                                                                                      |
| ---------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Thumbnail  | 16:10, `--radius-sm`                   | First grid column above 734px, full width above the text below it. Eager with `fetchpriority="high"` on the first row only |
| Title      | `text-subhead`                         | The `<a>`, stretched over the row                                                                                          |
| Summary    | `text-body`, secondary ink             | Not clamped                                                                                                                |
| Stack line | `text-body-sm`, secondary ink          | `tags` joined with `·`; omitted when empty                                                                                 |
| Chevron    | `Chevron`, tertiary ink, `aria-hidden` | Right edge, vertically centred, above 734px only                                                                           |

As on `FeaturedRow`, the fill and focus ring reach 16px past the column (24px from 735px), with `--radius-card` corners, and negative margins keep the content on the column edge. Each row sits 4px inside its hairlines, so neighbouring rows are 9px apart: adjacent targets need 8px (docs/05 §1.4).

Shared behaviour: hover tints the row `--color-surface-sunken` over `--duration-fast`; focus draws the ring on the row via `:has(:focus-visible)` (§3.3). No lift and no shadow: on a hairline-ruled sheet a floating row breaks the sheet. The heading level is a prop (`h2` on `/projects`, `h3` on Home).

**Empty/missing states:** thumbnail, alt text and summary are required by the schema, so a row can never be missing one. Tags and eyebrow parts are optional and leave no gap when absent.

### 4.1a `SpecRow`

One labelled row of a tech-specs sheet: the project detail rows, each Skills category, and the Home skills teaser.

| Prop    | Type           | Notes                                                                                      |
| ------- | -------------- | ------------------------------------------------------------------------------------------ |
| `id`    | `string`       | Heading id, for `aria-labelledby`. Required, so two sheets on a page can never share an id |
| `label` | `string`       | Rendered as the row's heading                                                              |
| `level` | `"h2" \| "h3"` | Default `h2`                                                                               |
| `note`  | `string?`      | One line under the label, `text-body-sm`, secondary ink                                    |
| `delay` | `number?`      | Reveal delay in ms; `staggerDelay(index)` for a group. The detail page's rows pass none    |

Markup: a `<section aria-labelledby={id}>` with a hairline `border-top`. Above 734px a four-column grid: the label (`text-subhead`, secondary ink) in column 1, the default slot in columns 2–4. At 734px and below the label sits above the content with `--space-4` between. Vertical padding `--space-8`. Reveals as one unit.

### 4.1b `SkillsSheet`

The Skills page and Home teaser, built from `SpecRow`, one row per category in `order`, with a hairline under the last. Props: `categories`, `projects?`, and `level` (`"h2" | "h3"`, default `h2`; Home passes `h3`, under its band's h2 `Skills`).

- With `projects` (Skills page): the category's description is the row's note, and each item is an `<li>` holding the skill name (`text-body`) and, when `usedIn()` returns projects, a line `Used in` followed by the project titles as standalone `TextLink`s, comma-separated. Each link is 44px tall (`min-h-touch`); a `gap-2` wrap keeps neighbours 8px apart across and down.
- Without it (Home): each category's items as one comma-separated line of plain text, and no description. The page puts `All skills ›` after the sheet.

### 4.2 `Timeline` / `TimelineNode` — year chapters

Same names, same data path (`TimelineEntry` from `src/lib/timeline.ts`, dates from `src/lib/dates.ts`), new rendering. The hairline, the dots, their pseudo-elements and the `Card` are gone.

`<ol>` with one `<li>` per entry, each an `<article>`:

| Element   | Token                                                            | Notes                                                                       |
| --------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Year      | `text-hero` (roles) or `text-headline` (education), tertiary ink | The start year, `aria-hidden="true"`. Its size comes from a `yearSize` prop |
| Title     | `text-headline`                                                  | `<h3>`                                                                      |
| Meta line | `text-body-sm`, secondary ink                                    | Organisation (linked when it has a URL) · `<time>` range · location         |
| Points    | `text-body`, bulleted                                            | Omitted when empty                                                          |

Above 1068px the year takes column 1 of a four-column grid, level with the title, and the rest takes columns 2–4; at and below it the year sits above the title. Entries are `--space-16` apart. `Timeline` keeps its `id`, `heading` and `headingHidden` props; `tone` goes, because the page is white throughout. The education list starts with a hairline `Divider` and a visible h2.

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
 * ProjectRow
 *
 * One project on the /projects sheet. The title is the link; the whole row
 * is clickable via a stretched ::after overlay so the accessible name stays
 * short. See docs/03-components.md §3.3 and §4.1.
 *
 * @example
 * <ProjectRow project={entry} priority={index === 0} />
 */
---
```

If a component's behaviour diverges from this document, the document is updated in the same commit. A doc that describes something the code no longer does is worse than no doc.
