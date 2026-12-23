/**
 * The v1 bidding system as data (spec §2, §5; ticket #13).
 *
 * "Bidding tables are data, not code": every convention, range, and
 * explanation string the SAYC-basic brain cites lives in this one
 * declarative structure, so a later user-configuration layer is a config
 * change, not a rewrite. The brain (`bidding-brain.ts`) reads ranges and
 * strings from here and never hard-codes a number or an explanation.
 *
 * All ranges are exactly the locked spec §5 tables (themselves verified
 * against the ACBL SAYC System Booklet in #4). Where the spec pins a
 * rule's *order* only through prose ("first match wins" cascades), the
 * order lives here as array order — the brain walks it top to bottom.
 */

import type { Suit } from "./cards";

/** A point-count range; `max: null` means unbounded ("22+"). */
export interface HcpRange {
  readonly min: number;
  readonly max: number | null;
}

/** One row of a decision table: a range plus its explanation. */
export interface RuleSpec {
  readonly hcp: HcpRange;
  readonly explanation: string;
}

/** Format a range the way the UI speaks it: "15–17", "8+", "0–5". */
export function formatRange(range: HcpRange): string {
  return range.max === null
    ? `${range.min}+`
    : `${range.min}–${range.max}`;
}

/** The opening ladder, §5.1. Checked in array order. */
export interface OpeningTable {
  readonly pass: RuleSpec;
  readonly strongTwoClub: RuleSpec;
  readonly threeNotrump: RuleSpec;
  readonly twoNotrump: RuleSpec;
  readonly oneNotrump: RuleSpec;
  readonly weakTwo: RuleSpec;
  readonly preemptThree: RuleSpec;
  readonly preemptFour: RuleSpec;
  readonly oneOfASuit: RuleSpec;
}

/** Responses to a 1-of-a-suit opening, §5.2. Checked in array order. */
export interface ResponseTable {
  readonly pass: RuleSpec;
  readonly oneLevelNewSuit: RuleSpec;
  readonly oneNotrump: RuleSpec;
  readonly twoLevelNewSuit: RuleSpec;
  readonly singleRaiseMajor: RuleSpec;
  readonly singleRaiseMinor: RuleSpec;
  readonly jumpRaiseMajor: RuleSpec;
  readonly gameJumpMajor: RuleSpec;
  readonly jacobyTwoNotrump: RuleSpec;
  readonly jacobyTwoNotrumpNatural: RuleSpec;
  readonly twoNotrumpOverMinor: RuleSpec;
  readonly threeNotrumpOverMinor: RuleSpec;
  readonly jumpShift: RuleSpec;
}

/** Opener rebids, §5.3. */
export interface RebidTable {
  readonly minimum: HcpRange;
  readonly medium: HcpRange;
  readonly maximum: HcpRange;
  readonly newSuitOneLevel: RuleSpec;
  readonly newSuitTwoLevel: RuleSpec;
  readonly rebidOwnSuit: RuleSpec;
  readonly raiseResponderSuit: RuleSpec;
  readonly oneNotrumpRebid: RuleSpec;
  readonly twoNotrumpRebid: RuleSpec;
  readonly overSingleRaise: {
    readonly pass: RuleSpec;
    readonly invite: RuleSpec;
    readonly game: RuleSpec;
  };
  readonly overLimitRaise: {
    readonly pass: RuleSpec;
    readonly game: RuleSpec;
  };
  /** Beats are done: the auction closes with a pass (except Blackwood). */
  readonly beatFourPass: RuleSpec;
}

/** Jacoby 2NT, §5.4. */
export interface JacobyTable {
  readonly jacoby: RuleSpec;
  readonly openerRebids: {
    readonly shortSuit: RuleSpec;
    readonly goodSecondSuit: RuleSpec;
    readonly maximumThreeMajor: RuleSpec;
    readonly mediumThreeNotrump: RuleSpec;
    readonly minimumFourMajor: RuleSpec;
  };
  readonly responderConvertsThreeNotrump: RuleSpec;
  readonly responderPassSignoff: RuleSpec;
  readonly minimum: HcpRange;
  readonly medium: HcpRange;
}

/** Stayman and NT responses, §5.5. */
export interface NotrumpTable {
  readonly stayman: RuleSpec;
  readonly answerNoMajor: RuleSpec;
  readonly answerHearts: RuleSpec;
  readonly answerSpades: RuleSpec;
  readonly inviteTwoNotrump: RuleSpec;
  readonly gameThreeNotrump: RuleSpec;
  readonly naturalMajor: RuleSpec;
  readonly passRange: RuleSpec;
  readonly overTwoNotrump: {
    readonly stayman: RuleSpec;
    readonly game: RuleSpec;
  };
  readonly raiseWithFit: {
    readonly invitational: RuleSpec;
    readonly game: RuleSpec;
  };
}

/** Strong 2♣ auctions, §5.6. */
export interface StrongTwoClubTable {
  readonly waiting: RuleSpec;
  readonly rebidTwoNotrump: RuleSpec;
  readonly rebidLongSuit: RuleSpec;
  readonly responderRaise: RuleSpec;
}

/** Overcalls and advancer, §5.7. */
export interface OvercallTable {
  readonly oneLevel: RuleSpec;
  readonly twoLevel: RuleSpec;
  readonly oneNotrump: RuleSpec;
  readonly advancer: {
    readonly raiseThreeCard: RuleSpec;
    readonly raiseFourCard: RuleSpec;
    readonly oneNotrump: RuleSpec;
    readonly twoNotrump: RuleSpec;
    readonly ownSuit: RuleSpec;
  };
  readonly passExplanation: string;
  readonly neverDoubles: string;
  readonly passesADouble: string;
}

/** Plain Blackwood, §5.8. */
export interface BlackwoodTable {
  readonly initiation: RuleSpec;
  readonly combinedHcpMinimum: number;
  readonly responses: readonly {
    readonly shows: number;
    readonly orFour?: boolean;
    readonly explanation: string;
  }[];
  readonly signoff: RuleSpec;
  readonly smallSlam: RuleSpec;
  readonly unspecifiedPass: string;
}

/** Bounds and the out-of-book rule, §5.9. */
export interface BoundsTable {
  readonly fourBeats: string;
  readonly outOfBook: string;
  readonly outOfBookPlay: string;
}

/**
 * Partner-shown strength for the Blackwood estimator: the *book maximum*
 * of the range a call shows. "Estimated combined HCP" is deliberately
 * the sum of my HCP and partner's shown maximum (documented choice; the
 * spec pins the ≥ 33 bar, not the estimator).
 */
export interface ShownStrengthTable {
  readonly openingOneSuit: HcpRange;
  readonly openingOneNotrump: HcpRange;
  readonly openingTwoNotrump: HcpRange;
  readonly strongTwoClub: HcpRange;
  readonly overcall: HcpRange;
  readonly singleRaise: HcpRange;
  readonly limitRaise: HcpRange;
  readonly jacobyTwoNotrump: HcpRange;
  readonly defaultRange: HcpRange;
}

export interface BiddingTable {
  readonly system: string;
  readonly openings: OpeningTable;
  readonly responses: ResponseTable;
  readonly rebids: RebidTable;
  readonly jacob: JacobyTable;
  readonly notrump: NotrumpTable;
  readonly strongTwoClub: StrongTwoClubTable;
  readonly overcalls: OvercallTable;
  readonly blackwood: BlackwoodTable;
  readonly bounds: BoundsTable;
  readonly shownStrength: ShownStrengthTable;
}

/**
 * SAYC basic, pinned (spec §5). Every string is spoken by the UI, so
 * they read as a human explains them at the table.
 */
export const SAYC_BASIC: BiddingTable = {
  system: "SAYC basic",

  openings: {
    pass: {
      hcp: { min: 0, max: null },
      explanation: "no qualifying opening hand",
    },
    strongTwoClub: {
      hcp: { min: 22, max: null },
      explanation: "22+ HCP — artificial, forcing",
    },
    threeNotrump: {
      hcp: { min: 25, max: 27 },
      explanation: "25–27 HCP, balanced",
    },
    twoNotrump: {
      hcp: { min: 20, max: 21 },
      explanation: "20–21 HCP, balanced",
    },
    oneNotrump: {
      hcp: { min: 15, max: 17 },
      explanation: "15–17 HCP, balanced (5-card major allowed)",
    },
    weakTwo: {
      hcp: { min: 6, max: 10 },
      explanation: "6–10 HCP, good 6-card suit (2 of top 3 honors)",
    },
    preemptThree: {
      hcp: { min: 6, max: 10 },
      explanation: "6–10 HCP, good 7-card preempt",
    },
    preemptFour: {
      hcp: { min: 5, max: 11 },
      explanation: "5–11 HCP, 8-card preempt",
    },
    oneOfASuit: {
      hcp: { min: 12, max: 21 },
      explanation: "12–21 HCP",
    },
  },

  responses: {
    pass: {
      hcp: { min: 0, max: 5 },
      explanation: "0–5 HCP",
    },
    oneLevelNewSuit: {
      hcp: { min: 6, max: null },
      explanation: "6+ HCP, 4+ cards, forcing one round — up the line",
    },
    oneNotrump: {
      hcp: { min: 6, max: 10 },
      explanation: "6–10 HCP, no support, no biddable 1-level suit",
    },
    twoLevelNewSuit: {
      hcp: { min: 10, max: null },
      explanation: "10+ HCP, 5+ major / 4+ minor, forcing one round",
    },
    singleRaiseMajor: {
      hcp: { min: 6, max: 9 },
      explanation: "6–9 HCP, 3+ support",
    },
    singleRaiseMinor: {
      hcp: { min: 6, max: 9 },
      explanation: "6–9 HCP, 4–5 support",
    },
    jumpRaiseMajor: {
      hcp: { min: 10, max: 12 },
      explanation: "10–12 HCP limit raise, 4+ support",
    },
    gameJumpMajor: {
      hcp: { min: 0, max: 9 },
      explanation: "under 10 HCP, 5+ support — preemptive game jump",
    },
    jacobyTwoNotrump: {
      hcp: { min: 13, max: null },
      explanation: "13+ HCP, 4+ trump support — Jacoby 2NT, game-forcing",
    },
    jacobyTwoNotrumpNatural: {
      hcp: { min: 10, max: 12 },
      explanation: "10–12 HCP balanced — natural and invitational",
    },
    twoNotrumpOverMinor: {
      hcp: { min: 13, max: 15 },
      explanation: "13–15 HCP, balanced, natural and game-forcing",
    },
    threeNotrumpOverMinor: {
      hcp: { min: 16, max: 17 },
      explanation: "16–17 HCP, balanced — 3NT to play",
    },
    jumpShift: {
      hcp: { min: 16, max: null },
      explanation: "16+ HCP, 5+ cards — jump shift, game-forcing",
    },
  },

  rebids: {
    minimum: { min: 13, max: 15 },
    medium: { min: 16, max: 18 },
    maximum: { min: 19, max: 21 },
    newSuitOneLevel: {
      hcp: { min: 13, max: null },
      explanation: "4+ cards, 13+ HCP — new suit at the 1 level",
    },
    newSuitTwoLevel: {
      hcp: { min: 16, max: null },
      explanation: "4+ cards, 16+ HCP — new suit at the 2 level",
    },
    rebidOwnSuit: {
      hcp: { min: 13, max: null },
      explanation: "6+ cards in the suit, minimum",
    },
    raiseResponderSuit: {
      hcp: { min: 13, max: null },
      explanation: "4-card support, minimum",
    },
    oneNotrumpRebid: {
      hcp: { min: 13, max: 14 },
      explanation: "13–14 HCP, balanced minimum, no support",
    },
    twoNotrumpRebid: {
      hcp: { min: 18, max: 19 },
      explanation: "18–19 HCP, balanced",
    },
    overSingleRaise: {
      pass: {
        hcp: { min: 13, max: 15 },
        explanation: "minimum — passing partner's single raise",
      },
      invite: {
        hcp: { min: 16, max: 18 },
        explanation: "16–18 HCP — inviting game",
      },
      game: {
        hcp: { min: 19, max: 21 },
        explanation: "19–21 HCP — bidding game",
      },
    },
    overLimitRaise: {
      pass: {
        hcp: { min: 13, max: 15 },
        explanation: "clear minimum — passing the limit raise",
      },
      game: {
        hcp: { min: 16, max: 21 },
        explanation: "enough for game over the limit raise",
      },
    },
    beatFourPass: {
      hcp: { min: 0, max: null },
      explanation: "the auction is out of beats — closing with a pass",
    },
  },

  jacob: {
    jacoby: {
      hcp: { min: 13, max: null },
      explanation: "13+ HCP, 4+ trump support — Jacoby 2NT, game-forcing",
    },
    openerRebids: {
      shortSuit: {
        hcp: { min: 13, max: null },
        explanation: "singleton or void in the bid suit",
      },
      goodSecondSuit: {
        hcp: { min: 13, max: null },
        explanation: "good 5-card second suit (K-J-10-x-x or better)",
      },
      maximumThreeMajor: {
        hcp: { min: 18, max: null },
        explanation: "18+ HCP — maximum",
      },
      mediumThreeNotrump: {
        hcp: { min: 15, max: 17 },
        explanation: "15–17 HCP — artificial, partner converts to game",
      },
      minimumFourMajor: {
        hcp: { min: 13, max: 15 },
        explanation: "13–15 HCP — signing off in game",
      },
    },
    responderConvertsThreeNotrump: {
      hcp: { min: 0, max: null },
      explanation: "converting the artificial 3NT to game in our fit",
    },
    responderPassSignoff: {
      hcp: { min: 0, max: null },
      explanation: "passing the game sign-off",
    },
    minimum: { min: 13, max: 15 },
    medium: { min: 15, max: 17 },
  },

  notrump: {
    stayman: {
      hcp: { min: 8, max: null },
      explanation: "8+ HCP, 4-card major — Stayman",
    },
    answerNoMajor: {
      hcp: { min: 15, max: 17 },
      explanation: "no 4-card major",
    },
    answerHearts: {
      hcp: { min: 15, max: 17 },
      explanation: "4 hearts (maybe 4 spades too)",
    },
    answerSpades: {
      hcp: { min: 15, max: 17 },
      explanation: "4 spades, no 4 hearts",
    },
    inviteTwoNotrump: {
      hcp: { min: 8, max: 9 },
      explanation: "8–9 HCP, invitational",
    },
    gameThreeNotrump: {
      hcp: { min: 10, max: null },
      explanation: "10+ HCP, no major fit — 3NT to play",
    },
    naturalMajor: {
      hcp: { min: 10, max: null },
      explanation: "10+ HCP, 6-card suit — natural, game-forcing",
    },
    passRange: {
      hcp: { min: 0, max: 7 },
      explanation: "0–7 HCP",
    },
    overTwoNotrump: {
      stayman: {
        hcp: { min: 0, max: null },
        explanation: "4-card major — Stayman over 2NT",
      },
      game: {
        hcp: { min: 10, max: null },
        explanation: "10+ HCP — 3NT to play",
      },
    },
    raiseWithFit: {
      invitational: {
        hcp: { min: 8, max: 9 },
        explanation: "8–9 HCP with a fit — invitational raise",
      },
      game: {
        hcp: { min: 10, max: null },
        explanation: "10+ HCP with a fit — game",
      },
    },
  },

  strongTwoClub: {
    waiting: {
      hcp: { min: 0, max: null },
      explanation: "waiting — the only v1 response to 2♣",
    },
    rebidTwoNotrump: {
      hcp: { min: 22, max: 24 },
      explanation: "22–24 HCP, balanced",
    },
    rebidLongSuit: {
      hcp: { min: 22, max: null },
      explanation: "22+ HCP, the long suit",
    },
    responderRaise: {
      hcp: { min: 6, max: 10 },
      explanation: "6–10 HCP, 3+ support — single raise",
    },
  },

  overcalls: {
    oneLevel: {
      hcp: { min: 8, max: 16 },
      explanation: "8–16 HCP, 5+ suit, quality 7 — overcall",
    },
    twoLevel: {
      hcp: { min: 10, max: 16 },
      explanation: "10–16 HCP, 5+ suit, quality 8 — overcall",
    },
    oneNotrump: {
      hcp: { min: 15, max: 18 },
      explanation: "15–18 HCP, balanced, with a stopper — 1NT overcall",
    },
    advancer: {
      raiseThreeCard: {
        hcp: { min: 6, max: 9 },
        explanation: "6–9 HCP, 3-card support — raising partner's overcall",
      },
      raiseFourCard: {
        hcp: { min: 0, max: null },
        explanation: "4-card support — raising partner's overcall",
      },
      oneNotrump: {
        hcp: { min: 8, max: 11 },
        explanation: "8–11 HCP with a stopper — 1NT",
      },
      twoNotrump: {
        hcp: { min: 12, max: 14 },
        explanation: "12–14 HCP — 2NT",
      },
      ownSuit: {
        hcp: { min: 0, max: null },
        explanation: "own 5+ suit, non-forcing",
      },
    },
    passExplanation: "nothing fits the overcall rules",
    neverDoubles: "the AI never doubles or redoubles in v1",
    passesADouble: "the AI passes after a double — v1 by design",
  },

  blackwood: {
    initiation: {
      hcp: { min: 0, max: null },
      explanation:
        "agreed fit, an estimated 33+ combined HCP, no void — Blackwood",
    },
    combinedHcpMinimum: 33,
    responses: [
      {
        shows: 0,
        orFour: true,
        explanation: "0 or 4 aces",
      },
      {
        shows: 1,
        explanation: "1 ace",
      },
      {
        shows: 2,
        explanation: "2 aces",
      },
      {
        shows: 3,
        explanation: "3 aces",
      },
    ],
    signoff: {
      hcp: { min: 0, max: null },
      explanation: "too many aces missing — signing off at the 5 level",
    },
    smallSlam: {
      hcp: { min: 0, max: null },
      explanation: "aces accounted for — the small slam",
    },
    unspecifiedPass: "3 aces without the fourth — the table stops here in v1",
  },

  bounds: {
    fourBeats: "the auction is closed by the four-beat bound",
    outOfBook: "no system rule — v1 passes by design",
    outOfBookPlay: "no system rule — v1 plays the lowest legal card",
  },

  shownStrength: {
    openingOneSuit: { min: 12, max: 21 },
    openingOneNotrump: { min: 15, max: 17 },
    openingTwoNotrump: { min: 20, max: 21 },
    strongTwoClub: { min: 22, max: 25 },
    overcall: { min: 8, max: 16 },
    singleRaise: { min: 6, max: 9 },
    limitRaise: { min: 10, max: 12 },
    jacobyTwoNotrump: { min: 13, max: 21 },
    defaultRange: { min: 0, max: 21 },
  },
};

/** Suits ordered for "higher first" tie-breaks (♠ > ♥ > ♦ > ♣). */
export const HIGHER_FIRST: readonly Suit[] = ["♠", "♥", "♦", "♣"];
