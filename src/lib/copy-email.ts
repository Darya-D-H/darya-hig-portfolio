/**
 * Contact's email address: a click copies it to the clipboard, the hint
 * under it reads "Copied" for a moment, and a status region tells screen
 * readers. Where the clipboard is refused, it opens the mail app instead.
 * See docs/03-components.md §4.4.
 *
 * Nothing runs at import time. initCopyEmail() is called on every
 * astro:page-load and is idempotent.
 */

const COPIED_FOR_MS = 2000;

export function initCopyEmail(): void {
  const button = document.querySelector<HTMLButtonElement>(
    "[data-copy-email]:not([data-bound])",
  );
  const status = document.querySelector<HTMLElement>("[data-copy-status]");
  if (!button || !status) return;
  button.dataset.bound = "";

  let timer: number | undefined;
  button.addEventListener("click", async () => {
    const email = button.dataset.copyEmail ?? "";
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      location.href = `mailto:${email}`;
      return;
    }
    button.dataset.copied = "";
    status.textContent = "Email address copied";
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete button.dataset.copied;
      status.textContent = "";
    }, COPIED_FOR_MS);
  });
}
