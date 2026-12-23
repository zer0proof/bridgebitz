import { describe, expect, it } from "vitest";
import { type Card, type Rank, type Suit, SUITS } from "./cards";
import {
  areTouching,
  bySuit,
  hcp,
  interiorSequenceTop,
  isBalanced,
  isGoodSuit,
  isProtected,
  qualityHonorCount,
  rankIndex,
  suitQuality,
  topHonorCount,
  topTouchingRun,
} from "./hands";
import { cards } from "./test-hands";

describe("HCP (4-3-2-1)", () => {
  it("counts aces 4, kings 3, queens 2, jacks 1", () => {
    expect(hcp(cards("♠A ♦K ♥Q ♣J"))).toBe(10);
  });

  it("counts nothing below the jack", () => {
    expect(hcp(cards("♠T98765432"))).toBe(0);
  });
});

describe("balance", () => {
  it("accepts 4-3-3-3, 4-4-3-2, and 5-3-3-2", () => {
    expect(isBalanced(cards("♠432 ♥432 ♦432 ♣AKQ2"))).toBe(true);
    expect(isBalanced(cards("♠T432 ♥T432 ♦432 ♣AK"))).toBe(true);
    expect(isBalanced(cards("♠T4321 ♥432 ♦432 ♣AK"))).toBe(true);
  });

  it("rejects singletons, voids, and two doubletons", () => {
    expect(isBalanced(cards("♠432 ♥432 ♦4 ♣AKQT32"))).toBe(false); // singleton
    expect(isBalanced(cards("♠432 ♥42 ♦42 ♣AKQ32"))).toBe(false); // two doubletons
    expect(isBalanced(cards("♠2 ♥432 ♦432 ♣AKQ432"))).toBe(false); // 6-3-3-1
  });
});

describe("suit quality and honors", () => {
  it("quality counts A K Q J 10 (overcall gate, §5.7)", () => {
    expect(qualityHonorCount(cards("♠KQJT4"))).toBe(4);
    expect(suitQuality(cards("♠KQJT4"))).toBe(9);
    expect(suitQuality(cards("♠87432"))).toBe(5);
  });

  it("a good suit holds 2 of the top 3 honors (§5.1)", () => {
    expect(isGoodSuit(cards("♠KQ8432"))).toBe(true);
    expect(isGoodSuit(cards("♠KJ8432"))).toBe(false);
    expect(isGoodSuit(cards("♠AQJ32"))).toBe(true);
    expect(topHonorCount(cards("♠AQJ32"))).toBe(2);
  });
});

describe("sequences", () => {
  it("ranks touch when adjacent", () => {
    expect(areTouching("K", "Q")).toBe(true);
    expect(areTouching("K", "J")).toBe(false);
    expect(rankIndex("A")).toBe(12);
    expect(rankIndex("2")).toBe(0);
  });

  it("finds the touching run from the top", () => {
    expect(topTouchingRun(cards("♠KQJ74"))).toBe(3);
    expect(topTouchingRun(cards("♠KJT74"))).toBe(1);
    expect(topTouchingRun(cards("♠Q"))).toBe(1);
    expect(topTouchingRun([])).toBe(0);
  });

  it("finds interior sequences: K-J-10 leads the J (§5.10)", () => {
    const interior = interiorSequenceTop(cards("♠KJT4"));
    expect(interior?.rank).toBe("J");
    expect(interiorSequenceTop(cards("♠Q84"))).toBeNull();
    expect(interiorSequenceTop(cards("♠KQJ4"))).toBeNull(); // fully touching, not interior
  });
});

describe("guards (§5.10 discards)", () => {
  const queen = cards("♠Q")[0] as Card;
  const king = cards("♠K")[0] as Card;
  const ace = cards("♠A")[0] as Card;

  it("the K needs one guard, the Q two", () => {
    expect(isProtected(king, cards("♠K2"))).toBe(true);
    expect(isProtected(king, cards("♠K"))).toBe(false);
    expect(isProtected(queen, cards("♠Q32"))).toBe(true);
    expect(isProtected(queen, cards("♠Q2"))).toBe(false);
  });

  it("the ace never needs a guard but is never a discard", () => {
    expect(isProtected(ace, cards("♠A"))).toBe(true);
  });
});

describe("bySuit", () => {
  it("groups and sorts each suit high to low", () => {
    const grouped = bySuit(cards("♠42 ♥K7 ♦A"));
    expect(grouped["♠"].map((card) => card.rank)).toEqual(["4", "2"]);
    expect(grouped["♥"].map((card) => card.rank)).toEqual(["K", "7"]);
    expect(grouped["♦"].map((card) => card.rank)).toEqual(["A"]);
    expect(grouped["♣"]).toEqual([]);
  });
});
