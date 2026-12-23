/**
 * The action protocol shared by every engine surface (v1 step ④).
 *
 * One home for what `step` accepts and what the append-only log records,
 * so the auction module stays about calls, the play module about tricks,
 * and neither imports the other. Step ② shipped calls only; step ④
 * makes the unions additive — a client written against calls keeps
 * compiling and keeps seeing `kind: "call"` log entries.
 */

import type { Call, CallAction } from "./auction";
import type { Card, Seat } from "./cards";

/** What `step` accepts for a call; the seat is the current actor. */
export interface CallInput {
  readonly type: "call";
  readonly call: Call;
  /** Convention explanation; supplied by AI brains (v1 step ⑤). */
  readonly explanation?: string;
}

/** What `step` accepts for a card; the seat is the current actor. */
export interface PlayInput {
  readonly type: "play";
  readonly card: Card;
  /** Convention/gap explanation; supplied by AI brains (v1 step ⑤). */
  readonly explanation?: string;
}

/** What `step` accepts and what `view(seat).legal` projects. */
export type LegalAction = CallInput | PlayInput;

/** One played card in the append-only action log. */
export interface PlayAction {
  readonly kind: "play";
  readonly seat: Seat;
  readonly card: Card;
  /** Convention/gap explanation; supplied by AI brains (v1 step ⑤). */
  readonly explanation?: string;
}

/** The complete, append-only action log: every call and every card. */
export type Action = CallAction | PlayAction;
