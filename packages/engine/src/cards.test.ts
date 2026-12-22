import { describe, expect, it } from "vitest";
import {
  cardKey,
  DECK_SIZE,
  makeDeck,
  nextSeat,
  partnerOf,
  RANKS,
  SUITS,
  seatAt,
  sideOf,
  sortHand,
} from "./cards";

describe("deck", () => {
  it("holds all 52 distinct cards", () => {
    const deck = makeDeck();
    expect(deck).toHaveLength(DECK_SIZE);
    expect(new Set(deck.map(cardKey)).size).toBe(DECK_SIZE);
    expect(new Set(deck.map(({ suit }) => suit))).toEqual(new Set(SUITS));
    expect(new Set(deck.map(({ rank }) => rank))).toEqual(new Set(RANKS));
  });
});

describe("seats", () => {
  it("rotates clockwise N → E → S → W → N", () => {
    expect(nextSeat("N")).toBe("E");
    expect(nextSeat("E")).toBe("S");
    expect(nextSeat("S")).toBe("W");
    expect(nextSeat("W")).toBe("N");
  });

  it("pairs partners on each side", () => {
    expect(partnerOf("N")).toBe("S");
    expect(partnerOf("S")).toBe("N");
    expect(partnerOf("E")).toBe("W");
    expect(partnerOf("W")).toBe("E");
    expect(sideOf("N")).toBe("NS");
    expect(sideOf("E")).toBe("EW");
  });

  it("wraps seat indices safely", () => {
    expect(seatAt(-1)).toBe("W");
    expect(seatAt(4)).toBe("N");
    expect(seatAt(11)).toBe("W");
  });
});

describe("sortHand", () => {
  it("orders suits ♣→♠ and ranks high→low within a suit", () => {
    expect(
      sortHand([
        { suit: "♠", rank: "3" },
        { suit: "♣", rank: "A" },
        { suit: "♥", rank: "10" },
        { suit: "♣", rank: "K" },
      ]),
    ).toEqual([
      { suit: "♣", rank: "A" },
      { suit: "♣", rank: "K" },
      { suit: "♥", rank: "10" },
      { suit: "♠", rank: "3" },
    ]);
  });
});
