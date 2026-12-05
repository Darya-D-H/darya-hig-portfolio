import { expect, test, type Page } from "@playwright/test";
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
  // The first image is the LCP; every other slide waits.
  const thumbs = page.getByRole("main").locator(".row-link img");
  await expect(thumbs.first()).toHaveAttribute("loading", "eager");
  await expect(thumbs.first()).toHaveAttribute("fetchpriority", "high");
  await expect(thumbs.nth(1)).toHaveAttribute("loading", "lazy");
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

test("a project without a design system has no such heading", async ({
  page,
}) => {
  for (const slug of ["api-gateway", "cli-toolkit"]) {
    await page.goto(`/projects/${slug}`);
    await expect(
      page.getByRole("heading", { name: "Design system" }),
    ).toHaveCount(0);
  }
});

test("every project page has its Challenge, Solution and Outcome rows", async ({
  page,
}) => {
  for (const slug of LIST_ORDER) {
    await page.goto(`/projects/${slug}`);
    for (const name of ["Challenge", "Solution", "Outcome"]) {
      const row = page.getByRole("region", { name });
      await expect(row).toHaveCount(1);
      await expect(row.getByRole("heading", { level: 2 })).toHaveText(name);
    }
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
    "Challenge",
    "Solution",
    "Outcome",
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
  await expect(featured.locator("img")).toHaveCount(3);
  // One list, the strip itself; no chips inside a slide. The stack lives on
  // the detail page and the Skills page.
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

test.describe("Skills", () => {
  const usedIn = (page: Page, skill: string) =>
    page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ has: page.getByText(skill, { exact: true }) })
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")));

  test("Used in links only the projects that use a skill, in list order", async ({
    page,
  }) => {
    await page.goto("/skills");
    // "PHP 8.3" in a stack does not count; the PHP tag does.
    expect(await usedIn(page, "PHP")).toEqual([
      "/projects/invoice-tracker",
      "/projects/api-gateway",
      "/projects/booking-widget",
      "/projects/cli-toolkit",
    ]);
    // No project lists it: the name alone, no "Used in" line.
    expect(await usedIn(page, "Composer")).toEqual([]);
    const composer = page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ has: page.getByText("Composer", { exact: true }) });
    await expect(composer).toHaveText("Composer");

    const hrefs = await page
      .getByRole("main")
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    for (const href of hrefs) {
      expect(LIST_ORDER.map((slug) => `/projects/${slug}`)).toContain(href);
    }
  });

  test("each category is a section named by its h2", async ({ page }) => {
    await page.goto("/skills");
    await expect(
      page.getByRole("region", { name: "Backend" }).getByRole("heading", {
        level: 2,
      }),
    ).toHaveText("Backend");
  });

  test("Home's teaser is plain text, and only All skills links out", async ({
    page,
  }) => {
    await page.goto("/");
    const teaser = page.getByRole("region", { name: "Skills" });
    await expect(teaser.getByRole("link")).toHaveCount(1);
    await expect(teaser.getByRole("link")).toHaveAttribute("href", "/skills");
    await expect(teaser.getByRole("list")).toHaveCount(0);
    await expect(teaser.getByRole("heading", { level: 3 })).toHaveCount(4);
  });
});

test.describe("Experience", () => {
  test("roles come first, then Education as its own named band", async ({
    page,
  }) => {
    await page.goto("/experience");
    const h2s = await page.locator("main h2").allTextContents();
    expect(h2s.map((t) => t.trim())).toEqual(["Roles", "Education"]);
    await expect(
      page.getByRole("heading", { level: 2, name: "Education" }),
    ).toBeVisible();
  });

  test("each qualification is an article with an h3 and machine-readable dates", async ({
    page,
  }) => {
    await page.goto("/experience");
    const items = page.locator(
      'section[aria-labelledby="education-heading"] ol > li',
    );
    await expect(items).toHaveCount(2);
    for (const item of await items.all()) {
      await expect(item.locator("article h3")).toHaveCount(1);
      for (const time of await item.locator("time").all()) {
        expect(await time.getAttribute("datetime")).toMatch(/^\d{4}-\d{2}$/);
      }
    }
  });

  test("roles and education are two ordered lists of year chapters", async ({
    page,
  }) => {
    await page.goto("/experience");
    await expect(page.locator("main ol")).toHaveCount(2);
    const chapters = await page
      .locator("main ol > li article")
      .evaluateAll((articles) =>
        articles.map((article) => {
          const year = article.firstElementChild;
          return {
            hidden: year?.getAttribute("aria-hidden"),
            matchesStart:
              article
                .querySelector("time")
                ?.getAttribute("datetime")
                ?.startsWith(year?.textContent?.trim() ?? "-") ?? false,
          };
        }),
      );
    expect(chapters.length).toBeGreaterThan(0);
    // The large year is the start year, and only for the eye.
    for (const chapter of chapters) {
      expect(chapter).toEqual({ hidden: "true", matchesStart: true });
    }
  });

  test("an entry without details or location leaves nothing behind", async ({
    page,
  }) => {
    await page.goto("/experience");
    const minimal = page
      .locator('section[aria-labelledby="education-heading"] article')
      .filter({ hasText: "Certificate or course name" });
    await expect(minimal.locator("ul")).toHaveCount(0);
    await expect(minimal.locator("p")).toHaveText(
      /^TODO: Provider · Jan 2022 — Apr 2022$/,
    );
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
