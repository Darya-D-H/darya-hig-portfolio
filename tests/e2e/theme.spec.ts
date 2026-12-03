import { expect, test, type Page } from "@playwright/test";
import { follow } from "./helpers";

// docs/07-test-plan.md §4, theme.spec.ts: the theme is set before first
// paint, follows the system until the toggle stores a choice, and survives
// a reload and a client-side navigation.

const BLACK = "rgb(0, 0, 0)";
const WHITE = "rgb(255, 255, 255)";
// The theme-color metas take the --color-surface token, which the CSS
// minifier may shorten.
const BLACK_HEX = /^#000(000)?$/;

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

const toggle = (page: Page) => page.getByRole("button", { name: "Dark theme" });

test("the toggle switches the theme and remembers it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");

  await toggle(page).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(html).toHaveCSS("background-color", BLACK);
  // The browser chrome follows the choice, not the light system.
  await expect(
    page.locator('meta[name="theme-color"]').first(),
  ).toHaveAttribute("content", BLACK_HEX);

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");

  await follow(
    page,
    page.getByRole("main").getByRole("link", { name: "See all projects" }),
  );
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator('meta[name="theme-color"]').first(),
  ).toHaveAttribute("content", BLACK_HEX);

  await toggle(page).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("the toggle works from the keyboard", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await toggle(page).focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("the new theme grows as a circle out of the toggle", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const animated = await page.evaluate(
    () =>
      "startViewTransition" in document &&
      matchMedia("(prefers-reduced-motion: no-preference)").matches,
  );
  test.skip(!animated, "Instant here; the instant switch is tested below");

  await toggle(page).click();
  const reveal = await page
    .waitForFunction(() => {
      const animation = document
        .getAnimations()
        .find(
          (a) =>
            (a.effect as KeyframeEffect | null)?.pseudoElement ===
            "::view-transition-new(root)",
        );
      return (
        animation && {
          name: (animation as CSSAnimation).animationName,
          duration: animation.effect?.getComputedTiming().duration,
          revealing:
            document.documentElement.classList.contains("theme-reveal"),
        }
      );
    })
    .then((handle) => handle.jsonValue());
  // --duration-theme
  expect(reveal).toEqual({
    name: "theme-reveal",
    duration: 800,
    revealing: true,
  });

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/theme-reveal/);
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(html).toHaveCSS("background-color", BLACK);
});

test("the incoming icon spins in with the reveal, and only then", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const animated = await page.evaluate(
    () =>
      "startViewTransition" in document &&
      matchMedia("(prefers-reduced-motion: no-preference)").matches,
  );
  test.skip(!animated, "No reveal here, so no spin");

  const spins = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => (a as CSSAnimation).animationName === "glyph-spin")
        .map((a) => ({
          icon: (a.effect as KeyframeEffect).target?.querySelector("circle")
            ? "sun"
            : "moon",
          duration: a.effect?.getComputedTiming().duration,
        })),
    );
  // A plain page load spins nothing.
  expect(await spins()).toEqual([]);

  // Nor does the outgoing icon: it must sit still for the "before" snapshot.
  const atClick = await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click();
    return document
      .getAnimations()
      .map((a) => (a as CSSAnimation).animationName);
  });
  expect(atClick).not.toContain("glyph-spin");
  const spin = await page
    .waitForFunction(() =>
      document
        .getAnimations()
        .some((a) => (a as CSSAnimation).animationName === "glyph-spin"),
    )
    .then(spins);
  // The sun comes in when dark goes on; --duration-theme, with the circle.
  expect(spin).toEqual([{ icon: "sun", duration: 800 }]);
});

test("a double click mid-reveal leaves the theme consistent", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await toggle(page).dblclick();
  const html = page.locator("html");
  // Not just "no .theme-reveal": that class goes on inside the transition's
  // update, so it is also absent before the switch has happened. Wait until
  // the page, the toggle and storage all agree, with the reveal over.
  await expect(async () => {
    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      stored: localStorage.getItem("theme"),
      pressed: document
        .querySelector("[data-theme-toggle]")
        ?.getAttribute("aria-pressed"),
      revealing: document.documentElement.classList.contains("theme-reveal"),
    }));
    expect(state).toEqual({
      theme: state.stored,
      stored: state.theme,
      pressed: String(state.theme === "dark"),
      revealing: false,
    });
  }).toPass();
  const theme = await html.getAttribute("data-theme");
  await expect(html).toHaveCSS(
    "background-color",
    theme === "dark" ? BLACK : WHITE,
  );
});

/** Clicks the toggle and reads the theme before the click handler's tasks settle. */
const switchNow = (page: Page) =>
  page.evaluate(() => {
    document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click();
    return {
      theme: document.documentElement.dataset.theme,
      revealing: document.documentElement.classList.contains("theme-reveal"),
    };
  });

test("under reduced motion the switch is instant", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  expect(await switchNow(page)).toEqual({ theme: "dark", revealing: false });
});

test("without view transitions the switch is instant", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() =>
    Reflect.deleteProperty(Document.prototype, "startViewTransition"),
  );
  await page.goto("/");
  expect(await switchNow(page)).toEqual({ theme: "dark", revealing: false });
});

test("the toggle still switches when storage is blocked", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("blocked", "SecurityError");
    };
  });
  await page.goto("/");
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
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

  test("the toggle, which cannot work, is not shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-theme-toggle]")).toBeHidden();
  });
});
