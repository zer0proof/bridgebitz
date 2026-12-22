/**
 * Cards, seats, and the 52-card deck.
 *
 * Suit order for ties and display is ♣ < ♦ < ♥ < ♠ (spec §5.6); the bidding
 * ladder adds NT above ♠. Hands are always returned sorted (suit ascending,
 * rank descending within a suit) so every consumer sees a stable order.
 */

export const SEATS = ["N", "E", "S", "W"] as const;
export type Seat = (typeof SEATS)[number];
export type Side = "NS" | "EW";

export type Suit = "♣" | "♦" | "♥" | "♠";
export type Strain = Suit | "NT";

export type Rank =
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "A";

export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

export const SUITS: readonly Suit[] = ["♣", "♦", "♥", "♠"];
/** Bidding-ladder order: a bid is higher iff its strain index is larger at equal level. */
export const STRAINS: readonly Strain[] = ["♣", "♦", "♥", "♠", "NT"];
export const RANKS: readonly Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

/** A bridge deck holds 52 cards, dealt as four hands of 13. */
export const DECK_SIZE = 52;

export function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

export function seatAt(index: number): Seat {
  const seat = SEATS[((index % SEATS.length) + SEATS.length) % SEATS.length];
  if (seat === undefined) {
    throw new Error(`seatAt: index ${index} out of range`);
  }
  return seat;
}

export function nextSeat(seat: Seat): Seat {
  return seatAt(SEATS.indexOf(seat) + 1);
}

export function sideOf(seat: Seat): Side {
  return seat === "N" || seat === "S" ? "NS" : "EW";
}

export function partnerOf(seat: Seat): Seat {
  return seat === "N" ? "S" : seat === "S" ? "N" : seat === "E" ? "W" : "E";
}

export function cardKey(card: Card): string {
  return `${card.rank}${card.suit}`;
}

/** Deterministic display order: suits ♣→♠, ranks high→low within a suit. */
export function sortHand(hand: readonly Card[]): Card[] {
  return [...hand].sort((a, b) => {
    const bySuit = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    return bySuit !== 0 ? bySuit : RANKS.indexOf(b.rank) - RANKS.indexOf(a.rank);
  });
}
