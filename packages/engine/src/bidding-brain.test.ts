import { describe, expect, it } from "vitest";
import {
  type AuctionState,
  applyCall,
  bid,
  type Call,
  type CallAction,
  createAuction,
  legalCalls,
  PASS,
} from "./auction";
import { decideBid } from "./bidding-brain";
import { SAYC_BASIC } from "./bidding-table";
import type { Card, Seat } from "./cards";
import { hcp } from "./hands";
import type { SeatView } from "./rubber";
import { cards, handOf } from "./test-hands";

// ---------------------------------------------------------------------------
// Scripted-auction helpers: build a real auction state, then the view.
// ---------------------------------------------------------------------------

type Script = readonly (readonly [Seat, Call])[];

function auctionOf(dealer: Seat, script: Script): AuctionState {
  let state = createAuction(dealer);
  for (const [seat, call] of script) {
    const actor = state.actor;
    if (actor !== seat) {
      throw new Error(
        `script error: ${seat} cannot call (it is ${actor}'s turn)`,
      );
    }
    state = applyCall(state, call);
  }
  return state;
}

function biddingView(hand: readonly Card[], state: AuctionState): SeatView {
  const actor = state.actor;
  if (actor === null) {
    throw new Error("script error: the auction is already over");
  }
  return {
    schemaVersion: 1,
    seat: actor,
    hand: [...hand],
    auction: [
      {
        dealer: state.dealer,
        vulnerability: { NS: false, EW: false },
        calls: state.calls as readonly CallAction[],
      },
    ],
    play: [],
    dummy: null,
    score: {
      gamesWon: { NS: 0, EW: 0 },
      vulnerable: { NS: false, EW: false },
    },
    legal: legalCalls(state).map((call) => ({ type: "call", call })),
  };
}

/** Decide the acting seat's call over a hand + script. */
function decide(hand: string, dealer: Seat, script: Script) {
  const parsed = handOf(hand);
  const state = auctionOf(dealer, script);
  const view = biddingView(parsed, state);
  return { decision: decideBid(view, SAYC_BASIC), view, state };
}

const p = PASS;
const B = bid;

// ---------------------------------------------------------------------------
// The pinned tables are data
// ---------------------------------------------------------------------------

describe("SAYC-basic table (spec §5 pins)", () => {
  it("pins the opening ranges", () => {
    expect(SAYC_BASIC.openings.oneNotrump.hcp).toEqual({ min: 15, max: 17 });
    expect(SAYC_BASIC.openings.twoNotrump.hcp).toEqual({ min: 20, max: 21 });
    expect(SAYC_BASIC.openings.threeNotrump.hcp).toEqual({ min: 25, max: 27 });
    expect(SAYC_BASIC.openings.strongTwoClub.hcp).toEqual({
      min: 22,
      max: null,
    });
    expect(SAYC_BASIC.openings.weakTwo.hcp).toEqual({ min: 6, max: 10 });
    expect(SAYC_BASIC.openings.oneOfASuit.hcp).toEqual({ min: 12, max: 21 });
  });

  it("pins the response and rebid ranges", () => {
    expect(SAYC_BASIC.responses.singleRaiseMajor.hcp).toEqual({
      min: 6,
      max: 9,
    });
    expect(SAYC_BASIC.responses.jumpRaiseMajor.hcp).toEqual({
      min: 10,
      max: 12,
    });
    expect(SAYC_BASIC.responses.jacobyTwoNotrump.hcp).toEqual({
      min: 13,
      max: null,
    });
    expect(SAYC_BASIC.rebids.overSingleRaise.invite.hcp).toEqual({
      min: 16,
      max: 18,
    });
    expect(SAYC_BASIC.notrump.stayman.hcp).toEqual({ min: 8, max: null });
  });

  it("pins the competitive and Blackwood bars", () => {
    expect(SAYC_BASIC.overcalls.oneLevel.hcp).toEqual({ min: 8, max: 16 });
    expect(SAYC_BASIC.overcalls.twoLevel.hcp).toEqual({ min: 10, max: 16 });
    expect(SAYC_BASIC.overcalls.oneNotrump.hcp).toEqual({ min: 15, max: 18 });
    expect(SAYC_BASIC.blackwood.combinedHcpMinimum).toBe(33);
  });

  it("pins the out-of-book wording (spec §5.9)", () => {
    expect(SAYC_BASIC.bounds.outOfBook).toBe(
      "no system rule — v1 passes by design",
    );
  });
});

// ---------------------------------------------------------------------------
// Openings (spec §5.1)
// ---------------------------------------------------------------------------

describe("opening bids", () => {
  it("opens 1NT on 15–17 balanced (5-card major allowed)", () => {
    const hand = "♠KJ5 ♥K82 ♦AQ94 ♣Q93";
    expect(hcp(cards(hand))).toBe(15);
    const { decision } = decide(hand, "N", []);
    expect(decision).toEqual({
      call: B(1, "NT"),
      explanation: "15–17 HCP, balanced (5-card major allowed)",
    });
  });

  it("opens 2NT on 20–21 and 3NT on 25–27, balanced", () => {
    const twenty = "♠KQ5 ♥KQJ4 ♦AQ3 ♣K93";
    expect(hcp(cards(twenty))).toBe(20);
    expect(decide(twenty, "N", []).decision.call).toEqual(B(2, "NT"));

    const twentyFive = "♠AK5 ♥AKJ4 ♦AQ3 ♣KQ9";
    expect(hcp(cards(twentyFive))).toBe(26);
    expect(decide(twentyFive, "N", []).decision.call).toEqual(B(3, "NT"));
  });

  it("opens the strong 2♣ on 22+, including unbalanced monsters", () => {
    const hand = "♠AKQJT5 ♥A7 ♦AK2 ♣K3";
    expect(hcp(cards(hand))).toBe(24);
    const { decision } = decide(hand, "E", []);
    expect(decision.call).toEqual(B(2, "♣"));
  });

  it("opens 1♠ with 5 spades, and the higher of 5-5 majors", () => {
    expect(decide("♠KQJ74 ♥A953 ♦K8 ♣42", "N", []).decision.call).toEqual(
      B(1, "♠"),
    );
    expect(decide("♠KQJ74 ♥A9532 ♦8 ♣Q4", "N", []).decision.call).toEqual(
      B(1, "♠"),
    );
  });

  it("chooses minors: 4-4 → 1♦, 3-3 → 1♣, longer wins", () => {
    expect(decide("♠43 ♥KQ52 ♦Q874 ♣AK3", "N", []).decision.call).toEqual(
      B(1, "♦"),
    );
    expect(decide("♠432 ♥KQ52 ♦Q87 ♣AK3", "N", []).decision.call).toEqual(
      B(1, "♣"),
    );
    expect(decide("♠432 ♥KQ52 ♦Q8 ♣AJ93", "N", []).decision.call).toEqual(
      B(1, "♣"),
    );
  });

  it("prefers a 6-card minor over a 5-card major", () => {
    expect(decide("♠AKQJ7 ♥95 ♦KQ8432", "N", []).decision.call).toEqual(
      B(1, "♦"),
    );
  });

  it("opens a weak two on 6–10 with a good 6-card suit", () => {
    const hand = "♠KQJ874 ♥T32 ♦95 ♣84";
    expect(hcp(cards(hand))).toBe(6);
    const { decision } = decide(hand, "W", []);
    expect(decision.call).toEqual(B(2, "♠"));
    expect(decision.explanation).toContain("good 6-card suit");
  });

  it("opens a 3-level preempt on a good 7-card suit, 4-level on 8", () => {
    const seven = "♠KQ87432 ♥A32 ♦95 ♣4";
    expect(hcp(cards(seven))).toBe(9);
    expect(decide(seven, "W", []).decision.call).toEqual(B(3, "♠"));
    // Eight cards but not a "good" suit: the 4-level preempt gate.
    const eight = "♠QJT98732 ♥A32 ♦K9";
    expect(decide(eight, "W", []).decision.call).toEqual(B(4, "♠"));
  });

  it("passes with no qualifying hand", () => {
    const hand = "♠QJ4 ♥T93 ♦J852 ♣962";
    expect(hcp(cards(hand))).toBe(4);
    const { decision } = decide(hand, "N", []);
    expect(decision.call).toEqual(PASS);
    expect(decision.gap).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Responses and the opener's rebids (spec §5.2 / §5.3)
// ---------------------------------------------------------------------------

describe("responses to 1-of-a-suit", () => {
  it("passes 0–5 and single-raises majors with 6–9 and 3+", () => {
    expect(
      decide("♠Q4 ♥J72 ♦T8542 ♣T93", "N", [
        ["N", B(1, "♥")],
        ["E", p],
      ]).decision.call,
    ).toEqual(PASS);

    const raise = decide("♠Q42 ♥K72 ♦T8542 ♣K9", "N", [
      ["N", B(1, "♥")],
      ["E", p],
    ]);
    expect(hcp(cards("♠Q42 ♥K72 ♦T8542 ♣K9"))).toBe(8);
    expect(raise.decision.call).toEqual(B(2, "♥"));
    expect(raise.decision.explanation).toContain("3+ support");
  });

  it("plays Jacoby 2NT on 13+ with 4+ support (§5.4)", () => {
    const hand = "♠9752 ♥AKQ8 ♦742 ♣A5";
    expect(hcp(cards(hand))).toBe(13);
    const { decision } = decide(hand, "N", [
      ["N", B(1, "♠")],
      ["E", p],
    ]);
    expect(decision.call).toEqual(B(2, "NT"));
    expect(decision.explanation).toContain("Jacoby 2NT");
  });

  it("treats a passed responder's 2NT as natural 10–12, not Jacoby", () => {
    // Dealer S passes, W passes, N opens 1♠, E passes: S speaks having
    // passed earlier in the auction — Jacoby is off (§5.4).
    const hand = "♠T97 ♥KQJ8 ♦QT72 ♣A2";
    expect(hcp(cards(hand))).toBe(12);
    const { decision } = decide(hand, "S", [
      ["S", p],
      ["W", p],
      ["N", B(1, "♠")],
      ["E", p],
    ]);
    expect(decision.call).toEqual(B(2, "NT"));
    expect(decision.explanation).toContain("natural and invitational");
  });

  it("responds 1-level new suits up the line", () => {
    const hand = "♠32 ♥KQ85 ♦JT96 ♣973"; // 6 HCP, no club support
    expect(hcp(cards(hand))).toBe(6);
    const { decision } = decide(hand, "N", [
      ["N", B(1, "♣")],
      ["E", p],
    ]);
    expect(decision.call).toEqual(B(1, "♦"));
  });

  it("answers Stayman: 2♥ with hearts first, 2♠ without, else 2♦", () => {
    const withHearts = decide("♠Q54 ♥KJ72 ♦AK93 ♣Q2", "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
    ]);
    expect(withHearts.decision.call).toEqual(B(2, "♥"));

    const withSpades = decide("♠KJ72 ♥Q54 ♦AK93 ♣Q2", "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
    ]);
    expect(withSpades.decision.call).toEqual(B(2, "♠"));

    const noMajor = decide("♠QJ5 ♥A72 ♦AKJ93 ♣K4", "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
    ]);
    expect(noMajor.decision.call).toEqual(B(2, "♦"));
  });
});

describe("Stayman script end to end (spec §5.5)", () => {
  const opener = "♠KJ5 ♥973 ♦AK852 ♣KQ"; // 16 HCP, balanced, no major
  const responder = "♠K93 ♥KQ74 ♦852 ♣962"; // 8 HCP, 4 hearts

  it("walks 1NT–2♣–2♦–2NT and closes at the four-beat bound", () => {
    expect(hcp(cards(opener))).toBe(16);
    expect(hcp(cards(responder))).toBe(8);

    const stayman = decide(responder, "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
    ]);
    expect(stayman.decision.call).toEqual(B(2, "♣"));
    expect(stayman.decision.explanation).toContain("Stayman");

    const answer = decide(opener, "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
    ]);
    expect(answer.decision.call).toEqual(B(2, "♦"));
    expect(answer.decision.explanation).toContain("no 4-card major");

    const invite = decide(responder, "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
      ["N", B(2, "♦")],
      ["E", p],
    ]);
    expect(invite.decision.call).toEqual(B(2, "NT"));
    expect(invite.decision.explanation).toContain("invitational");

    // Beat four is spent: the opener passes because the engine leaves
    // no other legal call, and the brain names the bound (§5.9).
    const closeOut = decide(opener, "W", [
      ["W", p],
      ["N", B(1, "NT")],
      ["E", p],
      ["S", B(2, "♣")],
      ["W", p],
      ["N", B(2, "♦")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
    ]);
    expect(closeOut.decision.call).toEqual(PASS);
    expect(closeOut.decision.explanation).toContain("four-beat bound");
  });
});

// ---------------------------------------------------------------------------
// Jacoby 2NT (spec §5.4)
// ---------------------------------------------------------------------------

describe("the Jacoby 2NT script", () => {
  const openerMin = "♠AKQ74 ♥95 ♦K82 ♣Q43"; // 14 HCP, no short suit
  const responder13 = "♠9752 ♥AKQ8 ♦742 ♣A5"; // 13 HCP, 4 support, no void

  it("walks 1♠–2NT–4♠ and the responder passes the sign-off", () => {
    const jacoby = decide(responder13, "N", [
      ["N", B(1, "♠")],
      ["E", p],
    ]);
    expect(jacoby.decision.call).toEqual(B(2, "NT"));

    const signoff = decide(openerMin, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
    ]);
    expect(signoff.decision.call).toEqual(B(4, "♠"));
    expect(signoff.decision.explanation).toContain("signing off");

    // The responder's final beat: 13 + the sign-off's 15 tops out at 28,
    // under the Blackwood bar — pass the sign-off (§5.4).
    const passIt = decide(responder13, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(4, "♠")],
      ["E", p],
    ]);
    expect(passIt.decision.call).toEqual(PASS);
    expect(passIt.decision.explanation).toContain("sign-off");
  });

  it("converts the artificial 3NT to game in the fit", () => {
    const medium = "♠AKQ74 ♥K95 ♦K82 ♣43"; // 15 HCP: the Jacoby medium
    const rebid = decide(medium, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
    ]);
    expect(rebid.decision.call).toEqual(B(3, "NT"));
    expect(rebid.decision.explanation).toContain("artificial");

    const convert = decide(responder13, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "NT")],
      ["E", p],
    ]);
    expect(convert.decision.call).toEqual(B(4, "♠"));
    expect(convert.decision.explanation).toContain("converting");
  });

  it("shows a singleton from the Jacoby opener", () => {
    const shortInClubs = "♠AKQ74 ♥K952 ♦KQ2 ♣4"; // 17 HCP, singleton club
    const rebid = decide(shortInClubs, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
    ]);
    expect(rebid.decision.call).toEqual(B(3, "♣"));
    expect(rebid.decision.explanation).toContain("singleton or void");
  });
});

// ---------------------------------------------------------------------------
// The Blackwood tail (spec §5.8)
// ---------------------------------------------------------------------------

describe("the Blackwood tail script", () => {
  const openerMax = "♠AKQJ4 ♥K5 ♦K82 ♣Q93"; // 18+: the Jacoby maximum
  const slamHand = "♠9752 ♥AKQ8 ♦A42 ♣A5"; // 17 HCP, 4 support, no void

  it("answers the ace ask by the pinned table", () => {
    const answer = decide(openerMax, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")], // the maximum rebid
      ["E", p],
      ["S", B(4, "NT")], // the ask
      ["W", p],
    ]);
    // N holds exactly one ace: 5♦.
    expect(answer.decision.call).toEqual(B(5, "♦"));
    expect(answer.decision.explanation).toBe("1 ace");
  });

  it("initiates with an estimated 33+, then places the small slam", () => {
    expect(hcp(cards(slamHand))).toBe(17);
    const ask = decide(slamHand, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
    ]);
    expect(ask.decision.call).toEqual(B(4, "NT"));
    expect(ask.decision.explanation).toContain("Blackwood");

    // The place stage: partner answered 5♦ (one ace), I hold three —
    // all four accounted for, the small slam is pinned (§5.8).
    const place = decide(slamHand, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
      ["S", B(4, "NT")],
      ["W", p],
      ["N", B(5, "♦")],
      ["E", p],
    ]);
    expect(place.decision.call).toEqual(B(6, "♠"));
    expect(place.decision.explanation).toContain("small slam");

    // After the place the tail is closed: the responder must pass.
    const responderPasses = decide(openerMax, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
      ["S", B(4, "NT")],
      ["W", p],
      ["N", B(5, "♦")],
      ["E", p],
      ["S", B(6, "♠")],
      ["W", p],
    ]);
    expect(responderPasses.decision.call).toEqual(PASS);
    expect(responderPasses.decision.explanation).toContain("four-beat");
  });

  it("signs off at the 5 level when two or more aces are missing", () => {
    // The asker holds one ace; the partner's 5♣ answer then shows 0 —
    // three missing, so the asker signs off in 5 of trumps (§5.8).
    const askerOneAce = "♠9752 ♥AKQJ8 ♦7 ♣K52";
    expect(hcp(cards(askerOneAce))).toBe(13);
    const acelessMax = "♠KQJT4 ♥KQ2 ♦KQ2 ♣K2"; // 19 HCP, no aces: the max rebid
    const answer = decide(acelessMax, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
      ["S", B(4, "NT")],
      ["W", p],
    ]);
    expect(answer.decision.call).toEqual(B(5, "♣")); // 0 aces → 5♣
    const place = decide(askerOneAce, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
      ["S", B(4, "NT")],
      ["W", p],
      ["N", B(5, "♣")],
      ["E", p],
    ]);
    expect(place.decision.call).toEqual(B(5, "♠"));
    expect(place.decision.explanation).toContain("signing off");
  });

  it("bids game over a limit raise when not a clear minimum", () => {
    const openerMiddle = "♠AKQ74 ♥K95 ♦K82 ♣Q4"; // 17 HCP
    const overLimitRaise = decide(openerMiddle, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(3, "♠")],
      ["W", p],
    ]);
    expect(overLimitRaise.decision.call).toEqual(B(4, "♠"));
  });
});

// ---------------------------------------------------------------------------
// The strong 2♣ auctions (spec §5.6)
// ---------------------------------------------------------------------------

describe("the strong 2♣ script", () => {
  it("waits with 2♦ — the only v1 response", () => {
    const hand = "♠K94 ♥Q72 ♦J852 ♣963";
    const { decision } = decide(hand, "N", [
      ["N", B(2, "♣")],
      ["E", p],
    ]);
    expect(decision.call).toEqual(B(2, "♦"));
    expect(decision.explanation).toContain("waiting");
  });

  it("rebids 2NT on 22–24 balanced, then Stayman rules apply", () => {
    const balanced22 = "♠KQ5 ♥KQ4 ♦AKQJ2 ♣Q9"; // 22 HCP, balanced
    expect(hcp(cards(balanced22))).toBe(22);
    const rebid = decide(balanced22, "N", [
      ["N", B(2, "♣")],
      ["E", p],
      ["S", B(2, "♦")],
      ["W", p],
    ]);
    expect(rebid.decision.call).toEqual(B(2, "NT"));

    // Over 2♣–2♦–2NT the responder uses 2NT-opening rules (§5.6).
    const withMajor = decide("♠KJ84 ♥Q72 ♦J52 ♣963", "N", [
      ["N", B(2, "♣")],
      ["E", p],
      ["S", B(2, "♦")],
      ["W", p],
      ["N", B(2, "NT")],
      ["E", p],
    ]);
    expect(withMajor.decision.call).toEqual(B(3, "♣"));
    expect(withMajor.decision.explanation).toContain("Stayman over 2NT");
  });

  it("rebids the long suit; the responder raises with 6–10 and 3+", () => {
    const monster = "♠AKQJT543 ♥AKQ ♦K2"; // 22+, spades
    const suit = decide(monster, "N", [
      ["N", B(2, "♣")],
      ["E", p],
      ["S", B(2, "♦")],
      ["W", p],
    ]);
    expect(suit.decision.call).toEqual(B(2, "♠"));
    expect(suit.decision.explanation).toContain("long suit");

    const raise = decide("♠Q72 ♥K53 ♦K42 ♣T963", "N", [
      ["N", B(2, "♣")],
      ["E", p],
      ["S", B(2, "♦")],
      ["W", p],
      ["N", B(2, "♠")],
      ["E", p],
    ]);
    expect(hcp(cards("♠Q72 ♥K53 ♦K42 ♣T963"))).toBe(8);
    expect(raise.decision.call).toEqual(B(3, "♠"));
    expect(raise.decision.explanation).toContain("3+ support");
  });
});

// ---------------------------------------------------------------------------
// Competitive bidding (spec §5.7)
// ---------------------------------------------------------------------------

describe("overcalls and advancer", () => {
  it("overcalls at the 1 level on 8–16 with quality 7", () => {
    const hand = "♠KQJ83 ♥74 ♦952 ♣A42";
    expect(hcp(cards(hand))).toBe(10);
    const { decision } = decide(hand, "E", [["E", B(1, "♦")]]);
    expect(decision.call).toEqual(B(1, "♠"));
    expect(decision.explanation).toContain("quality 7");
  });

  it("passes an overcall without the quality gate", () => {
    const hand = "♠T8743 ♥74 ♦952 ♣A42";
    const { decision } = decide(hand, "E", [["E", B(1, "♦")]]);
    expect(decision.call).toEqual(PASS);
  });

  it("plays the 1NT overcall: 15–18 balanced with a stopper", () => {
    const hand = "♠KJ4 ♥Q82 ♦KQ94 ♣A93";
    expect(hcp(cards(hand))).toBe(15);
    const { decision } = decide(hand, "E", [["E", B(1, "♦")]]);
    expect(decision.call).toEqual(B(1, "NT"));
  });

  it("advancer raises the overcall with 3-card support", () => {
    const hand = "♠K72 ♥J8542 ♦T94 ♣Q3";
    expect(hcp(cards(hand))).toBe(6);
    const { decision } = decide(hand, "E", [
      ["E", B(1, "♦")],
      ["S", B(1, "♠")],
      ["W", p],
    ]);
    expect(decision.call).toEqual(B(2, "♠"));
  });

  it("still single-raises partner over enemy interference", () => {
    const hand = "♠Q42 ♥K72 ♦T852 ♣K93";
    const { decision } = decide(hand, "N", [
      ["N", B(1, "♠")],
      ["E", B(2, "♦")],
    ]);
    expect(decision.call).toEqual(B(2, "♠"));
    expect(decision.explanation).toContain("over the interference");
  });
});

// ---------------------------------------------------------------------------
// Bounds, doubles, and out-of-book (spec §5.9)
// ---------------------------------------------------------------------------

describe("bounds and out-of-book passes", () => {
  it("never doubles: passes any auction containing a double", () => {
    // The human (South) doubles East's game; West's brain passes it.
    const hand = "♠KQJT52 ♥A4 ♦KQ72 ♣3";
    const { decision } = decide(hand, "N", [
      ["N", p],
      ["E", B(4, "♠")],
      ["S", { type: "double" }],
    ]);
    expect(decision.call).toEqual(PASS);
    expect(decision.explanation).toContain("passes after a double");
  });

  it("passes with the transparent marker when no rule matches", () => {
    // A weak-two opening has no pinned v1 response: the gap fires.
    const hand = "♠K94 ♥Q72 ♦J852 ♣963";
    const { decision } = decide(hand, "N", [
      ["N", B(2, "♥")],
      ["E", p],
    ]);
    expect(decision.call).toEqual(PASS);
    expect(decision.explanation).toBe("no system rule — v1 passes by design");
    expect(decision.gap).toBe("bidding");
  });

  it("passes when the four-beat budget is spent", () => {
    const hand = "♠AKQJT543 ♥A5 ♦32 ♣2";
    const { decision } = decide(hand, "N", [
      ["N", B(1, "♠")],
      ["E", p],
      ["S", B(2, "NT")],
      ["W", p],
      ["N", B(3, "♠")],
      ["E", p],
      ["S", B(4, "♠")],
      ["W", p],
    ]);
    expect(decision.call).toEqual(PASS);
    expect(decision.explanation).toContain("four-beat");
  });
});
