import { expect, test, type Page } from "@playwright/test";

// docs/07-test-plan.md §4, hero-dots.spec.ts: the Home hero's dot signature
// is decorative, reacts to the pointer and settles back, does no work at
// rest, stands still under reduced motion, and leaves the SVG without
// JavaScript.

const canvas = (page: Page) => page.locator("[data-hero-canvas]");
const signature = (page: Page) => page.locator("svg.signature");
/**
 * A hash of the canvas pixels: cheaper than toDataURL(), whose PNG encode of
 * the 2x canvas blocks the main thread the animation needs.
 */
const pixels = (page: Page) =>
  canvas(page).evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const data = c.getContext("2d")?.getImageData(0, 0, c.width, c.height);
    const words = new Uint32Array(data?.data.buffer ?? new ArrayBuffer(0));
    let hash = 2166136261;
    for (const word of words) hash = Math.imul(hash ^ word, 16777619);
    return hash;
  });

/** Whether the device can hover; a phone cannot, and its dots stay still. */
const canHover = (page: Page) =>
  page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);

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

test("the pointer moves the dots, and they settle back", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "reduced-motion",
    "Covered below: the dots stand still under reduced motion",
  );
  await page.goto("/");
  test.skip(!(await canHover(page)), "Covered below: still on a phone");
  await expect(canvas(page)).toBeVisible();
  const atRest = await pixels(page);

  await sweep(page);
  await expect.poll(() => pixels(page)).not.toBe(atRest);

  await page.mouse.move(1, 1);
  // Wall-clock budget for a loaded CI runner; the settle time itself is the
  // unit spring test's, in frames (tests/unit/hero-dots.test.ts).
  await expect.poll(() => pixels(page), { timeout: 5000 }).toBe(atRest);
});

test("a finger does not move the dots; it is starting a scroll", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "reduced-motion",
    "Nothing moves the dots under reduced motion",
  );
  await page.goto("/");
  test.skip(!(await canHover(page)), "Covered below: still on a phone");
  await expect(canvas(page)).toBeVisible();
  const atRest = await pixels(page);
  const box = await signature(page).boundingBox();
  if (!box) throw new Error("No signature");
  /** Drags across the signature's middle as `pointerType`. */
  const drag = (pointerType: string) =>
    canvas(page).evaluate(
      (el, { box, pointerType }) => {
        for (let i = 0; i <= 10; i += 1) {
          el.dispatchEvent(
            new PointerEvent("pointermove", {
              bubbles: true,
              pointerType,
              clientX: box.x + (box.width / 2) * (i / 10),
              clientY: box.y + box.height / 2,
            }),
          );
        }
      },
      { box, pointerType },
    );

  // A mouse first: proves the hero is listening, so the touch check below
  // cannot pass just because it ran before the listeners were bound.
  // Dragged again on each poll: a drag before the hero starts up is lost.
  await expect
    .poll(async () => {
      await drag("mouse");
      return pixels(page);
    })
    .not.toBe(atRest);
  await canvas(page).evaluate((el) =>
    el.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true })),
  );
  await expect.poll(() => pixels(page), { timeout: 5000 }).toBe(atRest);

  await drag("touch");
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(atRest);
});

test("on a phone nothing moves the dots", async ({ page }) => {
  await page.goto("/");
  test.skip(await canHover(page), "Only a device that cannot hover");
  await expect(canvas(page)).toBeVisible();
  // Wait until the drawing holds still for 300ms, so an unchanged canvas
  // below means the dots ignored the pointer, not that they were not drawn.
  let atRest = 0;
  await expect
    .poll(async () => {
      atRest = await pixels(page);
      await page.waitForTimeout(300);
      return (await pixels(page)) === atRest;
    })
    .toBe(true);

  await sweep(page);
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(atRest);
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
