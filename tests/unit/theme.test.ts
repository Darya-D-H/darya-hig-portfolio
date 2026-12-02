import { describe, expect, it } from "vitest";
import {
  currentTheme,
  initTheme,
  revealTheme,
  setTheme,
  STORAGE_KEY,
} from "@/lib/theme";

// Vitest runs in Node, so these fakes stand in for the few DOM parts
// theme.ts touches.

class FakeButton extends EventTarget {
  hidden = true;
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  setAttribute(name: string, value: string) {
    this.attributes[name] = value;
  }
  click() {
    this.dispatchEvent(new Event("click"));
  }
}

const SURFACE = { light: "#ffffff", dark: "#000000" };

function fakeDocument(theme?: "light" | "dark") {
  const stored: Record<string, string> = {};
  const root = { dataset: { theme } as Record<string, string | undefined> };
  const button = new FakeButton();
  const metas = [{ content: "#ffffff" }, { content: "#000000" }];
  const events: string[] = [];
  const doc = Object.assign(new EventTarget(), {
    documentElement: root,
    defaultView: {
      localStorage: {
        setItem: (key: string, value: string) => (stored[key] = value),
      },
      getComputedStyle: () => ({
        // Custom property values keep the space after the colon.
        getPropertyValue: (name: string) =>
          name === "--color-surface"
            ? ` ${SURFACE[root.dataset.theme === "dark" ? "dark" : "light"]}`
            : "",
      }),
    },
    querySelectorAll: (selector: string) =>
      selector.includes("theme-color") ? metas : [button],
  });
  doc.addEventListener("themechange", (event) =>
    events.push((event as CustomEvent<{ theme: string }>).detail.theme),
  );
  return {
    doc: doc as unknown as Document,
    root,
    button,
    metas,
    stored,
    events,
  };
}

/**
 * Adds what the animated branch of revealTheme() needs: a 1000×800 viewport,
 * the motion preference, and view transitions that run the update at once
 * and finish only when the test says so.
 */
function withViewTransitions(
  fake: ReturnType<typeof fakeDocument>,
  { reduced = false } = {},
) {
  const props: Record<string, string> = {};
  const classes = new Set<string>();
  const finish: Array<() => void> = [];
  Object.assign(fake.doc.defaultView!, {
    innerWidth: 1000,
    innerHeight: 800,
    matchMedia: () => ({ matches: reduced }),
  });
  Object.assign(fake.root, {
    style: {
      setProperty: (name: string, value: string) => (props[name] = value),
    },
    classList: {
      add: (name: string) => classes.add(name),
      remove: (name: string) => classes.delete(name),
    },
  });
  Object.assign(fake.doc, {
    startViewTransition: (update: () => void) => {
      update();
      return { finished: new Promise<void>((done) => finish.push(done)) };
    },
  });
  return { props, classes, finish };
}

// The toggle's centre is (900, 20), so the farthest corner is (0, 800).
const toggleAt = {
  getBoundingClientRect: () => ({ left: 880, top: 0, width: 40, height: 40 }),
} as Element;

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe("revealTheme", () => {
  it("switches at once in a browser without view transitions", () => {
    const { doc, root, stored, events } = fakeDocument("light");
    revealTheme(doc, "dark", toggleAt);
    expect(root.dataset.theme).toBe("dark");
    expect(stored[STORAGE_KEY]).toBe("dark");
    expect(events).toEqual(["dark"]);
  });

  it("switches at once, with no transition, under reduced motion", () => {
    const fake = fakeDocument("light");
    const { classes, finish } = withViewTransitions(fake, { reduced: true });
    revealTheme(fake.doc, "dark", toggleAt);
    expect(fake.root.dataset.theme).toBe("dark");
    expect(fake.events).toEqual(["dark"]);
    expect(finish).toHaveLength(0);
    expect(classes.size).toBe(0);
  });

  it("grows the new theme from the toggle to the farthest corner", async () => {
    const fake = fakeDocument("light");
    const { props, classes, finish } = withViewTransitions(fake);
    revealTheme(fake.doc, "dark", toggleAt);
    expect(props).toEqual({
      "--reveal-x": "900px",
      "--reveal-y": "20px",
      "--reveal-radius": `${Math.hypot(900, 780)}px`,
    });
    expect(classes.has("theme-reveal")).toBe(true);
    expect(fake.root.dataset.theme).toBe("dark");
    expect(fake.stored[STORAGE_KEY]).toBe("dark");
    expect(fake.button.attributes["aria-pressed"]).toBe("true");
    expect(fake.events).toEqual(["dark"]);

    finish[0]!();
    await settle();
    expect(classes.has("theme-reveal")).toBe(false);
  });

  it("keeps the reveal styles until the latest of two switches finishes", async () => {
    const fake = fakeDocument("light");
    const { classes, finish } = withViewTransitions(fake);
    revealTheme(fake.doc, "dark", toggleAt);
    revealTheme(fake.doc, "light", toggleAt);
    expect(fake.events).toEqual(["dark", "light"]);

    finish[0]!();
    await settle();
    expect(classes.has("theme-reveal")).toBe(true);
    finish[1]!();
    await settle();
    expect(classes.has("theme-reveal")).toBe(false);
  });
});

describe("setTheme", () => {
  it("switches the page, stores the choice and announces it", () => {
    const { doc, root, stored, events } = fakeDocument("light");
    setTheme(doc, "dark");
    expect(root.dataset.theme).toBe("dark");
    expect(stored[STORAGE_KEY]).toBe("dark");
    expect(events).toEqual(["dark"]);
  });

  it("still switches the page when storage throws", () => {
    const { doc, root } = fakeDocument("light");
    const refusing = {
      setItem: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    };
    expect(() => setTheme(doc, "dark", refusing)).not.toThrow();
    expect(root.dataset.theme).toBe("dark");
  });

  it("brings aria-pressed and the theme-color metas along", () => {
    const { doc, button, metas } = fakeDocument("light");
    setTheme(doc, "dark");
    expect(button.attributes["aria-pressed"]).toBe("true");
    expect(metas.map((m) => m.content)).toEqual([SURFACE.dark, SURFACE.dark]);
    setTheme(doc, "light");
    expect(button.attributes["aria-pressed"]).toBe("false");
    expect(metas.map((m) => m.content)).toEqual([SURFACE.light, SURFACE.light]);
  });
});

describe("currentTheme", () => {
  it("reads what the head script set, and treats anything else as light", () => {
    expect(currentTheme(fakeDocument("dark").doc)).toBe("dark");
    expect(currentTheme(fakeDocument("light").doc)).toBe("light");
    expect(currentTheme(fakeDocument().doc)).toBe("light");
  });
});

describe("initTheme", () => {
  it("shows the toggle and matches aria-pressed to the page", () => {
    const { doc, button } = fakeDocument("dark");
    initTheme(doc);
    expect(button.hidden).toBe(false);
    expect(button.attributes["aria-pressed"]).toBe("true");
  });

  it("binds the toggle once, however many page loads run it", () => {
    const { doc, button, events } = fakeDocument("light");
    initTheme(doc);
    initTheme(doc);
    button.click();
    expect(events).toEqual(["dark"]);
    button.click();
    expect(events).toEqual(["dark", "light"]);
  });
});
