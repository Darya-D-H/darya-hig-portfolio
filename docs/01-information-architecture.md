# Information Architecture and Page Specs

**Status:** Draft, awaiting approval

---

## 1. Sitemap

```
/                        Home          — hero, about, selected work, skills
/projects                Projects      — all projects as spec rows
/projects/[slug]         Project       — detail page, one per project (6 at launch)
/skills                  Skills        — spec sheet, with where each skill was used
/experience              Experience    — year chapters, roles then education
/contact                 Contact       — email button and social links
/terms                   Terms of Use  — ownership and terms, linked from the footer only
/404                     Not found
```

Five top-level pages, plus Terms of Use, which only the footer links to. There is no About page; the about content is a section on Home. There is no Resume page in v1.

### Navigation model

The global nav shows four links. Home is reached via the wordmark on the left, which is standard on apple.com and saves a slot.

```
[ Darya ]           Projects   Skills   Experience   Contact   [ ◐ ]
```

The last control is the theme toggle (added 2026-12-02): one button that switches between light and dark. Below 735px it sits in the bar beside the menu button, so it never hides inside the menu. Details in [docs/03-components.md](03-components.md) §2.3a.

This is a **flat** hierarchy, which is what the HIG recommends when content divides into a few equal categories. The one exception is `/projects/[slug]`, which is hierarchical and therefore needs an explicit way back — covered in section 5.

**Depth guarantee:** every project detail page is two clicks from Home (Home → Projects → project), or one click from Home if it is one of the three featured.

### Footer

The footer repeats the four nav links, adds the social links, a "Back to top" control, and the copyright line, `Copyright © <year> Darya. All rights reserved.`, followed by a `Terms of Use` link, as on apple.com (Darya, 2026-12-04). That is all the legal text it carries.

---

## 2. Home — `/`

Four sections, in this order: hero, about, featured projects, skills. Hero and featured projects sit on the page surface; about and skills on the section surface (`#f5f5f7` in light, `#161617` in dark).

**Restyle, decided with Darya 2026-12-02.** The first version read as a generic portfolio template: a centred headline over two buttons, then rows of equal cards full of tag chips. The restyle keeps the apple.com colours, type and tokens and changes composition only. Home opens on a single interactive signature; Projects and Skills become tech-spec sheets; Experience becomes year chapters. Darya pointed to johnyvino.com for Home: its interactive dot-matrix hero, and a near-silent opening with image-led work below. The interaction is rebuilt in this repo's own code; nothing of that site's code, typeface, copy or assets is used. The same day, the site gained a dark theme alongside the light one ([docs/02-design-tokens.md](02-design-tokens.md) §1a).

### 2.1 Hero — full screen, in the page's theme

Darya's signature, drawn in dots, that move away from the pointer and drift back. Under it, one small line naming the role. Nothing else.

The interaction is the one on johnyvino.com's hero (Darya's pick, 2026-12-02): a headline drawn as a dot matrix over a faint dot grid, where the pointer pushes the dots aside and they spring back. It is rebuilt here from scratch in this repo's own code, on Darya's signature rather than a headline, in his tokens. None of that site's code, typeface, words or assets are used.

| Element    | Token                                                        | Content                                                                     |
| ---------- | ------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Background | `--color-surface` (white in light, black in dark)            | The band fills the screen below the nav: `min-h-hero`                       |
| Dot grid   | Canvas, `--color-text-tertiary` at low opacity               | A faint grid of dots over the whole band                                    |
| Signature  | Canvas, `--color-text-primary` dots, `--size-signature` wide | `darya`, sampled from the existing signature shapes into a dense dot matrix |
| Role line  | `text-body`, secondary ink, `mt-6`                           | `Software Developer`, from `site.role`                                      |

- **The interaction:** the pointer pushes signature dots out of a circle around it, and they spring back to their places when it moves on. Grid dots near the pointer brighten and lean away slightly. Touch drags do the same, without stopping the page from scrolling. Numbers and the reduced-motion rule are in [docs/04-motion.md](04-motion.md) §3a.
- **Semantics:** the signature and the role line sit inside the page's `<h1>`. The canvas is `aria-hidden`; the signature's accessible name comes from the SVG `Signature` (label `Darya,`; the comma is in the label because browsers put a space between an image and the text after it), which stays in the DOM, so the h1 reads `Darya, Software Developer`.
- **Without JavaScript** (or if the canvas fails to start) the SVG signature shows instead and writes itself once, as before. With JavaScript, the SVG is hidden visually from first paint, so there is no flash of one signature turning into the other.
- **Both themes.** Dark is the look Darya pointed at: black band, light dots. Light is the same composition, dark dots on white. The hero follows the site theme ([docs/02-design-tokens.md](02-design-tokens.md) §1a); the canvas recolours on a theme switch without rebuilding the dots.
- **No headline, no eyebrow, no buttons.** The nav already carries Projects and Contact. The quality line `Quality is the part nobody asked for.` left with the old hero and is not used elsewhere (Darya, 2026-12-02; spec question 9).
- The role line is the 5-second answer to "what does he do" (spec §1), so it is never removed and never animated. It is the LCP element; the canvas is not an LCP candidate.

### 2.2 About — `#f5f5f7` band

A short self-introduction. Since 2026-12-05 the grey fades in from the page colour over the band's top 64px and back out over its bottom 64px, so it melts into the hero above and the work strip below instead of meeting them at an edge (Darya's request). Two columns on desktop, stacked on mobile: a section heading on the left, two or three paragraphs on the right. No portrait photo in v1 (adding one is a content decision, not a layout one — the layout reserves space for it should Darya want it later).

| Element                                      | Placeholder content                                                                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heading (h2)                                 | `About`                                                                                                                                                        |
| Body, para 1                                 | `TODO: I'm a software developer focused on web applications. I work mostly in PHP, and I care about the part of the stack where the interface meets the data.` |
| Body, para 2                                 | `TODO: Two or three sentences on how you work, what you're drawn to, and what you're looking for.`                                                             |
| Inline stat row _(optional, off by default)_ | Reserved. Not rendered in v1.                                                                                                                                  |

### 2.3 Featured projects — white band

Exactly three projects, chosen by `featured: true`. The build fails if the count is not three.

No cards and no grid. The three projects stack, one per row, each led by its image at full content width, so the work is the largest thing on the page after the hero's silence.

| Element | Token                                             | Content                                         |
| ------- | ------------------------------------------------- | ----------------------------------------------- |
| Image   | 16:10, full content width, `--radius-card`        | The project's `thumbnail`                       |
| Eyebrow | `text-eyebrow`, secondary ink, `mt-6`             | `projectType · year`, each part only if present |
| Title   | `text-headline`, `mt-2`                           | The project title; this is the link             |
| Summary | `text-body-lg`, secondary ink, `max-w-content-md` | One line, not clamped                           |
| Link    | `TextLink` with chevron                           | `Read the case study ›`                         |

- Rows are separated by the section-padding scale (64 / 80 / 100px, [docs/02-design-tokens.md](02-design-tokens.md) §3), not dividers.
- The whole row is one link, using the `.row-link` pattern ([docs/03-components.md](03-components.md) §3.3) (title is the `<a>`, its `::after` covers the row), so the accessible name stays the title. `Read the case study ›` is visual only (`aria-hidden`), because a second link to the same place is noise for a screen reader.
- No tags. The stack lives on the detail page and the Skills page.
- Below the last row: `See all projects ›` → `/projects`.
- Section heading: a visible h2 `Selected work`.

### 2.4 Skills — `#f5f5f7` band

A teaser of the Skills page in the same spec-sheet form (§5), without the `Used in` lines: one row per category with `showOnHome: true`, the category name on the left and its items as a single comma-separated line on the right. No chips. Below: `All skills ›` → `/skills`.

This is the one piece of duplication across pages, and it is intentional: a recruiter who never leaves the landing page should still see the stack.

---

## 3. Projects — `/projects`

### Structure

| Element                  | Content                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Page header, white band  | Eyebrow `Work`; h1 `Projects`; one-line intro: `TODO: A selection of things I've built, with notes on the decisions behind them.` |
| Project list, white band | All published projects as spec rows, separated by hairline dividers                                                               |

The page is white throughout (restyle, 2026-12-02): rows on a hairline rhythm read as one sheet, and a grey band under them added nothing.

### Row anatomy

```
──────────────────────────────────────────────────────────
[ thumbnail 16:10 ]   Project title                    ›
  (one third)         One-line summary, secondary ink.
                      PHP · Laravel · MySQL
──────────────────────────────────────────────────────────
```

| Viewport | Layout                                                              |
| -------- | ------------------------------------------------------------------- |
| > 734px  | Thumbnail in the first of three grid columns, text in the other two |
| ≤ 734px  | Thumbnail full width above the text                                 |

- Title `text-subhead`, the row's one link (stretched over the row). Summary `text-body`, secondary ink, not clamped. Stack line `text-body-sm`, secondary ink: the project's `tags`, joined with `·`, as plain text, not chips.
- A hairline above the first row and below every row (borders on the list and its items).
- The whole row is the target: hover tints the row `--color-surface-sunken`; focus draws the ring around the row.
- The first row loads its thumbnail eagerly with `fetchpriority="high"` and never reveals: on a phone it is the LCP element. Every other row reveals on scroll, 80ms stagger, capped.

No filters, no sort, no search. Six items do not need them, and each control would be another thing to make accessible.

### Ordering

By an explicit `order` field in front matter, ascending. Not by date, because "most recent" and "most impressive" are rarely the same project, and a portfolio should lead with its best.

---

## 4. Project detail — `/projects/[slug]`

Generated from the `projects` collection. Content model in [docs/06-content-model.md](06-content-model.md).

Laid out like a tech-specs page (restyle, 2026-12-02): a short header and the hero image, then every fact in a labelled row. A recruiter scans the labels down the left; an engineer reads the right.

### Section order

1. **Back link** — `‹ Projects`, above the title. Fulfils the HIG requirement that a hierarchical screen always offers a route back to its parent.
2. **Header** — eyebrow (project type), h1 (title), one-paragraph summary.
3. **Hero image** — the project's primary screenshot, full content width, `--radius-card`. The LCP element: eager, never revealed.
4. **Spec rows** — each a `<section>` with its h2 as the row label. A hairline divider above each row.

| Row (h2 label)  | Content                                                              | Rendered when           |
| --------------- | -------------------------------------------------------------------- | ----------------------- |
| `Overview`      | Year and Role as a `<dl>`, side by side                              | Year or Role exists     |
| `Challenge`     | Prose                                                                | Always (required field) |
| `Solution`      | Prose                                                                | Always                  |
| `Outcome`       | Prose                                                                | Always                  |
| `Notes`         | The free Markdown body                                               | The body is not empty   |
| `Stack`         | A `<dl>`: Language, Framework, Data, Tooling, each a `·`-joined line | Any group has items     |
| `Design system` | Prose, then the optional palette swatches and type sample            | `designSystem` exists   |
| `Gallery`       | The gallery grid; each image opens the lightbox                      | `gallery` exists        |
| `Links`         | `View live site ›`, `View source ›`                                  | Either URL exists       |

5. **Previous / next projects** — the two-up pair, after the last row's divider. Component spec in [docs/03-components.md](03-components.md) §4.5.
6. **Footer CTA, `#f5f5f7` band** — `See all projects ›` and `Get in touch ›`.

**Row layout:** above 734px, the label takes the first of four grid columns (`text-subhead`, secondary ink) and the content the other three. At 734px and below, the label sits above its content. Prose keeps `max-w-content-md` inside its column. The Gallery row's grid spans the content columns only.

**Tags become text.** The stack is set as lines, not chips: a chip that looks pressable but is not was the clearest template tell in the first version, and the HIG asks every element to have one explicit purpose.

**Prev/next rules:**

- Neighbours follow the Projects order (`order` ascending, drafts excluded), so the pair walks the same sequence a recruiter sees on `/projects`.
- No wraparound. The first project shows only _Next_, the last only _Previous_.
- Each link shows its direction and the neighbouring project's title — never a bare arrow.

### Band rhythm

White throughout, separated by hairlines and spacing, with one grey band at the end to close the page.

---

## 5. Skills — `/skills`

| Element                 | Content                                        |
| ----------------------- | ---------------------------------------------- |
| Page header, white band | Eyebrow `Toolkit`; h1 `Skills`; one-line intro |
| Spec rows, white band   | One row per category, hairline between rows    |

A tech-specs sheet (restyle, 2026-12-02): the category on the left, and on the right each skill with the projects that used it. The list proves the skill instead of asserting it.

```
──────────────────────────────────────────────────────────
Backend          PHP
                 Used in Invoice Tracker, API Gateway
                 Laravel
                 Used in Invoice Tracker
──────────────────────────────────────────────────────────
Frontend         TypeScript
                 Used in Component Library, Portfolio Site
```

- Category: h2 (`text-subhead`) in the first of four columns, with its optional description under it in `text-body-sm`, secondary ink. At 734px and below it sits above the items.
- Items: a `<ul>`, one `<li>` per skill. The skill name in `text-body`; under it, `Used in` and the project titles in `text-body-sm`, secondary ink, each title a link to that project.
- `Used in` is derived at build time, never typed: a project uses a skill when the skill's name matches an entry in the project's `stack` or `tags` (rules in [docs/06-content-model.md](06-content-model.md) §3). A skill no published project uses shows its name alone, with no `Used in` line and no "none".
- Each project link is a 44px-tall target (padding, not type size) with at least 8px between neighbours ([docs/05-accessibility-and-hig.md](05-accessibility-and-hig.md) §1.4).

### Categories (placeholder)

| Category  | Items _(TODO: Darya to confirm and expand)_                   |
| --------- | ------------------------------------------------------------- |
| Backend   | PHP, Laravel, MySQL, REST APIs, Composer                      |
| Frontend  | JavaScript, TypeScript, HTML, CSS, Astro, Tailwind CSS        |
| Tooling   | Git, GitHub Actions, Vite, npm, Docker                        |
| Practices | Accessibility, responsive design, design systems, code review |

**No proficiency bars, levels, or percentages.** They are self-assessed, unverifiable, and invite a recruiter to screen you out on a number you invented. The decision is recorded here so it does not get re-litigated. `Used in` is not a level: it is a fact the reader can click through and check.

Rows reveal on scroll, 80ms stagger, capped.

---

## 6. Experience — `/experience`

| Element                 | Content                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------- |
| Page header, white band | Eyebrow `Career`; h1 `Experience`; one-line intro                                     |
| Roles, white band       | One chapter per role, newest first                                                    |
| Education, white band   | Visible h2 `Education`, after a hairline; one chapter per qualification, newest first |

Education lives here rather than on a page of its own (decided with Darya, 2026-11-24): a recruiter reads it beside the work history, and one or two entries would make a thin page. The roles band keeps its visually hidden h2, because the page's h1 already names it.

### Year chapters (restyle, 2026-12-02)

No line, no dots, no cards. Each role is a chapter that opens with the year it started, set large:

```
2024
Software Developer
Company · Jan 2024 — Present · Remote
• Shipped …
• Cut …

2022
Junior Developer
Company · Mar 2022 — Dec 2023
• Built …
```

| Element   | Token                                   | Notes                                                                |
| --------- | --------------------------------------- | -------------------------------------------------------------------- |
| Year      | `text-hero`, tertiary ink               | The start year. `aria-hidden="true"`: the dates line already says it |
| Title     | `text-headline`, `mt-2`                 | `<h3>`                                                               |
| Meta line | `text-body-sm`, secondary ink, `mt-2`   | Organisation · dates · location, as before                           |
| Points    | `text-body`, `mt-4`, `max-w-content-md` | Bulleted list; omitted when empty                                    |

- Chapters are separated by `--space-16` (64px). Above 1068px the year sits in the first of four columns, level with the title, and the chapter in the other three; at and below 1068px the year sits above the title.
- Two roles starting in the same year both show the year; nothing is merged.
- Tertiary ink at `text-hero` size passes the 3:1 large-text minimum in both themes: `#86868b` on white is 3.6:1, `#6e6e73` on black 4.1:1. It is only used at large-text size.
- Education uses the same chapter at a smaller year (`text-headline`), so the two halves read as one history with a clear order of importance.

Deliberately not the hairline-and-dots timeline of the first version, and not an alternating zigzag: the year itself is the marker, so nothing decorative is needed to carry it.

### Semantics

Each list is an ordered list (`<ol>`), one `<li>` per entry, each holding an `<article>` with an `<h3>` naming the role or qualification, and the organisation and dates in a `<p>` with each date in a `<time>` element. The large year is hidden from assistive technology.

### Node content

| Field           | Placeholder                                                                             |
| --------------- | --------------------------------------------------------------------------------------- |
| Role            | `TODO: Software Developer`                                                              |
| Company         | `TODO: Company name`                                                                    |
| Dates           | `TODO: 2024 — Present`                                                                  |
| Location / mode | `TODO: Remote` _(optional)_                                                             |
| Bullets         | 2–4 achievement lines, each starting with a verb and, where possible, carrying a number |

### Education

| Field         | Placeholder                                                               |
| ------------- | ------------------------------------------------------------------------- |
| Qualification | `TODO: BSc Computer Science`                                              |
| Institution   | `TODO: University Name`                                                   |
| Dates         | `2017 — 2021`; no end date reads as Present                               |
| Location      | `TODO: City` _(optional)_                                                 |
| Details       | 0–3 lines: a final project, honours, coursework worth naming _(optional)_ |

---

## 7. Contact — `/contact`

Redesigned 2026-12-04 at Darya's request: more minimal, no button. One band that fills the screen below the nav, everything centred, the email address in the middle and nothing competing with it; the location, phone number and links sit at the foot of the band. Component details are in [docs/03-components.md](03-components.md) §4.4.

| Element         | Content                                                                                                                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heading (h1)    | `Let's talk.`, small, in secondary ink                                                                                                                                                                                 |
| Email           | `darya.dler.contact@gmail.com`, large, in primary ink, easing to grey on hover. A click copies it to the clipboard; without JavaScript it is a `mailto:` link                                                          |
| Hint            | `Click to copy` (`Tap to copy` on touch screens), then `Copied` for 2 seconds after a copy                                                                                                                             |
| Location, phone | At the foot of the band: `Based in Erbil, Iraq` in secondary ink, then `+964 751 463 2525` as a standalone `tel:` link (its name starts "Phone:" for screen readers). Stacked on phones, one line from 735px           |
| Social links    | Under the phone number on phones, on the same line from 735px: `GitHub ›` → `https://github.com/Darya-D-H`, `LinkedIn ›` → `https://www.linkedin.com/in/darya-dler-hussein`, `rel="me noopener"`, opening in a new tab |

There is no body line and no button. The old placeholder line (`TODO: The best way to reach me is email…`) and the filled `Email me` pill went with the redesign.

**On the mailto link:** a plain `mailto:` href is visible to scrapers. The alternatives are worse — assembling the address in JavaScript breaks it for anyone without JS and for a crawler that should find it, and a form adds a third-party dependency for a site that has none. The address ships in plain text, and modern mail providers filter the resulting spam adequately. Recorded here so the trade-off is explicit. The phone number is in plain text for the same reason, and the same trade-off applies: it is public and can be scraped, which Darya accepted when he added it.

Links that open a new tab announce that they do, via visually hidden text, so the behaviour is not a surprise to a screen reader user.

**One source for contact details.** The email address, phone number, location and both social URLs live in `src/site.config.ts` and nowhere else. Contact and Footer both read from it, so a changed URL is changed once and the two can never drift.

---

## 8. Error pages — `/404`

Error pages lead with what happened in plain language. The HTTP status code is there for anyone who wants it, but it sits at the bottom as a small detail, never as the headline. A bare "404" means nothing to most visitors.

One white band, centred vertically and horizontally, and the same layout as every other page, so the nav and footer are present and the visitor is never stranded. Top to bottom:

| Element      | Content                                       | Style                                                                                                                                 |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Heading (h1) | `The page you're looking for can't be found.` | `--text-headline`, `--color-ink`                                                                                                      |
| Link home    | `Go to Home ›` → `/`                          | Standalone `TextLink`: `--text-body-lg`, `--color-link` (`#0066cc`), no underline at rest, underline on hover and focus. Not a button |
| Status code  | `Error 404`                                   | `--text-caption`, `--color-ink-secondary`, placed last with `--space-16` above it                                                     |

**Why a link and not a button.** The page has one job, getting the visitor home, and a single blue link does it without competing with the message. It stands alone, with no body text around it, so the rule in [docs/03-components.md](03-components.md) §3.2 applies: colour is enough to mark it as a link, and the underline appears on hover and focus. Its hit area is padded to 44px tall even though the text is shorter.

**Why secondary ink and not tertiary.** The code is meant to look quiet, but at caption size `--color-ink-tertiary` fails WCAG contrast, and the token rules in [docs/02-design-tokens.md](02-design-tokens.md) forbid it below 24px. `--color-ink-secondary` (`#6e6e73`) is the quietest colour that stays readable.

**Built as a reusable `ErrorPage` component** taking `code` and `message` ([docs/03-components.md](03-components.md) §4.6). Only `404.astro` uses it in v1. A static site never produces any other status itself: a missing path is the one error our HTML is served for, while 5xx errors happen at the host before any of our pages could load. If the chosen host supports custom 5xx pages (decided in Phase 7), each one is a single line using the same component.

**Page metadata:** `<title>` is `Darya | Page Not Found`, `<meta name="robots" content="noindex">`, and the page is excluded from the sitemap. The host must serve this page with a real `404` status, not `200`. That gets checked in Phase 7, because a 404 page returned with a `200` status gets indexed as a real page.

---

## 8a. Terms of Use — `/terms`

Added 2026-12-04 at Darya's request, alongside the switch from an MIT licence to all rights reserved (`LICENSE`). Reached only from the footer. One white sheet: the standard page header (eyebrow `Legal`, h1 `Terms of Use`, `Last updated <date>` as the intro), then short sections, each an h2 in `--text-subhead` over one paragraph in `--text-body`: ownership, what you may do, what you may not do, other people's work (trademarks, outside links, and the Inter and Yellowtail licences), no guarantees, changes, and questions (a `mailto:` link from `site.config.ts`). The text is the site's own, in plain language; none of apple.com's terms are copied. Change the date in `src/pages/terms.astro` whenever the terms change.

## 9. Cross-page conventions

### Page header pattern

Every page except Home and 404 opens with the same block: eyebrow, h1, one-line intro, on a white band. Consistency here is what makes a multi-page site feel like one product rather than five pages.

### Band alternation

| Page           | Band sequence                         |
| -------------- | ------------------------------------- |
| Home           | white → grey → white → grey           |
| Projects       | white throughout                      |
| Project detail | white throughout → grey (closing CTA) |
| Skills         | white throughout                      |
| Experience     | white throughout                      |

Since the 2026-12 restyle, the list pages are single white sheets ruled by hairlines, the way a tech-specs page is. Grey bands are kept for Home's rhythm and the detail page's closing CTA.
| Contact | white |

A page never opens on grey. The nav is translucent, and a grey band immediately beneath it muddies the blur. The table holds in both themes: "white" means the page surface (`#ffffff` light, `#000000` dark) and "grey" the section surface (`#f5f5f7` light, `#161617` dark).

### Heading hierarchy

Exactly one `h1` per page. Section headings are `h2`. Row and chapter titles are `h3`, except `/projects` rows and spec-row labels, which are `h2` because no section heading sits above them. No level is ever skipped, and heading level is never chosen for its size — size comes from a type token applied to the semantically correct element.

### SEO per page

Each page sets its own `<title>` (`Darya | Page`; Home is `Darya | Software Developer`), a unique meta description, a canonical URL, and Open Graph plus Twitter card tags. Project pages derive all of these from front matter, and use their hero (or thumbnail) as the preview image. Every other page shares `og-image.png` in `public/`: the name and role on white, in the site's type. Designed per-project preview images are a later enhancement.

- **URLs never end in a slash** (`/skills`, not `/skills/`), except the root. Every link, the canonical URLs and the sitemap use that form, and the host serves it directly and redirects the slash form to it (`wrangler.jsonc`, `html_handling: "drop-trailing-slash"`). Darya chose this on 2026-12-04, after the live site showed every click going through a redirect while the links and the canonical URLs disagreed. The 404 has no canonical: it is served at every unknown URL and is `noindex`.
- **`robots.txt` is generated** by `src/pages/robots.txt.ts` from the configured `site`, so it can never point at an old origin.
- **The favicon and touch icon are Darya's logo**, the scanline D: even lines cut to the curve of a D, in the canvas colour on an ink tile. The favicons use five lines and the touch icon seven, so the lines stay distinct at each size. `node scripts/generate-site-images.mjs` regenerates them and the preview image from the tokens and `site.config.ts`.
