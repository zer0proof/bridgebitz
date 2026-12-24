/**
 * The score modal UI (v1 step ⑧, ticket #16): opens from the top-bar
 * icon with Escape/close mechanics and a real-table scorepad; auto-opens
 * at the end of a deal as an interstitial that refuses Escape and
 * requires acknowledgment before the next deal; abandons the rubber
 * from a confirm step.
 */

import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { setPacing, setSeedSource, useTable } from "./store";
import { playDealNoAck, settle } from "./test-helpers";

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "score-seed");
  localStorage.clear();
});

describe("the score modal (v1 step ⑧)", () => {
  it("opens from the top-bar icon, renders the scorepad, closes with Escape", async () => {
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().phase).toBe("auction");
    });

    const icon = screen.getByRole("button", { name: "Score sheet" });
    icon.focus();
    fireEvent.click(icon);

    const dialog = screen.getByRole("dialog", { name: "Rubber scoresheet" });
    // Real <table>s with scoped headers (§7.5): above the line, one per
    // game below it, side columns spoken in full words.
    expect(
      within(dialog).getByRole("table", { name: /above the line/i }),
    ).toBeDefined();
    expect(
      within(dialog).getByRole("table", { name: /game 1/i }),
    ).toBeDefined();
    expect(
      within(dialog).getAllByRole("columnheader", { name: /north–south/i })
        .length,
    ).toBeGreaterThan(0);
    expect(
      within(dialog).getAllByRole("columnheader", { name: /east–west/i })
        .length,
    ).toBeGreaterThan(0);

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    // Focus returns to the invoking icon.
    expect(document.activeElement).toBe(icon);
  });

  it("auto-opens at the end of a deal and requires acknowledgment", async () => {
    render(<App />);
    await playDealNoAck();

    const state = useTable.getState();
    expect(state.dealEnd).not.toBeNull();
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: /deal 1 result/i }),
    ).toBeDefined();
    // The deal's full result: made, down, or passed out, off the sheet.
    expect(
      within(dialog).getAllByText(/made|down|passed out/i).length,
    ).toBeGreaterThan(0);

    // Escape refuses to dismiss — acknowledgment is required (spec §6).
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeDefined();

    // The next deal is frozen: no calls, no bidding box.
    await settle();
    expect(useTable.getState().auction?.calls.length).toBe(0);
    expect(screen.queryByRole("button", { name: /pass/i })).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /deal the next hand/i }),
    );
    expect(useTable.getState().dealEnd).toBeNull();
    await settle();

    const after = useTable.getState();
    expect(after.phase === "auction" || after.phase === "play").toBe(true);
    expect(
      (after.auction?.calls.length ?? 0) > 0 || after.legalCalls.length > 0,
    ).toBe(true);
    if (after.phase === "auction") {
      screen.getByRole("button", { name: /pass/i });
    }
  });

  it("shows the deal's score entries with their reasons", async () => {
    render(<App />);
    await playDealNoAck();

    const state = useTable.getState();
    expect(state.dealEnd).not.toBeNull();
    const dialog = screen.getByRole("dialog");
    // Whatever the deal produced, the scorepad carries it under the
    // right captions; a pass-out shows the partscore note instead.
    if (state.dealEnd?.passedOut === true) {
      expect(within(dialog).getByText(/passed out/i)).toBeDefined();
    } else {
      const below = state.sheet.games.flatMap((game) => game.belowLine);
      expect(below.length + state.sheet.aboveLine.length).toBeGreaterThan(0);
    }
    // The tally line reads zero completed rubbers so far.
    expect(within(dialog).getAllByText(/0 played/i).length).toBeGreaterThan(0);
  });

  it("abandons the rubber from the modal through a confirm step", async () => {
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().phase).toBe("auction");
    });
    fireEvent.click(screen.getByRole("button", { name: "Score sheet" }));

    // First click only arms the confirm; the second discards.
    fireEvent.click(screen.getByRole("button", { name: "Abandon rubber" }));
    fireEvent.click(screen.getByRole("button", { name: "Abandon" }));

    await settle();
    const fresh = useTable.getState();
    expect(fresh.deal).toBe(1);
    expect(fresh.phase === "auction" || fresh.phase === "play").toBe(true);
    expect(fresh.dealEnd).toBeNull();
    expect(fresh.sheet.aboveLine).toHaveLength(0);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(document.body).queryAllByText(/1 played/i)).toHaveLength(0);
  });
});
