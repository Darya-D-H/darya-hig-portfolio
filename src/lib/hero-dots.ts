/**
 * Home hero dots (docs/04-motion.md §3a): the SVG signature's letter shapes
 * sampled into dots on one canvas, over a faint grid. The pointer pushes
 * signature dots away and they spring back; grid dots near it brighten and
 * lean away. The loop runs only while something moves, pauses off screen,
 * and never starts under reduced motion.
 *
 * Nothing runs at import time. initHeroDots() is called on every
 * astro:page-load and does nothing without a hero; teardownHeroDots() runs
 * on astro:before-swap.
 */

/** Signature dot pitch and radius, CSS px. */
export const PITCH = 4;
const DOT_RADIUS = 1;
/** Grid pitch (--space-6), dot radius and resting opacity. */
const GRID_PITCH = 24;
const GRID_RADIUS = 1;
const GRID_ALPHA = 0.35;
/** The grid reacts within this distance, leaning up to GRID_PUSH away. */
const GRID_REACH = 160;
const GRID_PUSH = 4;
/** Signature dots inside this radius are pushed, linearly less to the edge. */
export const REPEL_RADIUS = 96;
/** Push at the pointer itself, px per frame² at 60 Hz. */
const REPEL_STRENGTH = 6;
/** The return spring: stiffness per frame², and its damping ratio. */
const STIFFNESS = 0.08;
const DAMPING = 2 * 0.86 * Math.sqrt(STIFFNESS);
/** A dot this close to home, this slow, counts as at rest. */
export const SETTLE_DISTANCE = 0.1;
const SETTLE_SPEED = 0.01;
const FRAME_MS = 1000 / 60;
const RESIZE_QUIET_MS = 150;
/** The SVG's viewBox origin and width: "-4 -78 212 112". */
const VIEWBOX = { x: -4, y: -78, width: 212 };

export interface Dots {
  /** x, y pairs. */
  home: Float32Array;
  pos: Float32Array;
  vel: Float32Array;
}

export interface Point {
  x: number;
  y: number;
}

/** Dots at rest at the given x, y pairs. */
export function createDots(points: ArrayLike<number>): Dots {
  return {
    home: Float32Array.from(points),
    pos: Float32Array.from(points),
    vel: new Float32Array(points.length),
  };
}

/**
 * The centre of every `pitch` cell whose centre pixel is inside the shape,
 * from RGBA pixel data (alpha at or above half counts as inside).
 */
export function sampleMask(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  pitch: number,
): number[] {
  const points: number[] = [];
  for (let y = pitch / 2; y < height; y += pitch) {
    for (let x = pitch / 2; x < width; x += pitch) {
      const alpha = rgba[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] ?? 0;
      if (alpha >= 128) points.push(x, y);
    }
  }
  return points;
}

/** Integration substep, in frames: a long frame is several of these. */
const SUBSTEP = 0.5;

/**
 * Advances every dot by `dt` frames (1 = one 60 Hz frame): pushed away from
 * the pointer when it is near, pulled home by a damped spring. Integrated in
 * fixed half-frame substeps, so the motion is the same at any frame rate.
 * Returns whether anything is still moving.
 */
export function step(dots: Dots, pointer: Point | null, dt: number): boolean {
  const { home, pos, vel } = dots;
  const steps = Math.max(1, Math.round(dt / SUBSTEP));
  const h = dt / steps;
  let moving = false;
  for (let i = 0; i < pos.length; i += 2) {
    let x = pos[i] ?? 0;
    let y = pos[i + 1] ?? 0;
    let vx = vel[i] ?? 0;
    let vy = vel[i + 1] ?? 0;
    const hx = home[i] ?? 0;
    const hy = home[i + 1] ?? 0;
    for (let s = 0; s < steps; s += 1) {
      let ax = (hx - x) * STIFFNESS - vx * DAMPING;
      let ay = (hy - y) * STIFFNESS - vy * DAMPING;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < REPEL_RADIUS) {
          const force = (1 - d / REPEL_RADIUS) * REPEL_STRENGTH;
          // A dot right under the pointer has no direction away; send it up.
          ax += d > 0 ? (dx / d) * force : 0;
          ay += d > 0 ? (dy / d) * force : -force;
        }
      }
      vx += ax * h;
      vy += ay * h;
      x += vx * h;
      y += vy * h;
    }
    pos[i] = x;
    pos[i + 1] = y;
    vel[i] = vx;
    vel[i + 1] = vy;
    if (
      Math.hypot(vx, vy) >= SETTLE_SPEED ||
      (!pointer && Math.hypot(x - hx, y - hy) >= SETTLE_DISTANCE)
    ) {
      moving = true;
    }
  }
  return moving;
}

/** Puts every dot exactly home, so the resting drawing is always the same. */
function rest(dots: Dots): void {
  dots.pos.set(dots.home);
  dots.vel.fill(0);
}

interface Hero {
  canvas: HTMLCanvasElement;
  band: HTMLElement;
  signature: SVGSVGElement;
  letters: SVGPathElement;
}

function findHero(): Hero | null {
  const canvas =
    document.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
  const band = canvas?.closest<HTMLElement>("section");
  const signature = band?.querySelector<SVGSVGElement>("svg.hero-signature");
  const letters = signature?.querySelector<SVGPathElement>(
    "[data-signature-letters]",
  );
  return canvas && band && signature && letters
    ? { canvas, band, signature, letters }
    : null;
}

/** The letter shapes, rasterised at their laid-out size, as dots. */
function sampleSignature(hero: Hero, origin: DOMRect): number[] {
  const box = hero.signature.getBoundingClientRect();
  const width = Math.ceil(box.width);
  const height = Math.ceil(box.height);
  if (width === 0 || height === 0) return [];
  const scratch = document.createElement("canvas");
  scratch.width = width;
  scratch.height = height;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D context for sampling");
  const scale = box.width / VIEWBOX.width;
  ctx.setTransform(scale, 0, 0, scale, -VIEWBOX.x * scale, -VIEWBOX.y * scale);
  ctx.fill(new Path2D(hero.letters.getAttribute("d") ?? ""));
  const points = sampleMask(
    ctx.getImageData(0, 0, width, height).data,
    width,
    height,
    PITCH,
  );
  const dx = box.left - origin.left;
  const dy = box.top - origin.top;
  for (let i = 0; i < points.length; i += 2) {
    points[i] = (points[i] ?? 0) + dx;
    points[i + 1] = (points[i + 1] ?? 0) + dy;
  }
  return points;
}

function gridPoints(width: number, height: number): Float32Array {
  const points: number[] = [];
  for (let y = GRID_PITCH / 2; y < height; y += GRID_PITCH) {
    for (let x = GRID_PITCH / 2; x < width; x += GRID_PITCH) points.push(x, y);
  }
  return Float32Array.from(points);
}

let teardown: (() => void) | null = null;

export function teardownHeroDots(): void {
  teardown?.();
  teardown = null;
}

export function initHeroDots(): void {
  const hero = findHero();
  if (!hero || hero.canvas.dataset.initialised === "true") return;
  hero.canvas.dataset.initialised = "true";
  teardownHeroDots();

  try {
    start(hero);
  } catch {
    // The canvas cannot run here: show the SVG signature instead.
    hero.canvas.hidden = true;
    hero.signature.classList.remove("hero-signature");
    teardownHeroDots();
  }
}

function start(hero: Hero): void {
  const { canvas, band } = hero;
  // Rendered hidden, so it has no size until shown.
  canvas.hidden = false;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D context");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let dots = createDots([]);
  let grid: Float32Array = new Float32Array(0);
  let ink = "";
  let gridInk = "";
  let pointer: Point | null = null;
  let lastPointer: Point = { x: 0, y: 0 };
  /** Eases to 1 while the pointer is over the band, to 0 after it leaves. */
  let presence = 0;
  let frame = 0;
  let lastTime = 0;
  let visible = true;

  const readColours = () => {
    const style = getComputedStyle(canvas);
    ink = style.getPropertyValue("--color-text-primary").trim();
    gridInk = style.getPropertyValue("--color-text-tertiary").trim();
  };

  const layout = () => {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    dots = createDots(sampleSignature(hero, box));
    grid = gridPoints(width, height);
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // The grid: one path at rest; dots near the pointer drawn one by one.
    ctx.fillStyle = gridInk;
    ctx.globalAlpha = GRID_ALPHA;
    ctx.beginPath();
    const near: number[] = [];
    for (let i = 0; i < grid.length; i += 2) {
      const x = grid[i] ?? 0;
      const y = grid[i + 1] ?? 0;
      if (
        presence > 0 &&
        Math.hypot(x - lastPointer.x, y - lastPointer.y) < GRID_REACH
      ) {
        near.push(x, y);
        continue;
      }
      ctx.moveTo(x + GRID_RADIUS, y);
      ctx.arc(x, y, GRID_RADIUS, 0, Math.PI * 2);
    }
    ctx.fill();
    for (let i = 0; i < near.length; i += 2) {
      const x = near[i] ?? 0;
      const y = near[i + 1] ?? 0;
      const dx = x - lastPointer.x;
      const dy = y - lastPointer.y;
      const d = Math.hypot(dx, dy) || 1;
      const t = (1 - d / GRID_REACH) * presence;
      ctx.globalAlpha = GRID_ALPHA + (1 - GRID_ALPHA) * t;
      ctx.beginPath();
      ctx.arc(
        x + (dx / d) * GRID_PUSH * t,
        y + (dy / d) * GRID_PUSH * t,
        GRID_RADIUS,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // The signature.
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.beginPath();
    const { pos } = dots;
    for (let i = 0; i < pos.length; i += 2) {
      const x = pos[i] ?? 0;
      const y = pos[i + 1] ?? 0;
      ctx.moveTo(x + DOT_RADIUS, y);
      ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
    }
    ctx.fill();
  };

  const tick = (now: number) => {
    const dt = lastTime ? Math.min((now - lastTime) / FRAME_MS, 3) : 1;
    lastTime = now;
    const target = pointer ? 1 : 0;
    presence += (target - presence) * Math.min(1, 0.15 * dt);
    const easing = Math.abs(target - presence) > 0.01;
    const moving = step(dots, pointer, dt);
    if (moving || easing) {
      draw();
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    lastTime = 0;
    presence = target;
    if (!pointer) rest(dots);
    draw();
  };

  const run = () => {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };

  readColours();
  layout();
  draw();

  const cleanups: (() => void)[] = [];
  const listen = (
    target: EventTarget,
    type: string,
    handler: (event: Event) => void,
  ) => {
    target.addEventListener(type, handler, { passive: true });
    cleanups.push(() => target.removeEventListener(type, handler));
  };

  listen(document, "themechange", () => {
    readColours();
    if (!frame) draw();
  });

  let resizeTimer = 0;
  const resized = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      stop();
      pointer = null;
      presence = 0;
      layout();
      draw();
    }, RESIZE_QUIET_MS);
  });
  // The signature is sized in rem, so text zoom resizes it without the band.
  resized.observe(band);
  resized.observe(hero.signature);
  cleanups.push(() => {
    resized.disconnect();
    clearTimeout(resizeTimer);
  });

  // Only a real mouse or trackpad: on a phone the dots are a still picture,
  // every time. Some Android phones claim hover, so a fine pointer is required too.
  if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const onMove = (event: Event) => {
      const { clientX, clientY, pointerType } = event as PointerEvent;
      // A finger here is starting a scroll: the browser cancels it a few
      // moves in, so the dots would jump and snap back under the page.
      if (pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: clientX - box.left, y: clientY - box.top };
      lastPointer = pointer;
      run();
    };
    const onLeave = () => {
      pointer = null;
      run();
    };
    listen(band, "pointermove", onMove);
    listen(band, "pointerleave", onLeave);
    listen(band, "pointercancel", onLeave);

    // Off screen, everything stops; back on screen, an interrupted
    // animation picks up where it was. Nothing wakes for a hero at rest.
    let paused = false;
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (!visible && frame) {
        stop();
        paused = true;
      } else if (visible && paused) {
        paused = false;
        run();
      }
    });
    seen.observe(band);
    cleanups.push(() => seen.disconnect());
  }

  teardown = () => {
    stop();
    for (const cleanup of cleanups) cleanup();
  };
}
