import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createAutoDriver } from "./auto-driver";
import { SAYC_BASIC } from "./bidding-table";
import { type BasicBrain, createBrain } from "./brain";
import { createRubber, type SeatView } from "./rubber";

/**
 * The brain contract (spec §8), over generated deals: brains return
 * only actions from `view.legal` — enforced end to end by driving full
 * all-AI rubbers through the validating engine — they are
 * deterministic given the same view, every AI call carries a non-empty
 * explanation, and out-of-book decisions emit the gap marker.
 */

const arbSeed = fc
  .string({ minLength: 1, maxLength: 12 })
  .filter((seed) => seed.length > 0);

function exhibitionBrain(): BasicBrain {
  return createBrain({ name: "contract-basic", level: "basic" });
}

describe("brain contract (over generated all-AI rubbers)", () => {
  it(
    "drives legal-only, explained, deterministic rubbers",
    { timeout: 120_000 },
    () =>
      fc.assert(
        fc.property(arbSeed, (seed) => {
          const brain = exhibitionBrain();
          const rubber = createRubber(seed);
          const driver = createAutoDriver({
            rubber,
            human: null,
            brains: brain,
          });

          // Every AI action passed the engine's legality gate: `step`
          // throws on anything not in `legalActions()` at that point.
          const status = driver.run();
          expect(status.phase).toBe("complete");
          expect(rubber.scoresheet().rubberWinner).not.toBeNull();

          // Every logged action carries a non-empty explanation.
          for (const action of rubber.log()) {
            expect((action.explanation ?? "").length).toBeGreaterThan(0);
          }

          // Same seed + same brains ⇒ the identical game, always.
          const replayRubber = createRubber(seed);
          const replayDriver = createAutoDriver({
            rubber: replayRubber,
            human: null,
            brains: exhibitionBrain(),
          });
          replayDriver.run();
          expect(replayRubber.serialize().log).toEqual(rubber.serialize().log);
          expect(replayRubber.scoresheet()).toEqual(rubber.scoresheet());

          // Out-of-book gaps: whenever the transparent wording shows up
          // in the log, the internal gap log recorded it.
          const outOfBook = rubber
            .log()
            .some(
              (action) => action.explanation === SAYC_BASIC.bounds.outOfBook,
            );
          if (outOfBook) {
            expect(brain.gapLog().length).toBeGreaterThan(0);
          }
        }),
        { numRuns: 12, endOnFailure: true },
      ),
  );

  it("holds on fixed regression seeds too", () => {
    for (const seed of ["alpha", "bridge-bitz", "v1-⑤", "0", "♠♥♦♣"]) {
      const rubber = createRubber(seed);
      const driver = createAutoDriver({
        rubber,
        human: null,
        brains: exhibitionBrain(),
      });
      const status = driver.run();
      expect(status.phase).toBe("complete");
    }
  });
});

describe("determinism given a view", () => {
  it("returns the identical call when asked twice", () => {
    const brain = exhibitionBrain();
    const rubber = createRubber("determinism-view");
    const driver = createAutoDriver({
      rubber,
      human: "S",
      brains: exhibitionBrain(),
    });
    // Drive to South's turn, then interrogate the same view twice.
    driver.run();
    const view: SeatView = rubber.view("S");
    expect(view.legal.length).toBeGreaterThan(0);

    const first = brain.bid(view);
    const second = brain.bid(view);
    expect(second).toEqual(first);

    // A second brain, built from the same config, agrees exactly.
    const twin = exhibitionBrain();
    expect(twin.bid(view)).toEqual(first);
  });

  it("agrees with itself on a play view too", () => {
    const brain = exhibitionBrain();
    const rubber = createRubber("determinism-play");
    const driver = createAutoDriver({
      rubber,
      human: null,
      brains: brain,
    });
    // Drive into card play, freeze the actor's view, replay it.
    for (;;) {
      const status = driver.tick();
      if (status.phase === "play" && status.actor !== null) {
        const view = rubber.view(status.actor);
        expect(view.play.length).toBeGreaterThan(0);
        const first = brain.playExplained(view);
        const second = brain.playExplained(view);
        expect(second).toEqual(first);
        return;
      }
      if (status.phase === "complete") {
        return; // the seed never reached card play (pass-outs)
      }
    }
  });
});

describe("brain configuration", () => {
  it("rejects an unknown level", () => {
    expect(() =>
      createBrain({ name: "bad", level: "superhuman" as "basic" }),
    ).toThrow(/unknown level/);
  });

  it("names itself and starts with an empty gap log", () => {
    const brain = createBrain({ name: "named", level: "basic" });
    expect(brain.name).toBe("named");
    expect(brain.gapLog()).toEqual([]);
  });
});
