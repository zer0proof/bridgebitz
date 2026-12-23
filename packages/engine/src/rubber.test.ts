import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type Action,
  type Call,
  cardKey,
  createRubber,
  DECK_SIZE,
  DOUBLE,
  ENGINE_NAME,
  IllegalActionError,
  type LegalAction,
  makeDeck,
  nextSeat,
  PASS,
  REDOUBLE,
  SEATS,
  type Seat,
} from "./index";

const p = PASS;

const seedArb = fc.oneof(
  fc.string({ minLength: 0, maxLength: 24 }),
  fc.integer({ min: -1000, max: 1000 }),
);

function callKey(call: Call): string {
  return JSON.stringify(call);
}

/** Submit `calls` in turn order, as the current actor would. */
function submitInTurn(
  rubber: ReturnType<typeof createRubber>,
  calls: readonly Call[],
): void {
  for (const call of calls) {
    rubber.step({ type: "call", call });
  }
}

describe("createRubber", () => {
  it("names itself", () => {
    expect(ENGINE_NAME).toBe("bridgebitz-engine");
  });

  it("starts in the auction of deal 1 with a seeded dealer", () => {
    const rubber = createRubber("seed");
    const status = rubber.status();
    expect(status.phase).toBe("auction");
    expect(status.deal).toBe(1);
    expect(status.contract).toBeNull();
    expect(SEATS).toContain(status.dealer);
    expect(status.actor).toBe(status.dealer);
  });

  it("deals every card exactly once, 13 per seat, for any seed", () => {
    fc.assert(
      fc.property(seedArb, (seed) => {
        const rubber = createRubber(seed);
        const hands = SEATS.map((seat) => rubber.view(seat).hand);
        const sizes = hands.map((hand) => hand.length);
        if (!sizes.every((size) => size === 13)) return false;
        const keys = hands.flatMap((hand) => hand.map(cardKey));
        if (new Set(keys).size !== DECK_SIZE) return false;
        const deck = new Set(makeDeck().map(cardKey));
        return keys.every((key) => deck.has(key));
      }),
    );
  });

  it("deals identically for the same seed", () => {
    fc.assert(
      fc.property(seedArb, (seed) => {
        const a = createRubber(seed);
        const b = createRubber(seed);
        const statusA = a.status();
        const statusB = b.status();
        return (
          statusA.dealer === statusB.dealer &&
          SEATS.every(
            (seat) =>
              JSON.stringify(a.view(seat).hand) ===
              JSON.stringify(b.view(seat).hand),
          )
        );
      }),
    );
  });

  it("projects only the seat's own hand and turn-legal actions", () => {
    const rubber = createRubber("seatview");
    const dealer = rubber.status().dealer;
    for (const seat of SEATS) {
      const view = rubber.view(seat);
      expect(view.schemaVersion).toBe(1);
      expect(view.hand).toHaveLength(13);
      expect(view.play).toEqual([]);
      expect(view.dummy).toBeNull();
      expect(view.score).toEqual({
        gamesWon: { NS: 0, EW: 0 },
        vulnerable: { NS: false, EW: false },
      });
      expect(view.auction).toHaveLength(1);
      expect(view.auction[0]?.dealer).toBe(dealer);
      expect(view.legal.length).toBe(seat === dealer ? 1 + 35 : 0);
    }
  });
});

describe("dealer rotation and pass-outs (ADR-0001)", () => {
  it("advances the dealer on a pass-out with no score and a fresh deal", () => {
    const rubber = createRubber("pass-out");
    const dealer1 = rubber.status().dealer;
    const hand1 = rubber.view(dealer1).hand;

    submitInTurn(rubber, [p, p, p, p]);

    const status = rubber.status();
    expect(status.phase).toBe("auction");
    expect(status.deal).toBe(2);
    expect(status.dealer).toBe(nextSeat(dealer1));
    expect(status.contract).toBeNull();
    expect(status.actor).toBe(status.dealer);
    expect(rubber.log()).toHaveLength(4);
    expect(
      rubber
        .log()
        .every((entry) => entry.kind === "call" && entry.call.type === "pass"),
    ).toBe(true);
    // Fresh cards: the new dealer's hand differs from their deal-1 hand.
    expect(rubber.view(status.dealer).hand).not.toEqual(hand1);

    // The auction history keeps the thrown-in deal for review.
    const auctions = rubber.view("N").auction;
    expect(auctions).toHaveLength(2);
    expect(auctions[0]?.dealer).toBe(dealer1);
    expect(auctions[0]?.calls).toHaveLength(4);
    expect(auctions[1]?.dealer).toBe(nextSeat(dealer1));
    expect(auctions[1]?.calls).toEqual([]);
  });

  it("keeps rotating across consecutive pass-outs", () => {
    const rubber = createRubber("drought");
    const dealer1 = rubber.status().dealer;
    for (let deal = 1; deal <= 4; deal += 1) {
      expect(rubber.status().deal).toBe(deal);
      submitInTurn(rubber, [p, p, p, p]);
    }
    expect(rubber.status().deal).toBe(5);
    expect(rubber.status().dealer).toBe(dealer1);
    expect(rubber.log()).toHaveLength(16);
  });
});

describe("step validation", () => {
  it("accepts legal calls and appends them to the log in order", () => {
    const rubber = createRubber("log");
    const dealer = rubber.status().dealer;
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "♣" }]);
    const log = rubber.log();
    expect(log).toHaveLength(1);
    const first = log[0];
    expect(first?.kind).toBe("call");
    expect(first?.seat).toBe(dealer);
    if (first?.kind === "call") {
      expect(first.call).toEqual({ type: "bid", level: 1, strain: "♣" });
    }
  });

  it("rejects a bid at or below the last bid", () => {
    const rubber = createRubber("illegal-bid");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "♠" }]);
    expect(() =>
      rubber.step({
        type: "call",
        call: { type: "bid", level: 1, strain: "♥" },
      }),
    ).toThrow(IllegalActionError);
    expect(() =>
      rubber.step({
        type: "call",
        call: { type: "bid", level: 1, strain: "♠" },
      }),
    ).toThrow(IllegalActionError);
    expect(rubber.log()).toHaveLength(1);
  });

  it("rejects doubles and redoubles out of context", () => {
    const rubber = createRubber("illegal-double");
    expect(() => rubber.step({ type: "call", call: DOUBLE })).toThrow(
      IllegalActionError,
    );
    expect(() => rubber.step({ type: "call", call: REDOUBLE })).toThrow(
      IllegalActionError,
    );
    expect(rubber.log()).toHaveLength(0);
  });

  it("rejects any action once the auction is complete", () => {
    const rubber = createRubber("parked");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    expect(rubber.status().phase).toBe("play");
    expect(rubber.legalActions()).toEqual([]);
    expect(() => rubber.step({ type: "call", call: p })).toThrow(
      IllegalActionError,
    );
  });

  it("rejects unsupported action types", () => {
    const rubber = createRubber("unsupported");
    expect(() =>
      rubber.step({ type: "reveal" } as unknown as LegalAction),
    ).toThrow(IllegalActionError);
  });

  it("records explanations alongside calls", () => {
    const rubber = createRubber("explainer");
    rubber.step({
      type: "call",
      call: { type: "bid", level: 1, strain: "♠" },
      explanation: "12–21 HCP, 5+ spades",
    });
    const entry: Action | undefined = rubber.log()[0];
    expect(entry?.explanation).toBe("12–21 HCP, 5+ spades");
    expect(rubber.view("N").auction[0]?.calls[0]?.explanation).toBe(
      "12–21 HCP, 5+ spades",
    );
  });
});

describe("determinism and log legality (fast-check)", () => {
  it("replays any legal game identically: every logged action was legal at its point", () => {
    const picksArb = fc.array(fc.nat(), { maxLength: 200 });
    fc.assert(
      fc.property(seedArb, picksArb, (seed, picks) => {
        const rubber = createRubber(seed);
        let previousDeal = rubber.status().deal;
        let previousDealer = rubber.status().dealer;

        // Drive: always choose a legal action (sometimes with an
        // explanation, as the AutoDriver will in v1 step ⑤).
        for (const pick of picks) {
          const status = rubber.status();
          if (status.phase !== "auction" || status.actor === null) {
            break;
          }
          const legals = rubber.legalActions();
          const action = legals[pick % Math.max(legals.length, 1)];
          if (action === undefined) {
            break;
          }
          const explained: LegalAction | undefined =
            pick % 3 === 0
              ? { ...action, explanation: `marker ${pick}` }
              : action;
          rubber.step(explained ?? action);

          const after = rubber.status();
          if (after.deal !== previousDeal) {
            // A pass-out advanced the deal: rotation must follow.
            if (after.deal !== previousDeal + 1) return false;
            if (after.dealer !== nextSeat(previousDealer)) return false;
            previousDeal = after.deal;
            previousDealer = after.dealer;
          }
        }

        const log = rubber.log();
        const finalStatus = rubber.status();

        // Replay the log on a fresh engine: every entry must be legal at
        // its point, and the replay must reach the identical state.
        const replay = createRubber(seed);
        for (const entry of log) {
          if (entry.kind !== "call") return false;
          const legals = replay.legalActions();
          const legal = legals.some(
            (candidate) =>
              candidate.type === "call" &&
              callKey(candidate.call) === callKey(entry.call),
          );
          if (!legal) return false;
          replay.step({
            type: "call",
            call: entry.call,
            explanation: entry.explanation,
          });
        }
        return (
          JSON.stringify(replay.status()) === JSON.stringify(finalStatus) &&
          JSON.stringify(replay.log()) === JSON.stringify(log)
        );
      }),
    );
  });
});

describe("declarer derivation at the engine level", () => {
  it("makes the opening seat's partner the dummy when the partner raises", () => {
    const rubber = createRubber("dummy");
    const dealer = rubber.status().dealer;
    // Dealer opens 1♠, partner raises to 2♠, opener signs off in 4♠.
    submitInTurn(rubber, [
      { type: "bid", level: 1, strain: "♠" },
      p,
      { type: "bid", level: 2, strain: "♠" },
      p,
      { type: "bid", level: 4, strain: "♠" },
      p,
      p,
      p,
    ]);
    const contract = rubber.status().contract;
    expect(contract?.declarer).toBe(dealer);
    expect(contract).toEqual({
      level: 4,
      strain: "♠",
      doubling: "none",
      declarer: dealer,
    });
  });

  it("makes South declarer — the AI dummy — when South bids the strain first", () => {
    const rubber = createRubber("south-declares");
    // Force a South opening regardless of the seeded dealer: pass the
    // auction around to South first.
    const dealer = rubber.status().dealer;
    const toSouth: Call[] = [];
    let seat: Seat = dealer;
    while (seat !== "S") {
      toSouth.push(p);
      seat = nextSeat(seat);
    }
    submitInTurn(rubber, toSouth);
    submitInTurn(rubber, [
      { type: "bid", level: 1, strain: "♥" },
      p,
      { type: "bid", level: 4, strain: "♥" },
      p,
      p,
      p,
    ]);
    expect(rubber.status().contract).toEqual({
      level: 4,
      strain: "♥",
      doubling: "none",
      declarer: "S",
    });
  });
});
