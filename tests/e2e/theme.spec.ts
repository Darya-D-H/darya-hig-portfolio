import { expect, test, type Page } from "@playwright/test";
import { follow } from "./helpers";

// docs/07-test-plan.md §4, theme.spec.ts: the theme is set before first
// paint, follows the system until a choice is stored, and survives a
// client-side navigation. The toggle's own cases arrive with it (R.1b).

const BLACK = "rgb(0, 0, 0)";
const WHITE = "rgb(255, 255, 255)";

type FirstFrame = { theme?: string; background: string };

/**
 * Records data-theme and the page background in the first animation frame,
 * which runs before the first paint: whatever this sees is what a visitor
 * would see flash.
 */
async function recordFirstFrame(page: Page): Promise<void> {
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      (window as Window & { firstFrame?: FirstFrame }).firstFrame = {
        theme: document.documentElement.dataset.theme,
        background: getComputedStyle(document.documentElement).backgroundColor,
      };
    });
  });
}

const firstFrame = (page: Page) =>
  page
    .waitForFunction(
      () => (window as Window & { firstFrame?: FirstFrame }).firstFrame,
    )
    .then((handle) => handle.jsonValue() as Promise<FirstFrame>);

for (const [scheme, theme, background] of [
  ["dark", "dark", BLACK],
  ["light", "light", WHITE],
] as const) {
  test(`a ${scheme} system gets the ${theme} theme from the first frame`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await recordFirstFrame(page);
    await page.goto("/");
    expect(await firstFrame(page)).toEqual({ theme, background });
  });
}

test("a stored choice beats the system from the first frame", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await recordFirstFrame(page);
  await page.goto("/");
  expect(await firstFrame(page)).toEqual({ theme: "dark", background: BLACK });
});

test("a stored value that is not a theme falls back to the system", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("theme", "sepia"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("the theme survives a client-side navigation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");

  await follow(
    page,
    page.getByRole("main").getByRole("link", { name: "See all projects" }),
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projects");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(html).toHaveClass(/\bjs\b/);
  await expect(html).not.toHaveClass(/\bno-js\b/);
  await expect(html).toHaveCSS("background-color", BLACK);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const [scheme, background] of [
    ["dark", BLACK],
    ["light", WHITE],
  ] as const) {
    test(`a ${scheme} system still gets its colours`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/");
      const html = page.locator("html");
      await expect(html).not.toHaveAttribute("data-theme");
      await expect(html).toHaveCSS("background-color", background);
    });
  }
});
