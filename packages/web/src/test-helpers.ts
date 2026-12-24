/**
 * Shared test seams for driving the human's half of the table. The
 * AutoDriver drives the three AI seats; these helpers make South's
 * calls so tests can reach card play without bypassing the UI/store.
 */

import type { Call } from "@bridgebitz/engine";
import { act } from "@testing-library/react";
import { useTable } from "./store";

/** One macrotask: enough for a zero-paced (microtask) pump to finish. */
export async function tick(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

export async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt++) {
    await tick();
    if (!useTable.getState().pumping) {
      return;
    }
  }
  throw new Error("the AutoDriver never settled");
}

/** Bid once on South's first turn of a deal, then pass to keep tests short. */
export function chooseSouthCall(
  legalCalls: readonly Call[],
  hasBid: boolean,
): Call | undefined {
  if (!hasBid) {
    const opening = legalCalls.find((call) => call.type === "bid");
    if (opening !== undefined) {
      return opening;
    }
  }
  return legalCalls.find((call) => call.type === "pass") ?? legalCalls[0];
}

/**
 * Drive auctions until card play begins (or the rubber completes).
 * Deal-end interstitials (step ⑧) are acknowledged as they appear —
 * the human dismissing the modal is part of reaching the next deal.
 */
export async function bidToPlay(maxCalls = 100): Promise<void> {
  let bidDeal = -1;
  for (let step = 0; step < maxCalls; step++) {
    await settle();
    const state = useTable.getState();
    if (state.dealEnd !== null) {
      state.acknowledgeDeal();
      continue;
    }
    if (state.phase !== "auction" || state.legalCalls.length === 0) {
      return;
    }
    const call = chooseSouthCall(state.legalCalls, bidDeal === state.deal);
    if (call === undefined) {
      return;
    }
    bidDeal = state.deal;
    state.call(call);
  }
  throw new Error("the auction never reached card play");
}
