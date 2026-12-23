/**
 * The AutoDriver (spec §2; v1 step ⑤, ticket #13).
 *
 * The second client of the engine, beside the UI: whenever it is an AI
 * seat's turn, the driver invokes that seat's registered brain and
 * submits its action exactly as the UI would for South — human and AI
 * actions are indistinguishable in the log, AI calls carrying their
 * explanations.
 *
 * **Who controls whom.** During the auction a seat speaks for itself.
 * During card play the declarer plays both hands (#4 §5.1): the seat
 * about to act is the dummy's whenever the dummy is up, but the brain
 * consulted is the *declarer's*, given the *declarer's view* — the
 * only SeatView holding both declaring hands. Control therefore routes
 * by `controllerOf`: the declarer controls the dummy. The human is to
 * act whenever their controller turn comes — as declarer that includes
 * the dummy's cards; when the human *is* dummy (an AI declares), the
 * AI declarer plays the human's cards and the driver does not stop.
 */

import type { BasicBrain, Brain } from "./brain";
import { partnerOf, type Seat } from "./cards";
import type { Rubber, StepResult } from "./rubber";

/** Enough actions for any rubber a brain can actually produce. */
const ACTION_GUARD = 10_000;

export interface AutoDriverOptions {
  readonly rubber: Rubber;
  /** The seat the human plays; null drives every seat (tests). */
  readonly human: Seat | null;
  /** A brain per seat, or one brain shared by every seat. */
  readonly brains: Partial<Record<Seat, Brain>> | Brain;
}

export interface AutoDriver {
  /** Drive AI actions until the human must act (or the rubber halts). */
  run(): StepResult;
  /** Drive at most one AI action; a no-op when the human is to act. */
  tick(): StepResult;
}

export function createAutoDriver(options: AutoDriverOptions): AutoDriver {
  const { rubber, human } = options;
  const brains: Record<Seat, Brain> = normalizeBrains(options.brains);
  let actions = 0;

  function humanControls(seat: Seat, result: StepResult): boolean {
    return human !== null && controllerOf(seat, result) === human;
  }

  function tick(): StepResult {
    const status = rubber.status();
    const actor = status.actor;
    if (actor === null || status.phase === "complete") {
      return status;
    }
    if (humanControls(actor, status)) {
      return status; // the human is to act
    }

    actions += 1;
    if (actions > ACTION_GUARD) {
      throw new Error(
        "AutoDriver: exceeded the action guard — a brain is misbehaving",
      );
    }

    if (status.phase === "play") {
      // The declarer's brain plays both hands, from the declarer's view.
      const controller = controllerOf(actor, status);
      const brain = brains[controller];
      const view = rubber.view(controller);
      if (isExplained(brain)) {
        const decision = brain.playExplained(view);
        return rubber.step({
          type: "play",
          card: decision.card,
          explanation: decision.explanation,
        });
      }
      return rubber.step({ type: "play", card: brain.play(view) });
    }

    const brain = brains[actor];
    const decision = brain.bid(rubber.view(actor));
    return rubber.step({
      type: "call",
      call: decision.call,
      explanation: decision.explanation,
    });
  }

  return {
    run() {
      for (;;) {
        const status = rubber.status();
        const actor = status.actor;
        if (
          actor === null ||
          status.phase === "complete" ||
          humanControls(actor, status)
        ) {
          return status;
        }
        tick();
      }
    },
    tick,
  };
}

function normalizeBrains(
  brains: Partial<Record<Seat, Brain>> | Brain,
): Record<Seat, Brain> {
  if ("bid" in brains && "play" in brains) {
    return { N: brains, E: brains, S: brains, W: brains };
  }
  const bySeat = brains as Partial<Record<Seat, Brain>>;
  for (const seat of ["N", "E", "S", "W"] as const) {
    if (bySeat[seat] === undefined) {
      throw new Error(`createAutoDriver: no brain registered for ${seat}`);
    }
  }
  return bySeat as Record<Seat, Brain>;
}

/**
 * The seat whose brain chooses the play for `seat` right now: during card
 * play the declarer controls the dummy (spec §2; #4 §5.1). Exported for
 * the UI, which needs the same routing to know which hand the human
 * plays from — one home for the "declarer plays dummy" rule, not two.
 */
export function controllerOf(seat: Seat, result: StepResult): Seat {
  if (result.phase !== "play" || result.contract === null) {
    return seat;
  }
  return seat === partnerOf(result.contract.declarer)
    ? result.contract.declarer
    : seat;
}

/** The driver logs play reasons when the brain offers them. */
function isExplained(brain: Brain): brain is BasicBrain {
  return "playExplained" in brain && typeof brain.playExplained === "function";
}
