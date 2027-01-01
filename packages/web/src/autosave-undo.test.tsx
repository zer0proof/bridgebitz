/**
 * Autosave, resume, and undo (v1 step ⑩, ticket #18), store and UI
 * level: every action rewrites the `(seed, log, scoresheet)` save;
 * `boot` — the page-load path — replays it exactly, mid-auction and
 * mid-play; a completed rubber clears it (the tally is the record);
 * an abandoned one is discarded. Undo rewinds to the human's previous
 * decision — popping the AI actions after it, which regenerate
 * identically — and redo re-applies the whole stack through the AI
 * turns, deterministically (ADR-0001).
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { readSave } from "./save";
import { setPacing, setSeedSource, useTable } from "./store";
import { readTally } from "./tally";
import { bidToPlay, chooseSouthCall, settle } from "./test-helpers";

/** The comparable half of the store: the engine's public projection. */
function snapshot() {
  const state = useTable.getState();
  return {
    phase: state.phase,
    deal: state.deal,
    dealer: state.dealer,
    actor: state.actor,
    contract: state.contract,
    rubberWinner: state.rubberWinner,
    dealEnd: state.dealEnd,
    score: state.score,
    sheet: state.sheet,
    auction: state.auction,
    southHand: [...state.southHand],
    dummy: state.dummy,
    hands: state.hands.map((hand) => ({
      seat: hand.seat,
      cards: [...hand.cards],
      backs: hand.backs,
    })),
    legal: [...state.legal],
    legalCalls: [...state.legalCalls],
    legalHand: state.legalHand,
    trick: state.trick,
    trickNumber: state.trickNumber,
    trickLive: state.trickLive,
    actionCount: state.actionCount,
    tricksCompleted: state.tricksCompleted,
    canUndo: state.canUndo,
    canRedo: state.canRedo,
  };
}

/** Play the whole rubber (acknowledging every interstitial) to its end. */
async function playRubberToCompletion(): Promise<void> {
  let southBidDeal = -1;
  for (let guard = 0; guard < 5000; guard++) {
    const state = useTable.getState();
    if (state.phase === "complete" && state.dealEnd !== null) {
      return;
    }
    if (state.dealEnd !== null) {
      state.acknowledgeDeal();
      await settle();
      continue;
    }
    if (state.phase === "auction" && state.legalCalls.length > 0) {
      const call = chooseSouthCall(
        state.legalCalls,
        southBidDeal === state.deal,
      );
      if (call !== undefined) {
        southBidDeal = state.deal;
        state.call(call);
        await settle();
        continue;
      }
    }
    if (state.phase === "play" && !state.pumping && state.legal.length > 0) {
      const card = state.legal[0];
      if (card !== undefined) {
        state.playCard(card);
        await settle();
        continue;
      }
    }
    await settle();
  }
  throw new Error("the rubber never completed");
}

/**
 * A seed whose first deal reaches card play with the human holding the
 * next move (their own hand, or the dummy they control as declarer) —
 * found by driving the store over a fixed candidate list, which is
 * deterministic: the list either holds one or it does not.
 */
async function findHumanPlaySeed(): Promise<string> {
  for (let attempt = 1; attempt <= 25; attempt++) {
    const seed = `undo-play-${attempt}`;
    useTable.getState().init(seed);
    await bidToPlay();
    await settle();
    const state = useTable.getState();
    if (state.phase === "play" && !state.pumping && state.legal.length > 0) {
      return seed;
    }
  }
  throw new Error("no seed where South controls the next card");
}

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "autosave-ui-seed");
  localStorage.clear();
});

describe("autosave and resume (v1 step ⑩)", () => {
  it("rewrites the save after every action — the human's and the AI's", async () => {
    useTable.getState().init("autosave-seed");
    await settle();
    const rest = useTable.getState();
    expect(rest.phase).toBe("auction");
    expect(rest.actor).toBe("S");
    const savedAtRest = readSave();
    expect(savedAtRest?.seed).toBe("autosave-seed");
    expect(savedAtRest?.log.length).toBe(rest.actionCount);

    const call = chooseSouthCall(rest.legalCalls, false);
    expect(call).toBeDefined();
    if (call !== undefined) {
      rest.call(call);
    }
    // The save holds the human's call — and, because a zero-paced pump
    // ticks its first AI action synchronously, possibly already one
    // more. Either way it grew with the call.
    const savedAfterCall = readSave();
    expect(savedAfterCall?.log.length).toBeGreaterThan(rest.actionCount);
    expect(savedAfterCall?.log).toContainEqual({
      kind: "call",
      seat: "S",
      call,
    });

    await settle();
    const savedAfterAi = readSave();
    expect(savedAfterAi?.log.length).toBe(useTable.getState().actionCount);
    expect(useTable.getState().actionCount).toBeGreaterThan(
      rest.actionCount + 1,
    );
  });

  it("resumes the autosaved rubber exactly — mid-auction", async () => {
    useTable.getState().init("resume-auction-seed");
    await settle();
    const before = snapshot();
    expect(before.phase).toBe("auction");
    expect(before.dealEnd).toBeNull();

    useTable.getState().boot(); // the reload path
    await settle();
    expect(snapshot()).toEqual(before);
    // No phantom deal-end, and the human's turn survives the replay.
    expect(useTable.getState().dealEnd).toBeNull();
    expect(useTable.getState().legalCalls.length).toBeGreaterThan(0);
  });

  it("resumes the autosaved rubber exactly — mid-play, a card deep", async () => {
    const seed = await findHumanPlaySeed();
    useTable.getState().init(seed);
    await bidToPlay();
    await settle();
    const pre = useTable.getState();
    const card = pre.legal[0];
    expect(card).toBeDefined();
    if (card !== undefined) {
      pre.playCard(card);
    }
    await settle();
    expect(useTable.getState().phase).toBe("play");

    const before = snapshot();
    useTable.getState().boot(); // the reload path
    await settle();
    expect(snapshot()).toEqual(before);
    expect(useTable.getState().legal.length).toBe(before.legal.length);
  });

  it("deals fresh when the save is corrupted", () => {
    localStorage.setItem("bridgebitz:rubber-save", "{corrupted");
    setSeedSource(() => "fresh-fallback-seed");
    useTable.getState().boot();
    expect(useTable.getState().deal).toBe(1);
    expect(useTable.getState().phase).toBe("auction");
    // The fresh rubber immediately becomes the new save.
    expect(readSave()?.seed).toBe("fresh-fallback-seed");
  });

  it("clears the save when the rubber completes — the tally is the record", async () => {
    useTable.getState().init("completion-clears-seed");
    await playRubberToCompletion();
    expect(useTable.getState().phase).toBe("complete");
    expect(readSave()).toBeNull();
    expect(readTally()).toHaveLength(1);
  });

  it("discards an abandoned rubber: the save becomes a fresh one", async () => {
    useTable.getState().init("abandoned-seed");
    await settle();
    const state = useTable.getState();
    const call = chooseSouthCall(state.legalCalls, false);
    if (call !== undefined) {
      state.call(call);
    }
    await settle();
    const abandoned = readSave();
    expect(abandoned?.seed).toBe("abandoned-seed");
    expect(abandoned?.log.length).toBeGreaterThan(0);

    setSeedSource(() => "after-abandon-seed");
    useTable.getState().abandonRubber();
    await settle();
    // The abandoned rubber is gone: the save now holds a fresh one
    // (a different seed, deal 1, and at most the AI's opening calls —
    // never a South action).
    const fresh = readSave();
    expect(fresh?.seed).toBe("after-abandon-seed");
    expect(fresh?.log.every((action) => action.seat !== "S")).toBe(true);
    expect(fresh?.log.length).toBe(useTable.getState().actionCount);
    expect(useTable.getState().deal).toBe(1);
    expect(useTable.getState().phase).toBe("auction");
  });
});

describe("undo and redo (v1 step ⑩)", () => {
  it("rewinds to the human's previous decision through the AI actions; redo round-trips", async () => {
    useTable.getState().init("undo-auction-seed");
    await settle();
    const firstTurn = useTable.getState();
    expect(firstTurn.phase).toBe("auction");
    expect(firstTurn.actor).toBe("S");
    // Nothing of the human's own to take back yet.
    expect(firstTurn.canUndo).toBe(false);
    const beforeChoice = firstTurn.actionCount;

    const call = chooseSouthCall(firstTurn.legalCalls, false);
    expect(call).toBeDefined();
    if (call !== undefined) {
      firstTurn.call(call);
    }
    await settle();
    const afterChoice = useTable.getState();
    // The human's call plus at least one AI action lies behind us.
    expect(afterChoice.actionCount).toBeGreaterThanOrEqual(beforeChoice + 2);
    expect(afterChoice.canUndo).toBe(true);

    afterChoice.undo();
    const rewound = useTable.getState();
    // Exactly the first decision point: the state before the call.
    expect(rewound.actionCount).toBe(beforeChoice);
    expect(rewound.phase).toBe("auction");
    expect(rewound.actor).toBe("S");
    expect(rewound.canRedo).toBe(true);
    expect(rewound.legalCalls).toContainEqual(call);

    rewound.redo();
    const restored = useTable.getState();
    expect(restored.actionCount).toBe(afterChoice.actionCount);
    expect(restored.canRedo).toBe(false);
    expect(restored.actor).toBe(afterChoice.actor);
    expect(restored.legalCalls).toEqual(afterChoice.legalCalls);

    // A different choice drops the redo stack (the engine's rule).
    restored.undo();
    expect(useTable.getState().canRedo).toBe(true);
    const pass = useTable
      .getState()
      .legalCalls.find((candidate) => candidate.type === "pass");
    if (pass !== undefined) {
      useTable.getState().call(pass);
    }
    expect(useTable.getState().canRedo).toBe(false);
  });

  it("returns a played card to the hand it came from", async () => {
    const seed = await findHumanPlaySeed();
    useTable.getState().init(seed);
    await bidToPlay();
    await settle();
    const pre = useTable.getState();
    const card = pre.legal[0];
    expect(card).toBeDefined();
    if (card !== undefined) {
      pre.playCard(card);
    }
    await settle();

    useTable.getState().undo();
    const back = useTable.getState();
    expect(back.actionCount).toBe(pre.actionCount);
    expect(back.legal).toEqual(pre.legal);
    expect(back.trick).toEqual(pre.trick);
    expect(back.canRedo).toBe(true);

    useTable.getState().redo();
    expect(useTable.getState().actionCount).toBeGreaterThan(back.actionCount);
  });

  it("drives the controls: off until the human has chosen, then a full round-trip", async () => {
    render(<App />);
    await settle();
    const undo = screen.getByRole("button", {
      name: "Undo your last bid or play",
    });
    const redo = screen.getByRole("button", {
      name: "Redo what you took back",
    });
    expect((undo as HTMLButtonElement).disabled).toBe(true);
    expect((redo as HTMLButtonElement).disabled).toBe(true);

    const firstTurn = useTable.getState();
    const beforeChoice = firstTurn.actionCount;
    const call = chooseSouthCall(firstTurn.legalCalls, false);
    if (call !== undefined) {
      firstTurn.call(call);
    }
    await settle();
    expect((undo as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(undo);
    expect(useTable.getState().actionCount).toBe(beforeChoice);
    expect((redo as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(redo);
    expect(useTable.getState().actionCount).toBeGreaterThan(beforeChoice);
  });

  it("takes Ctrl+Z and Ctrl+Shift+Z from anywhere", async () => {
    render(<App />);
    await settle();
    const firstTurn = useTable.getState();
    const beforeChoice = firstTurn.actionCount;
    const call = chooseSouthCall(firstTurn.legalCalls, false);
    if (call !== undefined) {
      firstTurn.call(call);
    }
    await settle();
    const afterChoice = useTable.getState().actionCount;
    expect(afterChoice).toBeGreaterThan(beforeChoice);

    fireEvent.keyDown(document, { key: "z", ctrlKey: true });
    expect(useTable.getState().actionCount).toBe(beforeChoice);
    expect(useTable.getState().canRedo).toBe(true);

    fireEvent.keyDown(document, {
      key: "Z",
      ctrlKey: true,
      shiftKey: true,
    });
    expect(useTable.getState().actionCount).toBe(afterChoice);
    expect(useTable.getState().canRedo).toBe(false);
  });

  it("keeps undo behind the deal-end interstitial (completed deals are sealed)", async () => {
    render(<App />);
    let southBidDeal = -1;
    for (let guard = 0; guard < 2000; guard++) {
      await settle();
      const state = useTable.getState();
      if (state.dealEnd !== null || state.phase === "complete") {
        break;
      }
      if (state.phase === "auction" && state.legalCalls.length > 0) {
        const call = chooseSouthCall(
          state.legalCalls,
          southBidDeal === state.deal,
        );
        if (call !== undefined) {
          southBidDeal = state.deal;
          state.call(call);
        }
      } else if (
        state.phase === "play" &&
        !state.pumping &&
        state.legal.length > 0
      ) {
        const card = state.legal[0];
        if (card !== undefined) {
          state.playCard(card);
        }
      }
    }
    expect(useTable.getState().dealEnd).not.toBeNull();
    const undo = screen.getByRole("button", {
      name: "Undo your last bid or play",
    });
    expect((undo as HTMLButtonElement).disabled).toBe(true);
  });

  it("lists the undo and redo shortcuts in the keyboard help", async () => {
    render(<App />);
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Keyboard help" }));
    expect(screen.getByText("Ctrl+Z")).toBeDefined();
    expect(screen.getByText(/redo what you took back/)).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: "Close keyboard help" }),
    );
    // The help was delivered in step ⑨; this ticket keeps it honest.
    expect(screen.queryByText("Ctrl+Z")).toBeNull();
  });
});
