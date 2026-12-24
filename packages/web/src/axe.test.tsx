import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
// The matcher value comes from the dist path (vitest-axe 0.1.0's root
// shim is type-only); the assertion typing is declared locally because
// vitest-axe's global augmentation predates Vitest 5.
import { axe } from "vitest-axe";
import { toHaveNoViolations } from "vitest-axe/dist/matchers";
import App from "./App";
import { setPacing, setSeedSource, useTable } from "./store";
import { bidToPlay, playDealNoAck } from "./test-helpers";

declare module "vitest" {
  interface Assertion {
    toHaveNoViolations(): void;
  }
}

expect.extend({ toHaveNoViolations });

// ADR-0002 item 9: axe-core smoke on the rendered key screens, in CI
// from the first web ticket onward. Screens: the opening auction, the
// live auction with explanations and the bidding box, mid-play with
// cards on the table, the reopened auction record, the score modal,
// and the deal-end interstitial.

beforeEach(() => {
  document.documentElement.lang = "en";
  setSeedSource(() => "axe-seed");
  localStorage.clear();
});

describe("axe smoke (ADR-0002)", () => {
  it("passes on the opening auction screen", async () => {
    setPacing(-1); // freeze the AutoDriver: the deal's opening moment
    render(<App />);
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes on a live auction with explanations and the bidding box", async () => {
    setPacing(0);
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().actor).toBe("S");
    });
    const first = useTable.getState().legalCalls[0];
    if (first !== undefined) {
      act(() => {
        useTable.getState().call(first);
      });
    }
    await waitFor(() => {
      expect(useTable.getState().auction?.calls.length ?? 0).toBeGreaterThan(1);
    });
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes on the reopened auction record during play", async () => {
    setPacing(0);
    render(<App />);
    await bidToPlay();
    fireEvent.click(screen.getByRole("button", { name: "Auction record" }));
    expect(screen.getByRole("table", { name: /auction/i })).toBeDefined();
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes mid-play with a trick on the table", async () => {
    setPacing(0);
    render(<App />);
    await bidToPlay();
    // Play South's first card, then wait for the next human turn so the
    // DOM is stable (AI cards on the table, dummy likely revealed).
    await waitFor(() => {
      expect(useTable.getState().legal.length).toBeGreaterThan(0);
    });
    const first = useTable.getState().legal[0];
    if (first !== undefined) {
      useTable.getState().playCard(first);
    }
    await waitFor(() => {
      expect(useTable.getState().pumping).toBe(false);
      expect(useTable.getState().deal).toBe(1);
    });
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes on the score modal opened from the top bar", async () => {
    setPacing(0);
    render(<App />);
    await bidToPlay();
    fireEvent.click(screen.getByRole("button", { name: "Score sheet" }));
    expect(screen.getByRole("dialog")).toBeDefined();
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes on the deal-end interstitial", async () => {
    setPacing(0);
    render(<App />);
    await playDealNoAck();
    expect(useTable.getState().dealEnd).not.toBeNull();
    expect(screen.getByRole("dialog")).toBeDefined();
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });

  it("passes on the keyboard-help popover", async () => {
    setPacing(0);
    render(<App />);
    await bidToPlay();
    fireEvent.keyDown(document.body, { key: "?" });
    expect(
      await screen.findByRole("dialog", { name: "Keyboard help" }),
    ).toBeDefined();
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
  });
});
