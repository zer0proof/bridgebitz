/**
 * The live-rubber autosave (v1 step ⑩), unit level: the localStorage
 * shape `(seed, action log, scoresheet)` round-trips, and a corrupted,
 * missing, or unavailable save never blocks the table — `readSave`
 * returns null and the caller deals fresh.
 */

import { createRubber, type RubberSave } from "@bridgebitz/engine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearSave, readSave, writeSave } from "./save";

const KEY = "bridgebitz:rubber-save";

function sampleSave(): RubberSave {
  return createRubber("save-unit-seed").serialize();
}

describe("the rubber autosave (v1 step ⑩)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips a serialized rubber", () => {
    const save = sampleSave();
    writeSave(save);
    expect(readSave()).toEqual(save);
  });

  it("reads null when nothing is saved", () => {
    expect(readSave()).toBeNull();
  });

  it("clears", () => {
    writeSave(sampleSave());
    clearSave();
    expect(readSave()).toBeNull();
  });

  it("reads null on corrupt JSON", () => {
    localStorage.setItem(KEY, "{not json");
    expect(readSave()).toBeNull();
  });

  it("reads null on a wrongly shaped save", () => {
    localStorage.setItem(KEY, JSON.stringify({ seed: 7, log: "calls" }));
    expect(readSave()).toBeNull();
    localStorage.setItem(
      KEY,
      JSON.stringify({ seed: "s", log: [], scoresheet: { games: "no" } }),
    );
    expect(readSave()).toBeNull();
  });

  it("survives unavailable storage: writes swallow, reads return null", () => {
    const get = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("storage unavailable");
      });
    const set = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage unavailable");
      });
    expect(readSave()).toBeNull();
    expect(() => writeSave(sampleSave())).not.toThrow();
    expect(() => clearSave()).not.toThrow();
    get.mockRestore();
    set.mockRestore();
  });
});
