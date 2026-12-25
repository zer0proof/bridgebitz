/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The focus-ring visibility lock (⑨ review nitpick 2): the playable
 * cards' own amber edge (#25's `.hand:not(.quiet) .card.playable`)
 * outweighed the old `.card:focus-visible` rule, so the focused legal
 * card looked exactly like its neighbors — an invisible selection.
 *
 * jsdom does not apply stylesheets (and vitest stubs CSS imports,
 * `?raw` included), so this reads the source and locks the two facts
 * that make the ring win: the focus rule ties the playable rule's four
 * class weights, and sits later in the file.
 */

/** The stylesheet as text, from either invocation shape's cwd. */
function readStylesheet(): string {
  for (const candidate of ["src/app.css", "packages/web/src/app.css"]) {
    if (existsSync(candidate)) {
      return readFileSync(candidate, "utf8");
    }
  }
  throw new Error("app.css not found relative to the working directory");
}

describe("the focused legal card shows its focus ring (review nitpick 2)", () => {
  it("the focus rule ties the playable edge's weight and follows it in the file", () => {
    const css = readStylesheet();
    const focus = css.indexOf(".hand .card.face:focus-visible");
    const playable = css.indexOf(".hand:not(.quiet) .card.playable");
    expect(focus).toBeGreaterThan(-1);
    expect(playable).toBeGreaterThan(-1);
    expect(focus).toBeGreaterThan(playable);
  });
});
