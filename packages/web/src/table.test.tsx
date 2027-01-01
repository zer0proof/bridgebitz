import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { cardName } from "./labels";
import { setPacing, setSeedSource, useTable } from "./store";
import { bidToPlay } from "./test-helpers";

const CARD_NAME = /of (clubs|diamonds|hearts|spades)/;

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "table-seed");
  localStorage.clear(); // the autosave persists across mounts (step ⑩)
});

describe("the table (v1 step ⑥)", () => {
  it("renders the frame, the felt, and the four seats", async () => {
    render(<App />);
    await bidToPlay();
    for (const seat of ["North", "East", "South", "West"]) {
      expect(screen.getByText(seat)).toBeDefined();
    }
    // The top bar speaks both sides' rubber state in full words (§7.5).
    expect(screen.getByText("North–South: 0 games won")).toBeDefined();
    expect(screen.getByText("East–West: 0 games won")).toBeDefined();
  });

  it("shows South face up, everyone else as card backs, dummy when revealed", async () => {
    render(<App />);
    await bidToPlay();
    await waitFor(() => {
      expect(useTable.getState().legal.length).toBeGreaterThan(0);
    });
    const state = useTable.getState();

    // South's cards are real buttons with full-word names (§7.1, §7.5).
    const buttons = screen.getAllByRole("button", { name: CARD_NAME });
    const expectedButtons =
      state.southHand.length + (state.dummy?.cards.length ?? 0);
    expect(buttons).toHaveLength(expectedButtons);
    expect(state.southHand.length).toBeGreaterThan(0);

    // Every face-up card lives in one of the four identical hand groups
    // — never a hidden seat's render.
    for (const button of buttons) {
      expect(button.closest("fieldset.hand")).not.toBeNull();
    }

    // Hidden players show card backs, fully aria-hidden (ADR-0002 §4).
    const backs = document.querySelectorAll(".back-art");
    const expectedBacks = state.hands.reduce(
      (sum, hand) => sum + hand.backs,
      0,
    );
    expect(backs).toHaveLength(expectedBacks);
    expect(backs.length).toBeGreaterThan(0);
    for (const back of backs) {
      expect(back.getAttribute("aria-hidden")).toBe("true");
      expect(back.textContent).toBe("");
    }
  });

  it("highlights the acting hand's legal cards and dims the rest", async () => {
    render(<App />);
    await bidToPlay();
    // Advance until the acting hand also holds cards it may not play
    // (a follow-suit moment), so dimming is observable.
    let guard = 0;
    for (;;) {
      await waitFor(() => {
        expect(useTable.getState().legal.length).toBeGreaterThan(0);
      });
      const state = useTable.getState();
      const acting =
        state.legalHand === "S"
          ? state.southHand.length
          : (state.dummy?.cards.length ?? 0);
      if (state.legal.length < acting || guard++ > 40) {
        break;
      }
      const card = state.legal[0];
      if (card === undefined) {
        break;
      }
      useTable.getState().playCard(card);
      await waitFor(() => {
        expect(useTable.getState().pumping).toBe(false);
      });
    }
    const state = useTable.getState();
    const playable = document.querySelectorAll("button.card.playable");
    expect(playable).toHaveLength(state.legal.length);
    const actingHand = `fieldset.hand--${state.legalHand?.toLowerCase() ?? "s"}`;
    for (const card of playable) {
      expect(card.closest(actingHand)).not.toBeNull();
    }
    const dimmed = document.querySelectorAll("button.card.dimmed");
    expect(dimmed.length).toBeGreaterThan(0);
  });

  it("plays a full deal end to end with the AutoDriver-driven AI seats", async () => {
    render(<App />);
    await bidToPlay();
    let guard = 0;
    while (guard++ < 400) {
      const state = useTable.getState();
      if (state.deal > 1 || state.phase === "complete") {
        break;
      }
      if (state.phase === "play" && !state.pumping && state.legal.length > 0) {
        const card = state.legal[0];
        if (card === undefined) {
          break;
        }
        fireEvent.click(screen.getByRole("button", { name: cardName(card) }));
        await waitFor(() => {
          expect(useTable.getState().pumping).toBe(false);
        });
      } else {
        await waitFor(() => {
          const current = useTable.getState();
          expect(
            current.pumping ||
              (current.phase === "play" && current.legal.length > 0) ||
              current.deal > 1 ||
              current.phase === "complete",
          ).toBe(true);
        });
      }
    }
    const final = useTable.getState();
    expect(final.deal).toBeGreaterThan(1);
  });
});
