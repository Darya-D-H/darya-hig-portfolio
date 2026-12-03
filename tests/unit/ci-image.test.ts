import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { version } from "@playwright/test/package.json";

// CI runs Playwright inside its own image, which carries the browsers for
// one release. If an `npm install` moves @playwright/test on and the tag
// stays behind, every e2e test fails with "Executable doesn't exist".
describe("the Playwright image in CI", () => {
  for (const file of ["ci.yml", "visual-baselines.yml"]) {
    it(`${file} uses the installed Playwright version`, () => {
      const workflow = readFileSync(`.github/workflows/${file}`, "utf8");
      const tag = /mcr\.microsoft\.com\/playwright:v([\d.]+)-/.exec(workflow);
      expect(tag?.[1]).toBe(version);
    });
  }
});
