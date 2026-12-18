/**
 * First-visit page loader (docs/04-motion.md §3b): a dot grid over the
 * whole viewport with circular ripples rolling out from the centre. Once the
 * page has loaded, one last wave sweeps out to the edges and washes the dots
 * away behind it, revealing the page, and the nav's items spread out from
 * the middle.
 *
 * The inline theme script in BaseLayout decides whether it runs at all, by
 * adding the `loader` class to <html> before first paint: once per tab
 * session, never under reduced motion, never for automated browsers. This
 * module only plays it. Nothing runs at import time.
 */

/** Grid pitch, CSS px. */
const PITCH = 16;
/** Rings 260px apart, drifting outward at 45px a second. */
const WAVE_K = (2 * Math.PI) / 260;
const WAVE_W = (WAVE_K * 45) / 1000;
/** Soft crests (low exponent) that brighten only a little. */
const WAVE_SHARPNESS = 1.5;
const WAVE_AMPLITUDE = 0.3;
/** The loader shows at least this long, so the ripple reads as one. */
const MIN_MS = 900;
/** The wash, from the centre to the farthest corner. */
const WASH_MS = 1000;
/** The nav starts to spread at this point of the wash. */
const OPEN_AT = 0.35;
/** The nav's spread (--duration-reveal plus its largest stagger). */
const OPEN_MS = 900;
/** Dots fade over this distance behind the wash front, px. */
const FADE = 70;
/** Width of the bright rim on the wash front, px. */
const RIM = 22;
const STORAGE_KEY = "loader-seen";

export interface Dot {
  alpha: number;
  radius: number;
}

/**
 * One grid dot at distance `d` from the centre, `t` ms into the ripple, with
 * the wash front at `front` px (negative before the wash starts). `far` is
 * the distance to the farthest corner.
 */
export function dotAt(d: number, t: number, front: number, far: number): Dot {
  const wave = ((Math.sin(d * WAVE_K - t * WAVE_W) + 1) / 2) ** WAVE_SHARPNESS;
  let alpha = 0.12 + WAVE_AMPLITUDE * wave * (1 - (0.55 * d) / far);
  let radius = 0.8 + 0.55 * wave;
  if (front >= 0) {
    const rim = Math.exp(-(((d - front) / RIM) ** 2));
    alpha = alpha * Math.min(Math.max((d - front + FADE) / FADE, 0), 1);
    alpha += 0.8 * rim;
    radius += 1.6 * rim;
  }
  return { alpha: Math.min(alpha, 1), radius };
}

const easeOut = (x: number): number => 1 - (1 - x) ** 3;

/** Each nav item starts pulled toward the centre, the outer ones last. */
function prepareNav(items: HTMLElement[]): void {
  const centre = innerWidth / 2;
  const offsets = items.map((el) => {
    const box = el.getBoundingClientRect();
    return centre - (box.left + box.width / 2);
  });
  const farthest = Math.max(1, ...offsets.map(Math.abs));
  items.forEach((el, i) => {
    el.style.setProperty("--loader-dx", `${offsets[i] * 0.7}px`);
    el.style.setProperty(
      "--loader-delay",
      `${(Math.abs(offsets[i]) / farthest) * 200}ms`,
    );
  });
}

export function initPageLoader(): void {
  const root = document.documentElement;
  if (!root.classList.contains("loader") || root.dataset.loaderStarted) return;
  root.dataset.loaderStarted = "true";

  const host = document.querySelector<HTMLElement>("[data-page-loader]");
  const canvas = host?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  const navItems = [
    ...document.querySelectorAll<HTMLElement>(".nav nav :is(a, button)"),
  ].filter((el) => el.offsetParent);

  const finish = (): void => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "true");
    } catch {
      /* storage blocked: it plays again next visit, which is harmless */
    }
    root.classList.remove("loader", "loader-open");
    navItems.forEach((el) => {
      el.style.removeProperty("--loader-dx");
      el.style.removeProperty("--loader-delay");
    });
    host?.remove();
  };
  if (!host || !canvas || !ctx) {
    finish();
    return;
  }

  prepareNav(navItems);
  const style = getComputedStyle(root);
  const ink = style.getPropertyValue("--color-text-primary").trim();
  const ground = style.getPropertyValue("--color-surface").trim();

  let width = 0;
  let height = 0;
  const size = (): void => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener("resize", size);

  const start = performance.now();
  let washStart = Infinity;
  const loaded = (): void => {
    washStart = Math.max(performance.now(), start + MIN_MS);
  };
  if (document.readyState === "complete") loaded();
  else addEventListener("load", loaded, { once: true });

  let opened = false;
  const frame = (now: number): void => {
    const cx = width / 2;
    const cy = height / 2;
    const far = Math.hypot(cx, cy);
    const p = Math.min(Math.max((now - washStart) / WASH_MS, 0), 1);
    const front = now < washStart ? -1 : easeOut(p) * (far + FADE + RIM);

    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);
    if (front > 0) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(cx, cy, front, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.fillStyle = ink;
    const t = now - start;
    for (let y = PITCH / 2; y < height; y += PITCH) {
      for (let x = PITCH / 2; x < width; x += PITCH) {
        const { alpha, radius } = dotAt(
          Math.hypot(x - cx, y - cy),
          t,
          front,
          far,
        );
        if (alpha < 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The canvas paints the ground now, so the CSS one can go.
    host.style.background = "none";

    if (!opened && p >= OPEN_AT) {
      opened = true;
      root.classList.add("loader-open");
    }
    if (p < 1) {
      requestAnimationFrame(frame);
      return;
    }
    removeEventListener("resize", size);
    host.remove();
    // The nav is still spreading; take the classes off once it has landed.
    setTimeout(finish, OPEN_MS - WASH_MS * (1 - OPEN_AT));
  };
  requestAnimationFrame(frame);
}
