/**
 * The work strip (WorkStrip, on Home and /projects): the previous and next
 * buttons scroll it by one slide, each is disabled at its end, and the bar
 * shows which part of the strip is in view. The strip itself is a plain
 * scroll container, so swiping, the trackpad and keyboard focus all work
 * without this.
 * See docs/03-components.md §4.1.
 *
 * Nothing runs at import time. initFeaturedScroll() is called on every
 * astro:page-load and is idempotent.
 */

export function initFeaturedScroll(): void {
  for (const root of document.querySelectorAll<HTMLElement>(
    "[data-scroller]:not([data-bound])",
  )) {
    const track = root.querySelector<HTMLElement>("[data-scroller-track]");
    const prev = root.querySelector<HTMLButtonElement>("[data-scroller-prev]");
    const next = root.querySelector<HTMLButtonElement>("[data-scroller-next]");
    const thumb = root.querySelector<HTMLElement>("[data-scroller-thumb]");
    if (!track || !prev || !next || !thumb) continue;
    root.dataset.bound = "";

    // Where the last press is heading. A second press during the smooth
    // scroll steps on from there, not from mid-animation.
    let target: number | null = null;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (target !== null && Math.abs(track.scrollLeft - target) < 2) {
        target = null;
      }
      // Within a pixel of either end counts as the end (subpixel layout).
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= max - 1;
      const shown = max > 0 ? track.clientWidth / track.scrollWidth : 1;
      const at = max > 0 ? track.scrollLeft / max : 0;
      thumb.style.width = `${shown * 100}%`;
      thumb.style.transform = `translateX(${at * (1 / shown - 1) * 100}%)`;
    };

    // Slides can differ in width (a phone beside a 16:10 card), so each
    // press goes to the next or previous slide's own snap point.
    const move = (direction: 1 | -1) => {
      const first = track.firstElementChild;
      if (!first) return;
      const start = first.getBoundingClientRect().left;
      const stops = [...track.children].map(
        (slide) => slide.getBoundingClientRect().left - start,
      );
      const max = track.scrollWidth - track.clientWidth;
      target = nextStop(stops, target ?? track.scrollLeft, direction, max);
      track.scrollTo({ left: target });
    };

    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    track.addEventListener("scroll", update, { passive: true });
    // A swipe or wheel takes over from the buttons.
    track.addEventListener("pointerdown", () => (target = null));
    track.addEventListener("wheel", () => (target = null), { passive: true });
    new ResizeObserver(update).observe(track);
    update();
  }
}

/**
 * Where one press of previous or next scrolls to: the first slide start
 * past the current position, or the last one before it, kept inside
 * [0, max]. Within a pixel counts as already there (subpixel layout).
 */
export function nextStop(
  stops: number[],
  from: number,
  direction: 1 | -1,
  max: number,
): number {
  const found =
    direction > 0
      ? stops.find((stop) => stop > from + 1)
      : stops.findLast((stop) => stop < from - 1);
  return Math.min(max, Math.max(0, found ?? (direction > 0 ? max : 0)));
}
