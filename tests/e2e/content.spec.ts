import { expect, test } from "@playwright/test";
import { follow } from "./helpers";

// docs/07-test-plan.md §4. The Home "exactly three featured" row lands with
// the Home page in the next part.
const LIST_ORDER = [
  "invoice-tracker",
  "component-library",
  "api-gateway",
  "booking-widget",
  "cli-toolkit",
  "portfolio-site",
];

test("every project has a detail page reachable from the list", async ({
  page,
}) => {
  await page.goto("/projects");
  const hrefs = await page
    .getByRole("main")
    .locator("[data-row-link]")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(LIST_ORDER.map((slug) => `/projects/${slug}`));

  for (const href of hrefs) {
    const response = await page.goto(href ?? "");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the work strip scrolls sideways only, even before slides reveal", async ({
  page,
}) => {
  for (const path of ["/", "/projects"]) {
    await page.goto(path);
    const track = page.locator("[data-scroller-track]");
    const overflow = await track.evaluate(
      (el) => el.scrollHeight - el.clientHeight,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("/projects shows every project in the work strip, titles as h2s", async ({
  page,
}) => {
  await page.goto("/projects");
  const strip = page.getByRole("region", { name: "Projects" });
  await expect(strip.getByRole("listitem")).toHaveCount(LIST_ORDER.length);
  await expect(strip.getByRole("heading", { level: 2 })).toHaveCount(
    LIST_ORDER.length,
  );
  if ((page.viewportSize()?.width ?? 0) >= 735) {
    await expect(
      strip.getByRole("button", { name: "Previous project" }),
    ).toBeDisabled();
    await expect(
      strip.getByRole("button", { name: "Next project" }),
    ).toBeEnabled();
  }
});

test("a project slide is one link, named by its title", async ({ page }) => {
  await page.goto("/projects");
  const row = page.getByRole("main").locator(".row-link").first();
  await expect(row.getByRole("link")).toHaveCount(1);
  await expect(row.getByRole("link")).toHaveAccessibleName("Invoice Tracker");
  await expect(row.getByRole("link")).toHaveAttribute(
    "href",
    "/projects/invoice-tracker",
  );
  await expect(row.getByRole("heading", { level: 2 })).toHaveCount(1);
  // No chips inside a slide.
  await expect(row.getByRole("list")).toHaveCount(0);
  // The first slide is a looping preview in a phone: its poster shows at
  // once, and the clip itself loads only when it plays. Every image waits.
  const video = row.locator("video");
  await expect(video).toHaveAttribute("poster", /\.webp$/);
  await expect(video).toHaveAttribute("preload", "none");
  const thumbs = page.getByRole("main").locator(".row-link img");
  await expect(thumbs.first()).toHaveAttribute("loading", "lazy");
});

test.describe("project previews", () => {
  test("a preview loops while in view and can be paused", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects");
    const slide = page.locator("[data-preview]").first();
    const video = slide.locator("video");
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
      .toBe(false);
    await slide
      .getByRole("button", { name: "Pause Invoice Tracker preview" })
      .click();
    await expect(
      slide.getByRole("button", { name: "Play Invoice Tracker preview" }),
    ).toBeVisible();
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  });

  test("with reduced motion a preview waits for the button", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects");
    const slide = page.locator("[data-preview]").first();
    const video = slide.locator("video");
    await page.waitForTimeout(500);
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await slide
      .getByRole("button", { name: "Play Invoice Tracker preview" })
      .click();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
      .toBe(false);
  });
});

test("a project without a live link shows only its source link", async ({
  page,
}) => {
  await page.goto("/projects/api-gateway");
  const links = page.getByRole("region", { name: "Links" });
  await expect(links.getByRole("link")).toHaveCount(1);
  await expect(links.getByRole("link")).toHaveText(/View source/);
  await expect(page.getByRole("link", { name: /View live site/ })).toHaveCount(
    0,
  );
});

test("every project page has its Description row", async ({ page }) => {
  for (const slug of LIST_ORDER) {
    await page.goto(`/projects/${slug}`);
    const row = page.getByRole("region", { name: "Description" });
    await expect(row).toHaveCount(1);
    await expect(row.getByRole("heading", { level: 2 })).toHaveText(
      "Description",
    );
  }
});

test("the sparse project has only the rows it has data for", async ({
  page,
}) => {
  await page.goto("/projects/cli-toolkit");
  const main = page.getByRole("main");
  const rows = await main
    .locator("section[aria-labelledby] h2")
    .allTextContents();
  expect(rows.map((t) => t.trim())).toEqual([
    "Description",
    "Stack",
    "Gallery",
  ]);
  // No Overview: neither Year nor Role is set.
  await expect(main.getByText("Year", { exact: true })).toHaveCount(0);
  await expect(main.getByText("Role", { exact: true })).toHaveCount(0);
  // No empty wrapper is left where an optional row would have been.
  const empty = await main.evaluate(
    (el) =>
      [...el.querySelectorAll("div, section, dl, ul")].filter(
        (node) => node.children.length === 0 && !node.textContent?.trim(),
      ).length,
  );
  expect(empty).toBe(0);
});

test.describe("prev and next", () => {
  test("the first project has only Next, the last only Previous", async ({
    page,
  }) => {
    const pager = page.getByRole("navigation", { name: "More projects" });

    await page.goto(`/projects/${LIST_ORDER[0]}`);
    await expect(pager.getByRole("link")).toHaveCount(1);
    await expect(pager.getByRole("link")).toHaveAttribute("rel", "next");

    await page.goto(`/projects/${LIST_ORDER.at(-1)}`);
    await expect(pager.getByRole("link")).toHaveCount(1);
    await expect(pager.getByRole("link")).toHaveAttribute("rel", "prev");
  });

  test("following Next from the first visits all six in list order", async ({
    page,
  }) => {
    await page.goto(`/projects/${LIST_ORDER[0]}`);
    const visited = [LIST_ORDER[0]];
    for (let i = 1; i < LIST_ORDER.length; i += 1) {
      // Wait for the router's page-load, not the URL: the URL changes
      // before the swap, and clicking "Next" then can hit the old page.
      await follow(
        page,
        page
          .getByRole("navigation", { name: "More projects" })
          .getByRole("link", { name: /Next project/ }),
      );
      await expect(page).toHaveURL(new RegExp(`/projects/${LIST_ORDER[i]}/?$`));
      visited.push(new URL(page.url()).pathname.split("/").pop() ?? "");
    }
    expect(visited).toEqual(LIST_ORDER);
  });

  test("each link's name includes the neighbour's title", async ({ page }) => {
    await page.goto("/projects/component-library");
    const pager = page.getByRole("navigation", { name: "More projects" });
    await expect(
      pager.getByRole("link", { name: /Previous project.*Invoice Tracker/ }),
    ).toBeVisible();
    await expect(
      pager.getByRole("link", { name: /Next project.*API Gateway/ }),
    ).toBeVisible();
  });
});

test("Home renders exactly three featured projects", async ({ page }) => {
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Selected work" });
  await expect(featured.locator("[data-row-link]")).toHaveCount(3);
  // Two 16:10 images and Invoice Tracker's looping preview.
  await expect(featured.locator("img, video")).toHaveCount(3);
  // One list, the strip itself; no chips inside a slide. The stack lives on
  // the detail page.
  await expect(featured.getByRole("list")).toHaveCount(1);
  await expect(featured.locator(".row-link").getByRole("list")).toHaveCount(0);
});

test("the work strip's buttons step one slide and stop at the ends", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < 735,
    "the buttons appear from 735px; phones swipe",
  );
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Selected work" });
  const prev = featured.getByRole("button", { name: "Previous project" });
  const next = featured.getByRole("button", { name: "Next project" });
  const track = featured.getByRole("list");
  const scrollLeft = () => track.evaluate((el) => el.scrollLeft);

  await expect(prev).toBeDisabled();
  await expect(next).toBeEnabled();
  await next.click();
  await expect.poll(scrollLeft).toBeGreaterThan(0);
  await next.click();
  await expect(next).toBeDisabled();
  await prev.click();
  await prev.click();
  await expect.poll(scrollLeft).toBe(0);
  await expect(prev).toBeDisabled();
});

test("a featured row is one link, named by its title, ringed as a row", async ({
  page,
  browserName,
}) => {
  // WebKit's default Tab order skips links, as Safari's does, so the ring
  // is checked where Tab reaches them (as in keyboard.spec.ts).
  test.skip(browserName === "webkit", "Tab skips links in WebKit");
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Selected work" });
  const row = featured.locator(".row-link").first();
  await expect(row.getByRole("link")).toHaveCount(1);
  await expect(row.getByRole("link")).toHaveAccessibleName("Invoice Tracker");
  await row.getByRole("link").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(row).toHaveCSS("outline-style", "solid");
  await expect(row.getByRole("link")).toHaveCSS("outline-style", "none");
});

test.describe("Résumé", () => {
  test("experience, education and certificates are three named lists", async ({
    page,
  }) => {
    await page.goto("/resume");
    const h2s = await page.locator("main h2").allTextContents();
    expect(h2s.map((t) => t.trim())).toEqual([
      "Experience",
      "Education",
      "Certificates",
    ]);
    await expect(page.locator("main ol")).toHaveCount(3);
  });

  test("each entry is one line whose detail stays closed until asked for", async ({
    page,
  }) => {
    await page.goto("/resume");
    const rows = page.locator("main ol > li details");
    expect(await rows.count()).toBeGreaterThan(0);
    for (const row of await rows.all()) {
      await expect(row.locator("summary h3")).toHaveCount(1);
      await expect(row).not.toHaveAttribute("open");
    }
    // Closed detail is hidden, so its links are out of the tab order.
    await expect(
      page.getByRole("link", { name: /Show credential/ }),
    ).toBeHidden();
  });

  test("opening an entry closes the one that was open", async ({ page }) => {
    await page.goto("/resume");
    const lines = page.locator("main summary");
    await lines.nth(0).click();
    await expect(page.locator("main details[open]")).toHaveCount(1);
    await lines.nth(1).click();
    await expect(page.locator("main details[open]")).toHaveCount(1);
    await expect(page.locator("main details").nth(1)).toHaveAttribute("open");
  });

  test("an open certificate shows its credential link", async ({ page }) => {
    await page.goto("/resume");
    const cert = page
      .locator('section[aria-labelledby="certificates-heading"] details')
      .first();
    await cert.locator("summary").click();
    await expect(
      cert.getByRole("link", { name: /Show credential/ }),
    ).toBeVisible();
  });

  test("every date is machine-readable", async ({ page }) => {
    await page.goto("/resume");
    const times = await page.locator("main time").all();
    expect(times.length).toBeGreaterThan(0);
    for (const time of times) {
      expect(await time.getAttribute("datetime")).toMatch(/^\d{4}-\d{2}$/);
    }
  });

  test("an entry without a summary or location leaves nothing behind", async ({
    page,
  }) => {
    await page.goto("/resume");
    const minimal = page
      .locator('section[aria-labelledby="education-heading"] details')
      .filter({ hasText: "Software Engineering" });
    await minimal.locator("summary").click();
    const panel = minimal.locator(".resume-panel-inner");
    await expect(panel.locator("p")).toHaveCount(1);
    await expect(panel.locator("p")).toHaveText(/^Nov 2024 — Present$/);
  });

  test("the old /experience address lands on the Résumé", async ({ page }) => {
    await page.goto("/experience");
    await expect(page).toHaveURL(/\/resume$/);
  });
});

test("Home's hero is the signature and the role line in the h1, and nothing else", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  const h1 = hero.getByRole("heading", { level: 1 });
  await expect(h1).toHaveAccessibleName("Darya, Software Developer");
  await expect(hero).toHaveText("Software Developer");
  await expect(hero.getByRole("link")).toHaveCount(0);
  await expect(hero.getByRole("button")).toHaveCount(0);
  await expect(hero.locator("p, blockquote")).toHaveCount(0);
});

test.describe("the signature", () => {
  test("is a named image inside the hero's h1", async ({ page }) => {
    await page.goto("/");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1.getByRole("img", { name: "Darya," })).toHaveCount(1);
  });

  test("loads no font of its own", async ({ page }) => {
    const fonts: string[] = [];
    page.on("request", (request) => {
      if (/yellowtail|fonts\.googleapis|fonts\.gstatic/i.test(request.url())) {
        fonts.push(request.url());
      }
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(fonts).toEqual([]);
  });
});

test.describe("Contact", () => {
  test("shows the phone number as a tel: link and the location", async ({
    page,
  }) => {
    await page.goto("/contact");
    const address = page.locator("main address");
    const phone = address.getByRole("link", {
      name: "Phone: +964 751 463 2525",
    });
    await expect(phone).toHaveAttribute("href", "tel:+9647514632525");
    await expect(address).toContainText("Based in Erbil, Iraq");
  });

  test("copies the email address when it is clicked", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "only Chromium lets a test read the clipboard",
    );
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/contact");
    const email = page.getByRole("button", {
      name: "darya.dler.contact@gmail.com",
    });
    await expect(email).toHaveAccessibleDescription("Copies the address");
    await email.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "darya.dler.contact@gmail.com",
    );
    await expect(page.getByRole("status")).toHaveText("Email address copied");
    await expect(page.getByText("Copied", { exact: true })).toBeVisible();
    await expect(page.getByText("Click to copy")).toBeHidden();
  });

  test("is a mailto: link without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/contact");
    await expect(
      page.getByRole("link", { name: "darya.dler.contact@gmail.com" }),
    ).toHaveAttribute("href", "mailto:darya.dler.contact@gmail.com");
    await expect(page.getByRole("button", { name: /gmail/ })).toBeHidden();
    await context.close();
  });
});

test("a phone project shows its iPhone beside the facts", async ({ page }) => {
  await page.goto("/projects/booking-widget");
  const hero = page.locator(".phone-hero");
  await expect(hero.locator(".phone img")).toBeVisible();
  await expect(hero.getByText("Role", { exact: true })).toBeVisible();
  // The facts live in the hero, so the sheet has no Overview or Stack row.
  await expect(page.locator("#overview, #stack")).toHaveCount(0);
  const links = page.getByRole("region", { name: "Links" });
  await expect(
    links.getByRole("link", { name: /View on the App Store/ }),
  ).toHaveAttribute("href", /^https:\/\/apps\.apple\.com\//);
  await expect(
    links.getByRole("link", { name: /Get it on Google Play/ }),
  ).toBeVisible();
  // A portrait gallery is a row of phones, and still opens the viewer.
  const gallery = page.getByRole("region", { name: "Gallery" });
  const first = gallery.getByRole("button").first();
  await first.scrollIntoViewIfNeeded();
  await expect(first.locator(".phone")).toBeVisible();
  await first.click();
  await expect(
    page.getByRole("dialog", { name: "Image viewer" }),
  ).toBeVisible();
});
