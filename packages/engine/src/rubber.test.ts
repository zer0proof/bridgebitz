import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type AboveLineEntry,
  type Action,
  type Call,
  type Card,
  type Contract,
  cardKey,
  contractPoints,
  createRubber,
  createScoresheet,
  DECK_SIZE,
  DOUBLE,
  ENGINE_NAME,
  gamesWonIn,
  IllegalActionError,
  type LegalAction,
  makeDeck,
  nextSeat,
  overtrickPoints,
  PASS,
  partnerOf,
  RANKS,
  REDOUBLE,
  type Rubber,
  requiredTricks,
  resumeRubber,
  SEATS,
  type Seat,
  type Side,
  SUITS,
  sideOf,
  undertrickPenalty,
} from "./index";

const p = PASS;

const seedArb = fc.oneof(
  fc.string({ minLength: 0, maxLength: 24 }),
  fc.integer({ min: -1000, max: 1000 }),
);

/** Submit `calls` in turn order, as the current actor would. */
function submitInTurn(rubber: Rubber, calls: readonly Call[]): void {
  for (const call of calls) {
    rubber.step({ type: "call", call });
  }
}

/** Everything an observer can see, as one comparable string. */
function snapshot(rubber: Rubber): string {
  return JSON.stringify({
    status: rubber.status(),
    log: rubber.log(),
    sheet: rubber.scoresheet(),
    views: SEATS.map((seat) => rubber.view(seat)),
  });
}

/** The first legal card, as a `step`-ready action. */
function firstCard(rubber: Rubber): Card {
  const legal = rubber.legalActions();
  const action = legal.find((candidate) => candidate.type === "play");
  if (action?.type !== "play") {
    throw new Error("test bug: no legal card to play");
  }
  return action.card;
}

/** Spec §5.6 deterministic tie-break: highest rank, then suit ♣→♠. */
function highestCard(legal: readonly LegalAction[]): Card {
  let best: Card | undefined;
  for (const action of legal) {
    if (action.type !== "play") {
      continue;
    }
    if (best === undefined) {
      best = action.card;
      continue;
    }
    const byRank = RANKS.indexOf(action.card.rank) - RANKS.indexOf(best.rank);
    if (
      byRank > 0 ||
      (byRank === 0 &&
        SUITS.indexOf(action.card.suit) > SUITS.indexOf(best.suit))
    ) {
      best = action.card;
    }
  }
  if (best === undefined) {
    throw new Error("test bug: no legal card to pick");
  }
  return best;
}

/** Play every remaining card with `highestCard`. */
function playOutHighest(rubber: Rubber): void {
  while (rubber.status().phase === "play") {
    rubber.step({ type: "play", card: highestCard(rubber.legalActions()) });
  }
}

/** Independent re-derivation of a trick's winner from its four cards. */
function winnerOf(
  strain: Contract["strain"],
  plays: readonly { seat: Seat; card: Card }[],
): Seat {
  const first = plays[0];
  if (first === undefined) {
    throw new Error("winnerOf: no plays");
  }
  let best = first;
  for (const played of plays.slice(1)) {
    const sameSuit = played.card.suit === best.card.suit;
    if (
      (sameSuit &&
        RANKS.indexOf(played.card.rank) > RANKS.indexOf(best.card.rank)) ||
      (!sameSuit && strain !== "NT" && played.card.suit === strain)
    ) {
      best = played;
    }
  }
  return best.seat;
}

/** The current deal's trick winners, recomputed from the log. */
function trickWinnersFromLog(
  rubber: Rubber,
  strain: Contract["strain"],
): Seat[] {
  const plays = rubber
    .log()
    .filter(
      (entry): entry is Extract<Action, { kind: "play" }> =>
        entry.kind === "play",
    )
    .map((entry) => ({ seat: entry.seat, card: entry.card }));
  const winners: Seat[] = [];
  for (let start = plays.length - 52; start < plays.length; start += 4) {
    const trick = plays.slice(start, start + 4);
    if (trick.length === 4) {
      winners.push(winnerOf(strain, trick));
    }
  }
  return winners;
}

/** HCP for scripted auctions: A=4, K=3, Q=2, J=1. */
function hcp(hand: readonly Card[]): number {
  return hand.reduce(
    (sum, card) =>
      sum +
      (card.rank === "A"
        ? 4
        : card.rank === "K"
          ? 3
          : card.rank === "Q"
            ? 2
            : card.rank === "J"
              ? 1
              : 0),
    0,
  );
}

/** The current actor opens `level`/`strain`, and everyone passes. */
function openAndPass(
  rubber: Rubber,
  level: number,
  strain: Contract["strain"],
): Contract {
  rubber.step({ type: "call", call: { type: "bid", level, strain } });
  submitInTurn(rubber, [p, p, p]);
  const contract = rubber.status().contract;
  if (contract === null) {
    throw new Error("test bug: no contract");
  }
  return contract;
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

  it("hands the opening leader their cards once the auction ends", () => {
    const rubber = createRubber("to-play");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    const status = rubber.status();
    const contract = status.contract;
    expect(contract).toEqual({
      level: 1,
      strain: "NT",
      doubling: "none",
      declarer: status.dealer,
    });
    if (contract === null) {
      return;
    }
    expect(status.phase).toBe("play");
    expect(status.actor).toBe(nextSeat(contract.declarer));
    const legal = rubber.legalActions();
    expect(legal).toHaveLength(13);
    expect(legal.every((action) => action.type === "play")).toBe(true);
    // Calls are no longer accepted, and dummy waits for the opening lead.
    expect(() => rubber.step({ type: "call", call: p })).toThrow(
      IllegalActionError,
    );
    for (const seat of SEATS) {
      expect(rubber.view(seat).dummy).toBeNull();
      expect(rubber.view(seat).play).toEqual([
        { leader: status.actor, plays: [], winner: null },
      ]);
    }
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
  it("replays any legal rubber identically — resumeRubber(serialize()) round-trips", () => {
    const picksArb = fc.array(fc.nat(), { maxLength: 400 });
    fc.assert(
      fc.property(seedArb, picksArb, (seed, picks) => {
        const rubber = createRubber(seed);
        let previousDeal = rubber.status().deal;
        let previousDealer = rubber.status().dealer;

        // Drive: choose among the legal actions (calls or cards, some
        // with explanations as the AutoDriver will in v1 step ⑤),
        // undoing and redoing along the way.
        for (const pick of picks) {
          const legals = rubber.legalActions();
          if (legals.length === 0) {
            break; // the rubber is over
          }
          if (pick % 11 === 0) {
            try {
              rubber.undo();
            } catch {
              // at a sealed deal boundary: nothing to undo
            }
            continue;
          }
          if (pick % 13 === 0) {
            try {
              rubber.redo();
            } catch {
              // nothing to redo
            }
            continue;
          }
          const action = legals[pick % legals.length];
          if (action === undefined) {
            break;
          }
          rubber.step(
            pick % 3 === 0
              ? { ...action, explanation: `marker ${pick}` }
              : action,
          );

          const after = rubber.status();
          if (after.deal !== previousDeal) {
            // A completed deal (pass-out or scored) advanced the rotation.
            if (after.deal !== previousDeal + 1) return false;
            if (after.dealer !== nextSeat(previousDealer)) return false;
            previousDeal = after.deal;
            previousDealer = after.dealer;
          }
        }

        // The replay doubles as log legality: an entry that was not
        // legal at its point throws during the fold, and the resumed
        // rubber must match the original in every observable respect.
        return snapshot(resumeRubber(rubber.serialize())) === snapshot(rubber);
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

describe("card play (v1 step ④)", () => {
  it("records the opening lead, reveals dummy to every seat, and shrinks the hand", () => {
    const rubber = createRubber("lead");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    const contract = rubber.status().contract;
    if (contract === null) {
      throw new Error("test bug: no contract");
    }
    const leader = rubber.status().actor;
    if (leader === null) {
      throw new Error("test bug: no actor");
    }
    const dummySeat = partnerOf(contract.declarer);

    const card = firstCard(rubber);
    rubber.step({ type: "play", card });

    const entry = rubber.log()[rubber.log().length - 1];
    expect(entry?.kind).toBe("play");
    if (entry?.kind === "play") {
      expect(entry.seat).toBe(leader);
      expect(entry.card).toEqual(card);
    }
    for (const seat of SEATS) {
      const view = rubber.view(seat);
      // Dummy is face up for everyone — including the dummy itself.
      expect(view.dummy).toEqual({
        seat: dummySeat,
        hand: rubber.view(dummySeat).hand,
      });
      expect(view.play).toEqual([
        { leader, plays: [{ seat: leader, card }], winner: null },
      ]);
    }
    expect(rubber.view(leader).hand.map(cardKey)).not.toContain(cardKey(card));
    expect(rubber.status().actor).toBe(nextSeat(leader));
  });

  it("enforces follow suit from the second seat on", () => {
    const rubber = createRubber("follow");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    const leader = rubber.status().actor;
    if (leader === null) {
      throw new Error("test bug: no actor");
    }
    const second = nextSeat(leader);
    const leadHand = rubber.view(leader).hand;
    const secondHand = rubber.view(second).hand;

    // A suit both seats hold (pinned by the seed).
    const shared = leadHand.find((card) =>
      secondHand.some((held) => held.suit === card.suit),
    );
    expect(shared).toBeDefined();
    if (shared === undefined) {
      return;
    }
    rubber.step({ type: "play", card: shared });

    // The second seat must follow: every legal card is of the led suit…
    const legals = rubber.legalActions();
    expect(legals.length).toBeGreaterThan(0);
    expect(
      legals.every(
        (action) => action.type === "play" && action.card.suit === shared.suit,
      ),
    ).toBe(true);
    // …an off-suit card from their own hand is rejected…
    const offSuit = secondHand.find((card) => card.suit !== shared.suit);
    expect(offSuit).toBeDefined();
    if (offSuit !== undefined) {
      expect(() => rubber.step({ type: "play", card: offSuit })).toThrow(
        IllegalActionError,
      );
    }
    // …and so is any card from another seat's hand.
    const foreign = rubber.view(nextSeat(second)).hand[0];
    expect(foreign).toBeDefined();
    if (foreign !== undefined) {
      expect(() => rubber.step({ type: "play", card: foreign })).toThrow(
        IllegalActionError,
      );
    }
  });

  it("completes a trick and rotates the lead to its winner", () => {
    const rubber = createRubber("trick");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    const leader = rubber.status().actor;
    if (leader === null) {
      throw new Error("test bug: no actor");
    }

    const played: { seat: Seat; card: Card }[] = [];
    for (let i = 0; i < 4; i += 1) {
      const actor = rubber.status().actor;
      if (actor === null) {
        throw new Error("test bug: no actor");
      }
      const card = highestCard(rubber.legalActions());
      played.push({ seat: actor, card });
      rubber.step({ type: "play", card });
    }

    const winner = winnerOf("NT", played);
    expect(rubber.status().actor).toBe(winner);
    const play = rubber.view("E").play;
    // The completed trick, then the fresh open trick led by the winner.
    expect(play).toHaveLength(2);
    expect(play[0]).toEqual({ leader, plays: played, winner });
    expect(play[1]).toEqual({ leader: winner, plays: [], winner: null });
    // A completed trick keeps the contract's dummy face up.
    expect(rubber.view("E").dummy).not.toBeNull();
  });
});

describe("deal completion", () => {
  it("scores the deal at trick 13, deals afresh, and seals the scored hand", () => {
    const rubber = createRubber("deal-end");
    const dealer1 = rubber.status().dealer;
    const contract = openAndPass(rubber, 3, "NT");
    const declarerSide = sideOf(contract.declarer);
    const defenders: Side = declarerSide === "NS" ? "EW" : "NS";
    playOutHighest(rubber);
    const winners = trickWinnersFromLog(rubber, "NT");
    const tricksTaken = winners.filter(
      (seat) => sideOf(seat) === declarerSide,
    ).length;

    const status = rubber.status();
    expect(status.phase).toBe("auction");
    expect(status.deal).toBe(2);
    expect(status.dealer).toBe(nextSeat(dealer1));
    expect(status.contract).toBeNull();
    expect(rubber.view(status.dealer).hand).toHaveLength(13);
    expect(rubber.log()).toHaveLength(4 + 52);

    // The sheet holds exactly the deal's outcome (ADR-0001 tables).
    const sheet = rubber.scoresheet();
    if (tricksTaken >= requiredTricks(contract)) {
      const over = overtrickPoints(
        contract,
        tricksTaken - requiredTricks(contract),
        false,
      );
      expect(sheet.games[0]?.belowLine).toEqual([
        {
          deal: 1,
          side: declarerSide,
          points: contractPoints(contract),
          contract,
        },
      ]);
      expect(sheet.games[0]?.wonBy).toBe(declarerSide); // 3NT = a game
      expect(sheet.games[1]).toEqual({ belowLine: [], wonBy: null });
      expect(sheet.aboveLine).toEqual(
        over > 0
          ? [
              {
                deal: 1,
                side: declarerSide,
                points: over,
                reason: "overtricks",
              },
            ]
          : [],
      );
    } else {
      expect(sheet.aboveLine).toEqual([
        {
          deal: 1,
          side: defenders,
          points: undertrickPenalty(
            contract,
            requiredTricks(contract) - tricksTaken,
            false,
          ),
          reason: "undertricks",
        },
      ]);
      expect(sheet.games[0]?.belowLine).toEqual([]);
    }
    // The scored hand is immutable: no undo reaches back into it.
    expect(() => rubber.undo()).toThrow(IllegalActionError);
  });

  it("seals a passed-out deal against undo", () => {
    const rubber = createRubber("sealed-passout");
    submitInTurn(rubber, [p, p, p, p]);
    expect(() => rubber.undo()).toThrow(IllegalActionError);
  });
});

describe("undo and redo", () => {
  it("refuses undo at a deal start and redo without undo", () => {
    const rubber = createRubber("undo-empty");
    expect(() => rubber.undo()).toThrow(IllegalActionError);
    expect(() => rubber.redo()).toThrow(IllegalActionError);
  });

  it("round-trips a call exactly: step, undo, redo", () => {
    const rubber = createRubber("undo-call");
    const before = snapshot(rubber);
    rubber.step({
      type: "call",
      call: { type: "bid", level: 1, strain: "♣" },
    });
    const after = snapshot(rubber);
    expect(after).not.toBe(before);
    rubber.undo();
    expect(snapshot(rubber)).toBe(before);
    rubber.redo();
    expect(snapshot(rubber)).toBe(after);
  });

  it("walks a play back into the auction and replays it forward", () => {
    const rubber = createRubber("undo-play");
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    const afterAuction = snapshot(rubber);
    rubber.step({ type: "play", card: firstCard(rubber) });
    const afterLead = snapshot(rubber);

    // The opening lead retracts to the auction's end…
    rubber.undo();
    expect(snapshot(rubber)).toBe(afterAuction);
    // …and the calls retract too, back to the deal's opening call.
    rubber.undo();
    rubber.undo();
    rubber.undo();
    expect(snapshot(rubber)).not.toBe(afterAuction);
    rubber.undo();
    expect(rubber.status().phase).toBe("auction");
    expect(rubber.status().actor).toBe(rubber.status().dealer);
    expect(() => rubber.undo()).toThrow(IllegalActionError);

    // Redo replays the whole retraction in order, back to the lead.
    for (let i = 0; i < 5; i += 1) {
      rubber.redo();
    }
    expect(snapshot(rubber)).toBe(afterLead);
  });

  it("clears the redo stack when a new action takes its place", () => {
    const rubber = createRubber("redo-clear");
    rubber.step({
      type: "call",
      call: { type: "bid", level: 1, strain: "♦" },
    });
    rubber.undo();
    rubber.step({
      type: "call",
      call: { type: "bid", level: 1, strain: "♥" },
    });
    expect(() => rubber.redo()).toThrow(IllegalActionError);
    expect(rubber.log()).toHaveLength(1);
  });
});

describe("serialize and resumeRubber", () => {
  it("round-trips mid-auction, mid-play, and after an undo", () => {
    const rubber = createRubber("resume");
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
    submitInTurn(rubber, [{ type: "bid", level: 1, strain: "NT" }, p, p]);
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
    submitInTurn(rubber, [p]);
    rubber.step({ type: "play", card: firstCard(rubber) });
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
    rubber.undo();
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
  });

  it("round-trips across a pass-out boundary", () => {
    const rubber = createRubber("resume-passout");
    submitInTurn(rubber, [p, p, p, p]);
    rubber.step({
      type: "call",
      call: { type: "bid", level: 1, strain: "♣" },
    });
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
  });

  it("resumes into a rubber that continues identically", () => {
    const a = createRubber("resume-continue");
    submitInTurn(a, [{ type: "bid", level: 1, strain: "NT" }, p, p, p]);
    a.step({ type: "play", card: firstCard(a) });
    const b = resumeRubber(a.serialize());
    playOutHighest(a);
    playOutHighest(b);
    expect(snapshot(a)).toBe(snapshot(b));
  });

  it("rejects a save whose scoresheet disagrees with its log", () => {
    const rubber = createRubber("tamper");
    const save = rubber.serialize();
    const forged: AboveLineEntry = {
      deal: 1,
      side: "NS",
      points: 999,
      reason: "insult",
    };
    const tampered = {
      ...save,
      scoresheet: { ...save.scoresheet, aboveLine: [forged] },
    };
    expect(() => resumeRubber(tampered)).toThrow(/inconsistent/);
  });

  it("rejects a save whose log plays an illegal action", () => {
    const rubber = createRubber("bogus-log");
    const save = rubber.serialize();
    const extra: Action[] = [
      { kind: "call", seat: "E", call: { type: "bid", level: 1, strain: "♣" } },
      { kind: "call", seat: "S", call: { type: "bid", level: 1, strain: "♣" } },
    ];
    expect(() =>
      resumeRubber({ ...save, log: [...save.log, ...extra] }),
    ).toThrow(IllegalActionError);
  });
});

describe("rubber completion (lifecycle)", () => {
  it("plays a rubber to its winner: final sheet, sealed log, no further actions", () => {
    const rubber = createRubber("rubber-run");
    let deals = 0;
    while (rubber.status().phase !== "complete") {
      deals += 1;
      expect(deals).toBeLessThan(40); // determinism guard, not a flake
      // The stronger side declares 3NT; everyone plays highest-card.
      const dealer = rubber.status().dealer;
      const nsHcp = hcp(rubber.view("N").hand) + hcp(rubber.view("S").hand);
      const ewHcp = hcp(rubber.view("E").hand) + hcp(rubber.view("W").hand);
      const side: Side = nsHcp >= ewHcp ? "NS" : "EW";
      let seat: Seat = dealer;
      while (sideOf(seat) !== side) {
        rubber.step({ type: "call", call: p });
        seat = nextSeat(seat);
      }
      openAndPass(rubber, 3, "NT");
      playOutHighest(rubber);
    }

    const sheet = rubber.scoresheet();
    const winner = sheet.rubberWinner;
    expect(winner === "NS" || winner === "EW").toBe(true);
    const loser: Side = winner === "NS" ? "EW" : "NS";
    expect(sheet.games.filter((game) => game.wonBy === winner)).toHaveLength(2);
    expect(sheet.aboveLine.at(-1)).toEqual({
      deal: expect.any(Number),
      side: winner,
      points: gamesWonIn(sheet, loser) === 0 ? 700 : 500,
      reason: "rubberBonus",
    });

    const status = rubber.status();
    expect(status.phase).toBe("complete");
    expect(status.actor).toBeNull();
    expect(rubber.legalActions()).toEqual([]);
    expect(() => rubber.step({ type: "call", call: p })).toThrow(
      IllegalActionError,
    );
    // The hands are thrown in on a finished rubber.
    for (const seat of SEATS) {
      expect(rubber.view(seat).hand).toEqual([]);
    }
    // The final rubber replays from its save, sealed against undo.
    expect(snapshot(resumeRubber(rubber.serialize()))).toBe(snapshot(rubber));
    expect(() => rubber.undo()).toThrow(IllegalActionError);
  });

  it("starts a new rubber fresh: redrawn dealer, clean sheet", () => {
    const a = createRubber("lifecycle-a");
    const b = createRubber("lifecycle-b");
    for (const rubber of [a, b]) {
      expect(rubber.status().phase).toBe("auction");
      expect(rubber.status().deal).toBe(1);
      expect(rubber.status().contract).toBeNull();
      expect(rubber.scoresheet()).toEqual(createScoresheet());
      expect(() => rubber.undo()).toThrow(IllegalActionError);
    }
  });
});
