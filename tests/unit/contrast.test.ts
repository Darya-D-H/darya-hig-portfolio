import { describe, expect, it } from "vitest";
import { palettes, ratio } from "../../scripts/contrast.mjs";

const css = `
@theme static {
  --color-canvas: #ffffff;
  --color-white: #ffffff;
}
@layer base {
  :root {
    @variant dark {
      color-scheme: dark;
      --color-canvas: #000000;
      --color-nav-bg: rgb(22 22 23 / 0.72);
    }
  }
}
`;

describe("contrast palettes", () => {
  it("keeps the dark block's values out of the light palette", () => {
    expect(palettes(css).light.canvas).toBe("#ffffff");
  });

  it("lays the dark block over the light palette", () => {
    const { dark } = palettes(css);
    expect(dark.canvas).toBe("#000000");
    expect(dark.white).toBe("#ffffff");
  });

  it("fails loudly when the dark block is missing", () => {
    expect(() => palettes("--color-canvas: #ffffff;")).toThrow(/@variant dark/);
  });
});

describe("ratio", () => {
  it("is 21:1 for black on white, either way round", () => {
    expect(ratio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(ratio("#ffffff", "#000000")).toBeCloseTo(21);
  });
});
