/**
 * The rubber lifecycle: seeded deals, dealer rotation, pass-outs, card
 * play, undo/redo, save/resume, and completion (v1 steps ②–④).
 *
 * Everything random derives from the rubber seed via named streams
 * (see `rng.ts`): the first dealer from "first-dealer", deal `n`'s
 * shuffle from "deal:n". The rubber is therefore a deterministic
 * function of `(seed, action log)` — and replay, undo, and save/resume
 * all ride that one property:
 *
 * - **Replay** (`resumeRubber`, `undo`) refolds the log from a fresh
 *   deal 1; every folded action re-validates, so a corrupt save or log
 *   is rejected rather than trusted.
 * - **Undo/redo** (spec §3) are free anywhere within the current hand
 *   — auction and play alike — via log truncation plus replay.
 *   Completed deals are immutable: pass-outs and scored hands seal the
 *   log, and the scoresheet never rewinds.
 * - **Completion:** a side winning its second game finalizes the sheet
 *   (rubber bonus 700 at 2–0, 500 at 2–1) and the engine accepts no
 *   further actions. A new rubber is a fresh `createRubber(seed)` with
 *   a redrawn dealer; abandoning one discards the save with no
 *   unfinished-rubber bonuses (ADR-0001 scope cuts).
 *
 * The rubber's scores live in a structured `Scoresheet` (v1 step ③):
 * below-the-line entries per game, reason-tagged above-line entries,
 * and a rubber winner once a side closes its second game. Vulnerability
 * is derived from it (`gamesWonIn`), never stored. A deal folds in at
 * the fall of its 13th trick; pass-outs leave the sheet untouched,
 * partscores persisting toward the next game.
 */

import type { Action, CallInput, LegalAction, PlayInput } from "./action";
import {
  type AuctionRecord,
  type AuctionState,
  applyCall,
  type Call,
  type Contract,
  createAuction,
  legalCalls,
} from "./auction";
import {
  type Card,
  cardKey,
  DECK_SIZE,
  makeDeck,
  nextSeat,
  type Seat,
  sideOf,
  sortHand,
} from "./cards";
import {
  applyPlay,
  createPlay,
  legalCards,
  type PlayRecord,
  type PlayState,
  tricksWonBy,
} from "./play";
import { createRng, type RngSeed } from "./rng";
import {
  createScoresheet,
  type GameLine,
  gamesWonIn,
  type Scoresheet,
  scoreDeal,
} from "./scoring";

/** Seats, in the order hands are dealt from the shuffled deck. */
const DEAL_SEATS: readonly Seat[] = ["N", "E", "S", "W"];

export type Phase = "auction" | "play" | "complete";

/** A snapshot of where the rubber stands, returned by `step` and `status`. */
export interface StepResult {
  readonly phase: Phase;
  /** 1-based deal number within the rubber. */
  readonly deal: number;
  readonly dealer: Seat;
  /** Seat to act now; null when the rubber is over. */
  readonly actor: Seat | null;
  readonly contract: Contract | null;
}

export interface RubberScore {
  /** Games won below the line; a game is 100+ (ADR-0001). */
  readonly gamesWon: { readonly NS: number; readonly EW: number };
  /** Derived, never stored: vulnerable ⇔ gamesWon ≥ 1 (ADR-0001). */
  readonly vulnerable: { readonly NS: boolean; readonly EW: boolean };
}

/** The only information a brain ever receives (spec §2). */
export interface SeatView {
  readonly schemaVersion: 1;
  readonly seat: Seat;
  /** Own remaining cards only — hidden hands are never projected. */
  readonly hand: Card[];
  /** Every deal's auction so far, with dealer and vulnerability. */
  readonly auction: AuctionRecord[];
  /** The current deal's tricks: completed in order, the open trick last. */
  readonly play: PlayRecord[];
  /** The declarer's partner, face up once the opening lead is played. */
  readonly dummy: { seat: Seat; hand: Card[] } | null;
  readonly score: RubberScore;
  /** Legal actions for this seat now; empty unless it is this seat's turn. */
  readonly legal: LegalAction[];
}

/** Thrown by `step` (and `undo`/`redo`) when an action is not available. */
export class IllegalActionError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(`Illegal action: ${reason}`);
    this.name = "IllegalActionError";
    this.reason = reason;
  }
}

/**
 * An autosave (spec §3): `(seed, action log, scoresheet)`. The log is
 * the truth; the scoresheet rides along as a consistency check that
 * `resumeRubber` holds the replay against. The redo stack is
 * session-local and deliberately not saved.
 */
export interface RubberSave {
  readonly seed: string;
  readonly log: readonly Action[];
  readonly scoresheet: Scoresheet;
}

export interface Rubber {
  /** Per-seat projection; hidden hands are never exposed. */
  view(seat: Seat): SeatView;
  /** The current actor's legal calls or cards. */
  legalActions(): LegalAction[];
  /** Validates and applies an action; illegal actions throw. */
  step(action: LegalAction): StepResult;
  /** The complete, append-only action log. */
  log(): Action[];
  /** The structured rubber scoresheet; the UI renders it as-is (spec §4). */
  scoresheet(): Scoresheet;
  /** Current snapshot of the rubber. */
  status(): StepResult;
  /** `(seed, action log, scoresheet)` — resume via replay. */
  serialize(): RubberSave;
  /** Free within the current hand; completed deals are immutable. */
  undo(): void;
  /** Re-applies the last undone action. */
  redo(): void;
}

export class RubberEngine implements Rubber {
  private readonly seed: string;
  private dealNumber = 1;
  private dealer: Seat = "N";
  private hands: Record<Seat, Card[]> = { N: [], E: [], S: [], W: [] };
  private auction: AuctionState = createAuction("N");
  /** Non-null while a deal's card play is under way. */
  private play: PlayState | null = null;
  private readonly auctions: AuctionRecord[] = [];
  private readonly actionLog: Action[] = [];
  /** Popped by undo, drained by redo; dropped by any new step. */
  private redoStack: Action[] = [];
  /** Log index where the current, still-undoable deal began. */
  private dealStart = 0;
  /** The single source of rubber score; gamesWon and vulnerability derive from it. */
  private sheet: Scoresheet = createScoresheet();

  constructor(seed: RngSeed) {
    this.seed = String(seed);
    this.reset();
  }

  view(seat: Seat): SeatView {
    const liveHands = this.play === null ? this.hands : this.play.hands;
    const legal = this.currentActor() === seat ? this.legalActions() : [];
    return {
      schemaVersion: 1,
      seat,
      hand: [...(liveHands[seat] ?? [])],
      auction: this.auctions.map((record) => ({
        ...record,
        calls: [...record.calls],
      })),
      play: this.playRecords(),
      dummy: this.dummyView(),
      score: this.rubberScore(),
      legal,
    };
  }

  legalActions(): LegalAction[] {
    if (this.sheet.rubberWinner !== null) {
      return [];
    }
    if (this.play !== null) {
      return legalCards(this.play).map((card) => ({ type: "play", card }));
    }
    return legalCalls(this.auction).map((call) => ({ type: "call", call }));
  }

  step(action: LegalAction): StepResult {
    this.applyValidated(action);
    this.redoStack = [];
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
    const complete = this.sheet.rubberWinner !== null;
    const contract =
      this.play !== null
        ? this.play.contract
        : this.auction.phase === "complete"
          ? this.auction.contract
          : null;
    return {
      phase: complete ? "complete" : this.play !== null ? "play" : "auction",
      deal: this.dealNumber,
      dealer: this.dealer,
      actor: complete ? null : this.currentActor(),
      contract,
    };
  }

  serialize(): RubberSave {
    return {
      seed: this.seed,
      log: [...this.actionLog],
      scoresheet: this.scoresheet(),
    };
  }

  undo(): void {
    if (this.actionLog.length <= this.dealStart) {
      throw new IllegalActionError(
        "nothing to undo: the completed deals are immutable",
      );
    }
    const last = this.actionLog[this.actionLog.length - 1];
    if (last === undefined) {
      throw new Error("undo: the action log ended unexpectedly");
    }
    this.redoStack.push(last);
    this.replayLog(this.actionLog.slice(0, -1));
  }

  redo(): void {
    const next = this.redoStack.pop();
    if (next === undefined) {
      throw new IllegalActionError("nothing to redo");
    }
    this.applyLogged(next);
  }

  /** Replay a save's log, then hold it against the saved scoresheet. */
  static resume(save: RubberSave): RubberEngine {
    const engine = new RubberEngine(save.seed);
    engine.replayLog(save.log);
    if (!deepEquals(engine.scoresheet(), save.scoresheet)) {
      throw new Error(
        "resumeRubber: the save is inconsistent — replaying its action log does not reproduce the saved scoresheet",
      );
    }
    return engine;
  }

  /** Rebuild the rubber's ground state: deal 1, fresh from the seed. */
  private reset(): void {
    this.dealer = drawFirstDealer(this.seed);
    this.dealNumber = 1;
    this.hands = this.dealCards(1);
    this.auction = createAuction(this.dealer);
    this.auctions.length = 0;
    this.auctions.push(this.auctionRecord());
    this.play = null;
    this.actionLog.length = 0;
    this.sheet = createScoresheet();
    this.dealStart = 0;
  }

  private applyValidated(action: LegalAction): void {
    if (action.type === "call") {
      this.applyCallAction(action);
      return;
    }
    if (action.type === "play") {
      this.applyPlayAction(action);
      return;
    }
    throw new IllegalActionError(
      `unsupported action type "${String((action as { type: unknown }).type)}"`,
    );
  }

  private applyCallAction(action: CallInput): void {
    if (this.play !== null) {
      throw new IllegalActionError(
        "the auction is over; card play is under way",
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
      // deal; partscores below the line persist toward the next game.
      this.advanceToNextDeal();
    } else if (
      this.auction.phase === "complete" &&
      this.auction.contract !== null
    ) {
      this.play = createPlay(this.auction.contract, this.hands);
    }
  }

  private applyPlayAction(action: PlayInput): void {
    const play = this.play;
    if (play === null || play.phase !== "playing" || play.actor === null) {
      throw new IllegalActionError("no card play is under way");
    }
    const actor = play.actor;
    const legal = legalCards(play);
    if (!legal.some((card) => cardKey(card) === cardKey(action.card))) {
      throw new IllegalActionError(
        `${cardKey(action.card)} is not a legal card for ${actor}`,
      );
    }
    const played = applyPlay(play, actor, action.card);
    this.play = played;
    this.actionLog.push(
      action.explanation === undefined
        ? { kind: "play", seat: actor, card: action.card }
        : {
            kind: "play",
            seat: actor,
            card: action.card,
            explanation: action.explanation,
          },
    );
    if (played.phase === "complete") {
      this.closeDeal();
    }
  }

  /** Fall of the 13th trick: fold the deal's score, then deal on or stop. */
  private closeDeal(): void {
    const play = this.play;
    if (play === null) {
      throw new Error("closeDeal: no play in progress");
    }
    const declarerSide = sideOf(play.contract.declarer);
    this.sheet = scoreDeal(this.sheet, {
      deal: this.dealNumber,
      contract: play.contract,
      tricksTaken: tricksWonBy(play.tricks, declarerSide),
    });
    this.play = null;
    // The scored hand is immutable (spec §3): undo cannot reach back in.
    this.dealStart = this.actionLog.length;
    if (this.sheet.rubberWinner === null) {
      this.advanceToNextDeal();
    } else {
      // The rubber is over: the sheet is final, the hands are thrown in.
      this.hands = { N: [], E: [], S: [], W: [] };
    }
  }

  private advanceToNextDeal(): void {
    this.dealer = nextSeat(this.dealer);
    this.dealNumber += 1;
    this.hands = this.dealCards(this.dealNumber);
    this.auction = createAuction(this.dealer);
    this.auctions.push(this.auctionRecord());
    this.play = null;
    // Pass-outs and scored deals alike seal the undo boundary here.
    this.dealStart = this.actionLog.length;
  }

  /** Refold one logged action through the validating applier. */
  private applyLogged(action: Action): void {
    this.applyValidated(
      action.kind === "call"
        ? {
            type: "call",
            call: action.call,
            explanation: action.explanation,
          }
        : {
            type: "play",
            card: action.card,
            explanation: action.explanation,
          },
    );
  }

  /** Rebuild the rubber by replaying a log from scratch (undo, resume). */
  private replayLog(log: readonly Action[]): void {
    this.reset();
    for (const action of log) {
      this.applyLogged(action);
    }
  }

  /** The seat to act now; null when the rubber is over. */
  private currentActor(): Seat | null {
    if (this.sheet.rubberWinner !== null) {
      return null;
    }
    if (this.play !== null) {
      return this.play.actor;
    }
    return this.auction.phase === "auction" ? this.auction.actor : null;
  }

  /** Completed tricks in order, then the open trick (spec §2). */
  private playRecords(): PlayRecord[] {
    const play = this.play;
    if (play === null) {
      return [];
    }
    const open: PlayRecord = {
      leader: play.leader,
      plays: [...play.current],
      winner: null,
    };
    return [...play.tricks, open];
  }

  /** Dummy comes down with the opening lead (spec §2: public info only). */
  private dummyView(): { seat: Seat; hand: Card[] } | null {
    const play = this.play;
    if (
      play === null ||
      (play.tricks.length === 0 && play.current.length === 0)
    ) {
      return null;
    }
    return { seat: play.dummy, hand: [...(play.hands[play.dummy] ?? [])] };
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

/** Replay `(seed, log, scoresheet)` into the identical live rubber. */
export function resumeRubber(save: RubberSave): Rubber {
  return RubberEngine.resume(save);
}

function drawFirstDealer(seed: string): Seat {
  const draw = createRng(seed, "first-dealer");
  return DEAL_SEATS[Math.floor(draw() * DEAL_SEATS.length)] ?? "N";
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

/** Structural equality, for holding a replay against its save. */
function deepEquals(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length && a.every((item, i) => deepEquals(item, b[i]))
    );
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return false;
  }
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  ) {
    return false;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return (
    keysA.length === keysB.length &&
    keysA.every((key) =>
      deepEquals(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
    )
  );
}
