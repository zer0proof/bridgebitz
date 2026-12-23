/**
 * The table store (spec §2: UI state) — v1 step ⑥, ticket #14.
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
 * drives the AI seats. Until the auction UI lands (v1 step ⑦) it also
 * drives South's calls through South's brain — the auction plays out
 * automatically and the human takes over at the first card they
 * control. During play the driver stops whenever the human is to act,
 * which as declarer includes the dummy's cards (`controllerOf`).
 *
 * **Pacing.** AI actions are spaced a few hundred milliseconds apart so
 * the positional trick display stays legible (the one minimal card-play
 * motion, ADR-0002 item 7; `prefers-reduced-motion` reduces the CSS
 * transition to an instant swap — pacing is not motion). Tests set the
 * pace to 0 (microtask) or below 0 (frozen — snapshot screens for axe).
 */

import {
  type AutoDriver,
  type Card,
  type Contract,
  cardKey,
  controllerOf,
  createAutoDriver,
  createBrain,
  createRubber,
  DECK_SIZE,
  type Phase,
  type PlayRecord,
  type Rubber,
  type RubberScore,
  type Seat,
  type Side,
  type StepResult,
} from "@bridgebitz/engine";
import { create } from "zustand";
import { SEAT_NAME, SIDE_NAME } from "./labels";

/** The human always sits South (spec §0). */
export const HUMAN: Seat = "S";

const CARDS_PER_HAND = DECK_SIZE / 4;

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
  readonly contract: Contract | null;
  readonly rubberWinner: Side | null;
  readonly southHand: readonly Card[];
  readonly dummy: { seat: Seat; cards: readonly Card[] } | null;
  /** North, East, West — South rides in `southHand`. */
  readonly hands: readonly PublicHand[];
  /** The human's legal cards; empty unless it is the human's turn. */
  readonly legal: readonly Card[];
  /** Which hand the human plays from now: own, or dummy when declaring. */
  readonly legalHand: Seat | null;
  /** The trick the center shows: the open one, or the last completed. */
  readonly trick: PlayRecord | null;
  readonly trickNumber: number;
  /** True while `trick` is still being played (no winner yet). */
  readonly trickLive: boolean;
  readonly message: string;
  readonly pumping: boolean;

  /** Start a fresh rubber; `seed` is random when omitted. */
  init(seed?: string): void;
  /** Submit the human's card (own hand or controlled dummy). */
  playCard(card: Card): void;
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

  /** ⑥: the whole auction is AI-driven (the bidding box is step ⑦). */
  function shouldAutoAct(status: StepResult): boolean {
    if (status.phase === "complete" || status.actor === null) {
      return false;
    }
    if (status.phase === "auction") {
      return true;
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
      return `Deal ${status.deal} — ${SEAT_NAME[status.dealer]} dealing, ${SEAT_NAME[actor]} to bid.`;
    }
    if (humanToPlay) {
      return actor === HUMAN
        ? "Your turn — play a card."
        : `Your turn — play a card from dummy (${SEAT_NAME[actor]}).`;
    }
    return `${SEAT_NAME[actor]} to play.`;
  }

  /** Fold the engine into the public view the UI renders. */
  function sync(): void {
    const r = rubber;
    if (r === null) {
      return;
    }
    const status = r.status();
    const view = r.view(HUMAN);
    const winner = r.scoresheet().rubberWinner;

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
      return { seat, cards: [], backs: CARDS_PER_HAND - playedBy[seat] };
    });

    const humanToPlay =
      status.phase === "play" &&
      status.actor !== null &&
      controllerOf(status.actor, status) === HUMAN;
    const legal: Card[] = humanToPlay
      ? r
          .legalActions()
          .flatMap((action) => (action.type === "play" ? [action.card] : []))
      : [];

    const records = view.play;
    const open = records[records.length - 1];
    const openLive = open !== undefined && open.plays.length > 0;
    const completed = records.filter((trick) => trick.winner !== null);
    const trick = openLive ? open : (completed[completed.length - 1] ?? null);
    const trickNumber = openLive ? completed.length + 1 : completed.length;

    set({
      phase: status.phase,
      deal: status.deal,
      dealer: status.dealer,
      actor: status.actor,
      score: view.score,
      contract: status.contract,
      rubberWinner: winner,
      southHand: [...view.hand],
      dummy:
        dummy === null ? null : { seat: dummy.seat, cards: [...dummy.hand] },
      hands,
      legal,
      legalHand: humanToPlay ? status.actor : null,
      trick,
      trickNumber,
      trickLive: openLive,
      message: messageFor(status, winner, humanToPlay),
    });
  }

  /** Drive AI actions until the human is to act (or the rubber halts). */
  async function pump(): Promise<void> {
    const myRun = runId;
    set({ pumping: true });
    for (;;) {
      if (myRun !== runId) {
        return;
      }
      const r = rubber;
      const status = r?.status();
      if (r === undefined || status === undefined || !shouldAutoAct(status)) {
        break;
      }
      driver?.tick();
      sync();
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
    contract: null,
    rubberWinner: null,
    southHand: [],
    dummy: null,
    hands: INITIAL_HANDS,
    legal: [],
    legalHand: null,
    trick: null,
    trickNumber: 0,
    trickLive: false,
    message: "Dealing…",
    pumping: false,

    init(seed?: string): void {
      runId += 1;
      rubber = createRubber(seed ?? seedSource());
      driver = createAutoDriver({
        rubber,
        human: null,
        brains: createBrain({ name: "SAYC basic", level: "basic" }),
      });
      sync();
      set({ pumping: false });
      if (paceMs >= 0) {
        void pump();
      }
    },

    playCard(card: Card): void {
      const r = rubber;
      if (r === null) {
        return;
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
