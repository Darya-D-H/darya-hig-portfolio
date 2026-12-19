// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // The live origin (ADR-0005): the sitemap, canonical URLs and robots.txt
  // read it. The site serves from the domain's root, so `base` stays unset,
  // and it is plain static files, so there is no adapter.
  site: "https://darya-dler.com",
  // URLs never end in a slash (except the root): the sitemap lists that
  // form, matching every link and the host (wrangler.jsonc).
  trailingSlash: "never",
  output: "static",
  // The page was /experience until it became the Résumé (2026-12-19); old
  // links and bookmarks land on the new address.
  redirects: { "/experience": "/resume" },
  integrations: [
    // The 404 is noindex and served at any unknown URL: never listed.
    sitemap({
      filter: (page) => !page.replace(/\/$/, "").endsWith("/404"),
    }),
  ],
  // Inter is the non-Apple fallback (ADR-0003). The local provider reads the
  // latin variable file straight from the pinned @fontsource-variable/inter
  // package, so builds never fetch fonts over the network. <Font /> is used
  // without `preload`: Apple visitors must never download it.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Inter",
      cssVariable: "--font-inter",
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
            ],
            weight: "100 900",
            style: "normal",
          },
        ],
      },
      fallbacks: ["sans-serif"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Astro's default CSS target is esnext, which leaves the minifier with
      // no browsers to support, so it strips vendor prefixes. The nav needs
      // -webkit-backdrop-filter for Safari (docs/02-design-tokens.md §7).
      // This is Tailwind v4's own floor (spec §3, browser support).
      cssTarget: [
        "chrome111",
        "edge111",
        "firefox128",
        "safari16.4",
        "ios16.4",
      ],
    },
  },
});
