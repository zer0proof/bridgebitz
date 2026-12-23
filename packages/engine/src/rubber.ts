/**
 * The rubber lifecycle: seeded deals, dealer rotation, pass-outs, and the
 * engine's public surface (v1 step ②, ticket #10).
 *
 * Everything random derives from the rubber seed via named streams
 * (see `rng.ts`): the first dealer from "first-dealer", deal `n`'s shuffle
 * from "deal:n". The rubber is therefore a deterministic function of
 * `(seed, action log)` — the property the v1 engine is built on
 * (replay, undo, save/resume all ride it).
 *
 * Dealer rotation (ADR-0001): clockwise after every completed deal;
 * a pass-out advances the rotation with no score. Card play arrives at
 * v1 step ④, so an auction that ends in a contract parks the engine in
 * phase "play" with no legal actions until then.
 *
 * The rubber's scores live in a structured `Scoresheet` (v1 step ③,
 * ticket #11): below-the-line entries per game, reason-tagged above-line
 * entries, and a rubber winner once a side closes its second game.
 * Vulnerability is derived from it (`gamesWonIn`), never stored. Deals
 * score when the last trick falls (step ④); pass-outs leave the sheet
 * untouched, partscores persisting toward the next game.
 */

import {
  type Action,
  type AuctionRecord,
  type AuctionState,
  applyCall,
  type Call,
  type Contract,
  createAuction,
  type LegalAction,
  legalCalls,
} from "./auction";
import {
  type Card,
  DECK_SIZE,
  makeDeck,
  nextSeat,
  type Seat,
  sortHand,
} from "./cards";
import { createRng, type RngSeed } from "./rng";
import {
  createScoresheet,
  type GameLine,
  gamesWonIn,
  type Scoresheet,
} from "./scoring";

/** Seats, in the order hands are dealt from the shuffled deck. */
const DEAL_SEATS: readonly Seat[] = ["N", "E", "S", "W"];

export type Phase = "auction" | "play";

/** A snapshot of where the rubber stands, returned by `step` and `status`. */
export interface StepResult {
  readonly phase: Phase;
  /** 1-based deal number within the rubber. */
  readonly deal: number;
  readonly dealer: Seat;
  /** Seat to act now; null when waiting for card play. */
  readonly actor: Seat | null;
  readonly contract: Contract | null;
}

export interface RubberScore {
  /** Games won below the line; a game is 100+ (ADR-0001). */
  readonly gamesWon: { readonly NS: number; readonly EW: number };
  /** Derived, never stored: vulnerable ⇔ gamesWon ≥ 1 (ADR-0001). */
  readonly vulnerable: { readonly NS: boolean; readonly EW: boolean };
}

/** One played card; card play lands at v1 step ④. */
export interface PlayRecord {
  readonly seat: Seat;
  readonly card: Card;
}

/** The only information a brain ever receives (spec §2). */
export interface SeatView {
  readonly schemaVersion: 1;
  readonly seat: Seat;
  /** Own 13 cards only. */
  readonly hand: Card[];
  /** Every deal's auction so far, with dealer and vulnerability. */
  readonly auction: AuctionRecord[];
  /** Empty until card play lands (v1 step ④). */
  readonly play: PlayRecord[];
  /** Null until dummy is revealed (v1 step ④). */
  readonly dummy: { seat: Seat; hand: Card[] } | null;
  readonly score: RubberScore;
  /** Legal calls for this seat now; empty unless it is this seat's turn. */
  readonly legal: LegalAction[];
}

/** Thrown by `step` when an action is not in `legalActions()`. */
export class IllegalActionError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(`Illegal action: ${reason}`);
    this.name = "IllegalActionError";
    this.reason = reason;
  }
}

export interface Rubber {
  /** Per-seat projection; hidden hands are never exposed. */
  view(seat: Seat): SeatView;
  /** The current actor's legal calls (or cards, from v1 step ④). */
  legalActions(): LegalAction[];
  /** Validates and applies an action; illegal actions throw. */
  step(action: LegalAction): StepResult;
  /** The complete, append-only action log. */
  log(): Action[];
  /** The structured rubber scoresheet; the UI renders it as-is (spec §4). */
  scoresheet(): Scoresheet;
  /** Current snapshot of the rubber. */
  status(): StepResult;
}

/** A rubber in flight; `resumeRubber` (v1 step ④) reconstructs one from a save. */
export class RubberEngine implements Rubber {
  private readonly seed: string;
  private dealNumber = 1;
  private dealer: Seat;
  private hands: Record<Seat, Card[]>;
  private auction: AuctionState;
  private readonly auctions: AuctionRecord[] = [];
  private readonly actionLog: Action[] = [];
  /** The single source of rubber score; gamesWon and vulnerability derive from it. */
  private sheet: Scoresheet = createScoresheet();

  constructor(seed: RngSeed) {
    this.seed = String(seed);
    const draw = createRng(this.seed, "first-dealer");
    this.dealer = DEAL_SEATS[Math.floor(draw() * DEAL_SEATS.length)] ?? "N";
    this.hands = this.dealCards(this.dealNumber);
    this.auction = createAuction(this.dealer);
    this.auctions.push(this.auctionRecord());
  }

  view(seat: Seat): SeatView {
    const isActor =
      this.auction.phase === "auction" && this.auction.actor === seat;
    return {
      schemaVersion: 1,
      seat,
      hand: [...(this.hands[seat] ?? [])],
      auction: this.auctions.map((record) => ({
        ...record,
        calls: [...record.calls],
      })),
      play: [],
      dummy: null,
      score: this.rubberScore(),
      legal: isActor ? this.legalActions() : [],
    };
  }

  legalActions(): LegalAction[] {
    return legalCalls(this.auction).map((call) => ({ type: "call", call }));
  }

  step(action: LegalAction): StepResult {
    if (action.type !== "call") {
      throw new IllegalActionError(
        `unsupported action type "${String(action.type)}"`,
      );
    }
    if (this.auction.phase !== "auction") {
      throw new IllegalActionError(
        "the auction is over; there are no legal calls",
      );
    }
    const legal = legalCalls(this.auction);
    if (!legal.some((call) => callEquals(call, action.call))) {
      throw new IllegalActionError(
        `${callLabel(action.call)} is not a legal call for ${this.auction.actor}`,
      );
    }
    this.auction = applyCall(this.auction, action.call, action.explanation);
    this.actionLog.push(...this.auction.calls.slice(-1));
    this.auctions[this.auctions.length - 1] = this.auctionRecord();
    if (this.auction.phase === "passed-out") {
      // ADR-0001: no score, cards thrown in, rotation advances, a fresh
      // deal; partscores below the line persist — the scoresheet is
      // untouched, so anything already below the line carries toward
      // the next game (deals score at v1 step ④).
      this.dealer = nextSeat(this.dealer);
      this.dealNumber += 1;
      this.hands = this.dealCards(this.dealNumber);
      this.auction = createAuction(this.dealer);
      this.auctions.push(this.auctionRecord());
    }
    return this.status();
  }

  log(): Action[] {
    return [...this.actionLog];
  }

  scoresheet(): Scoresheet {
    const games: GameLine[] = this.sheet.games.map((game) => ({
      belowLine: [...game.belowLine],
      wonBy: game.wonBy,
    }));
    return {
      games,
      aboveLine: [...this.sheet.aboveLine],
      rubberWinner: this.sheet.rubberWinner,
    };
  }

  status(): StepResult {
    return {
      phase: this.auction.phase === "complete" ? "play" : "auction",
      deal: this.dealNumber,
      dealer: this.dealer,
      actor: this.auction.phase === "auction" ? this.auction.actor : null,
      contract: this.auction.contract,
    };
  }

  private rubberScore(): RubberScore {
    const gamesWon = {
      NS: gamesWonIn(this.sheet, "NS"),
      EW: gamesWonIn(this.sheet, "EW"),
    };
    return {
      gamesWon,
      vulnerable: {
        NS: gamesWon.NS >= 1,
        EW: gamesWon.EW >= 1,
      },
    };
  }

  private auctionRecord(): AuctionRecord {
    const score = this.rubberScore();
    return {
      dealer: this.auction.dealer,
      vulnerability: score.vulnerable,
      calls: [...this.auction.calls],
    };
  }

  /** Deal `n`'s shuffle: pure function of (seed, n) via the "deal:n" stream. */
  private dealCards(dealNumber: number): Record<Seat, Card[]> {
    const rng = createRng(this.seed, `deal:${dealNumber}`);
    const deck = makeDeck();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const upper = deck[j];
      const lower = deck[i];
      if (upper === undefined || lower === undefined) {
        throw new Error("dealCards: deck index out of range");
      }
      deck[j] = lower;
      deck[i] = upper;
    }
    if (deck.length !== DECK_SIZE) {
      throw new Error("dealCards: deck size drifted");
    }
    const hands = {} as Record<Seat, Card[]>;
    DEAL_SEATS.forEach((seat, index) => {
      const from = index * 13;
      hands[seat] = sortHand(deck.slice(from, from + 13));
    });
    return hands;
  }
}

export function createRubber(seed: RngSeed): Rubber {
  return new RubberEngine(seed);
}

function callEquals(a: Call, b: Call): boolean {
  if (a.type !== b.type) {
    return false;
  }
  if (a.type === "bid" && b.type === "bid") {
    return a.level === b.level && a.strain === b.strain;
  }
  return true;
}

function callLabel(call: Call): string {
  switch (call.type) {
    case "pass":
      return "pass";
    case "double":
      return "double";
    case "redouble":
      return "redouble";
    case "bid":
      return `${call.level}${call.strain}`;
  }
}
