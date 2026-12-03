import { expect, test } from "@playwright/test";

// docs/07-test-plan.md §6: each page type, full page, at the four widths
// that matter (1068 is the breakpoint named in the brief). Baselines are
// generated on Linux in CI (.github/workflows/visual-baselines.yml) and
// committed, so this compares only on Linux, in one engine, in each theme.
const WIDTHS = [1440, 1068, 734, 375] as const;
const PAGES = [
  { name: "home", path: "/" },
  { name: "projects", path: "/projects" },
  { name: "project", path: "/projects/invoice-tracker" },
  { name: "skills", path: "/skills" },
  { name: "experience", path: "/experience" },
  { name: "contact", path: "/contact" },
  { name: "not-found", path: "/no-such-page" },
] as const;

// Reduced motion: every reveal is at its final state from the start, so a
// screenshot never catches a mid-transition frame.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("visual", { tag: "@visual" }, () => {
  test.beforeEach(() => {
    test.skip(
      !["desktop-chromium", "dark"].includes(test.info().project.name),
      "baselines exist for one engine, light and dark",
    );
  });
  test.skip(
    process.platform !== "linux",
    "baselines are Linux renders; run in CI, or regenerate them there",
  );

  for (const { name, path } of PAGES) {
    for (const width of WIDTHS) {
      test(`${name} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
          fullPage: true,
          animations: "disabled",
          // The placeholder images are deterministic but heavy; masking them
          // keeps the baselines small while their boxes still show layout.
          // The hero canvas is shot on its own below.
          mask: [page.locator("main img, [data-hero-canvas]")],
          maxDiffPixelRatio: 0.01,
        });
      });
    }
  }

  // The dots at rest, unmasked: reduced motion holds them still.
  test("the hero at 1440px", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator("[data-hero-canvas]")).toBeVisible();
    await expect(
      page.locator("section", { has: page.locator("#hero-title") }),
    ).toHaveScreenshot("home-hero-1440.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    });
  });
});
