import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { AuctionTable } from "./components/AuctionTable";
import { STRAIN_NAME } from "./labels";
import { setPacing, setSeedSource, useTable } from "./store";
import { bidToPlay, chooseSouthCall, settle } from "./test-helpers";

const STRAINS = ["clubs", "diamonds", "hearts", "spades", "no-trump"] as const;
const LEVELS = ["one", "two", "three", "four", "five", "six", "seven"] as const;
function box() {
  return screen.getByRole("region", { name: "Bidding box" });
}

function bidButton(
  container: HTMLElement,
  group: string,
  name: string,
): HTMLButtonElement {
  return within(within(container).getByRole("group", { name: group }))
    .getByRole("button", { name })
    .closest("button") as HTMLButtonElement;
}

/** Move roving focus to the named button within a bidding-box group. */
function moveTo(
  container: HTMLElement,
  group: string,
  names: readonly string[],
  target: string,
) {
  const buttons = within(
    within(container).getByRole("group", { name: group }),
  ).getAllByRole("button");
  // Tab enters a group on its roving button; Home resets to its first.
  const entry =
    buttons.find((button) => button.tabIndex === 0) ??
    (buttons[0] as HTMLElement);
  fireEvent.keyDown(entry, { key: "Home" });
  const steps = names.indexOf(target);
  for (let step = 0; step < steps; step++) {
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "ArrowRight",
    });
  }
  expect(document.activeElement).toBe(bidButton(container, group, target));
}

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "auction-ui-seed");
  localStorage.clear(); // the autosave persists across mounts (step ⑩)
});

describe("auction table and bidding box (v1 step ⑦)", () => {
  it("shows the scoresheet auction in the center with N/E/S/W headers and AI explanations", async () => {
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
    await settle();
    await waitFor(() => {
      expect(useTable.getState().auction?.calls.length ?? 0).toBeGreaterThan(1);
    });

    const table = screen.getByRole("table", { name: /auction/i });
    expect(table.closest(".felt")).not.toBeNull();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.getAttribute("scope")),
    ).toEqual(["col", "col", "col", "col", "col"]);
    for (const seat of ["North", "East", "South", "West"]) {
      expect(
        within(table).getByRole("columnheader", { name: seat }),
      ).toBeDefined();
    }

    // The table opens with a fixed seven rounds, so ordinary auctions
    // never resize it; each cell shows only the bid symbol.
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    for (let round = 1; round <= 7; round++) {
      expect(
        within(table).getByRole("rowheader", { name: String(round) }),
      ).toBeDefined();
    }
    const entries = Array.from(
      table.querySelectorAll<HTMLElement>(".call-entry"),
    );
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.querySelector(".call-symbol")).not.toBeNull();
      const explanation = entry.querySelector(".call-explanation");
      if (explanation !== null) {
        expect(explanation.classList.contains("sr-only")).toBe(true);
        expect(entry.closest("td")?.getAttribute("title")).toBe(
          explanation.textContent,
        );
        expect(entry.tabIndex).toBe(0);
        entry.focus();
        expect(document.activeElement).toBe(entry);
      }
    }
    // Every AI call's explanation is on hover (`title`) and focusable text.
    for (const call of useTable.getState().auction?.calls ?? []) {
      if (call.explanation !== undefined) {
        expect(table.textContent).toContain(call.explanation);
        expect(
          Array.from(table.querySelectorAll("[title]")).some(
            (node) => node.getAttribute("title") === call.explanation,
          ),
        ).toBe(true);
      }
    }
  });

  it("grows past the fixed seven rounds only when an auction needs more", () => {
    useTable.setState({
      phase: "auction",
      actor: "S",
      auctionOpen: false,
      auction: {
        dealer: "N",
        vulnerability: { NS: false, EW: false },
        calls: Array.from({ length: 30 }, (_, index) => ({
          kind: "call" as const,
          seat: (["N", "E", "S", "W"] as const)[index % 4] ?? "N",
          call: { type: "pass" as const },
        })),
      },
    });
    render(<AuctionTable />);
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
      9,
    );
  });

  it("hides the auction and bidding box at play, and reopens the record from the top bar", async () => {
    render(<App />);
    expect(screen.getByRole("table", { name: /auction/i })).toBeDefined();
    expect(box()).toBeDefined();
    await bidToPlay();
    expect(screen.queryByRole("table", { name: /auction/i })).toBeNull();
    expect(screen.queryByRole("region", { name: "Bidding box" })).toBeNull();

    const icon = screen.getByRole("button", { name: "Auction record" });
    expect(icon.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(icon);
    expect(screen.getByRole("table", { name: /auction/i })).toBeDefined();
    expect(icon.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(icon);
    expect(screen.queryByRole("table", { name: /auction/i })).toBeNull();
  });

  it("dims the box until South's turn and returns focus to it on South's turn", async () => {
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().actor).toBe("S");
    });
    expect(box().getAttribute("aria-disabled")).toBe("false");
    await waitFor(() => {
      expect(box().contains(document.activeElement)).toBe(true);
    });

    const first = useTable.getState().legalCalls[0];
    expect(first).toBeDefined();
    if (first !== undefined) {
      act(() => {
        useTable.getState().call(first);
      });
    }
    expect(box().getAttribute("aria-disabled")).toBe("true");
    await waitFor(() => {
      const state = useTable.getState();
      expect(state.phase !== "auction" || state.actor === "S").toBe(true);
    });
    if (useTable.getState().phase === "auction") {
      expect(box().getAttribute("aria-disabled")).toBe("false");
      await waitFor(() => {
        expect(box().contains(document.activeElement)).toBe(true);
      });
    }
  });

  it("navigates levels and strains with arrows, picks with Enter/Space, and Escape backs out", async () => {
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().actor).toBe("S");
    });
    const legal = useTable.getState().legalCalls;
    const firstBid = legal.find((call) => call.type === "bid");
    expect(firstBid?.type).toBe("bid");
    if (firstBid?.type !== "bid") {
      return;
    }

    const panel = box();
    const levelName = LEVELS[firstBid.level - 1] ?? "one";
    const strainName = STRAIN_NAME[firstBid.strain];

    // Arrow-key navigation within the level group.
    const levelOne = bidButton(panel, "Choose a level", "one");
    levelOne.focus();
    fireEvent.keyDown(levelOne, { key: "ArrowRight" });
    expect(document.activeElement).toBe(
      bidButton(panel, "Choose a level", "two"),
    );
    moveTo(panel, "Choose a level", LEVELS, levelName);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Enter" });
    expect(
      bidButton(panel, "Choose a level", levelName).getAttribute(
        "aria-pressed",
      ),
    ).toBe("true");
    expect(
      within(panel)
        .getByRole("group", { name: "Choose a strain" })
        .contains(document.activeElement),
    ).toBe(true);

    // Escape backs out the chosen level to the level group.
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(document.activeElement).toBe(
      bidButton(panel, "Choose a level", levelName),
    );
    expect(
      bidButton(panel, "Choose a level", levelName).getAttribute(
        "aria-pressed",
      ),
    ).toBe("false");

    // Pick again, arrow within the strain group, then Space to submit.
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Enter" });
    moveTo(panel, "Choose a strain", STRAINS, strainName);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: " " });
    expect(
      useTable
        .getState()
        .auction?.calls.some(
          (call) =>
            call.seat === "S" &&
            call.call.type === "bid" &&
            call.call.level === firstBid.level &&
            call.call.strain === firstBid.strain,
        ),
    ).toBe(true);
  });

  it("completes a whole auction by keyboard only", async () => {
    render(<App />);
    let bidDeal = -1;
    for (let step = 0; step < 80; step++) {
      await settle();
      const state = useTable.getState();
      if (state.phase !== "auction") {
        break;
      }
      await waitFor(() => {
        expect(useTable.getState().actor).toBe("S");
      });
      const current = useTable.getState();
      const panel = box();
      const call = chooseSouthCall(
        current.legalCalls,
        bidDeal === current.deal,
      );
      expect(call).toBeDefined();
      if (call === undefined) {
        break;
      }
      bidDeal = current.deal;
      if (call.type === "bid") {
        moveTo(
          panel,
          "Choose a level",
          LEVELS,
          LEVELS[call.level - 1] ?? "one",
        );
        fireEvent.keyDown(document.activeElement as HTMLElement, {
          key: "Enter",
        });
        moveTo(panel, "Choose a strain", STRAINS, STRAIN_NAME[call.strain]);
      } else {
        // Pass / X / XX are ordinary tab stops, not an arrow-key group.
        bidButton(panel, "Other calls", "pass").focus();
      }
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: " " });
    }
    const final = useTable.getState();
    expect(final.phase).toBe("play");
    expect(final.contract).not.toBeNull();
  });

  it("docks the bidding box below South's cards with the auction and hand visible", async () => {
    render(<App />);
    await waitFor(() => {
      expect(useTable.getState().actor).toBe("S");
    });
    const app = document.querySelector(".app");
    const main = document.querySelector("main.table-area");
    expect(box().parentElement).toBe(app);
    expect(box().previousElementSibling).toBe(main);
    expect(
      document.querySelectorAll("fieldset.hand--s button.card"),
    ).toHaveLength(13);
    expect(screen.getByRole("table", { name: /auction/i })).toBeDefined();
  });
});
