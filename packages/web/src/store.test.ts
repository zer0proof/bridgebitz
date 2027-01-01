import {
  controllerOf,
  createAutoDriver,
  createBrain,
  createRubber,
  DECK_SIZE,
  type PlayedCard,
  type Seat,
} from "@bridgebitz/engine";
import { beforeEach, describe, expect, it } from "vitest";
import { setPacing, useTable } from "./store";
import { bidToPlay, chooseSouthCall, settle } from "./test-helpers";

const CARDS_PER_HAND = DECK_SIZE / 4;

function playedBySeat(plays: readonly PlayedCard[]): Record<Seat, number> {
  const counts: Record<Seat, number> = { N: 0, E: 0, S: 0, W: 0 };
  for (const played of plays) {
    counts[played.seat] += 1;
  }
  return counts;
}

/**
 * Drive a reference engine over the same seed to the store's stopping
 * point (the first card the human controls), so the store's public
 * projection can be held against the engine's own view. South's calls
 * follow the same deterministic `chooseSouthCall` as the store tests.
 */
function referenceAtFirstHumanTurn(seed: string) {
  const rubber = createRubber(seed);
  const driver = createAutoDriver({
    rubber,
    human: "S",
    brains: createBrain({ name: "SAYC basic", level: "basic" }),
  });
  let bidDeal = -1;
  for (let guard = 0; guard < 10_000; guard++) {
    const current = rubber.status();
    const humanTurn =
      current.phase === "play" &&
      current.actor !== null &&
      controllerOf(current.actor, current) === "S";
    if (current.phase === "complete" || current.actor === null || humanTurn) {
      break;
    }
    if (current.phase === "auction" && current.actor === "S") {
      const legalCalls = rubber
        .legalActions()
        .flatMap((action) => (action.type === "call" ? [action.call] : []));
      const call = chooseSouthCall(legalCalls, bidDeal === current.deal);
      bidDeal = current.deal;
      if (call !== undefined) {
        rubber.step({ type: "call", call });
      } else {
        driver.tick();
      }
    } else {
      driver.tick();
    }
  }
  return rubber;
}

describe("table store (v1 steps ⑥–⑦)", () => {
  beforeEach(() => {
    setPacing(0);
    localStorage.clear(); // the autosave persists across tests (step ⑩)
  });

  it("hands the auction to South, then stops at the human's turn to play", async () => {
    useTable.getState().init("auction-seed");
    await settle();
    const opening = useTable.getState();
    expect(opening.phase).toBe("auction");
    expect(opening.actor).toBe("S");
    expect(opening.legalCalls.length).toBeGreaterThan(0);
    expect(opening.legal).toEqual([]);
    expect(opening.auction?.calls).toEqual([]);

    await bidToPlay();
    const state = useTable.getState();
    expect(state.phase).toBe("play");
    expect(state.contract).not.toBeNull();
    expect(state.deal).toBe(1);
    expect(state.legalCalls).toEqual([]);
    expect(state.auction?.calls.length).toBeGreaterThan(0);
    expect(
      state.auction?.calls.some((call) => call.explanation !== undefined),
    ).toBe(true);
    expect(state.southHand).toHaveLength(CARDS_PER_HAND);
    // The pump stops for the human — either their own turn or, when the
    // human declares, having waited through the opening lead.
    if (state.legalHand !== null) {
      expect(state.legal.length).toBeGreaterThan(0);
      expect(
        state.legalHand === "S" || state.dummy?.seat === state.legalHand,
      ).toBe(true);
    }
  });

  it("projects the public view: hidden hands never leave the engine", async () => {
    useTable.getState().init("projection-seed");
    await bidToPlay();
    const state = useTable.getState();
    const rubber = referenceAtFirstHumanTurn("projection-seed");
    const view = rubber.view("S");
    const played = playedBySeat(view.play.flatMap((trick) => trick.plays));

    expect([...state.southHand]).toEqual(view.hand);
    expect(state.auction?.calls).toEqual(
      view.auction[view.auction.length - 1]?.calls,
    );
    for (const hand of state.hands) {
      if (state.dummy?.seat === hand.seat) {
        expect([...hand.cards]).toEqual(view.dummy?.hand ?? []);
        expect(hand.backs).toBe(0);
      } else {
        expect(hand.cards).toEqual([]);
        expect(hand.backs).toBe(CARDS_PER_HAND - played[hand.seat]);
      }
    }
    if (state.legalHand !== null) {
      const expected = rubber
        .legalActions()
        .flatMap((action) => (action.type === "play" ? [action.card] : []));
      expect([...state.legal]).toEqual(expected);
    }
  });

  it("ignores calls outside South's legal set", async () => {
    useTable.getState().init("illegal-call-seed");
    await settle();
    const before = useTable.getState();
    const illegal = { type: "bid" as const, level: 1, strain: "♣" as const };
    if (
      before.legalCalls.some(
        (call) =>
          call.type === "bid" && call.level === 1 && call.strain === "♣",
      )
    ) {
      return; // 1♣ happens to be legal this turn
    }
    before.call(illegal);
    const after = useTable.getState();
    expect(after.phase).toBe("auction");
    expect(after.actor).toBe("S");
    expect([...after.legalCalls]).toEqual([...before.legalCalls]);
  });

  it("opens and closes the auction record during play", async () => {
    useTable.getState().init("review-seed");
    await bidToPlay();
    expect(useTable.getState().auctionOpen).toBe(false);
    useTable.getState().toggleAuction();
    expect(useTable.getState().auctionOpen).toBe(true);
    useTable.getState().toggleAuction();
    expect(useTable.getState().auctionOpen).toBe(false);
  });

  it("plays a full deal end to end: the engine folds it in and deals on", async () => {
    useTable.getState().init("full-deal-seed");
    let guard = 0;
    while (guard++ < 1000) {
      await bidToPlay();
      await settle();
      const state = useTable.getState();
      if (state.deal > 1 || state.phase === "complete") {
        break;
      }
      if (state.phase === "play" && state.legal.length > 0) {
        const card = state.legal[0];
        if (card !== undefined) {
          useTable.getState().playCard(card);
        }
      }
    }
    const state = useTable.getState();
    expect(state.deal).toBeGreaterThan(1);
    // The next deal is dealt: South holds at most a fresh 13, and the
    // public view keeps its shape (hidden seats stay hidden).
    for (const hand of state.hands) {
      expect(hand.cards.length + hand.backs).toBeLessThanOrEqual(13);
    }
  });

  it("ignores cards outside the legal set", async () => {
    useTable.getState().init("illegal-seed");
    await bidToPlay();
    await settle();
    const before = useTable.getState();
    if (before.legal.length === 0) {
      return; // the human is dummy this deal — nothing to submit
    }
    const notLegal = before.southHand.find(
      (card) =>
        !before.legal.some(
          (legal) => legal.rank === card.rank && legal.suit === card.suit,
        ),
    );
    if (notLegal === undefined) {
      return; // the whole hand happens to be legal this turn
    }
    useTable.getState().playCard(notLegal);
    const after = useTable.getState();
    expect(after.southHand).toHaveLength(before.southHand.length);
    expect([...after.legal]).toEqual([...before.legal]);
  });

  it("is deterministic per seed across inits", async () => {
    useTable.getState().init("determinism-seed");
    await bidToPlay();
    const first = useTable.getState();
    const snapshot = {
      contract: first.contract,
      dealer: first.dealer,
      southHand: [...first.southHand],
      hands: first.hands.map((hand) => ({ ...hand, cards: [...hand.cards] })),
    };

    useTable.getState().init("determinism-seed");
    await bidToPlay();
    const second = useTable.getState();
    expect(second.contract).toEqual(snapshot.contract);
    expect(second.dealer).toBe(snapshot.dealer);
    expect([...second.southHand]).toEqual(snapshot.southHand);
    expect(
      second.hands.map((hand) => ({ ...hand, cards: [...hand.cards] })),
    ).toEqual(snapshot.hands);
  });
});
