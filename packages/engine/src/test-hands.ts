/** Shared test helper: parse a compact hand spec. */
import { type Card, type Rank, SUITS, type Suit } from "./cards";

/** "♠AQJT3" → the five cards; T stands for the 10. */
export function cards(spec: string): Card[] {
  const cardsOut: Card[] = [];
  for (const token of spec.split(/\s+/).filter(Boolean)) {
    const suit = token[0] as Suit;
    if (!SUITS.includes(suit)) {
      throw new Error(`bad suit in test hand spec: ${token}`);
    }
    for (const raw of token.slice(1)) {
      const rank: Rank = raw === "T" ? "10" : (raw as Rank);
      cardsOut.push({ suit, rank });
    }
  }
  return cardsOut;
}

/** The parsed hand must be exactly 13 cards — catches spec typos. */
export function handOf(spec: string): Card[] {
  const parsed = cards(spec);
  if (parsed.length !== 13) {
    throw new Error(`test hand "${spec}" holds ${parsed.length} cards`);
  }
  return parsed;
}
