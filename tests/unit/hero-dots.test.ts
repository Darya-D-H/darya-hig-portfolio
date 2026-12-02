import { describe, expect, it } from "vitest";
import {
  createDots,
  REPEL_RADIUS,
  sampleMask,
  SETTLE_DISTANCE,
  step,
} from "@/lib/hero-dots";

/** RGBA pixels with an opaque square of `side` at the top left. */
function square(size: number, side: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) rgba[(y * size + x) * 4 + 3] = 255;
  }
  return rgba;
}

describe("sampleMask", () => {
  it("turns a filled 40px square at pitch 4 into 100 dots", () => {
    expect(sampleMask(square(64, 40), 64, 64, 4)).toHaveLength(200);
  });

  it("finds no dots in an empty shape", () => {
    expect(sampleMask(square(64, 0), 64, 64, 4)).toEqual([]);
  });
});

describe("step: repel", () => {
  it("moves a dot that sits under the pointer", () => {
    const dots = createDots([50, 50]);
    step(dots, { x: 50, y: 50 }, 1);
    expect(dots.pos[1]).toBeLessThan(50);
  });

  it("leaves a dot exactly at the radius alone", () => {
    const dots = createDots([50, 50]);
    expect(step(dots, { x: 50 + REPEL_RADIUS, y: 50 }, 1)).toBe(false);
    expect([...dots.pos]).toEqual([50, 50]);
  });
});

describe("step: spring", () => {
  /** Runs a dot displaced by 40px until it settles; frames and overshoot. */
  function settle(dt: number) {
    const dots = createDots([0, 0]);
    dots.pos[0] = 40;
    let frames = 0;
    let overshoot = 0;
    while (step(dots, null, dt) && frames < 1000) {
      frames += dt;
      overshoot = Math.max(overshoot, -(dots.pos[0] ?? 0));
    }
    return { frames, overshoot, distance: Math.abs(dots.pos[0] ?? 0) };
  }

  it("settles within 0.1px in under 60 frames without overshooting 1px", () => {
    const { frames, overshoot, distance } = settle(1);
    expect(frames).toBeLessThan(60);
    expect(overshoot).toBeLessThanOrEqual(1);
    expect(distance).toBeLessThan(SETTLE_DISTANCE);
  });

  it("scales by frame time: two 8ms steps land near one 16ms step", () => {
    const one = createDots([0, 0]);
    const two = createDots([0, 0]);
    one.pos[0] = two.pos[0] = 20;
    step(one, null, 1);
    step(two, null, 0.5);
    step(two, null, 0.5);
    expect(two.pos[0]).toBeCloseTo(one.pos[0] ?? 0, 0);
  });
});
