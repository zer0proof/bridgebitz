/**
 * Visible-vs-spoken naming (spec §7.5, ADR-0002): the screen shows
 * compact bridge symbols (`Q♥`, `1NT`, `Pass`); assistive tech gets
 * full words ("Queen of hearts", "one no-trump"). Suit identity never
 * rides on color alone — the symbol itself is always visible.
 */

import type {
  Card,
  Contract,
  Rank,
  Seat,
  Side,
  Strain,
  Suit,
} from "@bridgebitz/engine";

export const SEAT_NAME: Record<Seat, string> = {
  N: "North",
  E: "East",
  S: "South",
  W: "West",
};

export const SIDE_NAME: Record<Side, string> = {
  NS: "North–South",
  EW: "East–West",
};

export const SUIT_NAME: Record<Suit, string> = {
  "♣": "clubs",
  "♦": "diamonds",
  "♥": "hearts",
  "♠": "spades",
};

export const STRAIN_NAME: Record<Strain, string> = {
  "♣": "clubs",
  "♦": "diamonds",
  "♥": "hearts",
  "♠": "spades",
  NT: "no-trump",
};

export const RANK_NAME: Record<Rank, string> = {
  "2": "two",
  "3": "three",
  "4": "four",
  "5": "five",
  "6": "six",
  "7": "seven",
  "8": "eight",
  "9": "nine",
  "10": "ten",
  J: "jack",
  Q: "queen",
  K: "king",
  A: "ace",
};

const LEVEL_WORD = [
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
] as const;

/** "Queen of hearts" — the accessible name of a card. */
export function cardName(card: Card): string {
  return `${RANK_NAME[card.rank]} of ${SUIT_NAME[card.suit]}`;
}

/** "Q♥" — the compact visible symbol of a card. */
export function cardLabel(card: Card): string {
  return `${card.rank}${card.suit}`;
}

function doublingName(contract: Contract): string {
  if (contract.doubling === "X") {
    return ", doubled";
  }
  if (contract.doubling === "XX") {
    return ", redoubled";
  }
  return "";
}

/** "four spades by East, doubled" — the spoken contract. */
export function contractName(contract: Contract): string {
  const level = LEVEL_WORD[contract.level - 1];
  if (level === undefined) {
    throw new Error(`contractName: level ${contract.level} out of range`);
  }
  return `${level} ${STRAIN_NAME[contract.strain]} by ${SEAT_NAME[contract.declarer]}${doublingName(contract)}`;
}

/** "4♠ by East X" — the compact visible contract. */
export function contractLabel(contract: Contract): string {
  const doubling = contract.doubling === "none" ? "" : ` ${contract.doubling}`;
  return `${contract.level}${contract.strain} by ${SEAT_NAME[contract.declarer]}${doubling}`;
}
