/**
 * The table store (spec §2: UI state) — v1 steps ⑥–⑧.
 *
 * The engine is the source of truth; this store is a projection plus
 * small view state. The engine and its AutoDriver live outside the
 * reactive state — they are mutable and never serialized — and every
 * action folds through `sync()`, which shapes a **public view** before
 * render: South's own hand, the revealed dummy, and card-back counts
 * for everyone else. Hidden hands never enter the store, so they can
 * never reach the render tree (ADR-0002 item 4).
 *
 * **Driving the table.** The AutoDriver (spec §2's second client)
 * drives the AI seats. From v1 step ⑦ the human makes their own calls
 * through the bidding box (`call`) and their own plays (`playCard`);
 * the driver stops whenever the human controls the actor — during the
 * auction that is South's own turn to call, and during play it includes
 * the dummy's cards when South is declaring (`controllerOf`).
 *
 * **The deal-end gate (step ⑧).** The engine folds a finished deal in
 * and immediately deals the next; the store holds that transition as
 * `dealEnd` and the pump freezes until the human acknowledges it in the
 * score modal (spec §6: the deal's full result, acknowledged before the
 * next deal). On rubber completion the same gate carries the rubber
 * result, the tally appends (ADR-0001), and `newRubber` starts fresh.
 * Abandoning discards the rubber with no unfinished-rubber bonuses.
 *
 * **Pacing.** AI actions are spaced a few hundred milliseconds apart so
 * the positional trick display stays legible (the one minimal card-play
 * motion, ADR-0002 item 7; `prefers-reduced-motion` reduces the CSS
 * transition to an instant swap — pacing is not motion). Tests set the
 * pace to 0 (microtask) or below 0 (frozen — snapshot screens for axe).
 *
 * **Autosave and undo (step ⑩).** Every sync writes the engine's
 * `serialize()` — `(seed, log, scoresheet)` — to localStorage; the
 * rubber ends by clearing it (the tally is the record of completed
 * rubbers). `boot()` (the page load path) replays that save via
 * `resumeRubber`, falling back to a fresh rubber when there is no
 * usable save. Undo is free anywhere within the current hand (ADR-0001)
 * but rewinds to the human's *previous decision* — popping any AI
 * actions after it, which the pump regenerates identically, so only
 * the human's changed choices matter. Redo re-applies the whole
 * truncated stack in one stroke, through the AI turns, deterministically.
 */

import {
  type Action,
  type AuctionRecord,
  type AutoDriver,
  type Call,
  type Card,
  type Contract,
  cardKey,
  controllerOf,
  createAutoDriver,
  createBrain,
  createRubber,
  createScoresheet,
  DECK_SIZE,
  type Phase,
  type PlayAction,
  type PlayRecord,
  type Rubber,
  type RubberScore,
  resumeRubber,
  type Scoresheet,
  type Seat,
  type Side,
  type StepResult,
} from "@bridgebitz/engine";
import { create } from "zustand";
import {
  callUtterance,
  cardName,
  contractName,
  SEAT_NAME,
  SIDE_NAME,
} from "./labels";
import { clearSave, readSave, writeSave } from "./save";
import { appendTally, readTally, sheetTotals, type TallyEntry } from "./tally";

/** The human always sits South (spec §0). */
export const HUMAN: Seat = "S";

const CARDS_PER_HAND = DECK_SIZE / 4;

/**
 * What the deal-end interstitial shows (step ⑧): the just-finished
 * deal, its contract (null when passed out), captured from the store's
 * pre-transition state at the instant the engine moves on. The score
 * entries themselves are read from the structured scoresheet, which
 * tags every entry with its deal.
 */
export interface DealEnd {
  readonly deal: number;
  readonly contract: Contract | null;
  readonly passedOut: boolean;
}

/** One opponent's public hand: face-up cards, or backs while hidden. */
export interface PublicHand {
  readonly seat: Seat;
  /** Face-up cards; empty while the seat's cards are hidden. */
  readonly cards: readonly Card[];
  /** Card backs to draw while hidden (cards still held). */
  readonly backs: number;
}

export interface TableState {
  readonly phase: Phase;
  readonly deal: number;
  readonly dealer: Seat;
  readonly actor: Seat | null;
  readonly score: RubberScore;
  /** The structured scoresheet (spec §4) — rendered as-is, never re-derived. */
  readonly sheet: Scoresheet;
  /** This deal's auction record — the permanent record (spec §6). */
  readonly auction: AuctionRecord | null;
  readonly contract: Contract | null;
  readonly rubberWinner: Side | null;
  readonly southHand: readonly Card[];
  readonly dummy: { seat: Seat; cards: readonly Card[] } | null;
  /** North, East, West — South rides in `southHand`. */
  readonly hands: readonly PublicHand[];
  /** The human's legal cards; empty unless it is the human's turn to play. */
  readonly legal: readonly Card[];
  /** The human's legal calls; empty unless it is South's turn to call. */
  readonly legalCalls: readonly Call[];
  /** Which hand the human plays from now: own, or dummy when declaring. */
  readonly legalHand: Seat | null;
  /** Reopen the auction record during play (top-bar icon). */
  readonly auctionOpen: boolean;
  /** Open the score modal (top-bar icon). */
  readonly scoreOpen: boolean;
  /** Open the keyboard-help popover ("?" icon or key, spec §7.8). */
  readonly helpOpen: boolean;
  /**
   * The just-finished deal, awaiting acknowledgment (step ⑧). Non-null
   * from the moment the engine moves on until the human acknowledges
   * the result; the pump and the human's actions wait behind it.
   */
  readonly dealEnd: DealEnd | null;
  /** Completed rubbers so far (ADR-0001 localStorage tally). */
  readonly tally: readonly TallyEntry[];
  /** The trick the center shows: the open one, or the last completed. */
  readonly trick: PlayRecord | null;
  readonly trickNumber: number;
  /** True while `trick` is still being played (no winner yet). */
  readonly trickLive: boolean;
  /** Log length at the last sync — narration only covers fresh actions. */
  readonly actionCount: number;
  /** Completed tricks in the current deal — detects a fresh trick result. */
  readonly tricksCompleted: number;
  /**
   * The human has something to take back: actions exist in the current
   * hand (ADR-0001: free undo within it) and at least one of them was
   * the human's own choice — a call by South, or a card from South's
   * hand or the dummy South controls as declarer. Undo always rewinds
   * to the human's previous decision, never just one AI action.
   */
  readonly canUndo: boolean;
  /** The redo stack holds actions the human took back and can restore. */
  readonly canRedo: boolean;
  readonly message: string;
  readonly pumping: boolean;

  /**
   * The page-load path (v1 step ⑩): resume the autosaved rubber via
   * replay when a usable save exists, else deal a fresh one. New and
   * abandoned rubbers go through `init`, which never resumes.
   */
  boot(): void;
  /** Start a fresh rubber; `seed` is random when omitted. */
  init(seed?: string): void;
  /** Submit the human's call during the auction. */
  call(call: Call): void;
  /** Submit the human's card (own hand or controlled dummy). */
  playCard(card: Card): void;
  /** Toggle the auction-record review overlay during play. */
  toggleAuction(): void;
  /** Toggle the score modal (top-bar icon). */
  toggleScore(): void;
  /** Toggle the keyboard-help popover ("?" key or top-bar icon). */
  toggleHelp(): void;
  /** Acknowledge the deal-end interstitial; the next deal then proceeds. */
  acknowledgeDeal(): void;
  /** After a completed rubber: fresh seed, redrawn dealer, reset sheet. */
  newRubber(): void;
  /** Discard the rubber — no unfinished-rubber bonuses (ADR-0001). */
  abandonRubber(): void;
  /**
   * Rewind to the human's previous decision in the current hand:
   * engine `undo()` pops the last action, and the rewind keeps popping
   * while an AI seat is to act (its actions regenerate identically).
   * The whole popped stack becomes redoable.
   */
  undo(): void;
  /** Re-apply everything the last undo took back, deterministically. */
  redo(): void;
}

let rubber: Rubber | null = null;
let driver: AutoDriver | null = null;
/** Bumped by every init; stale pumps see the change and stop. */
let runId = 0;
/** AI pacing: >0 milliseconds between actions, 0 microtasks, <0 frozen. */
let paceMs = 700;
/** Where fresh rubbers take their seed; tests pin it for determinism. */
let seedSource: () => string = defaultSeed;

/** Test seam for AI pacing. */
export function setPacing(ms: number): void {
  paceMs = ms;
}

/** Test seam: pin the seed every `init()` will use. */
export function setSeedSource(source: () => string): void {
  seedSource = source;
}

function defaultSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

const INITIAL_HANDS: PublicHand[] = (["N", "E", "W"] as const).map((seat) => ({
  seat,
  cards: [],
  backs: CARDS_PER_HAND,
}));

export const useTable = create<TableState>()((set, get) => {
  function wait(ms: number): Promise<void> {
    return ms <= 0
      ? Promise.resolve()
      : new Promise((resolve) => {
          setTimeout(resolve, ms);
        });
  }

  /** ⑦: the driver acts for AI seats; South speaks and plays for itself. */
  function shouldAutoAct(status: StepResult): boolean {
    if (status.phase === "complete" || status.actor === null) {
      return false;
    }
    return controllerOf(status.actor, status) !== HUMAN;
  }

  function messageFor(
    status: StepResult,
    winner: Side | null,
    humanToPlay: boolean,
  ): string {
    if (status.phase === "complete") {
      return winner === null
        ? "The rubber is over."
        : `${SIDE_NAME[winner]} win the rubber.`;
    }
    const actor = status.actor;
    if (actor === null) {
      return `Deal ${status.deal}.`;
    }
    if (status.phase === "auction") {
      return actor === HUMAN
        ? `Deal ${status.deal} — your turn to bid.`
        : `Deal ${status.deal} — ${SEAT_NAME[status.dealer]} dealing, ${SEAT_NAME[actor]} to bid.`;
    }
    if (humanToPlay) {
      return actor === HUMAN
        ? "Your turn — play a card."
        : `Your turn — play a card from dummy (${SEAT_NAME[actor]}).`;
    }
    return `${SEAT_NAME[actor]} to play.`;
  }

  /**
   * Did the human choose this play — their own seat, or the dummy they
   * control as declarer? Reads the *pre-step* state because the engine
   * may already have moved on (the next deal, say) by the time we speak.
   */
  function playedByHuman(action: PlayAction, prev: TableState): boolean {
    if (action.seat === HUMAN) {
      return true;
    }
    return (
      prev.phase === "play" &&
      prev.dummy !== null &&
      prev.dummy.seat === action.seat &&
      prev.contract?.declarer === HUMAN
    );
  }

  /** "You pass." / "West bids one no-trump — 15–17, balanced." */
  function callPhrase(action: Extract<Action, { kind: "call" }>): string {
    const you = action.seat === HUMAN;
    const who = you ? "You" : SEAT_NAME[action.seat];
    const note =
      action.explanation === undefined ? "" : ` — ${action.explanation}`;
    return `${who} ${callUtterance(action.call, you)}${note}.`;
  }

  /** "You play the queen of hearts." / "North plays the two of clubs." */
  function playPhrase(action: PlayAction, prev: TableState): string {
    const you = playedByHuman(action, prev);
    const who = you ? "You" : SEAT_NAME[action.seat];
    return `${who} ${you ? "play" : "plays"} the ${cardName(action.card)}.`;
  }

  /**
   * The polite narration (ADR-0002 item 3): whatever just happened —
   * the call, the play, the trick result, the contract at the auction's
   * end — then the turn baseline. The visible status line is the same
   * text; the on-screen auction table and scorepad stay the permanent
   * reviewable record. The deal's last trick is not narrated
   * individually: the engine folds the deal in the same step, and the
   * deal-end interstitial immediately carries its full result.
   */
  function narrate(
    status: StepResult,
    prev: TableState,
    last: Action | undefined,
    grew: boolean,
    trickJustWon: Seat | null,
    winner: Side | null,
    humanToPlay: boolean,
  ): string {
    const parts: string[] = [];
    if (grew && last !== undefined) {
      parts.push(
        last.kind === "call" ? callPhrase(last) : playPhrase(last, prev),
      );
    }
    if (
      prev.phase === "auction" &&
      status.phase === "play" &&
      status.contract !== null
    ) {
      parts.push(`The contract is ${contractName(status.contract)}.`);
    }
    if (trickJustWon !== null) {
      parts.push(
        trickJustWon === "N" || trickJustWon === "S"
          ? "Your side wins the trick."
          : `${SIDE_NAME.EW} win the trick.`,
      );
    }
    parts.push(messageFor(status, winner, humanToPlay));
    return parts.join(" ");
  }

  /** Fold the engine into the public view the UI renders. */
  function sync(): void {
    const r = rubber;
    if (r === null) {
      return;
    }
    const prev = get();
    const status = r.status();
    const view = r.view(HUMAN);
    const sheet = r.scoresheet();
    const winner = sheet.rubberWinner;
    const auction = view.auction[view.auction.length - 1] ?? null;

    // Step ⑧: catch the instant the engine moves past a finished deal
    // (or completes the rubber) and hold it as the unacknowledged
    // `dealEnd`, from the store's own pre-transition state. The pump
    // and the human's actions wait behind it until acknowledged.
    let dealEnd = prev.dealEnd;
    let tally = prev.tally;
    if (prev.phase !== "complete" && status.phase === "complete") {
      dealEnd = {
        deal: prev.deal,
        contract: prev.contract,
        passedOut: false,
      };
      const totals = sheetTotals(sheet);
      appendTally({
        winner: winner ?? "NS",
        ns: totals.NS,
        ew: totals.EW,
      });
      tally = readTally();
    } else if (status.deal > prev.deal) {
      dealEnd = {
        deal: prev.deal,
        contract: prev.contract,
        passedOut: prev.phase === "auction",
      };
    }

    const playedBy: Record<Seat, number> = { N: 0, E: 0, S: 0, W: 0 };
    for (const trick of view.play) {
      for (const played of trick.plays) {
        playedBy[played.seat] += 1;
      }
    }

    const dummy = view.dummy;
    const hands: PublicHand[] = (["N", "E", "W"] as const).map((seat) => {
      if (dummy !== null && dummy.seat === seat) {
        return { seat, cards: [...dummy.hand], backs: 0 };
      }
      return {
        seat,
        cards: [],
        backs:
          status.phase === "complete"
            ? 0 // the rubber is over: the hands were thrown in
            : CARDS_PER_HAND - playedBy[seat],
      };
    });

    const humanToPlay =
      status.phase === "play" &&
      status.actor !== null &&
      controllerOf(status.actor, status) === HUMAN;
    const actions = r.legalActions();
    const legal: Card[] = humanToPlay
      ? actions.flatMap((action) =>
          action.type === "play" ? [action.card] : [],
        )
      : [];
    const legalCalls: Call[] =
      status.phase === "auction" && status.actor === HUMAN
        ? actions.flatMap((action) =>
            action.type === "call" ? [action.call] : [],
          )
        : [];

    const records = view.play;
    const open = records[records.length - 1];
    const openLive = open !== undefined && open.plays.length > 0;
    const completed = records.filter((trick) => trick.winner !== null);
    const trick = openLive ? open : (completed[completed.length - 1] ?? null);
    const trickNumber = openLive ? completed.length + 1 : completed.length;

    // The narration covers only fresh actions: the log grew this sync,
    // and a trick closed this sync within the same deal.
    const logActions = r.log();
    const last = logActions[logActions.length - 1];
    const grew = logActions.length > prev.actionCount;
    const trickJustWon =
      status.deal === prev.deal && completed.length > prev.tricksCompleted
        ? (completed[completed.length - 1]?.winner ?? null)
        : null;

    // Undo availability (step ⑩): the current hand holds actions
    // (auction calls + cards played; completed deals are sealed) and at
    // least one was the human's own choice. The human's choices are a
    // call by South, a card from South's own hand, or a card from the
    // dummy South controls as declarer — never South's cards played by
    // an AI declarer when South is dummy.
    const actionsInHand =
      (auction?.calls.length ?? 0) +
      records.reduce((count, trick) => count + trick.plays.length, 0);
    const humanCalled = auction?.calls.some((call) => call.seat === HUMAN);
    const humanPlayed = records.some((trick) =>
      trick.plays.some((played) => {
        if (played.seat === HUMAN && dummy?.seat !== HUMAN) {
          return true; // South's own hand, not under an AI declarer
        }
        return (
          played.seat === dummy?.seat && status.contract?.declarer === HUMAN
        ); // the dummy South controls as declarer
      }),
    );
    const canUndo =
      status.phase !== "complete" &&
      actionsInHand > 0 &&
      (humanCalled === true || humanPlayed);
    // The redo mirror: any fresh step (human, AI, or a redo itself)
    // drops the engine's redo stack, and so does crossing a deal.
    const canRedo = !grew && status.deal === prev.deal && prev.canRedo;

    set({
      phase: status.phase,
      deal: status.deal,
      dealer: status.dealer,
      actor: status.actor,
      score: view.score,
      sheet,
      dealEnd,
      tally,
      auction,
      contract: status.contract,
      rubberWinner: winner,
      southHand: [...view.hand],
      dummy:
        dummy === null ? null : { seat: dummy.seat, cards: [...dummy.hand] },
      hands,
      legal,
      legalCalls,
      legalHand: humanToPlay ? status.actor : null,
      // A fresh deal shows its live auction in the center; any review
      // overlay from the previous deal clears automatically.
      auctionOpen:
        status.deal !== get().deal || status.phase === "auction"
          ? false
          : get().auctionOpen,
      trick,
      trickNumber,
      trickLive: openLive,
      actionCount: logActions.length,
      tricksCompleted: completed.length,
      canUndo,
      canRedo,
      message: narrate(
        status,
        prev,
        last,
        grew,
        trickJustWon,
        winner,
        humanToPlay,
      ),
    });

    // The autosave (step ⑩): every sync follows an engine change (an
    // action, an undo/redo, or a fresh/resumed rubber), so this is the
    // single place "save after every action" lives. A completed rubber
    // is never saved — the tally is its record; the next load deals
    // fresh. Deal-end folds are already saved as the next deal's
    // start: reload resumes there, the finished deal's result staying
    // in the score sheet.
    if (status.phase === "complete") {
      clearSave();
    } else {
      writeSave(r.serialize());
    }
  }

  /** Drive AI actions until the human is to act (or the rubber halts). */
  async function pump(): Promise<void> {
    const myRun = runId;
    set({ pumping: true });
    for (;;) {
      if (myRun !== runId) {
        return;
      }
      // Step ⑧: nothing moves past a finished deal until it is
      // acknowledged — not the AI seats, not the human.
      if (get().dealEnd !== null) {
        break;
      }
      const r = rubber;
      const status = r?.status();
      if (r === undefined || status === undefined || !shouldAutoAct(status)) {
        break;
      }
      driver?.tick();
      sync();
      if (get().dealEnd !== null) {
        break; // that tick finished the deal
      }
      await wait(paceMs);
    }
    if (myRun !== runId) {
      return;
    }
    set({ pumping: false });
  }

  return {
    phase: "auction",
    deal: 1,
    dealer: "N",
    actor: null,
    score: {
      gamesWon: { NS: 0, EW: 0 },
      vulnerable: { NS: false, EW: false },
    },
    sheet: createScoresheet(),
    auction: null,
    contract: null,
    rubberWinner: null,
    southHand: [],
    dummy: null,
    hands: INITIAL_HANDS,
    legal: [],
    legalCalls: [],
    legalHand: null,
    auctionOpen: false,
    scoreOpen: false,
    helpOpen: false,
    dealEnd: null,
    tally: [],
    trick: null,
    trickNumber: 0,
    trickLive: false,
    actionCount: 0,
    tricksCompleted: 0,
    canUndo: false,
    canRedo: false,
    message: "Dealing…",
    pumping: false,

    boot(): void {
      const save = readSave();
      let resumed: Rubber | null = null;
      // A completed rubber never saves (the store clears it), but a
      // stale one from an older build is unusable: the tally already
      // holds its record, so discard and deal fresh.
      if (save !== null && save.scoresheet.rubberWinner === null) {
        try {
          resumed = resumeRubber(save);
        } catch {
          resumed = null; // corrupted — deal fresh, the next sync re-saves
        }
      }
      if (resumed === null) {
        get().init();
        return;
      }
      rubber = resumed;
      runId += 1;
      driver = createAutoDriver({
        rubber,
        human: HUMAN,
        brains: createBrain({ name: "SAYC basic", level: "basic" }),
      });
      const status = rubber.status();
      const view = rubber.view(HUMAN);
      const completedTricks = view.play.filter(
        (trick) => trick.winner !== null,
      ).length;
      // Seed the store's "previous" state from the resumed rubber so
      // the first sync cannot misread it: no phantom deal-end (the
      // resumed deal is where the table already stands), no narration
      // of long-replayed actions, no undo of actions the human never
      // just took. The redo stack is deliberately not saved.
      set({
        dealEnd: null,
        scoreOpen: false,
        helpOpen: false,
        tally: readTally(),
        deal: status.deal,
        phase: status.phase,
        actionCount: rubber.log().length,
        tricksCompleted: completedTricks,
        canUndo: false,
        canRedo: false,
      });
      sync();
      set({ pumping: false });
      if (paceMs >= 0) {
        void pump();
      }
    },

    init(seed?: string): void {
      runId += 1;
      rubber = createRubber(seed ?? seedSource());
      driver = createAutoDriver({
        rubber,
        human: HUMAN,
        brains: createBrain({ name: "SAYC basic", level: "basic" }),
      });
      // A fresh rubber clears the view state *before* syncing, so the
      // old rubber's final state can never read as a deal transition.
      set({
        dealEnd: null,
        scoreOpen: false,
        helpOpen: false,
        tally: readTally(),
      });
      sync();
      set({ pumping: false });
      if (paceMs >= 0) {
        void pump();
      }
    },

    call(call: Call): void {
      const r = rubber;
      if (r === null) {
        return;
      }
      if (get().dealEnd !== null) {
        return; // the finished deal must be acknowledged first
      }
      const status = r.status();
      if (
        status.phase !== "auction" ||
        status.actor !== HUMAN ||
        !get().legalCalls.some((legal) => callEquals(legal, call))
      ) {
        return;
      }
      r.step({ type: "call", call });
      sync();
      void pump();
    },

    toggleAuction(): void {
      if (get().phase !== "play" || get().auction === null) {
        return;
      }
      set((state) => ({ auctionOpen: !state.auctionOpen }));
    },

    toggleScore(): void {
      set((state) => ({ scoreOpen: !state.scoreOpen }));
    },

    toggleHelp(): void {
      set((state) => ({ helpOpen: !state.helpOpen }));
    },

    acknowledgeDeal(): void {
      if (get().dealEnd === null) {
        return;
      }
      set({ dealEnd: null, scoreOpen: false });
      if (get().phase !== "complete") {
        void pump();
      }
    },

    newRubber(): void {
      get().init();
    },

    abandonRubber(): void {
      get().init();
    },

    undo(): void {
      const r = rubber;
      if (
        r === null ||
        get().dealEnd !== null ||
        get().pumping ||
        !get().canUndo
      ) {
        return;
      }
      // Rewind past AI actions to just before the human's previous
      // choice; the engine throws at the current hand's sealed start,
      // which the derived canUndo makes unreachable — kept as a guard.
      let rewound = false;
      for (;;) {
        try {
          r.undo();
        } catch {
          break;
        }
        rewound = true;
        const status = r.status();
        if (
          status.actor !== null &&
          controllerOf(status.actor, status) === HUMAN
        ) {
          break; // the human's previous decision stands before them
        }
      }
      if (!rewound) {
        return;
      }
      sync();
      set({ canRedo: true });
      const status = r.status();
      const aiToAct =
        status.phase !== "complete" &&
        status.actor !== null &&
        controllerOf(status.actor, status) !== HUMAN;
      if (aiToAct && paceMs >= 0) {
        // The rewind ran to the hand's start with an AI to act: the
        // pump regenerates its actions identically (ADR-0001), which
        // drops the redo stack — mirroring the engine exactly.
        void pump();
      } else {
        set({ message: `Taken back — ${get().message}` });
      }
    },

    redo(): void {
      const r = rubber;
      if (
        r === null ||
        get().dealEnd !== null ||
        get().pumping ||
        !get().canRedo
      ) {
        return;
      }
      // One stroke: re-apply the whole truncated stack, through the AI
      // turns, deterministically (ADR-0001 — redo re-applies truncated
      // actions). The loop ends at the engine's empty-stack throw.
      for (;;) {
        try {
          r.redo();
        } catch {
          break;
        }
      }
      sync();
    },

    playCard(card: Card): void {
      const r = rubber;
      if (r === null) {
        return;
      }
      if (get().dealEnd !== null) {
        return; // the finished deal must be acknowledged first
      }
      const status = r.status();
      if (
        status.phase !== "play" ||
        status.actor === null ||
        controllerOf(status.actor, status) !== HUMAN
      ) {
        return;
      }
      const legal = get().legal;
      if (!legal.some((held) => cardKey(held) === cardKey(card))) {
        return;
      }
      r.step({ type: "play", card });
      sync();
      void pump();
    },
  };
});

function callEquals(a: Call, b: Call): boolean {
  if (a.type !== b.type) {
    return false;
  }
  if (a.type === "bid" && b.type === "bid") {
    return a.level === b.level && a.strain === b.strain;
  }
  return true;
}
