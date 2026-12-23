/**
 * The pluggable brain contract (spec §2; v1 step ⑤, ticket #13).
 *
 * A brain is the AI seam: pure, synchronous, deterministic, and fed
 * only a `SeatView` — own hand plus public state, never a hidden hand
 * (enforced structurally: `SeatView` simply does not carry them). A
 * stronger engine — a WASM double-dummy solver, say — must satisfy
 * the same signature later, with `config.level` choosing strength.
 *
 * Explanations are first-class (spec §2): every call — passes included
 * — returns a convention-grounded explanation the log records and the
 * UI renders. Out-of-book decisions keep the transparent v1 wording
 * ("no system rule — v1 passes by design") and land in an internal gap
 * log for testing (spec §5.9).
 */

import type { Call } from "./auction";
import { decideBid } from "./bidding-brain";
import { SAYC_BASIC } from "./bidding-table";
import type { Card, Seat } from "./cards";
import { decidePlay } from "./play-brain";
import type { SeatView } from "./rubber";

/** The pluggable-AI seam (spec §2). */
export interface Brain {
  readonly name: string;
  bid(view: SeatView): { call: Call; explanation: string };
  play(view: SeatView): Card;
}

export interface BrainConfig {
  readonly name: string;
  /** v1 ships exactly one level: `basic` (spec §2). */
  readonly level: "basic";
  readonly options?: Record<string, unknown>;
}

/** One out-of-book decision, for the internal gap log (spec §5.9). */
export interface GapRecord {
  readonly phase: "auction" | "play";
  readonly seat: Seat;
  /** Where in the deal it happened: call # / trick #. */
  readonly at: string;
  readonly marker: string;
}

/**
 * The v1 brain: SAYC-basic bidding over the declarative table plus the
 * heuristic card play. `playExplained` extends the locked `Brain`
 * interface additively so the AutoDriver can log play reasons.
 */
export interface BasicBrain extends Brain {
  playExplained(view: SeatView): { card: Card; explanation: string };
  /** Every out-of-book decision so far, in order (for tests). */
  gapLog(): GapRecord[];
}

export function createBrain(config: BrainConfig): BasicBrain {
  if (config.level !== "basic") {
    throw new Error(`createBrain: unknown level "${config.level}"`);
  }
  const gaps: GapRecord[] = [];
  const name = config.name;

  return {
    name,

    bid(view) {
      const decision = decideBid(view, SAYC_BASIC);
      if (decision.gap !== undefined) {
        const calls = view.auction[view.auction.length - 1]?.calls.length ?? 0;
        gaps.push({
          phase: "auction",
          seat: view.seat,
          at: `call #${calls + 1}`,
          marker: decision.gap,
        });
      }
      return { call: decision.call, explanation: decision.explanation };
    },

    play(view) {
      return this.playExplained(view).card;
    },

    playExplained(view) {
      const decision = decidePlay(view);
      if (decision.gap !== undefined) {
        gaps.push({
          phase: "play",
          seat: view.seat,
          at: `trick #${view.play.length}`,
          marker: decision.gap,
        });
      }
      return { card: decision.card, explanation: decision.explanation };
    },

    gapLog() {
      return [...gaps];
    },
  };
}
