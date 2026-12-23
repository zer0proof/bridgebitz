import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Contract, Doubling } from "./auction";
import {
  type Card,
  cardKey,
  DECK_SIZE,
  makeDeck,
  nextSeat,
  partnerOf,
  RANKS,
  SEATS,
  type Seat,
  STRAINS,
  type Strain,
  sortHand,
} from "./cards";
import {
  applyPlay,
  createPlay,
  legalCards,
  type PlayedCard,
  type PlayRecord,
  type PlayState,
  TRICKS_PER_DEAL,
  tricksWonBy,
} from "./play";

/** A full deck in random order; hands are dealt clockwise from it. */
const dealArb = fc.uniqueArray(fc.constantFrom(...makeDeck()), {
  minLength: DECK_SIZE,
  maxLength: DECK_SIZE,
});

const contractArb = fc
  .record({
    level: fc.integer({ min: 1, max: 7 }),
    strain: fc.constantFrom(...STRAINS),
    doubling: fc.constantFrom("none", "X", "XX") as fc.Arbitrary<Doubling>,
    declarer: fc.constantFrom(...SEATS),
  })
  .map(
    (fields): Contract =>
      ({
        level: fields.level,
        strain: fields.strain,
        doubling: fields.doubling,
        declarer: fields.declarer,
      }) as Contract,
  );

/** One deterministic pick per card play (52 plays per deal). */
const picksArb = fc.array(fc.nat(), { minLength: 52, maxLength: 52 });

function dealHands(deck: readonly Card[]): Record<Seat, Card[]> {
  return {
    N: sortHand(deck.slice(0, 13)),
    E: sortHand(deck.slice(13, 26)),
    S: sortHand(deck.slice(26, 39)),
    W: sortHand(deck.slice(39, 52)),
  };
}

/** Independent re-derivation of a trick's winner, for cross-checking. */
function winnerOf(strain: Strain, plays: readonly PlayedCard[]): Seat {
  const first = plays[0];
  if (first === undefined) {
    throw new Error("winnerOf: no plays");
  }
  let best = first;
  for (const played of plays.slice(1)) {
    const sameSuit = played.card.suit === best.card.suit;
    if (
      sameSuit &&
      RANKS.indexOf(played.card.rank) > RANKS.indexOf(best.card.rank)
    ) {
      best = played;
    } else if (!sameSuit && strain !== "NT" && played.card.suit === strain) {
      best = played;
    }
  }
  return best.seat;
}

/** Play the whole deal out, asserting follow-suit legality at every card. */
function playOut(state: PlayState, picks: readonly number[]): PlayState {
  let current = state;
  let index = 0;
  while (current.phase === "playing") {
    const actor = current.actor;
    if (actor === null) {
      throw new Error("playOut: playing phase without an actor");
    }
    const hand = current.hands[actor] ?? [];
    const legals = legalCards(current);
    const first = current.current[0];
    const expected =
      first === undefined
        ? hand
        : hand.some((card) => card.suit === first.card.suit)
          ? hand.filter((card) => card.suit === first.card.suit)
          : hand;
    expect(new Set(legals.map(cardKey))).toEqual(
      new Set(expected.map(cardKey)),
    );

    const card = legals[(picks[index] ?? 0) % legals.length];
    index += 1;
    if (card === undefined) {
      throw new Error("playOut: no legal card while the deal is live");
    }
    current = applyPlay(current, actor, card);
  }
  expect(index).toBe(52);
  return current;
}

describe("createPlay", () => {
  it("seats the opening leader left of declarer and dummy opposite", () => {
    fc.assert(
      fc.property(contractArb, dealArb, (contract, deck) => {
        const state = createPlay(contract, dealHands(deck));
        expect(state.leader).toBe(nextSeat(contract.declarer));
        expect(state.actor).toBe(nextSeat(contract.declarer));
        expect(state.dummy).toBe(partnerOf(contract.declarer));
        expect(state.phase).toBe("playing");
        expect(state.tricks).toEqual([]);
        expect(state.current).toEqual([]);
      }),
    );
  });
});

describe("the trick machine", () => {
  it("plays any dealt hand to exactly 13 tricks, legally, and splits them 13 ways", () => {
    fc.assert(
      fc.property(contractArb, dealArb, picksArb, (contract, deck, picks) => {
        const state = playOut(createPlay(contract, dealHands(deck)), picks);

        expect(state.phase).toBe("complete");
        expect(state.actor).toBeNull();
        expect(state.tricks).toHaveLength(TRICKS_PER_DEAL);
        expect(state.current).toEqual([]);

        // Every card exactly once; nothing left in anyone's hand.
        const played = state.tricks.flatMap((trick) => trick.plays);
        expect(played).toHaveLength(DECK_SIZE);
        expect(
          new Set(played.map((entry) => cardKey(entry.card))),
        ).toHaveLength(DECK_SIZE);
        for (const seat of SEATS) {
          expect(state.hands[seat]).toEqual([]);
        }

        // Each trick: four plays in rotation from its leader, one
        // winner that beats every other card per trump/NT rules, and
        // the winner led the next trick.
        let previousWinner: Seat | null = null;
        for (const trick of state.tricks) {
          expect(trick.plays).toHaveLength(4);
          expect(trick.winner).toBe(winnerOf(contract.strain, trick.plays));
          const seats = trick.plays.map((entry) => entry.seat);
          expect(new Set(seats)).toHaveLength(4);
          expect(trick.plays[0]?.seat).toBe(trick.leader);
          if (previousWinner !== null) {
            expect(trick.leader).toBe(previousWinner);
          }
          let expected: Seat = trick.leader;
          for (const entry of trick.plays) {
            expect(entry.seat).toBe(expected);
            expected = nextSeat(expected);
          }
          previousWinner = trick.winner;
        }

        // The two sides split the 13 tricks between them.
        expect(
          tricksWonBy(state.tricks, "NS") + tricksWonBy(state.tricks, "EW"),
        ).toBe(TRICKS_PER_DEAL);
        return true;
      }),
    );
  });

  it("is a pure function of (contract, hands, choices)", () => {
    fc.assert(
      fc.property(contractArb, dealArb, picksArb, (contract, deck, picks) => {
        const a = playOut(createPlay(contract, dealHands(deck)), picks);
        const b = playOut(createPlay(contract, dealHands(deck)), picks);
        return JSON.stringify(a) === JSON.stringify(b);
      }),
    );
  });

  it("shields only the held cards: follow suit when able, anything when void", () => {
    const contract: Contract = {
      level: 1,
      strain: "NT",
      doubling: "none",
      declarer: "S",
    };
    const hands: Record<Seat, Card[]> = {
      W: [{ rank: "A", suit: "♠" }],
      N: [
        { rank: "K", suit: "♠" },
        { rank: "3", suit: "♥" },
      ],
      E: [{ rank: "7", suit: "♦" }],
      S: [{ rank: "2", suit: "♣" }],
    };
    let state = createPlay(contract, hands);
    expect(state.actor).toBe("W");

    // W's whole hand is legal on lead.
    expect(legalCards(state).map(cardKey)).toEqual(["A♠"]);
    state = applyPlay(state, "W", { rank: "A", suit: "♠" });

    // N holds the led suit, so only the K♠ is legal — the heart stays barred.
    expect(legalCards(state).map(cardKey)).toEqual(["K♠"]);
    state = applyPlay(state, "N", { rank: "K", suit: "♠" });

    // E is void and may discard anything.
    expect(legalCards(state).map(cardKey)).toEqual(["7♦"]);
    state = applyPlay(state, "E", { rank: "7", suit: "♦" });

    // S is also void: the whole hand is legal.
    expect(legalCards(state).map(cardKey)).toEqual(["2♣"]);
    state = applyPlay(state, "S", { rank: "2", suit: "♣" });

    // NT: the A♠ led takes the trick, and W leads the next one.
    const trick = state.tricks[0] as PlayRecord;
    expect(trick.winner).toBe("W");
    expect(state.leader).toBe("W");
    expect(state.actor).toBe("W");
  });

  it("lets a trump override the led suit, and the higher trump win", () => {
    const contract: Contract = {
      level: 2,
      strain: "♥",
      doubling: "none",
      declarer: "S",
    };
    // W leads ♦; N ruffs with a low heart; E overruffs with the ace.
    const hands: Record<Seat, Card[]> = {
      W: [{ rank: "A", suit: "♦" }],
      N: [{ rank: "3", suit: "♥" }],
      E: [{ rank: "A", suit: "♥" }],
      S: [{ rank: "2", suit: "♦" }],
    };
    let state = createPlay(contract, hands);
    state = applyPlay(state, "W", { rank: "A", suit: "♦" });
    state = applyPlay(state, "N", { rank: "3", suit: "♥" });
    state = applyPlay(state, "E", { rank: "A", suit: "♥" });
    state = applyPlay(state, "S", { rank: "2", suit: "♦" });
    const trick = state.tricks[0] as PlayRecord;
    expect(trick.winner).toBe("E");
    expect(state.actor).toBe("E");
  });

  it("rejects plays out of turn and cards the seat does not hold", () => {
    const contract: Contract = {
      level: 1,
      strain: "NT",
      doubling: "none",
      declarer: "S",
    };
    const hands: Record<Seat, Card[]> = {
      W: [{ rank: "A", suit: "♠" }],
      N: [{ rank: "K", suit: "♠" }],
      E: [{ rank: "Q", suit: "♠" }],
      S: [{ rank: "2", suit: "♠" }],
    };
    const state = createPlay(contract, hands);
    expect(() => applyPlay(state, "N", { rank: "K", suit: "♠" })).toThrow(
      /it is W's turn/,
    );
    expect(() => applyPlay(state, "W", { rank: "K", suit: "♠" })).toThrow(
      /W does not hold K♠/,
    );
  });
});
