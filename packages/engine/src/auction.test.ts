import { describe, expect, it } from "vitest";
import {
  type AuctionState,
  applyCall,
  bid,
  type Call,
  createAuction,
  DOUBLE,
  legalCalls,
  PASS,
  REDOUBLE,
} from "./auction";
import type { Seat } from "./cards";

const p = PASS;

function drive(dealer: Seat, calls: readonly Call[]): AuctionState {
  let state = createAuction(dealer);
  for (const call of calls) {
    state = applyCall(state, call);
  }
  return state;
}

/** Legal calls after applying `calls` from `dealer`. */
function legalAfter(dealer: Seat, calls: readonly Call[]): Call[] {
  return legalCalls(drive(dealer, calls));
}

function callKey(call: Call): string {
  return JSON.stringify(call);
}

function expectLegalSet(
  dealer: Seat,
  calls: readonly Call[],
  expected: readonly Call[],
): void {
  const actual = legalAfter(dealer, calls);
  expect(new Set(actual.map(callKey))).toEqual(new Set(expected.map(callKey)));
}

describe("auction legality", () => {
  it("starts with the dealer to call: any opening bid or pass", () => {
    const legals = legalCalls(createAuction("N"));
    expect(legals).toContainEqual(bid(1, "♣"));
    expect(legals).toContainEqual(bid(7, "NT"));
    expect(legals).toContainEqual(PASS);
    expect(legals).not.toContainEqual(DOUBLE);
    expect(legals).not.toContainEqual(REDOUBLE);
  });

  it("only accepts bids strictly above the last bid", () => {
    const legals = legalAfter("N", [bid(1, "♠")]);
    expect(legals).toContainEqual(bid(1, "NT"));
    expect(legals).toContainEqual(bid(2, "♣"));
    expect(legals).not.toContainEqual(bid(1, "♣"));
    expect(legals).not.toContainEqual(bid(1, "♥"));
    expect(legals).not.toContainEqual(bid(1, "♠"));
  });

  it("allows doubling an opponent's bid, even after intervening passes", () => {
    const legals = legalAfter("N", [p, bid(4, "♠"), p, p]);
    expect(legals).toContainEqual(DOUBLE);
    // and the bidder's partner may not double their own side's bid
    expect(legalAfter("N", [p, bid(4, "♠"), p])).not.toContainEqual(DOUBLE);
  });

  it("allows redoubling only over an opponent's double of your side's bid", () => {
    const afterDouble = [p, bid(4, "♠"), DOUBLE];
    // E (the bidder) may redouble; their partner W may too
    expect(legalAfter("N", [...afterDouble, p, p])).toContainEqual(REDOUBLE);
    // N/S (the doubling side) may not redouble
    expect(legalAfter("N", [...afterDouble, p])).not.toContainEqual(REDOUBLE);
    expect(legalAfter("N", [...afterDouble, p, p, p])).not.toContainEqual(
      REDOUBLE,
    );
    // no double over a double, no double over a redouble
    expect(legalAfter("N", afterDouble)).not.toContainEqual(DOUBLE);
    expect(legalAfter("N", [...afterDouble, REDOUBLE])).not.toContainEqual(
      DOUBLE,
    );
  });
});

describe("auction endings", () => {
  it("four opening passes pass the deal out", () => {
    const state = drive("N", [p, p, p, p]);
    expect(state.phase).toBe("passed-out");
    expect(state.contract).toBeNull();
    expect(legalCalls(state)).toEqual([]);
  });

  it("ends after three passes following a bid", () => {
    const state = drive("N", [bid(1, "♠"), p, p, p]);
    expect(state.phase).toBe("complete");
    expect(state.contract).toEqual({
      level: 1,
      strain: "♠",
      doubling: "none",
      declarer: "N",
    });
  });

  it("ends after three passes following a double, keeping the double", () => {
    const state = drive("N", [p, bid(4, "♠"), DOUBLE, p, p, p]);
    expect(state.phase).toBe("complete");
    expect(state.contract).toEqual({
      level: 4,
      strain: "♠",
      doubling: "X",
      declarer: "E",
    });
  });

  it("ends after three passes following a redouble", () => {
    const state = drive("N", [p, bid(4, "♠"), DOUBLE, REDOUBLE, p, p, p]);
    expect(state.phase).toBe("complete");
    expect(state.contract).toEqual({
      level: 4,
      strain: "♠",
      doubling: "XX",
      declarer: "E",
    });
  });
});

describe("declarer derivation", () => {
  it("is the first seat of the winning side to bid the strain", () => {
    // North opens ♠, South raises, North signs off: North declares.
    const state = drive("N", [
      bid(1, "♠"),
      p,
      bid(2, "♠"),
      p,
      bid(4, "♠"),
      p,
      p,
      p,
    ]);
    expect(state.phase).toBe("complete");
    expect(state.contract?.declarer).toBe("N");
  });

  it("makes South the declarer when South bid the strain first (AI as dummy)", () => {
    const state = drive("S", [
      bid(1, "♥"),
      p,
      bid(2, "♥"),
      p,
      bid(4, "♥"),
      p,
      p,
      p,
    ]);
    expect(state.contract?.declarer).toBe("S");
  });

  it("keeps the first bidder as declarer even when the partner bids the strain later", () => {
    // Human-as-dummy: South's raise does not make South declarer.
    const state = drive("N", [
      bid(1, "♥"),
      p,
      bid(3, "♥"),
      p,
      bid(4, "♥"),
      p,
      p,
      p,
    ]);
    expect(state.contract?.declarer).toBe("N");
  });

  it("is unaffected by doubles and redoubles", () => {
    const state = drive("E", [bid(2, "♦"), DOUBLE, REDOUBLE, p, p, p]);
    expect(state.contract).toEqual({
      level: 2,
      strain: "♦",
      doubling: "XX",
      declarer: "E",
    });
  });
});

describe("four-beat bound (spec §5.9)", () => {
  const fourBeatsUsed: readonly Call[] = [
    bid(1, "♣"),
    p,
    bid(1, "♥"),
    p,
    bid(1, "♠"),
    p,
    bid(2, "♣"),
    p,
  ];

  it("bars a fifth non-pass call by the spent side", () => {
    // Eight calls in: N/S used all four beats, and it is North's turn.
    expectLegalSet("N", fourBeatsUsed, [PASS]);
  });

  it("still lets the other side bid within its own budget", () => {
    const state = drive("N", fourBeatsUsed);
    expect(state.actor).toBe("N");
    const afterNorthPass = drive("N", [...fourBeatsUsed, p]);
    expect(afterNorthPass.actor).toBe("E");
    const eastLegals = legalCalls(afterNorthPass);
    expect(eastLegals).toContainEqual(bid(2, "♦"));
    expect(eastLegals).toContainEqual(PASS);
  });

  it("counts doubles and redoubles toward the budget", () => {
    const threeWithDouble: readonly Call[] = [
      bid(1, "♣"),
      p,
      DOUBLE,
      p,
      bid(2, "♣"),
      p,
      bid(3, "♣"),
      p,
    ];
    // N/S used bid + double + two more bids = four beats; North to call.
    const state = drive("N", threeWithDouble);
    expect(state.actor).toBe("N");
    expectLegalSet("N", threeWithDouble, [PASS]);
  });
});

describe("Blackwood tail (spec §5.8)", () => {
  it("forces the asker's partner to answer, opponents to pass", () => {
    const afterAsk: readonly Call[] = [
      bid(1, "♠"),
      p,
      bid(2, "♠"),
      p,
      bid(4, "NT"),
    ];
    // East (opponent) may only pass
    expectLegalSet("N", afterAsk, [PASS]);
    // South (partner) must answer 5♣/5♦/5♥/5♠ — no pass, no double
    expectLegalSet(
      "N",
      [...afterAsk, p],
      [bid(5, "♣"), bid(5, "♦"), bid(5, "♥"), bid(5, "♠")],
    );
  });

  it("lets the asker pass or place at the 5/6 level, then closes to passes", () => {
    const afterResponse: readonly Call[] = [
      bid(1, "♠"),
      p,
      bid(2, "♠"),
      p,
      bid(4, "NT"),
      p,
      bid(5, "♥"),
      p,
    ];
    const askerLegals = legalAfter("N", afterResponse);
    expect(askerLegals).toContainEqual(PASS);
    expect(askerLegals).toContainEqual(bid(5, "♠"));
    expect(askerLegals).toContainEqual(bid(6, "♠"));
    expect(askerLegals).not.toContainEqual(bid(7, "♣"));
    expect(askerLegals).not.toContainEqual(DOUBLE);

    const afterPlace = drive("N", [...afterResponse, bid(6, "♠")]);
    expect(afterPlace.tail?.stage).toBe("closed");
    expectLegalSet("N", [...afterResponse, bid(6, "♠")], [PASS]);
    expectLegalSet("N", [...afterResponse, bid(6, "♠"), p], [PASS]);

    const state = drive("N", [...afterResponse, bid(6, "♠"), p, p, p]);
    expect(state.phase).toBe("complete");
    expect(state.contract).toEqual({
      level: 6,
      strain: "♠",
      doubling: "none",
      declarer: "N",
    });
  });

  it("ends the tail when the asker passes, resuming normal rules", () => {
    const askerPasses: readonly Call[] = [
      bid(1, "♠"),
      p,
      bid(4, "NT"),
      p,
      bid(5, "♦"),
      p,
      p,
    ];
    // South passed the ask; the tail is over, so West may bid again.
    const state = drive("N", askerPasses);
    expect(state.tail).toBeNull();
    expect(state.actor).toBe("W");
    const westLegals = legalCalls(state);
    expect(westLegals).toContainEqual(bid(5, "♥"));
    expect(westLegals).toContainEqual(PASS);

    // Three passes after the response end the auction there.
    const done = drive("N", [...askerPasses, p]);
    expect(done.phase).toBe("complete");
    expect(done.contract).toEqual({
      level: 5,
      strain: "♦",
      doubling: "none",
      declarer: "N",
    });
  });

  it("treats any 4NT bid as the ask, including an opening 4NT", () => {
    const afterOpeningAsk: readonly Call[] = [bid(4, "NT"), p];
    expectLegalSet("N", afterOpeningAsk, [
      bid(5, "♣"),
      bid(5, "♦"),
      bid(5, "♥"),
      bid(5, "♠"),
    ]);
  });

  it("bars doubles and redoubles while the tail is open", () => {
    const afterAsk: readonly Call[] = [
      bid(1, "♠"),
      p,
      bid(2, "♠"),
      p,
      bid(4, "NT"),
    ];
    expect(legalAfter("N", afterAsk)).not.toContainEqual(DOUBLE);
    const afterResponse = [...afterAsk, p, bid(5, "♥"), p];
    expect(legalAfter("N", afterResponse)).not.toContainEqual(DOUBLE);
    expect(legalAfter("N", afterResponse)).not.toContainEqual(REDOUBLE);
  });
});
