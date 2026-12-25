/**
 * Visible-vs-spoken naming (spec §7.5, ADR-0002): the screen shows
 * compact bridge symbols (`Q♥`, `1NT`, `Pass`); assistive tech gets
 * full words ("Queen of hearts", "one no-trump"). Suit identity never
 * rides on color alone — the symbol itself is always visible.
 */

import type {
  Call,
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

/**
 * The strain as spoken inside a bid, agreeing with its level the way
 * the game is spoken at the table: "one club", "two hearts", "four
 * spades", "seven no-trump" (no-trump never pluralizes).
 */
function strainSpoken(level: number, strain: Strain): string {
  if (strain === "NT") {
    return "no-trump";
  }
  const name = STRAIN_NAME[strain];
  return level === 1 ? name.slice(0, -1) : name;
}

/** "Queen of hearts" — the accessible name of a card. */
export function cardName(card: Card): string {
  return `${RANK_NAME[card.rank]} of ${SUIT_NAME[card.suit]}`;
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
  return `${level} ${strainSpoken(contract.level, contract.strain)} by ${SEAT_NAME[contract.declarer]}${doublingName(contract)}`;
}

export function levelWord(level: number): string {
  const word = LEVEL_WORD[level - 1];
  if (word === undefined) {
    throw new Error(`levelWord: level ${level} out of range`);
  }
  return word;
}

/** "one no-trump", "pass", "double", "redouble" — a call's spoken name. */
export function callName(call: Call): string {
  switch (call.type) {
    case "pass":
      return "pass";
    case "double":
      return "double";
    case "redouble":
      return "redouble";
    case "bid":
      return `${levelWord(call.level)} ${strainSpoken(call.level, call.strain)}`;
  }
}

/**
 * A call with its narration verb (ADR-0002 item 3): "pass" / "passes",
 * "bid one no-trump" / "bids one no-trump" — the polite live region
 * speaks the call in full words as it happens.
 */
export function callUtterance(call: Call, firstPerson: boolean): string {
  switch (call.type) {
    case "pass":
      return firstPerson ? "pass" : "passes";
    case "double":
      return firstPerson ? "double" : "doubles";
    case "redouble":
      return firstPerson ? "redouble" : "redoubles";
    case "bid":
      return `${firstPerson ? "bid" : "bids"} ${levelWord(call.level)} ${strainSpoken(call.level, call.strain)}`;
  }
}
