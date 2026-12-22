import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createRng } from "./rng";

describe("createRng", () => {
  it("is deterministic for the same seed and stream", () => {
    const draws = (rng: () => number) =>
      Array.from({ length: 8 }, () => rng());
    expect(draws(createRng("seed", "deal:1"))).toEqual(
      draws(createRng("seed", "deal:1")),
    );
  });

  it("separates streams, so deal N and deal N+1 shuffle differently", () => {
    const a = createRng("seed", "deal:1");
    const b = createRng("seed", "deal:2");
    const fromA = Array.from({ length: 8 }, () => a());
    const fromB = Array.from({ length: 8 }, () => b());
    expect(fromA).not.toEqual(fromB);
  });

  it("accepts numeric seeds and draws from [0, 1)", () => {
    const rng = createRng(42, "first-dealer");
    for (let i = 0; i < 100; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("produces values in [0, 1) for arbitrary seeds", () => {
    const seedArb = fc.oneof(fc.string({ minLength: 0 }), fc.integer());
    fc.assert(
      fc.property(seedArb, fc.string({ minLength: 1 }), (seed, stream) => {
        const rng = createRng(seed, stream);
        for (let i = 0; i < 20; i++) {
          const value = rng();
          if (value < 0 || value >= 1) return false;
        }
        return true;
      }),
    );
  });
});
