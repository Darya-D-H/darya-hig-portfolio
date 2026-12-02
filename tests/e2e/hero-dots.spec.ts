import { expect, test, type Page } from "@playwright/test";

// docs/07-test-plan.md §4, hero-dots.spec.ts: the Home hero's dot signature
// is decorative, reacts to the pointer and settles back, does no work at
// rest, stands still under reduced motion, and leaves the SVG without
// JavaScript.

const canvas = (page: Page) => page.locator("[data-hero-canvas]");
const signature = (page: Page) => page.locator("svg.signature");
const pixels = (page: Page) =>
  canvas(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Sweeps the pointer across the signature, left to right. */
async function sweep(page: Page): Promise<void> {
  const box = await signature(page).boundingBox();
  if (!box) throw new Error("No signature");
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x, y);
  await page.mouse.move(box.x + box.width / 2, y, { steps: 10 });
}

/** Moves the pointer off the hero, to the bottom of the page. */
async function leave(page: Page): Promise<void> {
  const size = page.viewportSize();
  await page.mouse.move(1, (size?.height ?? 800) - 1);
  await page.evaluate(() => window.scrollTo(0, 0));
}

test("the h1 is named by the signature and role line; the canvas is hidden from it", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Darya, Software Developer",
  );
  await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
  await expect(canvas(page)).toBeVisible();
  await expect(signature(page)).toHaveCSS("opacity", "0");
});

test("the pointer moves the dots, and they settle back within 1.5s", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "reduced-motion",
    "Covered below: the dots stand still under reduced motion",
  );
  await page.goto("/");
  await expect(canvas(page)).toBeVisible();
  const atRest = await pixels(page);

  await sweep(page);
  await expect.poll(() => pixels(page)).not.toBe(atRest);

  await page.mouse.move(1, 1);
  await expect.poll(() => pixels(page), { timeout: 1500 }).toBe(atRest);
});

test("nothing runs while the hero is at rest", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as Window & { frames_?: number };
    w.frames_ = 0;
    const original = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      original((time) => {
        w.frames_ = (w.frames_ ?? 0) + 1;
        callback(time);
      });
  });
  await page.goto("/");
  await leave(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    (window as Window & { frames_?: number }).frames_ = 0;
  });
  await page.waitForTimeout(2000);
  expect(
    await page.evaluate(
      () => (window as Window & { frames_?: number }).frames_,
    ),
  ).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the dots are drawn and do not respond to the pointer", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(canvas(page)).toBeVisible();
    const atRest = await pixels(page);
    await sweep(page);
    await page.waitForTimeout(300);
    expect(await pixels(page)).toBe(atRest);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the SVG signature shows and the canvas does not", async ({ page }) => {
    await page.goto("/");
    await expect(signature(page)).toBeVisible();
    await expect(signature(page)).toHaveCSS("opacity", "1");
    await expect(canvas(page)).toBeHidden();
  });
});
