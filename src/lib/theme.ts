/**
 * The theme toggle (docs/03-components.md §2.3a). The inline script in
 * BaseLayout's <head> picks the first theme before paint; this module only
 * switches it: data-theme on <html>, the stored choice, aria-pressed on the
 * toggle, the theme-color metas, and a `themechange` event on document.
 *
 * Nothing runs at import time. initTheme() is called on every
 * astro:page-load and is idempotent.
 */

export type Theme = "light" | "dark";

/** The localStorage key the inline head script reads. */
export const STORAGE_KEY = "theme";

/** The theme on the page now, as the head script or the toggle set it. */
export function currentTheme(doc: Document): Theme {
  return doc.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/**
 * Brings the toggle and the browser chrome in line with the page: each
 * toggle's aria-pressed, and every theme-color meta set to the page's own
 * background, so a choice that overrides the system recolours the chrome
 * too. Runs again after each navigation, because the router swaps the metas.
 */
export function syncControls(doc: Document, theme: Theme): void {
  for (const button of doc.querySelectorAll("[data-theme-toggle]")) {
    button.setAttribute("aria-pressed", String(theme === "dark"));
  }
  // The token, not the computed background-color: under reduced motion every
  // property transitions for 0.01ms, so the background still reads as the
  // old theme here. Custom properties never transition.
  const background = doc.defaultView
    ?.getComputedStyle(doc.documentElement)
    .getPropertyValue("--color-surface")
    .trim();
  if (!background) return;
  for (const meta of doc.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  )) {
    meta.content = background;
  }
}

/**
 * Switches the page to `theme` and remembers it. Storage that refuses (a
 * privacy setting, or a full quota) still leaves this page switched.
 */
export function setTheme(
  doc: Document,
  theme: Theme,
  storage?: Pick<Storage, "setItem">,
): void {
  doc.documentElement.dataset.theme = theme;
  try {
    // Reading window.localStorage can itself throw, so it is inside the try.
    (storage ?? doc.defaultView?.localStorage)?.setItem(STORAGE_KEY, theme);
  } catch {
    // Not stored: the next page load follows the system again.
  }
  syncControls(doc, theme);
  doc.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
}

/**
 * setTheme() behind a circular reveal: the new theme grows out of `from`
 * until it covers the viewport (docs/04-motion.md §4a). global.css animates
 * it from the --reveal-* properties set here, so the timing stays in the
 * motion tokens. Reduced motion, or a browser without view transitions,
 * switches at once.
 */
export function revealTheme(doc: Document, theme: Theme, from: Element): void {
  const view = doc.defaultView;
  if (
    !view ||
    !doc.startViewTransition ||
    view.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    setTheme(doc, theme);
    return;
  }
  const root = doc.documentElement;
  const { left, top, width, height } = from.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  // Out to the farthest corner, so the circle covers the whole viewport.
  const radius = Math.hypot(
    Math.max(x, view.innerWidth - x),
    Math.max(y, view.innerHeight - y),
  );
  root.style.setProperty("--reveal-x", `${x}px`);
  root.style.setProperty("--reveal-y", `${y}px`);
  root.style.setProperty("--reveal-radius", `${radius}px`);
  // A second click mid-reveal starts a new transition, which skips this one;
  // only the latest may take the class away. The class goes on after the
  // "before" snapshot, so only the incoming toggle icon spins.
  const transition = doc.startViewTransition(() => {
    root.classList.add("theme-reveal");
    setTheme(doc, theme);
  });
  latestReveal = transition;
  void transition.finished.finally(() => {
    if (latestReveal === transition) root.classList.remove("theme-reveal");
  });
}

let latestReveal: ViewTransition | undefined;

export function initTheme(doc: Document = document): void {
  syncControls(doc, currentTheme(doc));
  for (const button of doc.querySelectorAll<HTMLButtonElement>(
    "[data-theme-toggle]",
  )) {
    // Rendered hidden, so without JavaScript a control that cannot work is
    // never shown.
    button.hidden = false;
    // The nav persists across view transitions, so bind each button once.
    if (button.dataset.initialised === "true") continue;
    button.dataset.initialised = "true";
    button.addEventListener("click", () =>
      revealTheme(doc, currentTheme(doc) === "dark" ? "light" : "dark", button),
    );
  }
}
