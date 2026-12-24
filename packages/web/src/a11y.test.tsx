import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { cardName } from "./labels";
import { setPacing, setSeedSource, useTable } from "./store";
import { bidToPlay, settle } from "./test-helpers";

/**
 * The accessibility pass (v1 step ⑨, ADR-0002): the roving tabindex
 * hands (item 1) — one tab stop per hand, Left/Right/Home/End within a
 * hand, Enter plays the focused card, unplayable cards stay focusable
 * but aria-disabled, and focus survives its own card being played.
 */

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "a11y-seed");
  localStorage.clear();
});

function handButtons(selector: string): HTMLElement[] {
  const hand = document.querySelector(`fieldset.hand--${selector}`);
  expect(hand).not.toBeNull();
  return within(hand as HTMLElement)
    .queryAllByRole("button")
    .filter((node) => node.tagName === "BUTTON");
}

async function yourTurn(): Promise<void> {
  await waitFor(() => {
    expect(useTable.getState().legal.length).toBeGreaterThan(0);
  });
}

describe("roving tabindex hands (ADR-0002 item 1)", () => {
  it("gives each face-up hand exactly one tab stop", async () => {
    render(<App />);
    await bidToPlay();
    await yourTurn();
    for (const seatClass of ["s", "n", "e", "w"]) {
      const buttons = handButtons(seatClass);
      if (buttons.length === 0) {
        continue; // this seat's cards are still hidden backs
      }
      const stops = buttons.filter(
        (button) =>
          button.tabIndex === 0 || button.getAttribute("tabindex") === "0",
      );
      expect(stops).toHaveLength(1);
      expect(buttons.length).toBeGreaterThan(1);
    }
  });

  it("moves card to card with arrows and jumps with Home/End", async () => {
    render(<App />);
    await bidToPlay();
    await yourTurn();
    const buttons = handButtons("s");
    const first = buttons[0];
    if (first === undefined) {
      throw new Error("South has no cards");
    }
    first.focus();
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "End" });
    const last = buttons[buttons.length - 1];
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "ArrowLeft",
    });
    expect(document.activeElement).toBe(buttons[buttons.length - 2]);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Home" });
    expect(document.activeElement).toBe(first);

    // The edges clamp: the stop never wraps around the hand.
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "ArrowLeft",
    });
    expect(document.activeElement).toBe(first);
  });

  it("plays the focused card and keeps focus in the hand", async () => {
    render(<App />);
    await bidToPlay();
    await yourTurn();
    const buttons = handButtons("s");
    const playable = buttons.find(
      (button) =>
        button.getAttribute("aria-disabled") !== "true" &&
        useTable
          .getState()
          .legal.some(
            (card) => cardName(card) === button.getAttribute("aria-label"),
          ),
    );
    if (playable === undefined) {
      throw new Error("no playable focused card");
    }
    playable.focus();
    expect(document.activeElement).toBe(playable);
    const name = playable.getAttribute("aria-label") ?? "";

    // Enter/Space activation is native <button> semantics (§7.1) —
    // nothing in the component handles it, and jsdom does not emulate
    // the platform's key-to-click dispatch, so the test drives the same
    // click the browser would. The manual walkthrough verifies the keys.
    fireEvent.click(playable);

    // The played card is gone and focus fell back inside the same hand
    // — never to <body>, never into another control.
    await settle();
    expect(screen.queryByRole("button", { name })).toBeNull();
    const active = document.activeElement;
    expect(active?.tagName).toBe("BUTTON");
    expect(active?.closest("fieldset.hand--s")).not.toBeNull();
    expect(
      useTable.getState().southHand.some((card) => cardName(card) === name),
    ).toBe(false);
  });

  it("keeps unplayable cards focusable but aria-disabled", async () => {
    render(<App />);
    await bidToPlay();
    // Advance until the acting hand must follow suit, so some card is
    // not playable (the dimming case the spec pins).
    let guard = 0;
    for (;;) {
      await yourTurn();
      const state = useTable.getState();
      const acting =
        state.legalHand === "S"
          ? state.southHand.length
          : (state.dummy?.cards.length ?? 0);
      if (state.legal.length < acting || guard++ > 40) {
        break;
      }
      useTable.getState().playCard(state.legal[0] as never);
      await settle();
    }
    const buttons = handButtons(stateSeatClass());
    const disabled = buttons.filter(
      (button) => button.getAttribute("aria-disabled") === "true",
    );
    expect(disabled.length).toBeGreaterThan(0);

    // The roving arrows can walk right onto an unplayable card — it is
    // focusable, never removed from the order (§7.1).
    const index = buttons.indexOf(disabled[0] as HTMLElement);
    expect(index).toBeGreaterThan(-1);
    const start = buttons[0];
    start?.focus();
    for (let step = 0; step < index; step++) {
      fireEvent.keyDown(
        document.activeElement as HTMLElement,
        step === index - 1 ? { key: "ArrowRight" } : { key: "ArrowRight" },
      );
    }
    expect(document.activeElement).toBe(disabled[0]);

    // Activating it does nothing: the store is untouched.
    const playsBefore = useTable.getState().trick?.plays.length ?? 0;
    fireEvent.click(disabled[0] as HTMLElement);
    expect(useTable.getState().trick?.plays.length ?? 0).toBe(playsBefore);
  });
});

/** The seat class of the hand the human currently plays from. */
function stateSeatClass(): string {
  return useTable.getState().legalHand?.toLowerCase() ?? "s";
}
