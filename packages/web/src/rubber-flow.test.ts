/**
 * The rubber flow (v1 step ⑧, ticket #16), store level: the deal-end
 * gate (the finished deal held until acknowledged), the pass-out
 * interstitial with the sheet untouched, rubber completion appending
 * the ADR-0001 localStorage tally, and the new/abandon rubber paths.
 */

import {
  type Call,
  createAutoDriver,
  createBrain,
  createRubber,
} from "@bridgebitz/engine";
import { beforeEach, describe, expect, it } from "vitest";
import { setPacing, useTable } from "./store";
import { readTally, sheetTotals, tallySummary } from "./tally";
import { bidToPlay, chooseSouthCall, settle } from "./test-helpers";

/** Drive South's turns (dumb-but-legal) until a deal ends or the rubber completes. */
async function driveUntilDealEnd(): Promise<void> {
  let southBidDeal = -1;
  for (let guard = 0; guard < 2000; guard++) {
    await settle();
    const state = useTable.getState();
    if (state.dealEnd !== null || state.phase === "complete") {
      return;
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
  throw new Error("the deal never ended");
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
 * A seed whose first deal passes out with every seat passing — the
 * store test then has the human pass to the same effect. Found by
 * driving an all-AI table over a fixed candidate list (deterministic:
 * the list either holds one or it does not).
 */
function findPassOutSeed(): string {
  for (let attempt = 1; attempt <= 400; attempt++) {
    const seed = `passout-${attempt}`;
    const rubber = createRubber(seed);
    const driver = createAutoDriver({
      rubber,
      human: null,
      brains: createBrain({ name: "SAYC basic", level: "basic" }),
    });
    let clean = true;
    for (let guard = 0; guard < 12; guard++) {
      const status = rubber.status();
      if (status.phase === "play") {
        clean = false; // someone opened — not a pass-out
        break;
      }
      if (status.deal > 1) {
        break; // four passes: the rotation advanced
      }
      driver.tick();
    }
    if (clean && rubber.status().deal > 1) {
      return seed;
    }
  }
  throw new Error("no pass-out seed in the candidate list");
}

describe("rubber flow (v1 step ⑧)", () => {
  beforeEach(() => {
    setPacing(0);
    localStorage.clear();
  });

  it("holds the finished deal until acknowledged, then deals on", async () => {
    useTable.getState().init("gate-seed");
    await driveUntilDealEnd();

    const gate = useTable.getState();
    expect(gate.dealEnd).not.toBeNull();
    expect(gate.dealEnd?.deal).toBe(1);
    expect(gate.deal).toBe(2);
    expect(gate.phase).toBe("auction");

    // Frozen behind the gate: no one has called in the next auction,
    // and the human's own call is refused until the ack.
    await settle();
    expect(useTable.getState().auction?.calls.length).toBe(0);
    const legalCalls = useTable.getState().legalCalls;
    if (legalCalls.length > 0) {
      const call = legalCalls[0];
      expect(call).toBeDefined();
      if (call !== undefined) {
        useTable.getState().call(call);
        expect(useTable.getState().auction?.calls.length).toBe(0);
      }
    }

    useTable.getState().acknowledgeDeal();
    expect(useTable.getState().dealEnd).toBeNull();
    await settle();
    const after = useTable.getState();
    expect(after.phase === "auction" || after.phase === "play").toBe(true);
    expect(
      (after.auction?.calls.length ?? 0) > 0 || after.legalCalls.length > 0,
    ).toBe(true);
  });

  it("interstitials a passed-out deal with the sheet untouched", async () => {
    const seed = findPassOutSeed();
    useTable.getState().init(seed);
    // South passes on every turn until the deal is thrown in.
    for (let guard = 0; guard < 12; guard++) {
      await settle();
      const state = useTable.getState();
      if (state.dealEnd !== null) {
        break;
      }
      if (state.phase === "auction" && state.legalCalls.length > 0) {
        const pass = state.legalCalls.find(
          (call: Call) => call.type === "pass",
        );
        if (pass !== undefined) {
          state.call(pass);
        }
      }
    }
    const state = useTable.getState();
    expect(state.dealEnd).not.toBeNull();
    expect(state.dealEnd).toEqual({
      deal: 1,
      contract: null,
      passedOut: true,
    });
    expect(state.sheet.aboveLine).toHaveLength(0);
    expect(state.sheet.games.flatMap((game) => game.belowLine)).toHaveLength(0);
    expect(state.deal).toBe(2);

    state.acknowledgeDeal();
    await settle();
    expect(useTable.getState().dealEnd).toBeNull();
  });

  it("completes the rubber, tallies it, and starts a fresh one", async () => {
    useTable.getState().init("flow-seed");
    await playRubberToCompletion();

    const final = useTable.getState();
    expect(final.phase).toBe("complete");
    expect(final.rubberWinner).not.toBeNull();
    expect(final.dealEnd).not.toBeNull();

    const tally = readTally();
    expect(tally).toHaveLength(1);
    const entry = tally[0];
    expect(entry?.winner).toBe(final.rubberWinner);
    const totals = sheetTotals(final.sheet);
    expect(entry?.ns).toBe(totals.NS);
    expect(entry?.ew).toBe(totals.EW);
    expect(tallySummary(tally).played).toBe(1);

    useTable.getState().acknowledgeDeal();
    expect(useTable.getState().dealEnd).toBeNull();
    useTable.getState().newRubber();
    await settle();

    const fresh = useTable.getState();
    expect(fresh.phase).toBe("auction");
    expect(fresh.deal).toBe(1);
    expect(fresh.sheet.rubberWinner).toBeNull();
    expect(fresh.sheet.aboveLine).toHaveLength(0);
    expect(fresh.sheet.games).toHaveLength(1);
    expect(fresh.sheet.games[0]?.belowLine).toHaveLength(0);
    expect(readTally()).toHaveLength(1); // the tally persists
  });

  it("abandons a rubber: discarded, fresh deal, no tally entry", async () => {
    useTable.getState().init("abandon-seed");
    await bidToPlay();
    useTable.getState().abandonRubber();
    await settle();

    const fresh = useTable.getState();
    expect(fresh.deal).toBe(1);
    expect(fresh.phase === "auction" || fresh.phase === "play").toBe(true);
    expect(fresh.dealEnd).toBeNull();
    expect(fresh.sheet.aboveLine).toHaveLength(0);
    expect(readTally()).toHaveLength(0);
  });
});
