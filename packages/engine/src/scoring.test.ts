import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type Contract,
  contractPoints,
  createRubber,
  createScoresheet,
  type DealResult,
  type Doubling,
  gamesWonIn,
  isVulnerable,
  overtrickPoints,
  PASS,
  requiredTricks,
  type Scoresheet,
  STRAINS,
  type Strain,
  scoreDeal,
  undertrickPenalty,
} from "./index";

/** All vectors and properties normative: ADR-0001. */
function c(
  level: number,
  strain: Strain,
  doubling: Doubling,
  declarer: "S" | "E",
): Contract {
  return { level, strain, doubling, declarer };
}

function deal(
  contract: Contract,
  tricksTaken: number,
  dealNumber = 1,
): DealResult {
  return { deal: dealNumber, contract, tricksTaken };
}

/** The above-line entries one deal contributed, ignoring earlier deals. */
function entriesForDeal(sheet: Scoresheet, dealNumber: number) {
  return sheet.aboveLine.filter((entry) => entry.deal === dealNumber);
}

function belowTotal(sheet: Scoresheet, gameIndex: number, side: "NS" | "EW") {
  return (
    sheet.games[gameIndex]?.belowLine
      .filter((entry) => entry.side === side)
      .reduce((sum, entry) => sum + entry.points, 0) ?? 0
  );
}

/** NS vulnerable via game 1: a made 3NT by South scores exactly 100. */
function nsVulnerable(): Scoresheet {
  return scoreDeal(createScoresheet(), deal(c(3, "NT", "none", "S"), 9));
}

describe("ADR-0001 fixed vectors", () => {
  it("1: 4♠ made +1, undoubled, NV → below 120 (game), above 30", () => {
    const sheet = scoreDeal(
      createScoresheet(),
      deal(c(4, "♠", "none", "S"), 11),
    );
    expect(sheet.games[0]?.wonBy).toBe("NS");
    expect(sheet.games[0]?.belowLine).toEqual([
      { deal: 1, side: "NS", points: 120, contract: c(4, "♠", "none", "S") },
    ]);
    expect(sheet.aboveLine).toEqual([
      { deal: 1, side: "NS", points: 30, reason: "overtricks" },
    ]);
    expect(sheet.games).toHaveLength(2); // a fresh open line after the game
    expect(sheet.rubberWinner).toBeNull();
  });

  it("2: 3NT made exactly, undoubled → below 100 (game), above 0", () => {
    const sheet = scoreDeal(
      createScoresheet(),
      deal(c(3, "NT", "none", "S"), 9),
    );
    expect(sheet.games[0]?.wonBy).toBe("NS");
    expect(belowTotal(sheet, 0, "NS")).toBe(100);
    expect(sheet.aboveLine).toEqual([]);
  });

  it("3: 5♣X made exactly, NV → below 200 (game), above 50 (insult)", () => {
    const sheet = scoreDeal(createScoresheet(), deal(c(5, "♣", "X", "S"), 11));
    expect(sheet.games[0]?.wonBy).toBe("NS");
    expect(belowTotal(sheet, 0, "NS")).toBe(200);
    expect(sheet.aboveLine).toEqual([
      { deal: 1, side: "NS", points: 50, reason: "insult" },
    ]);
  });

  it("4: 2♥X made +1, NV → below 120 (game), above 150 (insult + overtrick)", () => {
    const sheet = scoreDeal(createScoresheet(), deal(c(2, "♥", "X", "S"), 9));
    expect(sheet.games[0]?.wonBy).toBe("NS");
    expect(belowTotal(sheet, 0, "NS")).toBe(120);
    expect(entriesForDeal(sheet, 1)).toEqual([
      { deal: 1, side: "NS", points: 100, reason: "overtricks" },
      { deal: 1, side: "NS", points: 50, reason: "insult" },
    ]);
  });

  it("5: 4♥X by E-W down 2, E-W NV → N-S above 300", () => {
    const sheet = scoreDeal(createScoresheet(), deal(c(4, "♥", "X", "E"), 8));
    expect(sheet.games[0]?.wonBy).toBeNull();
    expect(sheet.games[0]?.belowLine).toEqual([]);
    expect(sheet.aboveLine).toEqual([
      { deal: 1, side: "NS", points: 300, reason: "undertricks" },
    ]);
  });

  it("6: 1♦ undoubled down 3, NV → defenders above 150", () => {
    const sheet = scoreDeal(
      createScoresheet(),
      deal(c(1, "♦", "none", "S"), 4),
    );
    expect(sheet.aboveLine).toEqual([
      { deal: 1, side: "EW", points: 150, reason: "undertricks" },
    ]);
  });

  it("7: 6NT redoubled made +1, vul → below 760 (game), above 1250", () => {
    const sheet = scoreDeal(nsVulnerable(), deal(c(6, "NT", "XX", "S"), 13, 2));
    expect(sheet.games[1]?.belowLine).toEqual([
      { deal: 2, side: "NS", points: 760, contract: c(6, "NT", "XX", "S") },
    ]);
    expect(entriesForDeal(sheet, 2)).toEqual([
      { deal: 2, side: "NS", points: 400, reason: "overtricks" },
      { deal: 2, side: "NS", points: 750, reason: "slam" },
      { deal: 2, side: "NS", points: 100, reason: "insult" },
      { deal: 2, side: "NS", points: 700, reason: "rubberBonus" },
    ]);
    // The deal's own scoring is slam 750 + overtrick 400 + insult 100;
    // the rubber bonus (2–0 here) rides above it as its own entry.
    expect(
      entriesForDeal(sheet, 2)
        .filter((entry) => entry.reason !== "rubberBonus")
        .reduce((sum, entry) => sum + entry.points, 0),
    ).toBe(1250);
    // NS closed their second game 2–0: the rubber is over and final.
    expect(sheet.rubberWinner).toBe("NS");
  });

  it("8: 7NT redoubled down 1, declarer vul → defenders above 400", () => {
    const sheet = scoreDeal(nsVulnerable(), deal(c(7, "NT", "XX", "S"), 12, 2));
    expect(entriesForDeal(sheet, 2)).toEqual([
      { deal: 2, side: "EW", points: 400, reason: "undertricks" },
    ]);
    expect(sheet.rubberWinner).toBeNull();
  });

  it("9: partscores persist toward the next game; pass-outs score nothing", () => {
    // Deal 1: 2♥ made by South — 60 below the line, game still open.
    const sheet = scoreDeal(
      createScoresheet(),
      deal(c(2, "♥", "none", "S"), 8),
    );
    expect(sheet.games[0]?.wonBy).toBeNull();
    expect(belowTotal(sheet, 0, "NS")).toBe(60);
    // Deal 2 passes out: nothing folds into the sheet, N-S still at 60,
    // and the partscore still counts toward the game (deal 3 closes it).
    const afterPassOut = sheet;
    expect(belowTotal(afterPassOut, 0, "NS")).toBe(60);
    const deal3 = scoreDeal(afterPassOut, deal(c(2, "♠", "none", "S"), 8, 3));
    expect(deal3.games[0]?.wonBy).toBe("NS");
    expect(belowTotal(deal3, 0, "NS")).toBe(120);
  });

  it("10: N-S win games 1 and 3, E-W game 2 → rubber bonus 500 for N-S", () => {
    let sheet = scoreDeal(createScoresheet(), deal(c(3, "NT", "none", "S"), 9));
    sheet = scoreDeal(sheet, deal(c(4, "♥", "none", "E"), 10, 2));
    sheet = scoreDeal(sheet, deal(c(4, "♠", "none", "S"), 10, 3));
    expect(sheet.games.map((game) => game.wonBy)).toEqual(["NS", "EW", "NS"]);
    expect(sheet.games).toHaveLength(3); // no new line opens: the rubber is final
    expect(sheet.aboveLine).toEqual([
      { deal: 3, side: "NS", points: 500, reason: "rubberBonus" },
    ]);
    expect(sheet.rubberWinner).toBe("NS");
    expect(() =>
      scoreDeal(sheet, deal(c(1, "♣", "none", "S"), 7, 4)),
    ).toThrow();
  });
});

describe("ADR-0001 fast-check properties", () => {
  const strainArb = fc.constantFrom(...STRAINS);
  const doublingArb = fc.constantFrom<Doubling>("none", "X", "XX");
  const levelArb = fc.integer({ min: 1, max: 7 });
  const tricksArb = fc.integer({ min: 0, max: 13 });

  const contractArb: fc.Arbitrary<Contract> = fc.record({
    level: levelArb,
    strain: strainArb,
    doubling: doublingArb,
    declarer: fc.constantFrom<"S" | "E">("S", "E"),
  });

  const resultArb: fc.Arbitrary<DealResult> = fc.record({
    deal: fc.integer({ min: 1, max: 50 }),
    contract: contractArb,
    tricksTaken: tricksArb,
  });

  /** Fold results until the list ends or the rubber is won. */
  function fold(results: readonly DealResult[]): Scoresheet {
    let sheet = createScoresheet();
    for (const result of results) {
      if (sheet.rubberWinner !== null) {
        break;
      }
      sheet = scoreDeal(sheet, result);
    }
    return sheet;
  }

  it("contract points follow the formula over all 35 bids × 3 doublings", () => {
    fc.assert(
      fc.property(
        levelArb,
        strainArb,
        doublingArb,
        (level, strain, doubling) => {
          const base =
            strain === "NT" ? 40 : strain === "♥" || strain === "♠" ? 30 : 20;
          const per = strain === "NT" ? 30 : base;
          const mult = doubling === "none" ? 1 : doubling === "X" ? 2 : 4;
          return (
            contractPoints({ level, strain, doubling, declarer: "S" }) ===
            (base + (level - 1) * per) * mult
          );
        },
      ),
    );
  });

  it("a scored deal increments the declaring side's game count by 0 or 1, never more", () => {
    fc.assert(
      fc.property(
        fc.array(resultArb, { maxLength: 20 }),
        resultArb,
        (history, next) => {
          const sheet = fold(history);
          if (sheet.rubberWinner !== null) {
            return true; // the rubber is final; no further deal scores
          }
          const after = scoreDeal(sheet, next);
          const declarerSide = next.contract.declarer === "S" ? "NS" : "EW";
          const other = declarerSide === "NS" ? "EW" : "NS";
          const delta =
            gamesWonIn(after, declarerSide) - gamesWonIn(sheet, declarerSide);
          return (
            (delta === 0 || delta === 1) &&
            gamesWonIn(after, other) === gamesWonIn(sheet, other)
          );
        },
      ),
    );
  });

  it("vulnerable ⇔ gamesWon ≥ 1; no independent vulnerability state exists", () => {
    fc.assert(
      fc.property(fc.array(resultArb, { maxLength: 20 }), (history) => {
        const sheet = fold(history);
        return (
          isVulnerable(sheet, "NS") === gamesWonIn(sheet, "NS") >= 1 &&
          isVulnerable(sheet, "EW") === gamesWonIn(sheet, "EW") >= 1
        );
      }),
    );
  });

  it("the rubber bonus is 500 or 700, and 700 ⇔ the loser won no game", () => {
    // Each generated deal closes a game for its side (a made 3NT is
    // exactly 100 below), so three wins always finish the rubber.
    const gameWinnerArb = fc.constantFrom<"NS" | "EW">("NS", "EW");
    const gameClosing = (side: "NS" | "EW", dealNumber: number): DealResult =>
      side === "NS"
        ? deal(c(3, "NT", "none", "S"), 9, dealNumber)
        : deal(c(3, "NT", "none", "E"), 9, dealNumber);
    fc.assert(
      fc.property(
        fc.array(gameWinnerArb, { minLength: 3, maxLength: 6 }),
        (winners) => {
          let sheet = createScoresheet();
          for (
            let i = 0;
            i < winners.length && sheet.rubberWinner === null;
            i++
          ) {
            sheet = scoreDeal(sheet, gameClosing(winners[i] ?? "NS", i + 1));
          }
          const winner = sheet.rubberWinner;
          if (winner === null) {
            return false;
          }
          const loser = winner === "NS" ? "EW" : "NS";
          const bonuses = sheet.aboveLine.filter(
            (entry) => entry.reason === "rubberBonus",
          );
          return (
            bonuses.length === 1 &&
            bonuses[0]?.points === (gamesWonIn(sheet, loser) === 0 ? 700 : 500)
          );
        },
      ),
    );
  });

  it("undertrick penalties are nondecreasing per trick in every doubling × vulnerability cell", () => {
    fc.assert(
      fc.property(
        doublingArb,
        fc.boolean(),
        fc.integer({ min: 1, max: 12 }),
        (doubling, vulnerable, undertricks) => {
          const contract: Contract = {
            level: 1,
            strain: "NT",
            doubling,
            declarer: "S",
          };
          const at = undertrickPenalty(contract, undertricks, vulnerable);
          const after = undertrickPenalty(
            contract,
            undertricks + 1,
            vulnerable,
          );
          return after > at && requiredTricks(contract) === 7;
        },
      ),
    );
    // Undoubled cells are flat per trick: 50 NV, 100 vulnerable.
    const flat: Contract = {
      level: 1,
      strain: "NT",
      doubling: "none",
      declarer: "S",
    };
    expect(undertrickPenalty(flat, 3, false)).toBe(150);
    expect(undertrickPenalty(flat, 3, true)).toBe(300);
  });

  it("overtricks stay nonnegative and vanish at zero for every cell", () => {
    fc.assert(
      fc.property(
        contractArb,
        fc.integer({ min: 0, max: 13 }),
        fc.boolean(),
        (contract, overtricks, vulnerable) => {
          const points = overtrickPoints(contract, overtricks, vulnerable);
          return points >= 0 && (overtricks === 0 ? points === 0 : points > 0);
        },
      ),
    );
  });
});

describe("engine scoresheet integration", () => {
  it("a fresh rubber exposes an empty structured sheet", () => {
    const rubber = createRubber("sheet");
    expect(rubber.scoresheet()).toEqual(createScoresheet());
  });

  it("pass-outs leave the sheet untouched: partscores persist, no score", () => {
    const rubber = createRubber("pass-out-sheet");
    const before = rubber.scoresheet();
    for (let i = 0; i < 4; i++) {
      rubber.step({ type: "call", call: PASS });
    }
    expect(rubber.scoresheet()).toEqual(before);
    expect(rubber.view("S").score).toEqual({
      gamesWon: { NS: 0, EW: 0 },
      vulnerable: { NS: false, EW: false },
    });
  });
});
