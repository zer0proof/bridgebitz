import { existsSync, readFileSync } from "node:fs";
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

/**
 * Collect every status message the store emits while `drive` runs, so
 * transient narrations (each one overwritten by the next sync) are
 * still assertable. `drive` receives the running list.
 */
async function collectMessages(
  drive: (seen: string[]) => Promise<void>,
): Promise<string[]> {
  const seen: string[] = [];
  const unsubscribe = useTable.subscribe((state) => {
    const message = (state as { message: string }).message;
    if (seen[seen.length - 1] !== message) {
      seen.push(message);
    }
  });
  try {
    await drive(seen);
  } finally {
    unsubscribe();
  }
  return seen;
}

describe('the "?" keyboard-help popover (spec §7.8)', () => {
  it("opens on the ? key from anywhere, closes on Escape, and returns focus", async () => {
    render(<App />);
    await bidToPlay();
    const helpButton = screen.getByRole("button", { name: "Keyboard help" });
    expect(helpButton.getAttribute("aria-expanded")).toBe("false");

    // "?" from mid-play, focus sitting on a control in the felt.
    helpButton.focus();
    fireEvent.keyDown(document.body, { key: "?" });
    const dialog = await screen.findByRole("dialog", { name: "Keyboard help" });
    expect(dialog).toBeDefined();
    expect(useTable.getState().helpOpen).toBe(true);
    expect(helpButton.getAttribute("aria-expanded")).toBe("true");
    // Focus moved into the dialog.
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(useTable.getState().helpOpen).toBe(false);
    expect(screen.queryByRole("dialog", { name: "Keyboard help" })).toBeNull();
    // ...and came back to the "?" button.
    expect(document.activeElement).toBe(helpButton);
  });

  it("keeps the score modal open under help: Escape closes only the help", async () => {
    render(<App />);
    await bidToPlay();
    fireEvent.click(screen.getByRole("button", { name: "Score sheet" }));
    expect(screen.getByRole("dialog", { name: /scoresheet/i })).toBeDefined();

    fireEvent.keyDown(document.body, { key: "?" });
    expect(
      await screen.findByRole("dialog", { name: "Keyboard help" }),
    ).toBeDefined();

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(useTable.getState().helpOpen).toBe(false);
    expect(screen.getByRole("dialog", { name: /scoresheet/i })).toBeDefined();
  });
});

describe("polite narration (ADR-0002 item 3)", () => {
  it("is a status role on the live region", async () => {
    render(<App />);
    expect(screen.getByRole("status")).toBeDefined();
  });

  it("narrates calls, including AI explanations", async () => {
    const messages = await collectMessages(async () => {
      render(<App />);
      await bidToPlay();
    });
    // Every call in the auction got its own narration...
    const calls = useTable.getState().auction?.calls ?? [];
    const spokenCalls = messages.filter((message) =>
      /( bids | bid | passes| pass\.)/.test(message),
    );
    expect(spokenCalls.length).toBeGreaterThanOrEqual(calls.length);
    // ...full words, never bare symbols...
    expect(
      messages.some((message) => /(one|two|three|four|five) /.test(message)),
    ).toBe(true);
    // ...and the human's own call is first person.
    const humanCalls = calls.filter((call) => call.seat === "S");
    if (humanCalls.length > 0) {
      expect(messages.some((message) => /^You (bid|pass)/.test(message))).toBe(
        true,
      );
    }
  });

  it("narrates plays, the contract, and trick results", async () => {
    const messages = await collectMessages(async (seen) => {
      render(<App />);
      await bidToPlay();
      // Play the human's turns until at least one trick completes.
      let guard = 0;
      while (
        !seen.some((message) => message.includes("wins the trick")) &&
        guard++ < 20
      ) {
        await settle();
        const state = useTable.getState();
        if (state.phase !== "play" || state.legal.length === 0) {
          break;
        }
        state.playCard(state.legal[0] as never);
      }
    });
    // The contract, once the auction ends.
    expect(
      messages.some((message) => message.includes("The contract is ")),
    ).toBe(true);
    // The human's own plays, first person.
    expect(messages.some((message) => /^You play the /.test(message))).toBe(
      true,
    );
    // Trick results.
    expect(messages.some((message) => message.includes("wins the trick"))).toBe(
      true,
    );
    // AI plays are third person, full card names.
    expect(
      messages.some((message) => / (plays the) [a-z]+ of /.test(message)),
    ).toBe(true);
  });
});

describe("focus moves into the acting hand on your turn (review nitpick 1)", () => {
  /** The leftmost legal card of the acting hand — where focus should land. */
  async function expectedLanding(): Promise<HTMLElement> {
    return waitFor(() => {
      const state = useTable.getState();
      expect(state.legal.length).toBeGreaterThan(0);
      const hand = document.querySelector(
        `fieldset.hand--${state.legalHand?.toLowerCase() ?? "s"}`,
      );
      expect(hand).not.toBeNull();
      const buttons = within(hand as HTMLElement).getAllByRole("button");
      const legalNames = new Set(state.legal.map(cardName));
      const first =
        buttons.find((button) =>
          legalNames.has(button.getAttribute("aria-label") ?? ""),
        ) ?? buttons[0];
      expect(first).toBeDefined();
      return first as HTMLElement;
    });
  }

  it("focuses the leftmost legal card when the hand becomes yours", async () => {
    render(<App />);
    await bidToPlay();
    expect(document.activeElement).toBe(await expectedLanding());
  });

  it("jumps to the dummy on the declarer's first turn from it", async () => {
    // decl-2: with South's standard test bidding, South wins the
    // auction — so the first human turn is from dummy (North), the
    // two-hands-per-trick case the nitpick is about.
    setSeedSource(() => "decl-2");
    render(<App />);
    await bidToPlay();
    const state = useTable.getState();
    expect(state.legalHand).not.toBe("S");
    expect(document.activeElement).toBe(await expectedLanding());
  });

  it("does not steal focus while a dialog is open", async () => {
    render(<App />);
    await bidToPlay();
    await waitFor(() => {
      expect(useTable.getState().legal.length).toBeGreaterThan(0);
    });
    // Slow the pump, play South's card, and open the help before the
    // AI answers — the next human turn must not pull focus out of it.
    setPacing(50);
    const card = useTable.getState().legal[0];
    if (card !== undefined) {
      useTable.getState().playCard(card);
    }
    fireEvent.keyDown(document.body, { key: "?" });
    const dialog = await screen.findByRole("dialog", { name: "Keyboard help" });
    await waitFor(
      () => {
        expect(useTable.getState().legal.length).toBeGreaterThan(0);
      },
      { timeout: 5000 },
    );
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});

/**
 * The stylesheet as text — jsdom does not apply it (and vitest stubs
 * CSS imports, `?raw` included), so the focus-ring specificity lock
 * reads the source from disk. Both invocation shapes are covered:
 * from the workspace root (CI) and the repo root (local --root runs).
 */
function readStylesheet(): string {
  for (const candidate of ["src/app.css", "packages/web/src/app.css"]) {
    if (existsSync(candidate)) {
      return readFileSync(candidate, "utf8");
    }
  }
  throw new Error("app.css not found relative to the working directory");
}

describe("the focused legal card shows its focus ring (review nitpick 2)", () => {
  it("the focus rule outweighs and follows the playable edge in app.css", () => {
    // jsdom does not compute CSS specificity, so the stylesheet itself
    // is the lock: `.hand .card.face:focus-visible` ties the playable
    // rule's four class weights and sits later in the file, so the 3px
    // ring wins over the 1px playable edge on legal cards.
    const css = readStylesheet();
    const focus = css.indexOf(".hand .card.face:focus-visible");
    const playable = css.indexOf(".hand:not(.quiet) .card.playable");
    expect(focus).toBeGreaterThan(-1);
    expect(playable).toBeGreaterThan(-1);
    expect(focus).toBeGreaterThan(playable);
  });
});
