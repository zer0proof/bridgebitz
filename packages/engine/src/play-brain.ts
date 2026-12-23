/**
 * The heuristic card-play brain (spec §5.10; v1 step ⑤, ticket #13).
 *
 * Pure and synchronous over the acting seat's SeatView — own hand plus
 * public state. Roles fall out of the contract: the declaring side runs
 * the declarer priority order (draw trumps, cash sure winners, the one
 * direct-tenace finesse, establish the long suit, else lowest), and the
 * defense runs the pinned heuristics — opening leads, second hand low,
 * third hand high, cheapest fourth-hand win, do-no-harm discards.
 *
 * **Declarer plays both hands** (#4 §5.1): the AutoDriver routes the
 * dummy's turns through the declarer seat's brain, whose view is the
 * only one holding both declaring hands. `decidePlay` therefore
 * derives the acting seat from the trick records and picks the card
 * from the acting hand — declarer's own or the dummy's.
 *
 * Determinism (spec §5.10): highest rank first for winners and
 * finesse honors; lowest rank first for low plays and discards;
 * remaining ties by suit order ♣ < ♦ < ♥ < ♠. No randomness anywhere.
 * Out-of-book play — nothing pinned applies — plays the lowest legal
 * card with the same transparent marker as bidding (spec §5.9).
 */

import type { AuctionRecord, CallAction, Contract, Doubling } from "./auction";
import {
  type Card,
  cardKey,
  nextSeat,
  partnerOf,
  RANKS,
  type Rank,
  type Seat,
  SUITS,
  type Suit,
  sideOf,
} from "./cards";
import {
  bySuit,
  cardBeats,
  cheapestWinner,
  hcp,
  interiorSequenceTop,
  isProtected,
  lowestCard,
  rankIndex,
  topTouchingRun,
} from "./hands";
import type { PlayRecord } from "./play";
import type { SeatView } from "./rubber";

export interface PlayDecision {
  readonly card: Card;
  readonly explanation: string;
  /** The out-of-book gap marker (spec §5.9), when no rule applied. */
  readonly gap?: string;
}

const OUT_OF_BOOK_GAP = "play";
const HONOR_RANKS = new Set(["A", "K", "Q", "J", "10"]);

/** Derive the deal's contract from the auction record. */
export function contractOfAuction(record: AuctionRecord): Contract | null {
  const lastBid = record.calls
    .filter((entry): boolean => entry.call.type === "bid")
    .at(-1);
  if (lastBid === undefined || lastBid.call.type !== "bid") {
    return null;
  }
  const lastStrain = lastBid.call.strain;
  const winningSide = sideOf(lastBid.seat);
  const firstInStrain = record.calls.find(
    (entry): boolean =>
      entry.call.type === "bid" &&
      entry.call.strain === lastStrain &&
      sideOf(entry.seat) === winningSide,
  );
  if (firstInStrain === undefined) {
    return null;
  }
  let doubling: Doubling = "none";
  for (const entry of record.calls) {
    if (entry.call.type === "bid") {
      doubling = "none";
    } else if (entry.call.type === "double") {
      doubling = "X";
    } else if (entry.call.type === "redouble") {
      doubling = "XX";
    }
  }
  return {
    level: lastBid.call.level,
    strain: lastBid.call.strain,
    doubling,
    declarer: firstInStrain.seat,
  };
}

/** The brain's entry point: the acting seat's card. */
export function decidePlay(view: SeatView): PlayDecision {
  const record = view.auction[view.auction.length - 1];
  const contract = record !== undefined ? contractOfAuction(record) : null;
  if (contract === null || view.play.length === 0) {
    return lowestFallback(view.hand, "no contract on the table");
  }
  const open = view.play[view.play.length - 1];
  if (open === undefined) {
    return lowestFallback(view.hand, "no trick on the table");
  }
  const ctx = playContext(view, contract, open);
  const legal = legalCardsFor(ctx);
  if (legal.length === 0) {
    return lowestFallback(ctx.actingHand, "no legal card");
  }
  return ctx.declaring ? declarePlay(ctx, legal) : defendPlay(ctx, legal);
}

// ---------------------------------------------------------------------------
// Shared context
// ---------------------------------------------------------------------------

interface PlayContext {
  readonly view: SeatView;
  readonly contract: Contract;
  readonly open: PlayRecord;
  /** The seat about to play (derived; may be the dummy). */
  readonly actor: Seat;
  readonly actingHand: Card[];
  /** The other declaring hand: visible only from the declarer's view. */
  readonly partnerHand: Card[];
  readonly declaring: boolean;
  readonly leading: boolean;
  /** Cards known to the acting side: acting hand + visible partner + played. */
  readonly seen: Set<string>;
  readonly completed: readonly PlayRecord[];
  readonly firstTrick: boolean;
}

function playContext(
  view: SeatView,
  contract: Contract,
  open: PlayRecord,
): PlayContext {
  const actor =
    open.plays.length === 0
      ? open.leader
      : nextSeat(open.plays[open.plays.length - 1]?.seat ?? open.leader);
  const dummySeat = partnerOf(contract.declarer);
  const actingHand =
    actor === view.seat
      ? view.hand
      : view.dummy !== null && actor === view.dummy.seat
        ? view.dummy.hand
        : view.hand;
  // The partner hand is the dummy's when the declarer acts, the
  // declarer's when the dummy acts (visible only in the declarer's
  // view — the driver routes dummy turns through it).
  const partnerHand =
    view.seat === dummySeat
      ? []
      : actor === view.seat
        ? (view.dummy?.hand ?? [])
        : view.hand;
  const completed = view.play.filter((trick) => trick.winner !== null);
  const seen = new Set<string>();
  for (const card of [...actingHand, ...partnerHand]) {
    seen.add(cardKey(card));
  }
  for (const trick of view.play) {
    for (const played of trick.plays) {
      seen.add(cardKey(played.card));
    }
  }
  const declaringSide = sideOf(contract.declarer);
  return {
    view,
    contract,
    open,
    actor,
    actingHand,
    partnerHand,
    declaring: sideOf(view.seat) === declaringSide,
    leading: open.plays.length === 0,
    seen,
    completed,
    firstTrick: completed.length === 0,
  };
}

/** Follow suit when able — the same rule the engine enforces. */
function legalCardsFor(ctx: PlayContext): Card[] {
  const first = ctx.open.plays[0];
  if (first === undefined) {
    return [...ctx.actingHand];
  }
  const followers = ctx.actingHand.filter(
    (card) => card.suit === first.card.suit,
  );
  return followers.length > 0 ? followers : [...ctx.actingHand];
}

function playedCards(ctx: PlayContext): Card[] {
  return ctx.view.play.flatMap((trick) => trick.plays.map((p) => p.card));
}

/** Outstanding trumps from the declaring side's exact knowledge. */
function trumpsOutstanding(ctx: PlayContext): number {
  if (ctx.contract.strain === "NT") {
    return 0;
  }
  const trump: Suit = ctx.contract.strain;
  const held =
    countInSuit(ctx.actingHand, trump) + countInSuit(ctx.partnerHand, trump);
  const played = playedCards(ctx).filter((card) => card.suit === trump).length;
  return 13 - held - played;
}

/** Unseen trumps from a defender's conservative knowledge. */
function unseenTrumpsForDefense(ctx: PlayContext): number {
  if (ctx.contract.strain === "NT") {
    return 0;
  }
  const trump: Suit = ctx.contract.strain;
  const dummyHand = ctx.view.dummy?.hand ?? [];
  const held =
    countInSuit(ctx.actingHand, trump) + countInSuit(dummyHand, trump);
  const played = playedCards(ctx).filter((card) => card.suit === trump).length;
  return 13 - held - played;
}

function countInSuit(hand: readonly Card[], suit: Suit): number {
  return hand.filter((card) => card.suit === suit).length;
}

/**
 * A card is a sure winner when every higher card of its suit has been
 * seen (own hand, visible partner, played cards), and no opponent can
 * ruff it away — so side suits need the trumps drawn first.
 */
function isSureWinner(
  ctx: PlayContext,
  card: Card,
  defensive: boolean,
): boolean {
  const higherSeen = RANKS.filter(
    (rank) => rankIndex(rank) > rankIndex(card.rank),
  ).every((rank) => ctx.seen.has(`${rank}${card.suit}`));
  if (!higherSeen) {
    return false;
  }
  if (ctx.contract.strain === "NT") {
    return true;
  }
  const trump = ctx.contract.strain;
  if (card.suit === trump) {
    return true;
  }
  return defensive
    ? unseenTrumpsForDefense(ctx) === 0
    : trumpsOutstanding(ctx) === 0;
}

// ---------------------------------------------------------------------------
// The declarer side (spec §5.10 priority order)
// ---------------------------------------------------------------------------

function declarePlay(ctx: PlayContext, legal: Card[]): PlayDecision {
  return ctx.leading ? declareLead(ctx) : declareFollow(ctx, legal);
}

function declareLead(ctx: PlayContext): PlayDecision {
  const acting = ctx.actingHand;

  // 1. Draw trumps while any remain outstanding.
  if (ctx.contract.strain !== "NT" && trumpsOutstanding(ctx) > 0) {
    const trump: Suit = ctx.contract.strain;
    const mine = acting.filter((card) => card.suit === trump);
    if (mine.length > 0) {
      const top = highestOf(mine);
      if (top !== null && isSureWinner(ctx, top, false)) {
        return { card: top, explanation: "draw trumps — cash the top trump" };
      }
      const low = lowestOf(mine);
      if (low !== null) {
        return { card: low, explanation: "draw trumps — low toward strength" };
      }
    }
  }

  // 2. Cash sure winners, highest first (ties ♣ < ♦ < ♥ < ♠).
  const winners = acting.filter((card) => isSureWinner(ctx, card, false));
  const winner = highestOf(winners);
  if (winner !== null) {
    return { card: winner, explanation: "cash the sure winner" };
  }

  // 3. The direct-tenace finesse, toward the partner hand.
  const finesse = finesseLead(ctx);
  if (finesse !== null) {
    return finesse;
  }

  // 4. Establish the long suit: drive out stoppers in the longest
  // combined suit, low from this hand.
  const longSuit = longestCombinedSuit(ctx);
  if (longSuit !== null) {
    const inSuit = acting.filter((card) => card.suit === longSuit);
    const low = lowestOf(inSuit);
    if (low !== null) {
      return { card: low, explanation: `establish the long ${longSuit} suit` };
    }
  }

  // 5. Else lowest legal (spec's final priority).
  const low = lowestOf(acting);
  return low !== null
    ? { card: low, explanation: "no better plan — lowest" }
    : lowestFallback(acting, "no better plan — lowest");
}

/** The tenace pairs (spec §5.10): A-Q, K-J, Q-10. */
const TENACES: readonly (readonly [Rank, Rank])[] = [
  ["A", "Q"],
  ["K", "J"],
  ["Q", "10"],
];

function finesseLead(ctx: PlayContext): PlayDecision | null {
  if (ctx.partnerHand.length === 0) {
    return null;
  }
  // The intervening defender sits between this hand and the tenace.
  const partnerSeat =
    ctx.actor === ctx.view.seat
      ? (ctx.view.dummy?.seat ?? null)
      : ctx.view.seat;
  if (partnerSeat === null || nextSeat(nextSeat(ctx.actor)) !== partnerSeat) {
    return null;
  }
  if (sideOf(nextSeat(ctx.actor)) === sideOf(ctx.contract.declarer)) {
    return null; // no defender intervening
  }
  for (const suit of SUITS) {
    const partnerCards = ctx.partnerHand.filter((card) => card.suit === suit);
    const tenace = TENACES.find(
      ([high, low]) =>
        partnerCards.some((card) => card.rank === high) &&
        partnerCards.some((card) => card.rank === low),
    );
    if (tenace === undefined) {
      continue;
    }
    const [, lowHonor] = tenace;
    // Never repeated in a suit where it already lost: any defender
    // play above the lower honor kills the finesse.
    const burned = playedCards(ctx).some(
      (card) =>
        card.suit === suit &&
        rankIndex(card.rank) > rankIndex(lowHonor) &&
        ctx.seen.has(cardKey(card)),
    );
    if (burned) {
      continue;
    }
    const mine = ctx.actingHand.filter((card) => card.suit === suit);
    const lead = lowestOf(mine);
    if (lead === null || rankIndex(lead.rank) >= rankIndex(lowHonor)) {
      continue;
    }
    return {
      card: lead,
      explanation: `finesse toward the ${lowHonor}${suit} tenace`,
    };
  }
  return null;
}

function longestCombinedSuit(ctx: PlayContext): Suit | null {
  let best: Suit | null = null;
  let bestLength = -1;
  for (const suit of SUITS) {
    const length =
      countInSuit(ctx.actingHand, suit) + countInSuit(ctx.partnerHand, suit);
    if (length > bestLength) {
      best = suit;
      bestLength = length;
    }
  }
  return best !== null && bestLength > 0 ? best : null;
}

function declareFollow(ctx: PlayContext, legal: Card[]): PlayDecision {
  const best = currentBest(ctx);
  if (best === null) {
    return lowestFollow(ctx, legal, "no better plan — lowest");
  }
  const winnerSeat = best.seat;
  const partnerWinning =
    winnerSeat !== ctx.actor && sideOf(winnerSeat) === sideOf(ctx.view.seat);

  if (partnerWinning) {
    // Partner's card is doing the job: keep this play cheap. When
    // partner led a low card toward this hand, though, run the honor
    // up over it — that is the finesse continuation.
    const partnerCard = best.card;
    if (isHonorRank(partnerCard)) {
      return lowestFollow(ctx, legal, "partner has the trick — low");
    }
    const cheap = cheapestWinner(legal, partnerCard, ctx.contract.strain);
    if (cheap !== null) {
      return {
        card: cheap,
        explanation: "run the honor over partner's low card",
      };
    }
    return lowestFollow(ctx, legal, "partner has the trick — low");
  }

  // Opponents hold the trick: win as cheaply as possible.
  const cheap = cheapestWinner(legal, best.card, ctx.contract.strain);
  if (cheap !== null) {
    const ruffing =
      ctx.contract.strain !== "NT" &&
      cheap.suit === ctx.contract.strain &&
      best.card.suit !== ctx.contract.strain;
    return {
      card: cheap,
      explanation: ruffing ? "ruff low" : "win as cheaply as possible",
    };
  }
  return followOrDiscard(ctx, legal, "cannot win the trick");
}

// ---------------------------------------------------------------------------
// The defense (spec §5.10)
// ---------------------------------------------------------------------------

/** The other defender — never the seat-mate when the dummy sits there. */
function defensePartnerOf(ctx: PlayContext): Seat {
  const declarer = ctx.contract.declarer;
  const dummy = partnerOf(declarer);
  for (const seat of ["N", "E", "S", "W"] as const) {
    if (seat !== ctx.view.seat && seat !== declarer && seat !== dummy) {
      return seat;
    }
  }
  return partnerOf(ctx.view.seat);
}

function defendPlay(ctx: PlayContext, legal: Card[]): PlayDecision {
  return ctx.leading ? defendLead(ctx) : defendFollow(ctx, legal);
}

function defendLead(ctx: PlayContext): PlayDecision {
  // On lead mid-hand: cash sure winners, else return partner's led
  // suit, else the opening-lead heuristics (spec §5.10).
  if (!ctx.firstTrick) {
    const winners = ctx.actingHand.filter((card) =>
      isSureWinner(ctx, card, true),
    );
    const winner = highestOf(winners);
    if (winner !== null) {
      return { card: winner, explanation: "cash the sure winner" };
    }
    const partnersSuit = partnerLedSuit(ctx);
    if (partnersSuit !== null) {
      const inSuit = ctx.actingHand.filter(
        (card) => card.suit === partnersSuit,
      );
      const lead =
        inSuit.length === 2
          ? (highestOf(inSuit) ?? lowestOf(inSuit))
          : lowestOf(inSuit);
      if (lead !== null) {
        return {
          card: lead,
          explanation: `return partner's ${partnersSuit}`,
        };
      }
    }
  }
  return openingLead(ctx);
}

function partnerLedSuit(ctx: PlayContext): Suit | null {
  const partner = defensePartnerOf(ctx);
  for (let i = ctx.completed.length - 1; i >= 0; i--) {
    const trick = ctx.completed[i];
    if (trick !== undefined && trick.leader === partner) {
      const first = trick.plays[0];
      return first !== undefined ? first.card.suit : null;
    }
  }
  return null;
}

function defendFollow(ctx: PlayContext, legal: Card[]): PlayDecision {
  const best = currentBest(ctx);
  if (best === null) {
    return lowestFollow(ctx, legal, "no better plan — lowest");
  }
  const cheap = cheapestWinner(legal, best.card, ctx.contract.strain);
  const setting = winningNowSetsContract(ctx);
  const position = ctx.open.plays.length; // 1 = second hand, 2 = third, 3 = fourth
  const leader = ctx.open.leader;
  // The defense's partner is the other defender — the seat-mate may be
  // the dummy and then belongs to the declaring side.
  const partnerWinning = best.seat === defensePartnerOf(ctx);

  if (position === 1) {
    // Second hand low, with the two pinned exceptions.
    if (setting && cheap !== null) {
      return {
        card: cheap,
        explanation: "take the trick that sets the contract",
      };
    }
    const ledHonorByDeclarer =
      sideOf(leader) === sideOf(ctx.contract.declarer) &&
      isHonorRank(best.card) &&
      best.card.suit === ctx.open.plays[0]?.card.suit;
    if (ledHonorByDeclarer && cheap !== null) {
      return {
        card: cheap,
        explanation: "cover the led honor with the higher honor",
      };
    }
    // Void in the led suit: the discard rule decides, not a low card.
    return followOrDiscard(ctx, legal, "second hand low");
  }

  if (partnerWinning) {
    return lowestFollow(ctx, legal, "partner has the trick — low");
  }
  if (cheap !== null) {
    return {
      card: cheap,
      explanation:
        position === 2
          ? "third hand high"
          : "fourth hand wins as cheaply as possible",
    };
  }
  return followOrDiscard(ctx, legal, "cannot win the trick");
}

/** Would a defensive win of this trick set the contract right now? */
function winningNowSetsContract(ctx: PlayContext): boolean {
  const needed = 6 + ctx.contract.level;
  const declaringSide = sideOf(ctx.contract.declarer);
  const declarerTricks = ctx.completed.filter(
    (trick) => trick.winner !== null && sideOf(trick.winner) === declaringSide,
  ).length;
  const remainingIncludingThis = 13 - ctx.completed.length;
  return declarerTricks + (remainingIncludingThis - 1) < needed;
}

// ---------------------------------------------------------------------------
// Opening leads (spec §5.10)
// ---------------------------------------------------------------------------

function openingLead(ctx: PlayContext): PlayDecision {
  const hand = ctx.actingHand;
  const nt = ctx.contract.strain === "NT";
  const trumpSuit = nt ? null : ctx.contract.strain;
  const suits = bySuit(hand);
  const partnerBid = partnerBidSuit(ctx);

  // Partner's bid suit, if we hold it.
  if (partnerBid !== null && (suits[partnerBid]?.length ?? 0) > 0) {
    const cards = suits[partnerBid] ?? [];
    const lead =
      topTouchingRun(cards) >= 2 ? (cards[0] ?? null) : lowestOf(cards);
    if (lead !== null) {
      return {
        card: lead,
        explanation: `lead partner's bid ${partnerBid}`,
      };
    }
  }

  if (nt) {
    // Top of three touching honors.
    const runSuit = bestSuitBy(ctx, (cards) =>
      topTouchingRun(cards) >= 3 &&
      isHonorRank(cards[0] ?? ({ rank: "2", suit: "♣" } as Card))
        ? cards.length
        : -1,
    );
    if (runSuit !== null) {
      const cards = suits[runSuit] ?? [];
      const top = cards[0];
      if (top !== undefined) {
        return { card: top, explanation: "top of three touching honors" };
      }
    }

    // Top of a broken / interior sequence (K-J-10 leads the J).
    const interiorSuit = bestSuitBy(ctx, (cards) =>
      interiorSequenceTop(cards) !== null ? cards.length : -1,
    );
    if (interiorSuit !== null) {
      const interior = interiorSequenceTop(suits[interiorSuit] ?? []);
      if (interior !== null) {
        return {
          card: interior,
          explanation: "top of the interior sequence",
        };
      }
    }

    // Fourth-best from 4+ with an honor.
    const fourthSuit = bestSuitBy(ctx, (cards) =>
      cards.length >= 4 &&
      isHonorRank(cards[0] ?? ({ rank: "2", suit: "♣" } as Card))
        ? cards.length
        : -1,
    );
    if (fourthSuit !== null) {
      const cards = suits[fourthSuit] ?? [];
      const fourth = cards[3];
      if (fourth !== undefined) {
        return {
          card: fourth,
          explanation: "fourth-best from the strong suit",
        };
      }
    }

    // Low from three with one honor.
    const threeSuit = bestSuitBy(ctx, (cards) => {
      if (cards.length !== 3) {
        return -1;
      }
      const honors = cards.filter((card) => isHonorRank(card));
      return honors.length === 1 ? cards.length : -1;
    });
    if (threeSuit !== null) {
      const low = lowestOf(suits[threeSuit] ?? []);
      if (low !== null) {
        return { card: low, explanation: "low from three with one honor" };
      }
    }

    // Top of a doubleton.
    const doubleton = (["♣", "♦", "♥", "♠"] as const).find(
      (suit) => (suits[suit]?.length ?? 0) === 2,
    );
    if (doubleton !== undefined) {
      const top = highestOf(suits[doubleton] ?? []);
      if (top !== null) {
        return { card: top, explanation: "top of the doubleton" };
      }
    }

    // Longest and strongest: low from the longest suit.
    const long = bestSuitBy(ctx, (cards) => cards.length);
    if (long !== null) {
      const low = lowestOf(suits[long] ?? []);
      if (low !== null) {
        return { card: low, explanation: "longest and strongest" };
      }
    }
  } else {
    const trump: Suit = trumpSuit ?? "♣";

    // Top of 2+ touching honors (the ace from A-K included).
    const touching = bestSuitBy(ctx, (cards) => {
      if ((cards[0] ?? null) === null) {
        return -1;
      }
      const top = cards[0];
      if (top === undefined || !isHonorRank(top)) {
        return -1;
      }
      return topTouchingRun(cards) >= 2 ? cards.length : -1;
    });
    if (touching !== null) {
      const top = suits[touching]?.[0];
      if (top !== undefined) {
        return { card: top, explanation: "top of touching honors" };
      }
    }

    // A singleton (never a trump).
    const singleton = (["♣", "♦", "♥", "♠"] as const).find(
      (suit) => suit !== trump && (suits[suit]?.length ?? 0) === 1,
    );
    if (singleton !== undefined) {
      const card = suits[singleton]?.[0];
      if (card !== undefined) {
        return { card, explanation: "singleton lead" };
      }
    }

    // Top of a doubleton (never a trump).
    const doubleton = (["♣", "♦", "♥", "♠"] as const).find(
      (suit) => suit !== trump && (suits[suit]?.length ?? 0) === 2,
    );
    if (doubleton !== undefined) {
      const top = highestOf(suits[doubleton] ?? []);
      if (top !== null) {
        return { card: top, explanation: "top of the doubleton" };
      }
    }

    // Fourth-best otherwise, never underleading an unsupported ace.
    const fourthSuit = bestSuitBy(ctx, (cards) => {
      if (cards.length === 0 || cards[0]?.suit === trump) {
        return -1;
      }
      const top = cards[0];
      const second = cards[1];
      const unsupportedAce =
        top !== undefined &&
        top.rank === "A" &&
        (second === undefined || second.rank !== "K") &&
        cards.length >= 3;
      return unsupportedAce ? -1 : cards.length;
    });
    if (fourthSuit !== null) {
      const cards = suits[fourthSuit] ?? [];
      const lead = cards.length >= 4 ? cards[3] : lowestOf(cards);
      if (lead !== null && lead !== undefined) {
        return {
          card: lead,
          explanation:
            cards.length >= 4 ? "fourth-best" : "low from the longest suit",
        };
      }
    }

    // Everything else failed: plain lowest.
    const low = lowestOf(hand);
    if (low !== null) {
      return { card: low, explanation: "no better lead — lowest" };
    }
  }

  return lowestFallback(hand, "no better lead — lowest");
}

/** The suit maximizing `score`, ties by suit order ♣ < ♦ < ♥ < ♠. */
function bestSuitBy(
  ctx: PlayContext,
  score: (cards: readonly Card[]) => number,
): Suit | null {
  const suits = bySuit(ctx.actingHand);
  let best: Suit | null = null;
  let bestScore = -1;
  for (const suit of SUITS) {
    const value = score(suits[suit] ?? []);
    if (value > bestScore) {
      best = suit;
      bestScore = value;
    }
  }
  return best;
}

/** Any suit the defense partner bid during the auction. */
function partnerBidSuit(ctx: PlayContext): Suit | null {
  const record = ctx.view.auction[ctx.view.auction.length - 1];
  if (record === undefined) {
    return null;
  }
  const partner = defensePartnerOf(ctx);
  const bid = record.calls.find(
    (entry: CallAction): boolean =>
      entry.seat === partner &&
      entry.call.type === "bid" &&
      entry.call.strain !== "NT",
  );
  if (bid === undefined || bid.call.type !== "bid") {
    return null;
  }
  const strain = bid.call.strain;
  return strain === "NT" ? null : strain;
}

// ---------------------------------------------------------------------------
// Following, discards, and small helpers
// ---------------------------------------------------------------------------

function followOrDiscard(
  ctx: PlayContext,
  legal: Card[],
  reason: string,
): PlayDecision {
  const ledSuit = ctx.open.plays[0]?.card.suit;
  const voidInLed =
    ledSuit !== undefined &&
    !ctx.actingHand.some((card) => card.suit === ledSuit);
  if (voidInLed) {
    return discardChoice(ctx, legal);
  }
  return lowestFollow(ctx, legal, reason);
}

/** The do-no-harm discard rule (spec §5.10). */
function discardChoice(ctx: PlayContext, legal: Card[]): PlayDecision {
  const suits = bySuit(legal);
  const safe: Card[] = [];
  for (const suit of SUITS) {
    const cards = suits[suit] ?? [];
    for (const card of cards) {
      // Never discard a card that could win: the ace, or a card that is
      // currently the highest outstanding. Never break a guard: the K
      // needs one guard, the Q two. Everything else may go.
      const guarded =
        (card.rank === "K" || card.rank === "Q") && isProtected(card, cards);
      const winner = isSureWinner(ctx, card, !ctx.declaring);
      if (card.rank !== "A" && !guarded && !winner) {
        safe.push(card);
      }
    }
  }
  if (safe.length > 0) {
    // Lowest card from the least valuable suit: suit HCP first,
    // then suit order (spec's deterministic tie-break).
    let bestCard: Card | null = null;
    let bestValue = Number.POSITIVE_INFINITY;
    for (const suit of SUITS) {
      const cards = suits[suit] ?? [];
      const candidates = cards.filter((card) => safe.includes(card));
      if (candidates.length === 0) {
        continue;
      }
      const value = hcp(cards) * 100 + SUITS.indexOf(suit);
      if (value < bestValue) {
        const low = lowestOf(candidates);
        if (low !== null) {
          bestCard = low;
          bestValue = value;
        }
      }
    }
    if (bestCard !== null) {
      return {
        card: bestCard,
        explanation: "discard from the weakest suit",
      };
    }
  }
  // Every card is doing work: the forced discard carries the gap
  // marker — the do-no-harm rule could not be satisfied.
  const low = lowestOf(legal);
  return {
    card: low ?? legal[0] ?? { rank: "2", suit: "♣" },
    explanation: "forced discard — every card is doing work",
    gap: OUT_OF_BOOK_GAP,
  };
}

function lowestFollow(
  ctx: PlayContext,
  legal: Card[],
  reason: string,
): PlayDecision {
  const low = lowestOf(legal);
  return low !== null
    ? { card: low, explanation: reason }
    : lowestFallback(ctx.actingHand, reason);
}

function lowestFallback(hand: readonly Card[], reason: string): PlayDecision {
  const low = lowestOf(hand);
  return {
    card: low ?? { rank: "2", suit: "♣" },
    explanation: reason,
  };
}

function currentBest(ctx: PlayContext): { seat: Seat; card: Card } | null {
  const first = ctx.open.plays[0];
  if (first === undefined) {
    return null;
  }
  let best = first;
  for (const played of ctx.open.plays.slice(1)) {
    if (cardBeats(played.card, best.card, ctx.contract.strain)) {
      best = played;
    }
  }
  return { seat: best.seat, card: best.card };
}

function isHonorRank(card: Card): boolean {
  return HONOR_RANKS.has(card.rank);
}

function lowestOf(cards: readonly Card[]): Card | null {
  return lowestCard(cards);
}

function highestOf(cards: readonly Card[]): Card | null {
  let best: Card | null = null;
  for (const card of cards) {
    if (best === null) {
      best = card;
      continue;
    }
    const byRank = rankIndex(card.rank) - rankIndex(best.rank);
    const bySuit = SUITS.indexOf(card.suit) - SUITS.indexOf(best.suit);
    if (byRank > 0 || (byRank === 0 && bySuit > 0)) {
      best = card;
    }
  }
  return best;
}
