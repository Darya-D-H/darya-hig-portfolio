import { describe, expect, it } from "vitest";
import { dotAt } from "@/lib/page-loader";

const FAR = 1000;

describe("dotAt: ripple", () => {
  it("keeps every dot faintly visible before the wash", () => {
    for (let d = 0; d < FAR; d += 37) {
      const { alpha } = dotAt(d, 500, -1, FAR);
      expect(alpha).toBeGreaterThanOrEqual(0.12);
      expect(alpha).toBeLessThanOrEqual(1);
    }
  });

  it("moves the rings outward over time", () => {
    // A crest at d moves to a larger d a moment later.
    const crest = (t: number): number => {
      let best = 100;
      for (let d = 100; d < 360; d += 1)
        if (dotAt(d, t, -1, FAR).alpha > dotAt(best, t, -1, FAR).alpha)
          best = d;
      return best;
    };
    expect(crest(100)).toBeGreaterThan(crest(0));
  });
});

describe("dotAt: wash", () => {
  it("clears the dots well behind the front", () => {
    expect(dotAt(100, 0, 400, FAR).alpha).toBeLessThan(0.01);
  });

  it("brightens and enlarges the dots on the front", () => {
    const on = dotAt(400, 0, 400, FAR);
    expect(on.alpha).toBeGreaterThan(0.8);
    expect(on.radius).toBeGreaterThan(dotAt(400, 0, -1, FAR).radius);
  });

  it("leaves the dots ahead of the front untouched", () => {
    expect(dotAt(800, 120, 400, FAR)).toEqual(dotAt(800, 120, -1, FAR));
  });
});
