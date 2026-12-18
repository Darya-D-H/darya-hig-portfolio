import { expect, test, type Page } from "@playwright/test";

// docs/07-test-plan.md §4, at 390px. Runs in every project at that width,
// whatever engine the project uses.
test.use({ viewport: { width: 390, height: 844 } });

const trigger = (page: Page) =>
  page.getByRole("button", { name: "Menu", exact: true });
const panelLinks = (page: Page) =>
  page.getByRole("navigation", { name: "Menu" }).getByRole("link");
const wordmark = (page: Page) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("link", {
    name: "Darya",
  });

async function openMenu(page: Page) {
  await page.goto("/");
  await trigger(page).click();
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "true");
}

test("the trigger starts collapsed", async ({ page }) => {
  await page.goto("/");
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#mobile-menu")).toBeHidden();
});

test("opening locks scroll without shifting the page", async ({ page }) => {
  await page.goto("/projects");
  const before = await wordmark(page).boundingBox();
  await trigger(page).click();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  expect((await wordmark(page).boundingBox())?.x).toBe(before?.x);
  // Headless browsers draw no scrollbar, so the shift a real one causes
  // cannot show up above; this guards the rule that prevents it.
  await expect(page.locator("html")).toHaveCSS("scrollbar-gutter", "stable");
});

test("opening moves focus to the first link", async ({ page }) => {
  await openMenu(page);
  await expect(page.locator("#mobile-menu")).toBeVisible();
  await expect(panelLinks(page).first()).toBeFocused();
});

test("its dimmed backdrop fills the viewport below the bar", async ({
  page,
}) => {
  await openMenu(page);
  const bar = await page.locator("header").boundingBox();
  const menu = await page.locator("#mobile-menu").boundingBox();
  // Measured against the bar, which also excludes any scrollbar lane.
  expect(menu).toEqual({
    x: bar?.x,
    y: bar?.height,
    width: bar?.width,
    height: 844 - (bar?.height ?? 0),
  });
});

test("the card sits under the menu button, lined up with it", async ({
  page,
}) => {
  await openMenu(page);
  const panel = page.locator("#mobile-menu .panel");
  // Wait out the open animation, which scales the card.
  await expect(panel).toHaveCSS("transform", "none");
  const card = await panel.boundingBox();
  const button = await trigger(page).boundingBox();
  const bar = await page.locator("header").boundingBox();
  expect(card?.width).toBe(220);
  expect(card?.y).toBe((bar?.height ?? 0) + 4);
  expect((card?.x ?? 0) + (card?.width ?? 0)).toBe(
    (button?.x ?? 0) + (button?.width ?? 0),
  );
});

test("the current page is ticked", async ({ page }) => {
  await page.goto("/projects");
  await trigger(page).click();
  const current = panelLinks(page).filter({ hasText: "Projects" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current.locator(".check")).toBeVisible();
  await expect(
    panelLinks(page).filter({ hasText: "Contact" }).locator(".check"),
  ).toBeHidden();
});

test("tapping the dimmed page closes it and returns focus", async ({
  page,
}) => {
  await openMenu(page);
  await page.mouse.click(20, 700);
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#mobile-menu")).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test("the menu button turns into a 44 × 44px X", async ({ page }) => {
  await page.goto("/");
  const top = trigger(page).locator(".menu-bar-top");
  await expect(top).toHaveCSS("transform", "none");
  await trigger(page).click();
  await expect(top).not.toHaveCSS("transform", "none");
  const box = await trigger(page).boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
});

test("Tab wraps from the last item to the first", async ({ page }) => {
  await openMenu(page);
  await panelLinks(page).last().focus();
  await page.keyboard.press("Tab");
  await expect(wordmark(page)).toBeFocused();
});

test("Shift+Tab wraps from the first item to the last", async ({ page }) => {
  await openMenu(page);
  await wordmark(page).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(panelLinks(page).last()).toBeFocused();
});

test("Escape closes and returns focus to the trigger", async ({ page }) => {
  await openMenu(page);
  await page.keyboard.press("Escape");
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#mobile-menu")).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test("tapping the X closes it and keeps focus on the button", async ({
  page,
}) => {
  await openMenu(page);
  await trigger(page).click();
  await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#mobile-menu")).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test("the background is inert while open", async ({ page }) => {
  await openMenu(page);
  for (const selector of ["main", "footer"]) {
    await expect(page.locator(selector).first()).toHaveJSProperty(
      "inert",
      true,
    );
  }
  // The bar stays live: its X is what closes the menu.
  await expect(page.locator("header")).toHaveJSProperty("inert", false);
  // Ten Tabs never leave the bar and the panel.
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press("Tab");
    const inMenu = await page.evaluate(
      () => !!document.activeElement?.closest("header, #mobile-menu"),
    );
    expect(inMenu).toBe(true);
  }
});

test("the body does not scroll while open", async ({ page }) => {
  await openMenu(page);
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

test("resizing above 735px closes it", async ({ page }) => {
  await openMenu(page);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.locator("#mobile-menu")).toBeHidden();
  // The trigger itself is display:none at this width, so query it directly.
  await expect(page.locator("[data-menu-trigger]")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
});
