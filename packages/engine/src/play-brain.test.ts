import { describe, expect, it } from "vitest";
import {
  type AuctionState,
  applyCall,
  bid,
  type Call,
  type CallAction,
  createAuction,
} from "./auction";
import type { Seat } from "./cards";
import type { PlayedCard, PlayRecord } from "./play";
import { decidePlay } from "./play-brain";
import type { SeatView } from "./rubber";
import { cards } from "./test-hands";

// ---------------------------------------------------------------------------
// Synthetic play views: a scripted auction, some tricks, one open trick.
// ---------------------------------------------------------------------------

type Script = readonly (readonly [Seat, Call])[];
type TrickSpec = {
  readonly leader: Seat;
  readonly plays: readonly (readonly [Seat, string])[];
  readonly winner: Seat;
};

interface PlayViewOptions {
  readonly seat: Seat;
  readonly hand: string;
  readonly dealer: Seat;
  readonly script: Script;
  readonly completed?: readonly TrickSpec[];
  readonly open: Pick<TrickSpec, "leader" | "plays">;
  readonly dummySeat?: Seat;
  readonly dummyHand?: string;
}

function auctionOf(dealer: Seat, script: Script): AuctionState {
  let state = createAuction(dealer);
  for (const [seat, call] of script) {
    if (state.actor !== seat) {
      throw new Error(
        `script error: ${seat} cannot call (it is ${state.actor}'s turn)`,
      );
    }
    state = applyCall(state, call);
  }
  return state;
}

function playedCard(seat: Seat, card: string): PlayedCard {
  const parsed = cards(card);
  const first = parsed[0];
  if (parsed.length !== 1 || first === undefined) {
    throw new Error(`trick spec holds ${parsed.length} cards: ${card}`);
  }
  return { seat, card: first };
}

export function playView(options: PlayViewOptions): SeatView {
  const state = auctionOf(options.dealer, options.script);
  const hand = cards(options.hand);
  if (hand.length > 13) {
    throw new Error(`test hand "${options.hand}" holds ${hand.length} cards`);
  }
  const completed: PlayRecord[] = (options.completed ?? []).map((trick) => ({
    leader: trick.leader,
    plays: trick.plays.map(([seat, card]) => playedCard(seat, card)),
    winner: trick.winner,
  }));
  const open: PlayRecord = {
    leader: options.open.leader,
    plays: options.open.plays.map(([seat, card]) => playedCard(seat, card)),
    winner: null,
  };
  const dummy =
    options.dummySeat !== undefined && options.dummyHand !== undefined
      ? { seat: options.dummySeat, hand: cards(options.dummyHand) }
      : null;
  return {
    schemaVersion: 1,
    seat: options.seat,
    hand,
    auction: [
      {
        dealer: state.dealer,
        vulnerability: { NS: false, EW: false },
        calls: state.calls as readonly CallAction[],
      },
    ],
    play: [...completed, open],
    dummy,
    score: {
      gamesWon: { NS: 0, EW: 0 },
      vulnerable: { NS: false, EW: false },
    },
    legal: [],
  };
}

const B = bid;
const p = { type: "pass" } as const;

// 3NT by E: dealer N, E declares over three passes — S defends.
const THREE_NT_EAST: Script = [
  ["N", p],
  ["E", B(3, "NT")],
  ["S", p],
  ["W", p],
];

// 4♠ by E: S defends against a suit contract.
const FOUR_SPADES_EAST: Script = [
  ["N", p],
  ["E", B(4, "♠")],
  ["S", p],
  ["W", p],
];

// 3NT by S: the human-style seat declares, dummy N.
const THREE_NT_SOUTH: Script = [
  ["S", B(3, "NT")],
  ["W", p],
  ["N", p],
  ["E", p],
];

// 4♠ by S: South declares a suit contract, dummy N.
const FOUR_SPADES_SOUTH: Script = [
  ["S", B(4, "♠")],
  ["W", p],
  ["N", p],
  ["E", p],
];

// 3NT by W: dummy is E, and South sits second after dummy leads.
const THREE_NT_WEST: Script = [
  ["N", p],
  ["E", p],
  ["S", p],
  ["W", B(3, "NT")],
];

// ---------------------------------------------------------------------------
// Opening leads (spec §5.10)
// ---------------------------------------------------------------------------

describe("opening leads against NT", () => {
  it("leads the top of three touching honors", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠KQJ74 ♥93 ♦K42 ♣862",
        dealer: "N",
        script: THREE_NT_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    expect(decision.card.rank).toBe("K");
    expect(decision.card.suit).toBe("♠");
    expect(decision.explanation).toContain("touching honors");
  });

  it("leads the top of a broken sequence: K-J-10 leads the J", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠KJT74 ♥93 ♦K42 ♣862",
        dealer: "N",
        script: THREE_NT_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("J♠");
    expect(decision.explanation).toContain("interior sequence");
  });

  it("leads fourth-best from 4+ with an honor", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠Q8542 ♥K9 ♦J74 ♣862",
        dealer: "N",
        script: THREE_NT_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("4♠");
    expect(decision.explanation).toContain("fourth-best");
  });
});

describe("opening leads against a suit contract", () => {
  it("leads the ace from A-K (top of touching honors)", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥AKJ83 ♦9743 ♣K5",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♥");
    expect(decision.explanation).toContain("touching honors");
  });

  it("leads a singleton (never a trump)", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥A83 ♦7 ♣J9752",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("7♦");
    expect(decision.explanation).toContain("singleton");
  });

  it("never underleads an unsupported ace", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥A832 ♦973 ♣K86",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        open: { leader: "S", plays: [] },
      }),
    );
    // The 4-card heart suit is the longest, but its ace is unsupported:
    // the lead comes from the next-longest suit instead.
    expect(decision.card.suit).not.toBe("♥");
    expect(decision.explanation).toContain("low from the longest suit");
  });
});

// ---------------------------------------------------------------------------
// In-trick defense (spec §5.10)
// ---------------------------------------------------------------------------

describe("in-trick defense", () => {
  it("plays second hand low", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠J72 ♥K953 ♦64 ♣Q42",
        dealer: "N",
        script: THREE_NT_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♦4"],
              ["W", "♦8"],
              ["N", "♦2"],
              ["E", "♦A"],
            ],
            winner: "E",
          },
        ],
        open: { leader: "E", plays: [["E", "♠Q"]] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("2♠");
    expect(decision.explanation).toContain("second hand low");
  });

  it("covers an honor led by the dummy with the higher honor, not the first of touching honors", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠KQ2 ♥J853 ♦974 ♣A42",
        dealer: "N",
        script: THREE_NT_WEST,
        completed: [
          {
            leader: "N",
            plays: [
              ["N", "♦2"],
              ["E", "♦A"],
              ["S", "♦4"],
              ["W", "♦7"],
            ],
            winner: "E",
          },
        ],
        open: { leader: "E", plays: [["E", "♠J"]] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("Q♠");
    expect(decision.explanation).toContain("cover the led honor");
  });

  it("plays third hand high when partner's lead is beaten", () => {
    // Declarer E: the defenders are N and S. Partner N leads, the
    // declarer plays over, and third hand goes high.
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠QJ2 ♥K953 ♦64 ♣Q42",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♣4"],
              ["W", "♣8"],
              ["N", "♣A"],
              ["E", "♣2"],
            ],
            winner: "N",
          },
        ],
        open: {
          leader: "N",
          plays: [
            ["N", "♠7"],
            ["E", "♠9"],
          ],
        },
      }),
    );
    // Third hand high means the highest *necessary* card: with Q-J
    // touching, the J alone covers the declarer's 9.
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("J♠");
    expect(decision.explanation).toContain("third hand high");
  });

  it("keeps fourth hand cheap when partner still has the trick", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠QJ2 ♥K953 ♦64 ♣Q42",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♣4"],
              ["W", "♣A"],
              ["N", "♣8"],
              ["E", "♣2"],
            ],
            winner: "W",
          },
        ],
        open: {
          leader: "W",
          plays: [
            ["W", "♠5"],
            ["N", "♠K"],
            ["E", "♠6"],
          ],
        },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("2♠");
    expect(decision.explanation).toContain("partner has the trick");
  });

  it("wins as cheaply as possible in fourth hand", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠KJ2 ♥K953 ♦64 ♣Q42",
        dealer: "N",
        script: FOUR_SPADES_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♣4"],
              ["W", "♣A"],
              ["N", "♣8"],
              ["E", "♣2"],
            ],
            winner: "W",
          },
        ],
        open: {
          leader: "W",
          plays: [
            ["W", "♠5"],
            ["N", "♠7"],
            ["E", "♠Q"],
          ],
        },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("K♠");
    expect(decision.explanation).toContain("as cheaply as possible");
  });

  it("takes the trick that sets the contract immediately", () => {
    // Eight tricks gone, the declaring side has four of them: winning
    // this trick caps declarer at eight — one short of 3NT.
    const completed: TrickSpec[] = [];
    const pool = [
      "♣2",
      "♣3",
      "♣4",
      "♣5",
      "♣6",
      "♣7",
      "♣8",
      "♣9",
      "♣T",
      "♣J",
      "♦2",
      "♦3",
      "♦4",
      "♦5",
      "♦6",
      "♦7",
      "♦8",
      "♦9",
      "♦T",
      "♦J",
      "♥2",
      "♥3",
      "♥4",
      "♥5",
      "♥6",
      "♥7",
      "♥8",
      "♥9",
      "♥T",
      "♥J",
      "♦Q",
      "♦K",
    ];
    for (let i = 0; i < 8; i++) {
      const cards = pool.slice(i * 4, i * 4 + 4);
      completed.push({
        leader: "E",
        plays: [
          ["E", cards[0] ?? "♣2"],
          ["S", cards[1] ?? "♣3"],
          ["W", cards[2] ?? "♣4"],
          ["N", cards[3] ?? "♣5"],
        ],
        winner: i % 2 === 0 ? "E" : "S",
      });
    }
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠A3 ♥K7 ♣A", // 5 cards left at trick 9
        dealer: "N",
        script: THREE_NT_EAST,
        completed,
        open: { leader: "E", plays: [["E", "♠Q"]] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♠");
    expect(decision.explanation).toContain("sets the contract");
  });
});

// ---------------------------------------------------------------------------
// The declarer side (spec §5.10 priority order)
// ---------------------------------------------------------------------------

describe("the declarer priorities", () => {
  it("draws trumps, cashing the top trump first", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠AKQ2 ♥743 ♦J5 ♣K92",
        dealer: "S",
        script: FOUR_SPADES_SOUTH,
        dummySeat: "N",
        dummyHand: "♠J5 ♥Q86 ♦KQ2 ♣AJ83",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣4"],
              ["N", "♣8"],
              ["E", "♣2"],
              ["S", "♣K"],
            ],
            winner: "S",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♠");
    expect(decision.explanation).toContain("draw trumps");
  });

  it("cashes a sure winner at NT", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠A72 ♥K43 ♦Q92 ♣J85",
        dealer: "S",
        script: THREE_NT_SOUTH,
        dummySeat: "N",
        dummyHand: "♠53 ♥72 ♦T854 ♣K972",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣4"],
              ["N", "♣K"],
              ["E", "♣2"],
              ["S", "♣J"],
            ],
            winner: "N",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♠");
    expect(decision.explanation).toContain("sure winner");
  });

  it("leads low toward the partner-hand tenace for the direct finesse", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥K72 ♦Q83 ♣J965",
        dealer: "S",
        script: THREE_NT_SOUTH,
        dummySeat: "N",
        dummyHand: "♠AQ5 ♥J84 ♦K73 ♣T82",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣T"],
              ["N", "♣2"],
              ["E", "♣7"],
              ["S", "♣J"],
            ],
            winner: "S",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    // The low lead toward the tenace is the 2, the hand's lowest spade.
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("2♠");
    expect(decision.explanation).toContain("finesse");
  });

  it("runs the lower honor from the dummy when the defender plays low", () => {
    // The driver routes the dummy's turn through the declarer's view.
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥K72 ♦Q83 ♣J965",
        dealer: "S",
        script: THREE_NT_SOUTH,
        dummySeat: "N",
        dummyHand: "♠AQ5 ♥J84 ♦K73 ♣T82",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣T"],
              ["N", "♣2"],
              ["E", "♣7"],
              ["S", "♣J"],
            ],
            winner: "S",
          },
        ],
        open: {
          leader: "S",
          plays: [
            ["S", "♠2"],
            ["W", "♠6"],
          ],
        },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("Q♠");
  });

  it("covers with the ace when the intervening defender plays high", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥K72 ♦Q83 ♣J965",
        dealer: "S",
        script: THREE_NT_SOUTH,
        dummySeat: "N",
        dummyHand: "♠AQ5 ♥J84 ♦K73 ♣T82",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣T"],
              ["N", "♣2"],
              ["E", "♣7"],
              ["S", "♣J"],
            ],
            winner: "S",
          },
        ],
        open: {
          leader: "S",
          plays: [
            ["S", "♠2"],
            ["W", "♠K"],
          ],
        },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♠");
  });

  it("establishes the long suit when nothing better is available", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠42 ♥K72 ♦Q83 ♣J965",
        dealer: "S",
        script: THREE_NT_SOUTH,
        dummySeat: "N",
        dummyHand: "♠953 ♥J84 ♦T74 ♣AK72",
        completed: [
          {
            leader: "W",
            plays: [
              ["W", "♣T"],
              ["N", "♣K"],
              ["E", "♣7"],
              ["S", "♣J"],
            ],
            winner: "N",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    expect(decision.card.suit).toBe("♣");
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("5♣");
    expect(decision.explanation).toContain("establish the long");
  });
});

// ---------------------------------------------------------------------------
// Mid-hand defense and discards (spec §5.10)
// ---------------------------------------------------------------------------

describe("mid-hand defense", () => {
  it("cashes a sure winner on lead mid-hand", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠A72 ♥43 ♦852 ♣J94",
        dealer: "N",
        script: THREE_NT_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♥4"],
              ["W", "♥8"],
              ["E", "♥A"],
              ["N", "♥2"],
            ],
            winner: "E",
          },
          {
            leader: "E",
            plays: [
              ["E", "♦3"],
              ["N", "♦2"],
              ["S", "♦8"],
              ["W", "♦5"],
            ],
            winner: "S",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("A♠");
    expect(decision.explanation).toContain("sure winner");
  });

  it("returns partner's led suit", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠T72 ♥K43 ♦864 ♣Q95",
        dealer: "N",
        script: THREE_NT_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♥4"],
              ["W", "♥8"],
              ["N", "♥Q"],
              ["E", "♥2"],
            ],
            winner: "N",
          },
          {
            leader: "N",
            plays: [
              ["N", "♦3"],
              ["E", "♦2"],
              ["S", "♦T"],
              ["W", "♦9"],
            ],
            winner: "S",
          },
        ],
        open: { leader: "S", plays: [] },
      }),
    );
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("4♦");
    expect(decision.explanation).toContain("partner's");
  });

  it("discards from the weakest suit when void", () => {
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠AT72 ♦T9842 ♣K943",
        dealer: "N",
        script: THREE_NT_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♥4"],
              ["W", "♥8"],
              ["N", "♥2"],
              ["E", "♥A"],
            ],
            winner: "E",
          },
        ],
        open: { leader: "E", plays: [["E", "♥K"]] },
      }),
    );
    expect(decision.card.suit).toBe("♦");
    expect(`${decision.card.rank}${decision.card.suit}`).toBe("2♦");
    expect(decision.explanation).toContain("weakest suit");
  });

  it("marks the forced discard when every card is doing work", () => {
    // Every card is an ace, a guarded king or queen, or a card whose
    // superiors have all been seen (own hand counts as seen): the
    // do-no-harm rule cannot be satisfied, so the gap fires.
    const decision = decidePlay(
      playView({
        seat: "S",
        hand: "♠AKQ ♥AKQJ ♦AKQJT9",
        dealer: "N",
        script: THREE_NT_EAST,
        completed: [
          {
            leader: "S",
            plays: [
              ["S", "♦3"],
              ["W", "♦8"],
              ["N", "♦7"],
              ["E", "♦9"],
            ],
            winner: "E",
          },
        ],
        open: { leader: "E", plays: [["E", "♣5"]] },
      }),
    );
    expect(decision.gap).toBe("play");
    expect(decision.explanation).toContain("forced discard");
  });
});
