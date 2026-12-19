import { describe, expect, it } from "vitest";
import { nextStop } from "@/lib/featured-scroll";

// A phone (240 wide) beside 16:10 cards (760 wide), 24px gaps.
const stops = [0, 264, 1048, 1832];

describe("nextStop", () => {
  it("steps to the next slide, whatever its width", () => {
    expect(nextStop(stops, 0, 1, 2000)).toBe(264);
    expect(nextStop(stops, 264, 1, 2000)).toBe(1048);
  });

  it("steps back to the previous slide", () => {
    expect(nextStop(stops, 1048, -1, 2000)).toBe(264);
    expect(nextStop(stops, 600, -1, 2000)).toBe(264);
  });

  it("treats within a pixel as already there", () => {
    expect(nextStop(stops, 263.5, 1, 2000)).toBe(1048);
  });

  it("stays inside the scroll range", () => {
    expect(nextStop(stops, 1048, 1, 1500)).toBe(1500);
    expect(nextStop(stops, 1500, 1, 1500)).toBe(1500);
    expect(nextStop(stops, 0, -1, 1500)).toBe(0);
  });
});
