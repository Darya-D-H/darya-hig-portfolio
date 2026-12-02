import { describe, expect, it } from "vitest";
import { currentTheme, initTheme, setTheme, STORAGE_KEY } from "@/lib/theme";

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
