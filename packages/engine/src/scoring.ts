/**
 * Rubber-bridge scoring (v1 step ③, ticket #11).
 *
 * The single normative source is ADR-0001 ("v1 rubber bridge rules and
 * scoring"); where this module and the ADR disagree, the ADR wins and the
 * disagreement is a bug here. The tables are pure functions over
 * `(contract, tricks, vulnerability)` and the sheet accumulates them:
 *
 * - **Below the line** — contract points for tricks bid and made, per game:
 *   ♣/♦ 20 a trick, ♥/♠ 30, NT 40 then 30; doubled ×2, redoubled ×4.
 *   A game is a side's below-line total reaching 100, possibly across
 *   deals; a new line is then drawn and both sides restart at zero.
 * - **Above the line** — everything else, each entry reason-tagged:
 *   overtricks, undertricks (the doubled/redoubled ladders per
 *   vulnerability), slam bonuses, insult, and the rubber bonus
 *   (700 at 2–0, 500 at 2–1).
 * - **Vulnerability is derived, never stored**: vulnerable ⇔ the side has
 *   won a game (`gamesWonIn`).
 * - **Honors are excluded** in v1 (ADR-0001 scope cuts); pass-outs score
 *   nothing and leave the sheet untouched, partscores persisting.
 *
 * Card play arrives at v1 step ④; until then nothing calls `scoreDeal`
 * from inside the engine, so a live rubber's sheet stays fresh. The
 * fold is pure and immutable so ④ can call it at the fall of the last
 * trick with no extra state machinery.
 */

import type { Contract, Doubling } from "./auction";
import { type Side, sideOf } from "./cards";

/** Why an above-the-line entry exists (spec §4 reason tags). */
export type AboveLineReason =
  "overtricks" | "undertricks" | "slam" | "insult" | "rubberBonus";

/** Below the line: contract points from one deal, counting toward game. */
export interface BelowLineEntry {
  readonly deal: number;
  readonly side: Side;
  readonly points: number;
  readonly contract: Contract;
}

/** Above the line: bonuses and penalties, never counting toward game. */
export interface AboveLineEntry {
  readonly deal: number;
  readonly side: Side;
  readonly points: number;
  readonly reason: AboveLineReason;
}

/** One game of the rubber: the below-line entries and who closed it. */
export interface GameLine {
  readonly belowLine: readonly BelowLineEntry[];
  /** Set when a side reached 100 below in this game; the last line may be open. */
  readonly wonBy: Side | null;
}

/** The structured scoresheet (spec §4): the UI renders it without re-deriving. */
export interface Scoresheet {
  /** Game 1 first; the final line is the current game while open. */
  readonly games: readonly GameLine[];
  readonly aboveLine: readonly AboveLineEntry[];
  /** Set once a side wins its second game; the sheet is then final. */
  readonly rubberWinner: Side | null;
}

/** How one deal ended: the contract reached and the declarer side's tricks. */
export interface DealResult {
  /** 1-based deal number within the rubber. */
  readonly deal: number;
  readonly contract: Contract;
  /** Tricks taken by the declarer's side, 0–13. */
  readonly tricksTaken: number;
}

/** A game is 100+ below the line (ADR-0001). */
export const GAME_POINTS = 100;

const DOUBLING_MULTIPLIER: Record<Doubling, number> = {
  none: 1,
  X: 2,
  XX: 4,
};

/** Undoubled value of one trick in the strain (NT's first trick is 40). */
function undoubledTrickValue(
  strain: Contract["strain"],
  trickIndex: number,
): number {
  switch (strain) {
    case "♣":
    case "♦":
      return 20;
    case "♥":
    case "♠":
      return 30;
    case "NT":
      return trickIndex === 0 ? 40 : 30;
  }
}

/**
 * Contract points for tricks bid and made — the below-the-line score.
 * `(base + (level − 1) × per) × (2 if doubled, 4 if redoubled)`, the
 * formula pinned as a fast-check property over all 35 bids.
 */
export function contractPoints(contract: Contract): number {
  const base = undoubledTrickValue(contract.strain, 0);
  const per = undoubledTrickValue(contract.strain, 1);
  return (
    (base + (contract.level - 1) * per) *
    (DOUBLING_MULTIPLIER[contract.doubling] ?? 1)
  );
}

/** Tricks the declarer side needs to make the contract. */
export function requiredTricks(contract: Contract): number {
  return 6 + contract.level;
}

/**
 * Above-the-line points for overtricks. Undoubled: trick value each
 * (an NT overtrick is 30 — only the first NT trick scores 40). Doubled:
 * 100/200 a trick; redoubled: 200/400 — per the declarer side's
 * vulnerability at deal time.
 */
export function overtrickPoints(
  contract: Contract,
  overtricks: number,
  vulnerable: boolean,
): number {
  if (overtricks <= 0) {
    return 0;
  }
  if (contract.doubling === "none") {
    return overtricks * undoubledTrickValue(contract.strain, 1);
  }
  const perDoubled = vulnerable ? 200 : 100;
  return overtricks * perDoubled * (contract.doubling === "XX" ? 2 : 1);
}

/**
 * Above-the-line penalty for undertricks, paid to the defenders.
 * Undoubled: 50 a trick (100 vulnerable). Doubled: 100 first then 200
 * for the 2nd–3rd then 300 each (not vulnerable), 200 first then 300
 * each (vulnerable). Redoubled: twice the doubled figures. The ladder
 * is nondecreasing per additional trick in every cell — a pinned
 * fast-check property.
 */
export function undertrickPenalty(
  contract: Contract,
  undertricks: number,
  vulnerable: boolean,
): number {
  if (undertricks <= 0) {
    return 0;
  }
  if (contract.doubling === "none") {
    return undertricks * (vulnerable ? 100 : 50);
  }
  let total = 0;
  for (let trick = 1; trick <= undertricks; trick++) {
    let trickPenalty: number;
    if (vulnerable) {
      trickPenalty = trick === 1 ? 200 : 300;
    } else {
      trickPenalty = trick === 1 ? 100 : trick <= 3 ? 200 : 300;
    }
    total += trickPenalty;
  }
  return contract.doubling === "XX" ? total * 2 : total;
}

/** The insult: 50 for making a doubled contract, 100 redoubled. */
export function insultBonus(contract: Contract): number {
  return contract.doubling === "X" ? 50 : contract.doubling === "XX" ? 100 : 0;
}

/** Slam bonus: 500/750 small (level 6), 1000/1500 grand (level 7). */
export function slamBonus(level: number, vulnerable: boolean): number {
  if (level === 6) {
    return vulnerable ? 750 : 500;
  }
  if (level === 7) {
    return vulnerable ? 1500 : 1000;
  }
  return 0;
}

/** Rubber bonus above the line: 700 at 2–0, 500 at 2–1. */
export function rubberBonus(loserGamesWon: number): number {
  return loserGamesWon === 0 ? 700 : 500;
}

/** Games a side has closed below the line; vulnerability derives from this. */
export function gamesWonIn(sheet: Scoresheet, side: Side): number {
  return sheet.games.filter((game) => game.wonBy === side).length;
}

/** Vulnerable ⇔ won a game (ADR-0001: derived, never stored). */
export function isVulnerable(sheet: Scoresheet, side: Side): boolean {
  return gamesWonIn(sheet, side) >= 1;
}

/** A fresh rubber's sheet: game 1 open, nothing above the line. */
export function createScoresheet(): Scoresheet {
  return {
    games: [{ belowLine: [], wonBy: null }],
    aboveLine: [],
    rubberWinner: null,
  };
}

/**
 * Fold one completed deal into the sheet. Pure: returns a new sheet.
 * The declarer side's vulnerability is derived from the sheet as it
 * stands before the deal. Pass-outs never reach this function (they
 * score nothing); scoring after the rubber is won throws — the sheet
 * is final.
 */
export function scoreDeal(sheet: Scoresheet, result: DealResult): Scoresheet {
  if (sheet.rubberWinner !== null) {
    throw new Error("scoreDeal: the rubber is over; the sheet is final");
  }
  const declarerSide = sideOf(result.contract.declarer);
  const vulnerable = isVulnerable(sheet, declarerSide);
  const needed = requiredTricks(result.contract);
  const above: AboveLineEntry[] = [];

  if (result.tricksTaken >= needed) {
    // Made: contract points below the line, then the above-line extras.
    const overtricks = result.tricksTaken - needed;
    const over = overtrickPoints(result.contract, overtricks, vulnerable);
    if (over > 0) {
      above.push({
        deal: result.deal,
        side: declarerSide,
        points: over,
        reason: "overtricks",
      });
    }
    const slam = slamBonus(result.contract.level, vulnerable);
    if (slam > 0) {
      above.push({
        deal: result.deal,
        side: declarerSide,
        points: slam,
        reason: "slam",
      });
    }
    const insult = insultBonus(result.contract);
    if (insult > 0) {
      above.push({
        deal: result.deal,
        side: declarerSide,
        points: insult,
        reason: "insult",
      });
    }

    // Fold the contract points into the game in progress; a total of 100+
    // closes the game, and a second closed game wins the rubber.
    const current = sheet.games[sheet.games.length - 1];
    if (current === undefined || current.wonBy !== null) {
      throw new Error("scoreDeal: no open game line on the sheet");
    }
    const points = contractPoints(result.contract);
    const belowLine: BelowLineEntry[] = [
      ...current.belowLine,
      {
        deal: result.deal,
        side: declarerSide,
        points,
        contract: result.contract,
      },
    ];
    const total =
      current.belowLine
        .filter((entry) => entry.side === declarerSide)
        .reduce((sum, entry) => sum + entry.points, 0) + points;
    const gameWon = total >= GAME_POINTS;

    let games: readonly GameLine[] = [
      ...sheet.games.slice(0, -1),
      { belowLine, wonBy: gameWon ? declarerSide : null },
    ];
    let winner: Side | null = null;
    if (gameWon) {
      const declarerGames = gamesWonIn(sheet, declarerSide) + 1;
      if (declarerGames >= 2) {
        // Rubber over: the bonus is 700 at 2–0, 500 at 2–1, and the
        // sheet is final — no new game line opens.
        winner = declarerSide;
        const loser: Side = declarerSide === "NS" ? "EW" : "NS";
        above.push({
          deal: result.deal,
          side: declarerSide,
          points: rubberBonus(gamesWonIn(sheet, loser)),
          reason: "rubberBonus",
        });
      } else {
        games = [...games, { belowLine: [], wonBy: null }];
      }
    }
    return {
      games,
      aboveLine: [...sheet.aboveLine, ...above],
      rubberWinner: winner,
    };
  }

  // Defeated: the defenders collect the penalty above the line.
  const defenders = declarerSide === "NS" ? "EW" : "NS";
  const penalty = undertrickPenalty(
    result.contract,
    needed - result.tricksTaken,
    vulnerable,
  );
  if (penalty > 0) {
    above.push({
      deal: result.deal,
      side: defenders,
      points: penalty,
      reason: "undertricks",
    });
  }
  return {
    games: sheet.games,
    aboveLine: [...sheet.aboveLine, ...above],
    rubberWinner: null,
  };
}
