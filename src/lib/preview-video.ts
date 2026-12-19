/**
 * Looping project previews (ProjectSlide with a `video`). A clip plays,
 * muted, only while at least a quarter of it is on screen, and pauses when
 * it scrolls away, so off-screen clips cost nothing. Each has a play/pause
 * button (WCAG 2.2.2: motion that lasts over five seconds can be paused).
 * With reduced motion nothing starts on its own: the poster stays until
 * the button is pressed. Without JavaScript the poster is all there is.
 * See docs/03-components.md §4.1a and docs/04-motion.md.
 *
 * Nothing runs at import time. initPreviewVideos() is called on every
 * astro:page-load and is idempotent.
 */

export function initPreviewVideos(): void {
  const roots = document.querySelectorAll<HTMLElement>(
    "[data-preview]:not([data-bound])",
  );
  if (roots.length === 0) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const visible = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const video = target.querySelector("video");
        if (!video) continue;
        // data-held: the reader paused it, or reduced motion holds it.
        if (isIntersecting && !target.hasAttribute("data-held")) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.25 },
  );

  for (const root of roots) {
    const video = root.querySelector<HTMLVideoElement>("[data-preview-video]");
    const toggle = root.querySelector<HTMLButtonElement>(
      "[data-preview-toggle]",
    );
    const label = root.querySelector<HTMLElement>("[data-preview-label]");
    if (!video || !toggle || !label) continue;
    root.dataset.bound = "";
    if (reduced) root.dataset.held = "";

    const sync = () => {
      const playing = !video.paused;
      root.toggleAttribute("data-playing", playing);
      label.textContent = `${playing ? "Pause" : "Play"} ${root.dataset.preview ?? ""} preview`;
    };

    toggle.addEventListener("click", () => {
      if (video.paused) {
        delete root.dataset.held;
        video.play().catch(() => {});
      } else {
        root.dataset.held = "";
        video.pause();
      }
    });
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    visible.observe(root);
  }
}
