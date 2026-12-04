# ADR-0005: Defer the hosting decision, keep the build host-agnostic

**Status:** Accepted, and resolved on 2026-12-04 (see [Resolution](#resolution-2026-12-04))
**Date:** 2026-11-20
**Deciders:** Darya

---

## Resolution (2026-12-04)

The deferral has ended. Phase 7 tasks 7.1 and 7.2 are decided:

- **Host: Cloudflare.** Cloudflare now points new static sites to Workers static assets rather than Pages, so that is the default for task 7.5. Pages is still acceptable if 7.5 finds a reason to prefer it.
- **Domain: `darya-dler.com`**, bought through Cloudflare Registrar. Registrar, DNS and host are one account, so there are no nameservers to delegate and no DS record to copy by hand.
- **`base` stays unset.** The site serves from the root of its own domain, so the trap described below does not apply. Task 7.3 only confirms this against the live URL.
- **`site` is `https://darya-dler.com`** (task 7.4), replacing the placeholder.
- **Deploy (task 7.5): Workers static assets, with Wrangler.** `wrangler.jsonc` serves `dist/` with no Worker script, on `darya-dler.com` as a custom domain. An unknown path gets `404.html` with a real `404` status (`not_found_handling: "404-page"`), and `/skills/` redirects to `/skills`, the form every link, canonical URL and sitemap entry uses. The production `*.workers.dev` address is off, so the live site exists only on the domain. The `deploy` job in `ci.yml` builds and runs `wrangler deploy` on every push to `main`, after `verify`, `e2e` and `lighthouse` pass. Wrangler is pinned in that job rather than added to `package.json`, since nothing else uses it. It needs two repository secrets: `CLOUDFLARE_API_TOKEN`, from the "Edit Cloudflare Workers" template scoped to this account and zone, and `CLOUDFLARE_ACCOUNT_ID`. Cloudflare's newer `cf` CLI was considered and not used: it was a release candidate, needed a new dependency, and its docs did not say whether a static site's 404 page gets a real `404` status.
- **Scripts Cloudflare adds at the edge, kept by Darya's choice (2026-12-04).** The live pages carry three things the build does not: the Web Analytics beacon (a third-party script from `static.cloudflareinsights.com` that reports visits and page timings to `/cdn-cgi/rum`, without cookies), Speed Brain (speculation rules from `/cdn-cgi/speculation` that prefetch likely next pages), and bot-detection JavaScript under `/cdn-cgi/challenge-platform/` (not on every load). They are an accepted exception to the five-module client JS rule (ADR-0006). The 15 KB JS budget is measured by the `lighthouse` CI job against the local build, so it does not count them. Each is switched off in the Cloudflare dashboard, not in this repository.
- **Checked live on 2026-12-04 (tasks 7.3, 7.6, 7.7).** A valid Let's Encrypt certificate, and `http://` redirects to `https://`. Every asset and internal link on every page answers from the root with no `base`, and nothing loads over `http://`. An unknown path returns the 404 page with a `404` status and `noindex`. The full Playwright suite (`E2E_BASE_URL=https://darya-dler.com`, every project but Firefox) passed except one test, which failed because every link redirected to a trailing-slash URL; that led to the no-trailing-slash decision in docs/01 §8. `www.darya-dler.com` redirects to the root (set up 2026-12-04, in the dashboard, not in this repository): a proxied `AAAA www 100::` record that only exists so Cloudflare receives the request, and a redirect rule, `http*://www.darya-dler.com/*` to `https://darya-dler.com/${2}` with a `301` and the query string kept. The zone certificate covers `*.darya-dler.com`.
- **PR previews: Workers Previews on `workers.dev`.** The `preview` job in `ci.yml` builds each pull request from this repository and runs `wrangler preview --name pr-<number>`, which creates or updates a Preview at `pr-<number>-darya-hig-portfolio.<subdomain>.workers.dev` and never touches production. The URL is the `preview` environment's link on the PR and in the job summary. `wrangler.jsonc` turns on `preview_urls` and adds the `previews` block Wrangler requires, empty because a static site needs no separate settings; `assets`, with its 404 page and trailing-slash handling, applies to Previews too. Cloudflare applies `preview_urls` only on a production `wrangler deploy`, so the first Preview had no URL; on 2026-12-04 the Worker's Preview URL switch was turned on in the dashboard (Workers & Pages → `darya-hig-portfolio` → Domains), matching the config, and the production `workers.dev` switch was left off. Preview URLs are public. Cloudflare serves them with `X-Robots-Tag: noindex`, which the job checks, so they are not indexed. Closed PRs are not cleaned up: Cloudflare deletes the least recently updated Preview past its limit of 100. A custom-domain Preview (`pr-1.previews.darya-dler.com`) was not used, because it needs a wildcard DNS record and its own `_headers` rule for `noindex`.
- **Domain hygiene, already done:** 2FA on the account, auto-renew on, DNSSEC enabled (the DS record was still pending at `.com` on 2026-12-04), and two TXT records that stop anyone sending mail as the domain: `v=spf1 -all` at the root and `v=DMARC1; p=reject;` at `_dmarc`. Replace both if the domain ever sends email.

**Why Cloudflare.** Static requests, bandwidth and deploys are free, and every PR gets a preview URL, which this ADR named as the main thing deferring gave up. Netlify was the close alternative, but its credit-based Free plan charges each production deploy (15 of 300 monthly credits), which works against short branches merging to `main` several times a week. GitHub Pages still has no PR previews. Hetzner DNS was considered and skipped, because Hetzner hosts nothing for this site.

**What this lifts.** The "no platform-specific configuration" rule below was for the deferral period. The Phase 7 deploy commit may add the Cloudflare configuration it needs (`wrangler.jsonc`, `_headers`) and the CI deploy step, which runs only after every CI check passes. Everything else in the Decision still holds: no adapter, static output, root-relative links.

---

## Context

Darya chose "decide later" for hosting. The site must still be buildable, testable and reviewable in the meantime, and the eventual choice must not require reworking anything.

The realistic candidates are GitHub Pages, Netlify and Cloudflare Pages. All three serve static files from a free tier, all three deploy from a GitHub repository, and all three support a custom domain with automatic TLS. For a site with no server-side anything, the functional difference between them is close to nil.

The risk of deciding later is only a problem if the build acquires a dependency on a particular host — an adapter, a `_redirects` file, a platform-specific function, a base-path assumption. Avoiding that is cheap if it is deliberate from the start and expensive to unpick afterwards.

## Decision

Build to a plain static `dist/` directory with no adapter and no platform-specific configuration. Write the CI workflow so it runs `npm run verify` on every push and pull request, but **do not** add a deploy step. Choose a host before Phase 7 and add the deploy step then, as a single commit.

Specifically:

- No `@astrojs/*` adapter. `output: "static"` (the default) with no `adapter` key.
- No `_redirects`, `_headers`, `netlify.toml`, `wrangler.toml`, or `vercel.json`.
- `site` is set in `astro.config.mjs` because the sitemap and canonical URLs need an absolute origin. Until a host is chosen it points at a placeholder constant in one place, so changing it later is a one-line edit.
- **`base` is left unset.** This is the one real trap, discussed below.
- Internal links are written as root-relative (`/projects`), never host-relative or absolute.

## The `base` path trap

This is the only decision that genuinely cannot be deferred for free, and it is worth being explicit about.

GitHub Pages serves a project repository at `https://<user>.github.io/<repo>/`, i.e. under a subpath. Netlify and Cloudflare Pages serve at the root of a subdomain. An Astro site deployed to a subpath needs `base: "/darya-hig-portfolio"` set, and every internal link and asset reference must respect it.

A site built with `base` unset and then deployed to GitHub Pages without a custom domain breaks: every link points one level too high, and every image 404s. A site built with `base` set and deployed to a root domain breaks the same way in reverse.

Three mitigations, all applied:

1. **Internal links never hardcode a path prefix.** They use root-relative hrefs, and Astro's `import.meta.env.BASE_URL` is used wherever a prefix must be composed. Setting `base` later then works without touching the links.
2. **Asset URLs come from `astro:assets` and from imports**, not from hand-written strings, so they are rewritten by the build.
3. **A note in the Phase 7 checklist**: if the host is GitHub Pages _without_ a custom domain, `base` must be set and the whole site re-verified, because this is a class of bug that does not appear in local `npm run dev`.

The cleanest way to avoid the trap entirely is a custom domain on any of the three hosts, or a `<user>.github.io` user-site repository, both of which serve from the root. That is a recommendation, not a decision.

## Options considered

### Option A — Defer, stay host-agnostic (chosen)

**Pros:** no rework whatever is chosen; nothing committed before it needs to be; CI still enforces quality on every push; the decision is made with the finished site in hand rather than guessed at the start.

**Cons:** nothing is deployed, so there is no shareable preview URL during the build, and no PR preview deploys. The `base` trap stays open until resolved. It is also easy for "decide later" to become "never decided", so Phase 7 names it as a gate rather than a nice-to-have.

### Option B — Pick GitHub Pages now

**Pros:** lives beside the repo; free; no third-party account; the repo is already going to be on GitHub.

**Cons:** forces the `base`-path question immediately, or forces buying a domain. No PR preview deploys, which are genuinely useful for reviewing visual changes. Slower cache invalidation than the other two.

### Option C — Pick Netlify or Cloudflare Pages now

**Pros:** root-path serving avoids the `base` trap; PR preview deploys per branch, which is the single most useful CI feature for a visual project; fast global CDN.

**Cons:** a third-party account and build minutes on someone else's free tier; marginally more configuration; a platform that may change its free tier.

## Trade-off analysis

The honest position is that this decision does not matter much, which is exactly why deferring it is reasonable — there is no large downside being risked.

The one thing being given up is PR preview deploys. On a project whose output is visual, being able to open a branch's rendered site is worth real money, and it is the strongest argument for choosing Netlify or Cloudflare Pages early. Against that, local `npm run preview` plus the Playwright screenshot suite covers most of the same ground for a solo developer.

So: defer, but treat the choice as a Phase 7 gate with a recommendation attached. If a shareable preview URL becomes wanted mid-build, revisit immediately — nothing in the build will resist it.

## Consequences

**Easier**

- No rework when the host is chosen; the deploy step is additive.
- Nothing depends on a platform that might change.
- `dist/` can be served by anything, including a local static server for testing.

**Harder**

- No preview URL to share while building.
- No PR preview deploys, so visual review happens locally.
- The `base` question remains open and must be answered deliberately, not discovered.
- `site` holds a placeholder, so the sitemap and canonical URLs are wrong until it is set. Phase 7 must verify both.

**To revisit**

- Before Phase 7: choose the host, set `site`, decide `base`, add the deploy step.
- If a preview URL is wanted sooner, choose Netlify or Cloudflare Pages then rather than waiting.

## Action items

1. [ ] `astro.config.mjs`: `output: "static"`, no adapter, `site` set to a clearly-marked placeholder constant
2. [ ] CI workflow runs `npm run verify` on push and PR, with no deploy step
3. [ ] All internal links root-relative; no hardcoded origin anywhere
4. [ ] Add to the Phase 7 checklist: choose host → set `site` → decide `base` → re-run the full verification against the deployed URL
5. [ ] Recommend a custom domain or a user-site repo to sidestep `base` entirely
