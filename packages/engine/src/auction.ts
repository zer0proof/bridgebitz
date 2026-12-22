/**
 * The auction state machine (v1 step ②, ticket #10).
 *
 * Pure functions over an immutable state: `legalCalls` derives what the
 * acting seat may call, `applyCall` advances the auction, and the ending
 * rules derive the contract (or a pass-out). No randomness, no I/O.
 *
 * Engine-enforced v1 auction bounds (spec §5.9 / #4 §4.10):
 *
 * - **Four-beat bound.** A beat is a non-pass call. Each *side* may make at
 *   most four non-pass calls (bids, doubles, redoubles). The uncontested
 *   reading — opening → response → opener's rebid → responder's final — is
 *   exactly the declaring side's four; over interference the budget is
 *   per side, so the overcalled side's normal rules still fit (#4 §4.8).
 *   A side out of budget may only pass.
 *
 * - **Blackwood tail.** Any bid of 4NT opens the tail (4NT is never
 *   quantitative in v1). The asker's partner must answer 5♣/5♦/5♥/5♠;
 *   opponents pass while the tail is open; the asker then passes or places
 *   at the 5/6 level; a place closes the auction to passes ("responder
 *   must pass the sign-off"). An asker's pass ends the tail and normal
 *   rules resume. Doubles and redoubles are barred while the tail is open.
 */

import {
  nextSeat,
  partnerOf,
  type Seat,
  type Side,
  STRAINS,
  type Strain,
  sideOf,
} from "./cards";

export type Doubling = "none" | "X" | "XX";

export type Call =
  | { readonly type: "pass" }
  | { readonly type: "double" }
  | { readonly type: "redouble" }
  | { readonly type: "bid"; readonly level: number; readonly strain: Strain };

export const PASS: Call = { type: "pass" };
export const DOUBLE: Call = { type: "double" };
export const REDOUBLE: Call = { type: "redouble" };

export function bid(level: number, strain: Strain): Call {
  if (!Number.isInteger(level) || level < 1 || level > 7) {
    throw new Error(`bid: level ${level} out of range 1–7`);
  }
  return { type: "bid", level, strain };
}

/** One entry of the append-only action log: a call made by a seat. */
export interface CallAction {
  readonly kind: "call";
  readonly seat: Seat;
  readonly call: Call;
  /** Convention explanation; supplied by AI brains (v1 step ⑤). */
  readonly explanation?: string;
}

/** The log records every action; play actions join at v1 step ④. */
export type Action = CallAction;

/** One deal's auction as public state: dealer, vulnerability, calls. */
export interface AuctionRecord {
  readonly dealer: Seat;
  readonly vulnerability: { readonly NS: boolean; readonly EW: boolean };
  readonly calls: readonly CallAction[];
}

/** What `step` accepts and what `view(seat).legal` projects. */
export interface LegalAction {
  readonly type: "call";
  readonly call: Call;
  readonly explanation?: string;
}

export interface Contract {
  readonly level: number;
  readonly strain: Strain;
  readonly doubling: Doubling;
  readonly declarer: Seat;
}

export interface BlackwoodTail {
  readonly asker: Seat;
  readonly stage: "response" | "place" | "closed";
}

export type AuctionPhase = "auction" | "passed-out" | "complete";

export interface AuctionState {
  readonly dealer: Seat;
  readonly actor: Seat | null;
  readonly calls: readonly CallAction[];
  readonly lastBid: {
    readonly seat: Seat;
    readonly level: number;
    readonly strain: Strain;
  } | null;
  readonly doubling: Doubling;
  readonly lastNonPass: {
    readonly type: "bid" | "double" | "redouble";
    readonly seat: Seat;
  } | null;
  readonly sideNonPass: { readonly NS: number; readonly EW: number };
  readonly tail: BlackwoodTail | null;
  readonly phase: AuctionPhase;
  readonly contract: Contract | null;
}

/** Per-side budget of non-pass calls before the four-beat bound binds. */
const NON_PASS_BUDGET = 4;

const BLACKWOOD_RESPONSES: readonly Call[] = [
  bid(5, "♣"),
  bid(5, "♦"),
  bid(5, "♥"),
  bid(5, "♠"),
];

export function createAuction(dealer: Seat): AuctionState {
  return {
    dealer,
    actor: dealer,
    calls: [],
    lastBid: null,
    doubling: "none",
    lastNonPass: null,
    sideNonPass: { NS: 0, EW: 0 },
    tail: null,
    phase: "auction",
    contract: null,
  };
}

function bidOrder(level: number, strain: Strain): number {
  return (level - 1) * STRAINS.length + STRAINS.indexOf(strain);
}

function isHigherThanLastBid(
  level: number,
  strain: Strain,
  lastBid: AuctionState["lastBid"],
): boolean {
  return (
    lastBid === null ||
    bidOrder(level, strain) > bidOrder(lastBid.level, lastBid.strain)
  );
}

/** Every legal bid above the last bid (the full ladder tail). */
function legalBids(state: AuctionState): Call[] {
  const bids: Call[] = [];
  for (let level = 1; level <= 7; level++) {
    for (const strain of STRAINS) {
      if (isHigherThanLastBid(level, strain, state.lastBid)) {
        bids.push(bid(level, strain));
      }
    }
  }
  return bids;
}

/**
 * The acting seat's legal calls. The tail rules override the base rules
 * whenever a 4NT ask is open; otherwise the base rules apply, gated by
 * the acting side's remaining budget.
 */
export function legalCalls(state: AuctionState): Call[] {
  if (state.phase !== "auction" || state.actor === null) {
    return [];
  }
  const actor = state.actor;
  if (state.tail !== null) {
    return legalCallsInTail(state, actor);
  }
  const side = sideOf(actor);
  const calls: Call[] = [PASS];
  if (state.sideNonPass[side] < NON_PASS_BUDGET) {
    calls.push(...legalBids(state));
    if (
      state.lastBid !== null &&
      state.lastNonPass !== null &&
      state.lastNonPass.type === "bid" &&
      sideOf(state.lastNonPass.seat) !== side &&
      state.doubling === "none"
    ) {
      calls.push(DOUBLE);
    }
    if (
      state.lastBid !== null &&
      state.lastNonPass !== null &&
      state.lastNonPass.type === "double" &&
      sideOf(state.lastNonPass.seat) !== side &&
      sideOf(state.lastBid.seat) === side &&
      state.doubling === "X"
    ) {
      calls.push(REDOUBLE);
    }
  }
  return calls;
}

function legalCallsInTail(state: AuctionState, actor: Seat): Call[] {
  const tail = state.tail;
  if (tail === null) {
    return [];
  }
  if (tail.stage === "response") {
    return actor === partnerOf(tail.asker) ? [...BLACKWOOD_RESPONSES] : [PASS];
  }
  if (tail.stage === "place") {
    if (actor !== tail.asker) {
      return [PASS];
    }
    return [
      PASS,
      ...legalBids(state).filter(
        (call) => call.type === "bid" && (call.level === 5 || call.level === 6),
      ),
    ];
  }
  return [PASS];
}

function deriveContract(state: AuctionState): Contract | null {
  const lastBid = state.lastBid;
  if (lastBid === null) {
    return null;
  }
  const winningSide: Side = sideOf(lastBid.seat);
  const firstInStrain = state.calls.find(
    (entry): boolean =>
      entry.call.type === "bid" &&
      entry.call.strain === lastBid.strain &&
      sideOf(entry.seat) === winningSide,
  );
  if (firstInStrain === undefined) {
    throw new Error("deriveContract: no first bid in the final strain");
  }
  return {
    level: lastBid.level,
    strain: lastBid.strain,
    doubling: state.doubling,
    declarer: firstInStrain.seat,
  };
}

function lastThreeArePasses(calls: readonly CallAction[]): boolean {
  if (calls.length < 3) {
    return false;
  }
  return calls.slice(-3).every((entry) => entry.call.type === "pass");
}

/** Advance the auction by the acting seat's (validated) call. */
export function applyCall(
  state: AuctionState,
  call: Call,
  explanation?: string,
): AuctionState {
  if (state.phase !== "auction" || state.actor === null) {
    throw new Error("applyCall: the auction is over");
  }
  const actor = state.actor;
  const side = sideOf(actor);
  const entry: CallAction =
    explanation === undefined
      ? { kind: "call", seat: actor, call }
      : { kind: "call", seat: actor, call, explanation };
  const calls = [...state.calls, entry];

  let lastBid = state.lastBid;
  let doubling = state.doubling;
  let lastNonPass = state.lastNonPass;
  let sideNonPass = state.sideNonPass;
  let tail = state.tail;

  if (call.type === "pass") {
    if (tail !== null && tail.stage === "place" && actor === tail.asker) {
      tail = null; // asker declines to place: normal rules resume
    }
  } else {
    sideNonPass = { ...sideNonPass, [side]: sideNonPass[side] + 1 };
    lastNonPass = { type: call.type, seat: actor };
    if (call.type === "bid") {
      lastBid = { seat: actor, level: call.level, strain: call.strain };
      doubling = "none";
      if (call.level === 4 && call.strain === "NT" && tail === null) {
        tail = { asker: actor, stage: "response" };
      }
    } else if (call.type === "double") {
      doubling = "X";
    } else {
      doubling = "XX";
    }
    if (tail !== null) {
      if (tail.stage === "response" && actor === partnerOf(tail.asker)) {
        tail = { ...tail, stage: "place" };
      } else if (tail.stage === "place" && actor === tail.asker) {
        tail = { ...tail, stage: "closed" };
      }
    }
  }

  const complete =
    lastBid !== null && calls.length >= 4 && lastThreeArePasses(calls);
  const passedOut = !complete && calls.length === 4 && lastBid === null;
  const phase: AuctionPhase = complete
    ? "complete"
    : passedOut
      ? "passed-out"
      : "auction";

  return {
    dealer: state.dealer,
    actor: phase === "auction" ? nextSeat(actor) : null,
    calls,
    lastBid,
    doubling,
    lastNonPass,
    sideNonPass,
    tail: phase === "auction" ? tail : null,
    phase,
    contract: complete
      ? deriveContract({ ...state, calls, lastBid, doubling })
      : null,
  };
}
