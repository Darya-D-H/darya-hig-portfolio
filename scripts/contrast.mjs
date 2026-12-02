// @ts-check
/// <reference types="node" />
// node scripts/contrast.mjs
//
// Recomputes both contrast tables in docs/02-design-tokens.md, light (§1) and
// dark (§1a), from the colours actually in src/styles/global.css, and exits
// non-zero if any ratio or verdict differs from the documented one. CI runs
// it in the verify job. The ratio maths is the WCAG 2.x formula from
// docs/07-test-plan.md §5.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** @param {number} c */
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

/** @param {string} hex */
const L = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * lin((n >> 16) & 255) +
    0.7152 * lin((n >> 8) & 255) +
    0.0722 * lin(n & 255)
  );
};

/**
 * @param {string} a
 * @param {string} b
 */
export const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)];
  const [hi, lo] = [Math.max(x, y), Math.min(x, y)];
  return (hi + 0.05) / (lo + 0.05);
};

/** Normal text needs 4.5:1; a focus ring or other UI part needs 3:1. */
const NORMAL_TEXT = 4.5;
const UI = 3;

/**
 * The documented tables, row for row: foreground, background, ratio, and the
 * threshold when it is not normal text. A token name resolves against
 * global.css; a literal hex is a value that is deliberately not a token.
 * @typedef {[string, string, number, number?]} Row
 */

/** @type {Row[]} */
const LIGHT = [
  ["ink", "canvas", 16.83],
  ["ink", "section", 15.46],
  ["ink-secondary", "canvas", 5.07],
  ["ink-secondary", "section", 4.66],
  ["ink-tertiary", "canvas", 3.62],
  ["ink-tertiary", "section", 3.33],
  ["white", "accent", 4.7],
  ["accent", "canvas", 4.7],
  ["accent", "section", 4.31],
  ["white", "accent-hover", 5.38],
  ["white", "#0077ed", 4.32], // apple.com's hover blue, rejected
  ["link", "canvas", 5.57],
  ["link", "section", 5.11],
  ["ink-strong", "canvas", 21],
  // Tinted button: the accent at 0.10 and 0.14 alpha composited over white.
  ["link", "#e6f1fc", 4.86],
  ["link", "#dbebfb", 4.58],
  ["link", "#d6e8fb", 4.45], // 0.16, the first-draft hover, rejected
];

/** @type {Row[]} */
const DARK = [
  ["ink", "canvas", 19.29],
  ["ink", "section", 16.61],
  ["ink-secondary", "canvas", 5.8],
  ["ink-secondary", "section", 4.99],
  ["ink-tertiary", "canvas", 4.14],
  ["ink-tertiary", "section", 3.57],
  ["link", "canvas", 6.96],
  ["link", "section", 6],
  // Tinted button: the accent at 0.16 and 0.24 alpha composited over black.
  ["link", "#001224", 6.26],
  ["link", "#001b36", 5.76],
  ["white", "accent", 4.7],
  ["accent", "canvas", 4.47, UI], // focus ring
  ["accent", "section", 3.85, UI], // focus ring on section bands
];

/**
 * The light and dark palettes in global.css. Light is every `--color-*` hex
 * outside the `@variant dark` block; dark is light with that block's values
 * on top, so a token the dark theme leaves alone keeps its light value.
 * @param {string} css
 */
export function palettes(css) {
  const block = css.match(/@variant dark\s*\{([^}]*)\}/);
  if (!block) throw new Error("No `@variant dark { … }` block in global.css");
  /** @param {string} text */
  const read = (text) => {
    /** @type {Record<string, string>} */
    const found = {};
    for (const [, name, hex] of text.matchAll(
      /--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi,
    )) {
      found[String(name)] = String(hex).toLowerCase();
    }
    return found;
  };
  const light = read(css.replace(block[0], ""));
  return { light, dark: { ...light, ...read(block[1] ?? "") } };
}

/**
 * Prints one table and returns how many rows differ from the doc.
 * @param {string} title
 * @param {Row[]} rows
 * @param {Record<string, string>} palette
 */
function check(title, rows, palette) {
  /** @param {string} ref */
  const resolve = (ref) => {
    const hex = ref.startsWith("#") ? ref : palette[ref];
    if (!hex) throw new Error(`--color-${ref} is not in global.css`);
    return hex;
  };

  let mismatches = 0;
  console.log(`\n${title}\n`);
  console.log("| Foreground | Background | Ratio   | Needs | Verdict |");
  console.log("| ---------- | ---------- | ------- | ----- | ------- |");
  for (const [fg, bg, documented, needs = NORMAL_TEXT] of rows) {
    const [fgHex, bgHex] = [resolve(fg), resolve(bg)];
    const value = ratio(fgHex, bgHex);
    const rounded = Math.round(value * 100) / 100;
    const verdict = value >= needs ? "pass" : "fail";
    const ok =
      rounded === documented &&
      verdict === (documented >= needs ? "pass" : "fail");
    if (!ok) mismatches += 1;
    console.log(
      `| \`${fgHex}\`  | \`${bgHex}\`  | ${rounded.toFixed(2).padStart(5)}:1 | ${String(needs).padEnd(5)} | ${verdict.padEnd(7)} |${ok ? "" : ` MISMATCH, doc says ${documented}:1`}`,
    );
  }
  return mismatches;
}

function main() {
  const { light, dark } = palettes(
    readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8"),
  );
  const mismatches =
    check("Light (§1)", LIGHT, light) + check("Dark (§1a)", DARK, dark);

  if (mismatches > 0) {
    console.error(`\n${mismatches} row(s) differ from the documented tables.`);
    process.exitCode = 1;
  } else {
    console.log("\nEvery row matches docs/02-design-tokens.md §1 and §1a.");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
