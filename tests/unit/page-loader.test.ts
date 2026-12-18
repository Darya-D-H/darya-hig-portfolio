import { describe, expect, it } from "vitest";
import { dotAt, heightAt } from "@/lib/page-loader";

const FAR = 1000;

describe("heightAt: wobbly water", () => {
  it("stays within the wave's range everywhere", () => {
    for (let dx = -600; dx <= 600; dx += 53)
      for (let dy = -400; dy <= 400; dy += 47) {
        const h = heightAt(dx, dy, 1234);
        expect(Math.abs(h)).toBeLessThanOrEqual(1.05);
      }
  });

  it("bends the rings: one distance, different heights by angle", () => {
    const around = [0, 1, 2, 3].map((i) =>
      heightAt(300 * Math.cos(i * 1.3), 300 * Math.sin(i * 1.3), 0),
    );
    expect(Math.max(...around) - Math.min(...around)).toBeGreaterThan(0.1);
  });

  it("moves over time", () => {
    expect(heightAt(200, 80, 500)).not.toBeCloseTo(heightAt(200, 80, 0), 2);
  });
});

describe("dotAt: ripple", () => {
  it("keeps every dot faintly visible before the wash", () => {
    for (let d = 0; d < FAR; d += 37) {
      const { alpha } = dotAt(d, 0, 500, -1, FAR);
      expect(alpha).toBeGreaterThanOrEqual(0.05);
      expect(alpha).toBeLessThanOrEqual(1);
    }
  });

  it("lifts a dot on a crest and drops it in a trough", () => {
    const at = (dx: number) => ({
      h: heightAt(dx, 0, 0),
      dot: dotAt(dx, 0, 0, -1, FAR),
    });
    for (let dx = 0; dx < 400; dx += 13) {
      const { h, dot } = at(dx);
      if (h > 0.2) expect(dot.lift).toBeLessThan(0);
      if (h < -0.2) expect(dot.lift).toBeGreaterThan(0);
    }
  });
});

describe("dotAt: wash", () => {
  it("clears the dots well behind the front", () => {
    expect(dotAt(100, 0, 0, 400, FAR).alpha).toBeLessThan(0.01);
  });

  it("brightens and enlarges the dots on the front", () => {
    const on = dotAt(400, 0, 0, 400, FAR);
    expect(on.alpha).toBeGreaterThan(0.8);
    expect(on.radius).toBeGreaterThan(dotAt(400, 0, 0, -1, FAR).radius);
  });

  it("leaves the dots ahead of the front untouched", () => {
    expect(dotAt(800, 0, 120, 400, FAR)).toEqual(dotAt(800, 0, 120, -1, FAR));
  });
});
