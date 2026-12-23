/**
 * Hand evaluation: HCP, shapes, suit quality, and card sequences.
 *
 * Pure functions over `Card[]`, shared by the bidding and play brains
 * (v1 step ⑤, ticket #13). Every value here is 4-3-2-1 HCP — spec §5.11
 * limitation 2 pins dummy points out of v1 — and every honor definition
 * is the one the normative tables name:
 *
 * - **HCP honors** are A K Q J (4-3-2-1).
 * - **Suit-quality honors** are A K Q J 10 — the length-plus-honors
 *   count of the overcall gate (spec §5.7).
 * - **Top honors** for weak-two/preempt "good suit" gates are 2 of the
 *   top 3 (A K Q) in the suit (spec §5.1).
 *
 * Nothing here inspects anything but the cards it is handed.
 */

import { type Card, RANKS, type Rank, SUITS, type Suit } from "./cards";

/** The 4-3-2-1 point count (spec §5.11 limitation 2: everywhere in v1). */
export const HCP_VALUES: Readonly<Record<Rank, number>> = {
  A: 4,
  K: 3,
  Q: 2,
  J: 1,
  "10": 0,
  "9": 0,
  "8": 0,
  "7": 0,
  "6": 0,
  "5": 0,
  "4": 0,
  "3": 0,
  "2": 0,
};

/** The suit-quality honors of the overcall gate (spec §5.7). */
export const QUALITY_HONORS: readonly Rank[] = ["A", "K", "Q", "J", "10"];

export function hcp(hand: readonly Card[]): number {
  return hand.reduce((total, card) => total + HCP_VALUES[card.rank], 0);
}

export type SuitMap = Readonly<Record<Suit, Card[]>>;

/** The hand grouped by suit, each suit sorted high to low. */
export function bySuit(hand: readonly Card[]): SuitMap {
  const map: Record<Suit, Card[]> = {
    "♣": [],
    "♦": [],
    "♥": [],
    "♠": [],
  };
  for (const card of hand) {
    map[card.suit].push(card);
  }
  for (const suit of SUITS) {
    map[suit].sort((a, b) => rankIndex(b.rank) - rankIndex(a.rank));
  }
  return map;
}

export function suitLength(hand: readonly Card[], suit: Suit): number {
  return hand.filter((card) => card.suit === suit).length;
}

/** 0-based rank index with the deuce at 0, per the engine's `RANKS`. */
export function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank);
}

/** Rank at a 0-based index, high first (A = 12). */
export function rankAt(index: number): Rank {
  const rank = RANKS[RANKS.length - 1 - index];
  if (rank === undefined) {
    throw new Error(`rankAt: index ${index} out of range`);
  }
  return rank;
}

/** True when the two ranks are adjacent (K–Q yes, K–J no). */
export function areTouching(upper: Rank, lower: Rank): boolean {
  return rankIndex(upper) - rankIndex(lower) === 1;
}

/**
 * Balanced means 4-3-3-3, 4-4-3-2, or 5-3-3-2 (spec §5.1) — no
 * singleton, no void, at most one doubleton.
 */
export function isBalanced(hand: readonly Card[]): boolean {
  const lengths = SUITS.map((suit) => suitLength(hand, suit)).sort(
    (a, b) => b - a,
  );
  const key = lengths.join("-");
  return key === "4-3-3-3" || key === "4-4-3-2" || key === "5-3-3-2";
}

/** Count of A K Q J 10 in the cards — the overcall quality honors. */
export function qualityHonorCount(cards: readonly Card[]): number {
  return cards.filter((card) => QUALITY_HONORS.includes(card.rank)).length;
}

/** The overcall suit-quality number: length + A K Q J 10 count (§5.7). */
export function suitQuality(cards: readonly Card[]): number {
  return cards.length + qualityHonorCount(cards);
}

/** Count of A K Q among the cards. */
export function topHonorCount(cards: readonly Card[]): number {
  return cards.filter(
    (card) => card.rank === "A" || card.rank === "K" || card.rank === "Q",
  ).length;
}

/** A "good" preempt/weak-two suit: 2 of the top 3 honors (spec §5.1). */
export function isGoodSuit(cards: readonly Card[]): boolean {
  return cards.length > 0 && topHonorCount(cards) >= 2;
}

/** The length of the consecutive run starting at the suit's top card. */
export function topTouchingRun(cards: readonly Card[]): number {
  if (cards.length === 0) {
    return 0;
  }
  const sorted = [...cards].sort(
    (a, b) => rankIndex(b.rank) - rankIndex(a.rank),
  );
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const upper = sorted[i - 1];
    const lower = sorted[i];
    if (
      upper === undefined ||
      lower === undefined ||
      !areTouching(upper.rank, lower.rank)
    ) {
      break;
    }
    run += 1;
  }
  return run;
}

/**
 * Top of a broken/interior sequence (spec §5.10): the second-highest
 * card, when the top three run r1–r2–r3 with one gap above the pair —
 * K-J-10 leads the J. Touching-honors runs are led from the top card
 * instead (`topTouchingRun`).
 */
export function interiorSequenceTop(cards: readonly Card[]): Card | null {
  if (cards.length < 3) {
    return null;
  }
  const sorted = [...cards].sort(
    (a, b) => rankIndex(b.rank) - rankIndex(a.rank),
  );
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  if (
    first === undefined ||
    second === undefined ||
    third === undefined ||
    !areTouching(second.rank, third.rank) ||
    rankIndex(first.rank) - rankIndex(second.rank) !== 2
  ) {
    return null;
  }
  return second;
}

/**
 * A card is protected when its guards are intact (spec §5.10 discards):
 * the K needs one guard, the Q two. The A never needs guards — but it
 * "could win", so it is never a discard candidate.
 */
export function isProtected(card: Card, suitCards: readonly Card[]): boolean {
  if (card.rank === "K") {
    return suitCards.length >= 2;
  }
  if (card.rank === "Q") {
    return suitCards.length >= 3;
  }
  if (card.rank === "A") {
    return true;
  }
  return false;
}

/** The lowest card of a set; rank first, then suit order ♣ < ♦ < ♥ < ♠. */
export function lowestCard(cards: readonly Card[]): Card | null {
  return extremumCard(cards, (a, b) => {
    const byRank = rankIndex(a.rank) - rankIndex(b.rank);
    return byRank !== 0
      ? byRank
      : SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
  });
}

/** The highest card of a set; rank first, then suit order ♣ < ♦ < ♥ < ♠. */
export function highestCard(cards: readonly Card[]): Card | null {
  return extremumCard(cards, (a, b) => {
    const byRank = rankIndex(b.rank) - rankIndex(a.rank);
    return byRank !== 0
      ? byRank
      : SUITS.indexOf(b.suit) - SUITS.indexOf(a.suit);
  });
}

/**
 * The cheapest card that would beat the incumbent best of a trick, given
 * the contract's strain; null when nothing held can win.
 */
export function cheapestWinner(
  legal: readonly Card[],
  best: Card,
  strain: Suit | "NT",
): Card | null {
  const winners = legal.filter((card) => cardBeats(card, best, strain));
  return lowestCard(winners);
}

/** Trick-comparison rule: higher of the same suit, or a trump over a non-trump. */
export function cardBeats(
  candidate: Card,
  incumbent: Card,
  strain: Suit | "NT",
): boolean {
  if (candidate.suit === incumbent.suit) {
    return rankIndex(candidate.rank) > rankIndex(incumbent.rank);
  }
  return strain !== "NT" && candidate.suit === strain;
}

function extremumCard(
  cards: readonly Card[],
  compare: (a: Card, b: Card) => number,
): Card | null {
  let best: Card | null = null;
  for (const card of cards) {
    if (best === null || compare(card, best) < 0) {
      best = card;
    }
  }
  return best;
}

/** A card that is not the A K Q J 10 — a "low" card for finesse leads. */
export function isLowCard(card: Card): boolean {
  return !QUALITY_HONORS.includes(card.rank);
}
