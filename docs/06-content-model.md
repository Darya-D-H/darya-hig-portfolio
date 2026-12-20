# Content Model

**Status:** Draft, awaiting approval

Content lives in Astro content collections — Markdown files with typed front matter, validated by Zod at build time. A typo in a field name fails the build rather than rendering an empty section, which is the entire reason for using collections over hardcoded arrays in a component.

Four collections: `projects`, `experience`, `education`, `certificates`. A fourth, `skills`, was removed with the Skills page on 2026-12-17.

---

## 1. `projects`

One file per project at `src/content/projects/<slug>.md`. The filename is the slug and therefore the URL: `src/content/projects/invoice-tracker.md` → `/projects/invoice-tracker`.

### Schema

All three collections are declared in **`src/content.config.ts`** — a file at the root of `src/`, not inside `src/content/`. Astro's Content Layer moved it there, and the old `src/content/config.ts` location is no longer picked up. The content _files_ still live under `src/content/<collection>/`, because the `glob` loader takes an explicit `base`.

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod"; // Astro 7 ships Zod 4 here

const projects = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!**/_*.md"],
    base: "./src/content/projects",
  }),
  schema: ({ image }) =>
    z.object({
      // --- identity ---
      title: z.string().max(60),
      summary: z.string().max(140), // one line, used in project rows and in meta description
      order: z.number().int().positive(), // explicit grid order, ascending
      featured: z.boolean().default(false), // exactly 3 must be true

      // --- optional Overview row ---
      year: z.string().optional(), // "2025" or "2024—2025"
      role: z.string().optional(), // "Solo developer", "Frontend"
      projectType: z.string().optional(), // eyebrow on the detail page

      // --- imagery ---
      thumbnail: image(), // 16:10, Home featured row and /projects row
      thumbnailAlt: z.string(), // required: no image without a description
      hero: image().optional(), // detail page banner; falls back to thumbnail
      heroAlt: z.string().optional(),
      phone: image().optional(), // bare portrait screenshot, ~1179 x 2556; shown in a PhoneFrame
      phoneAlt: z.string().optional(), // required when phone is set
      video: z.string().optional(), // "/videos/name.mp4" in public/: silent loop, ~6-10s, 1-2 MB

      // --- description ---
      description: z.string(), // prose; blank lines separate paragraphs

      // --- tech stack, grouped ---
      stack: z.object({
        language: z.array(z.string()).default([]),
        framework: z.array(z.string()).default([]),
        data: z.array(z.string()).default([]),
        tooling: z.array(z.string()).default([]),
      }),
      tags: z.array(z.string()).max(3), // the <=3 shown as the stack line on /projects

      // --- gallery ---
      gallery: z
        .array(z.object({ src: image(), alt: z.string() }))
        .min(2)
        .max(6)
        .optional(),

      // --- external links (rendered only when present) ---
      links: z
        .object({
          live: z.url().optional(),
          source: z.url().optional(),
          appStore: z.url().optional(), // "View on the App Store"
          googlePlay: z.url().optional(), // "Get it on Google Play"
        })
        .default({}),

      draft: z.boolean().default(false), // excluded from production builds
    }),
});
```

### Schema decisions worth noting

**`image()` rather than `z.string()` for image paths.** The `image()` helper resolves the path at build time and hands the component an object carrying intrinsic width and height. That means every `<Image>` renders with explicit dimensions, which eliminates layout shift by construction rather than by remembering to type width and height by hand. A missing or misspelled file is a build error, not a broken image in production. One caveat: Astro resolves the path only when a page renders the image, so a draft, or any project before the pages exist, would slip through. `tests/unit/content-images.test.ts` closes that gap by checking every image path in the front matter, so `verify` names the file and the path.

**`thumbnailAlt` is required, `heroAlt` is not.** The thumbnail is a project row's only image and always needs a description. The hero image on the detail page is frequently the same screenshot shown larger, in which case repeating the alt text is noise for a screen reader — so `heroAlt` is optional and falls back to `thumbnailAlt`, and if the hero is genuinely decorative it can be set to `""`.

**`description` is a front matter field, not the Markdown body.** This forces it to exist: a project file cannot be committed without one. It replaced the earlier challenge, solution and outcome fields (2026-12-05): one description reads as a person talking about their work, where three fixed headings read as a template. The Markdown body is left free for any additional prose a particular project needs, rendered after the description as Notes.

**`gallery` has `.min(2)`.** A one-image "gallery" with a lightbox is worse than a single inline image. If there is only one screenshot, it belongs as the hero.

**`stack` is grouped rather than a flat array.** A flat list of twelve technologies reads as a word cloud. Grouped by language / framework / data / tooling, a reader can scan for the one thing they care about.

**`order` rather than sorting by date.** Explained in [docs/01-information-architecture.md](01-information-architecture.md) §3: the newest project is rarely the best one, and a portfolio should lead with its strongest work.

**`order` values must be unique.** `order` drives the Projects grid, the featured row and the prev/next pair, so a tie would make neighbours ambiguous. `src/lib/projects.ts` throws at build time if two non-draft projects share an `order`, naming both files — the same approach as the featured invariant below.

### The `featured` invariant

Home shows exactly three featured projects. Rather than silently slicing the array, the Home page asserts:

```ts
const featured = (
  await getCollection("projects", ({ data }) => data.featured && !data.draft)
).sort((a, b) => a.data.order - b.data.order);

if (featured.length !== 3) {
  throw new Error(
    `Home expects exactly 3 featured projects, found ${featured.length}. ` +
      `Set featured: true on exactly three files in src/content/projects/.`,
  );
}
```

A loud build failure beats a Home page that quietly shows two featured projects, or four.

### Example file

```markdown
---
title: "Invoice Tracker"
summary: "A small Laravel app for issuing and chasing invoices, built for a two-person studio."
order: 1
featured: true
year: "2025"
role: "Solo developer"
projectType: "Web application"
thumbnail: "../../assets/projects/invoice-tracker/card.png"
thumbnailAlt: "Invoice list screen showing five invoices with status badges"
hero: "../../assets/projects/invoice-tracker/hero.png"
tags: ["PHP", "Laravel", "MySQL"]
stack:
  language: ["PHP 8.3", "JavaScript"]
  framework: ["Laravel 11", "Blade", "Tailwind CSS"]
  data: ["MySQL", "Eloquent"]
  tooling: ["Vite", "Pest", "GitHub Actions"]
description: >
  TODO: The studio tracked invoices in a shared spreadsheet. Nobody could tell
  which invoices were overdue without reading every row. A single-purpose app
  with one list view, a status derived from the due date rather than typed by
  hand, and a weekly digest email.
gallery:
  - {
      src: "../../assets/projects/invoice-tracker/list.png",
      alt: "Invoice list with status filters applied",
    }
  - {
      src: "../../assets/projects/invoice-tracker/detail.png",
      alt: "Single invoice detail view with payment history",
    }
links:
  live: "https://example.com"
  source: "https://github.com/example/invoice-tracker"
---

TODO: Optional extra prose for this project. It renders after the
description, as Notes.
```

---

## 2. `experience`

One file per role at `src/content/experience/<slug>.md`.

```ts
/** "2024-03": the precision a role date really has. */
const yearMonth = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM, for example 2024-03");

const experience = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!**/_*.md"],
    base: "./src/content/experience",
  }),
  schema: z.object({
    role: z.string(),
    company: z.string(),
    companyUrl: z.url().optional(),
    startDate: yearMonth, // "2024-03", for <time datetime>
    endDate: yearMonth.optional(), // absent means current
    location: z.string().optional(),
    summary: z.string(), // one line on the result
  }),
});
```

**Dates are `YYYY-MM` strings, not `Date` objects.** A role that started in March 2024 did not start on 1 March at midnight; a `Date` invents a precision that does not exist and introduces timezone bugs where a role can appear to start a month early. The string is used directly in `<time datetime="2024-03">` and formatted for display separately.

**`endDate` absent means current**, which is cleaner than a `current: boolean` that can contradict an end date.

**Sorted by date, not by an `order` field** (2026-12-20). Each Résumé list is newest first: current entries on top, then by end date, then by start date; certificates by issue date (`byDate` in `src/lib/resume.ts`). Adding an entry never means renumbering the others.

**`summary` is one line.** It replaced `bullets` on 2026-12-19: the Résumé page shows one result per role, opened on hover or tap, because Darya found more text too crowded. Anything longer belongs on a CV.

### Example

```markdown
---
role: "TODO: Software Developer"
company: "TODO: Company Name"
startDate: "2024-03"
location: "TODO: Remote"
summary: "TODO: One line on what you achieved. Start with a verb and include a number where you honestly can."
---
```

---

## 2a. `education`

One file per qualification at `src/content/education/<slug>.md`, shown on the Résumé page below the roles (added 2026-11-24).

```ts
const education = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!**/_*.md"],
    base: "./src/content/education",
  }),
  schema: z.object({
    qualification: z.string(), // "BSc Computer Science"
    institution: z.string(),
    institutionUrl: z.url().optional(),
    startDate: yearMonth,
    endDate: yearMonth.optional(), // absent means in progress
    location: z.string().optional(),
    summary: z.string().optional(),
  }),
});
```

Dates follow the `experience` rules: `YYYY-MM` strings, and an absent `endDate` means in progress. `summary` is optional, because education on a portfolio is a line, not a transcript.

Two placeholder entries, so both shapes are tested: `degree.md` with every field, and `course.md` with no location and no summary.

---

## 2b. `certificates`

One file per certificate at `src/content/certificates/<slug>.md`, shown on the Résumé page below education (added 2026-12-19).

```ts
const certificates = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!**/_*.md"],
    base: "./src/content/certificates",
  }),
  schema: z.object({
    name: z.string(),
    issuer: z.string(),
    issued: yearMonth,
    credentialId: z.string().optional(),
    credentialUrl: z.url().optional(), // the issuer's verification page
  }),
});
```

The row shows the issue year; the panel shows "Issued May 2024", the credential ID, and a "Show credential" link to `credentialUrl`. Two placeholders: `cloud.md` with every field and `scrum.md` with fewer.

---

## 3. `skills` — removed

The `skills` collection, its files in `src/content/skills/` and `usedIn()` were removed with the Skills page and Home's skills band on 2026-12-17. The section number is kept so references stay valid.

---

## 4. Placeholder content plan

Six projects, varied deliberately so the templates are tested against realistic edge cases rather than six identical ideal records.

| #   | Slug                | Featured | Shape being tested                                                                                                               |
| --- | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `invoice-tracker`   | yes      | The complete record: every optional field populated, 4 gallery images, both links                                                |
| 2   | `component-library` | yes      | A second full record: 3 gallery images and both links                                                                            |
| 3   | `api-gateway`       | yes      | **No gallery, no live link.** Source link only. Tests that the gallery and link sections vanish cleanly rather than leaving gaps |
| 4   | `booking-widget`    | no       | **Long title and long summary**, at the 60- and 140-character limits, to test row wrapping and heading wrap                      |
| 5   | `cli-toolkit`       | no       | **Minimum viable record**: no `year`, no `role`, 2 gallery images. Tests that the Overview row omits itself                      |
| 6   | `portfolio-site`    | no       | This site, self-referentially. Tests a project whose live link points to the host site itself                                    |

Projects 3 and 5 are the important ones. A set of six fully-populated records will not reveal that an absent optional section leaves 100px of empty band behind it.

### Placeholder copy rules

- Every placeholder string begins with `TODO:` so it is greppable. `npm run check:todo` fails the build when `--prod` is set, which prevents placeholder text shipping by accident.
- Placeholder prose is realistic in **length and shape** — a real two-sentence description, not `Lorem ipsum dolor sit amet`. A layout judged against lorem ipsum looks fine and then breaks on real sentences with real word lengths.
- Alt text placeholders are written as real alt text, because writing good alt text is a skill and leaving `TODO: alt` teaches nothing about whether the pattern works.
- Placeholder images: generated PNGs at the correct aspect ratios and realistic file sizes (roughly 200–400 KB before optimisation), so the performance budget is tested against something representative. A 2 KB placeholder makes the Lighthouse score meaningless. `node scripts/generate-placeholders.mjs` writes them deterministically: a gradient in each project's colour with blocky noise, sized to about 300 KB, labelled with the project and view. Cards and gallery shots are 16:10 (1280 × 800 and 1600 × 1000); heroes are 1960 × 1102, the 980px column at 2x.

---

## 5. Content conventions

| Rule                                                            | Reason                                                                                                               |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Slugs are lowercase kebab-case, and never change once published | A changed slug is a broken URL                                                                                       |
| `summary` is one sentence, under 140 characters                 | It is reused as the page's meta description, where longer text is truncated by search engines                        |
| `title` under 60 characters                                     | Longer titles wrap to three lines in a project row at mobile width                                                   |
| Images live in `src/assets/projects/<slug>/`, not in `public/`  | Only `src/assets` goes through `astro:assets` optimisation; anything in `public/` is served unprocessed at full size |
| Alt text describes the content, not the medium                  | "Invoice list showing five overdue invoices", not "screenshot of the app"                                            |
| `draft: true` excludes a project from production                | Lets a half-written project be committed without publishing it                                                       |

### Where SEO fields come from

| Meta                          | Source                                                          |
| ----------------------------- | --------------------------------------------------------------- |
| `<title>`                     | `Darya \| ` + `title`                                           |
| `meta description`            | `summary`                                                       |
| `og:title` / `og:description` | Same                                                            |
| `og:image`                    | `hero` if present, else `thumbnail`, else the shared site image |
| canonical                     | Built from the site URL and the slug                            |

All derived, none hand-written per page, so they cannot drift out of sync with the content.
