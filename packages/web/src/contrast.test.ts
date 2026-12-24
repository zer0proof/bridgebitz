import { describe, expect, it } from "vitest";

/**
 * The fixed felt green, contrast-validated (ADR-0002 item 6): the one
 * shipped palette's WCAG 2.x ratios, computed here from the same hex
 * values app.css draws, so the "validated to AA" claim is a checked
 * fact rather than a comment. Text pairs must clear 4.5:1, non-text
 * UI (focus rings, playable edges, card boundaries, indicator dots)
 * 3:1. If app.css ever changes a color, change it here in the same
 * commit — or better, don't: later palettes arrive pre-validated.
 */

/** sRGB channel → its linear-light component (WCAG 2.x definition). */
function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(red: number, green: number, blue: number): number {
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function ratio(
  foreground: [number, number, number],
  background: [number, number, number],
): number {
  const l1 = luminance(...foreground);
  const l2 = luminance(...background);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Alpha over a solid background, as the browser composites it. */
function blend(
  [red, green, blue]: [number, number, number],
  alpha: number,
  over: [number, number, number],
): [number, number, number] {
  return [
    alpha * red + (1 - alpha) * over[0],
    alpha * green + (1 - alpha) * over[1],
    alpha * blue + (1 - alpha) * over[2],
  ];
}

const hex = (value: string): [number, number, number] => [
  Number.parseInt(value.slice(1, 3), 16),
  Number.parseInt(value.slice(3, 5), 16),
  Number.parseInt(value.slice(5, 7), 16),
];

// The locked palette (app.css).
const FELT = hex("#1c5b45");
const CHROME = hex("#101922");
const BODY = hex("#15222b"); // the light end of the body gradient
const AMBER = hex("#f0b429"); // focus ring, playable edge, winner ring
const NEAR_WHITE = hex("#f2f0e6"); // text drawn on the felt

interface Case {
  readonly name: string;
  readonly foreground: [number, number, number];
  readonly background: [number, number, number];
  readonly minimum: number;
}

const CASES: readonly Case[] = [
  {
    name: "near-white text on the felt (call symbols, scores)",
    foreground: NEAR_WHITE,
    background: FELT,
    minimum: 4.5,
  },
  {
    name: "seat labels (72% white blended) on the felt",
    foreground: blend([242, 250, 245], 0.72, FELT),
    background: FELT,
    minimum: 4.5,
  },
  {
    name: "turn-lit seat label on the felt",
    foreground: hex("#ffd98a"),
    background: FELT,
    minimum: 4.5,
  },
  {
    name: "dealer tag on the felt",
    foreground: hex("#f0d78a"),
    background: FELT,
    minimum: 4.5,
  },
  {
    name: "trick number on its darkened pill (45% black over felt)",
    foreground: NEAR_WHITE,
    background: blend([0, 0, 0], 0.45, FELT),
    minimum: 4.5,
  },
  {
    name: "amber focus ring / playable edge / winner ring on the felt",
    foreground: AMBER,
    background: FELT,
    minimum: 3,
  },
  {
    name: "a played white card's boundary against the felt",
    foreground: hex("#ffffff"),
    background: FELT,
    minimum: 3,
  },
  {
    name: "a dimmed card (brightness 0.93) against the felt",
    foreground: [255 * 0.93, 255 * 0.93, 255 * 0.93],
    background: FELT,
    minimum: 3,
  },
  {
    name: "near-white text on the chrome (top bar, modals)",
    foreground: NEAR_WHITE,
    background: CHROME,
    minimum: 4.5,
  },
  {
    name: "vulnerable word on the chrome",
    foreground: hex("#ff8a8a"),
    background: CHROME,
    minimum: 4.5,
  },
  {
    name: "vulnerable dot border on the chrome",
    foreground: hex("#c33c3c"),
    background: CHROME,
    minimum: 3,
  },
  {
    name: "status/narration line on the body gradient's light end",
    foreground: hex("#9db1c5"),
    background: BODY,
    minimum: 4.5,
  },
];

describe("the fixed palette validates to WCAG AA (ADR-0002 item 6)", () => {
  for (const { name, foreground, background, minimum } of CASES) {
    it(`${name} — at least ${minimum}:1`, () => {
      const value = ratio(foreground, background);
      expect(
        value,
        `${name}: expected ≥ ${minimum}:1, got ${value.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(minimum);
    });
  }

  it("keeps the documented headline ratios exact", () => {
    expect(ratio(NEAR_WHITE, FELT)).toBeCloseTo(6.98, 1);
    expect(ratio(AMBER, FELT)).toBeCloseTo(4.28, 1);
  });
});
