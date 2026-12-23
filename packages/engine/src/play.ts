/**
 * The trick state machine (v1 step ④, ticket #12).
 *
 * Pure functions over an immutable state, mirroring `auction.ts`: the
 * engine creates a `PlayState` the moment an auction ends in a contract,
 * then folds one `applyPlay` per logged card. No randomness, no I/O —
 * undo and resume are log replay, so this module must stay a pure
 * function of its inputs.
 *
 * Rules (spec §3 / ADR-0001): the opening leader is the declarer's
 * left-hand opponent; follow suit when able; the trick goes to the
 * highest trump, or to the highest card of the led suit at NT; the
 * winner leads the next trick; all 13 tricks are always played (no
 * claims or concessions in v1). Dummy — the declarer's partner — is
 * public from the opening lead onward, but that projection is the
 * rubber's job (`view`); this module only tracks the cards.
 */

import type { Contract } from "./auction";
import {
  type Card,
  cardKey,
  nextSeat,
  partnerOf,
  RANKS,
  type Seat,
  type Side,
  sideOf,
} from "./cards";

/** All 13 tricks of a deal are always played (no claims in v1). */
export const TRICKS_PER_DEAL = 13;
const PLAYS_PER_TRICK = 4;

/** One card on the table: which seat played it. */
export interface PlayedCard {
  readonly seat: Seat;
  readonly card: Card;
}

/** One entry of `SeatView.play`: a completed trick, or the open trick as the last entry. */
export interface PlayRecord {
  readonly leader: Seat;
  readonly plays: readonly PlayedCard[];
  /** Set once the trick is complete; null on the open trick. */
  readonly winner: Seat | null;
}

export type PlayPhase = "playing" | "complete";

export interface PlayState {
  readonly contract: Contract;
  /** The declarer's partner, face up from the opening lead onward. */
  readonly dummy: Seat;
  /** The seat leading the current trick. */
  readonly leader: Seat;
  /** The seat to act now; null once all 13 tricks are complete. */
  readonly actor: Seat | null;
  /** Plays so far in the current trick, in order. */
  readonly current: readonly PlayedCard[];
  /** Completed tricks in order; the open trick is not among them. */
  readonly tricks: readonly PlayRecord[];
  /** Cards still held, per seat: 13 dealt minus everything played. */
  readonly hands: Readonly<Record<Seat, readonly Card[]>>;
  readonly phase: PlayPhase;
}

export function createPlay(
  contract: Contract,
  hands: Readonly<Record<Seat, readonly Card[]>>,
): PlayState {
  const copied: Record<Seat, readonly Card[]> = {
    N: [...(hands.N ?? [])],
    E: [...(hands.E ?? [])],
    S: [...(hands.S ?? [])],
    W: [...(hands.W ?? [])],
  };
  const leader = nextSeat(contract.declarer);
  return {
    contract,
    dummy: partnerOf(contract.declarer),
    leader,
    actor: leader,
    current: [],
    tricks: [],
    hands: copied,
    phase: "playing",
  };
}

/** Follow suit when able (spec §3): the led suit, else the whole hand. */
export function legalCards(state: PlayState): Card[] {
  if (state.phase !== "playing" || state.actor === null) {
    return [];
  }
  const hand = state.hands[state.actor] ?? [];
  const first = state.current[0];
  if (first === undefined) {
    return [...hand];
  }
  const followers = hand.filter((card) => card.suit === first.card.suit);
  return followers.length > 0 ? followers : [...hand];
}

/** True when `candidate` takes the trick from the incumbent `best`. */
function beats(
  strain: Contract["strain"],
  candidate: Card,
  best: Card,
): boolean {
  if (candidate.suit === best.suit) {
    return RANKS.indexOf(candidate.rank) > RANKS.indexOf(best.rank);
  }
  // A different suit only wins when it is trump and the incumbent is not.
  return strain !== "NT" && candidate.suit === strain;
}

/** The seat winning a completed trick: highest trump, else highest led suit. */
function trickWinner(
  strain: Contract["strain"],
  plays: readonly PlayedCard[],
): Seat {
  const first = plays[0];
  if (plays.length !== PLAYS_PER_TRICK || first === undefined) {
    throw new Error("trickWinner: a trick must hold exactly four plays");
  }
  let best = first;
  for (const play of plays.slice(1)) {
    if (beats(strain, play.card, best.card)) {
      best = play;
    }
  }
  return best.seat;
}

/** Completed tricks won by a side — the deal's score input at trick 13. */
export function tricksWonBy(tricks: readonly PlayRecord[], side: Side): number {
  return tricks.filter(
    (trick) => trick.winner !== null && sideOf(trick.winner) === side,
  ).length;
}

/** Advance the play by the acting seat's (validated) card. */
export function applyPlay(state: PlayState, seat: Seat, card: Card): PlayState {
  if (state.phase !== "playing" || state.actor === null) {
    throw new Error("applyPlay: the deal's card play is over");
  }
  if (seat !== state.actor) {
    throw new Error(`applyPlay: it is ${state.actor}'s turn, not ${seat}'s`);
  }
  const hand = state.hands[seat] ?? [];
  if (!hand.some((held) => cardKey(held) === cardKey(card))) {
    throw new Error(`applyPlay: ${seat} does not hold ${cardKey(card)}`);
  }
  const hands: Record<Seat, readonly Card[]> = {
    ...state.hands,
    [seat]: hand.filter((held) => cardKey(held) !== cardKey(card)),
  };
  const current: readonly PlayedCard[] = [...state.current, { seat, card }];
  if (current.length < PLAYS_PER_TRICK) {
    return { ...state, hands, current, actor: nextSeat(seat) };
  }
  const winner = trickWinner(state.contract.strain, current);
  const trick: PlayRecord = { leader: state.leader, plays: current, winner };
  const tricks = [...state.tricks, trick];
  const complete = tricks.length >= TRICKS_PER_DEAL;
  return {
    ...state,
    hands,
    current: [],
    tricks,
    leader: winner,
    actor: complete ? null : winner,
    phase: complete ? "complete" : "playing",
  };
}
