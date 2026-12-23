/**
 * The SAYC-basic bidding brain (spec §5; v1 step ⑤, ticket #13).
 *
 * Pure and synchronous: `decideBid(view, table)` reads the acting seat's
 * SeatView — own hand plus the public auction — and walks the normative
 * tables top to bottom. Every range and every explanation string comes
 * from `bidding-table.ts`; this file only holds the *order* in which
 * rules are tried, which the spec pins through its cascades.
 *
 * Determinism: no randomness anywhere; ties break by the documented
 * suit orders (longer first; equal length higher first, except the
 * pinned 3-3 minor opening at 1♣). Out-of-book positions — no rule
 * matches — pass by design with a transparent explanation plus a gap
 * marker the caller records (spec §5.9). The brain never doubles or
 * redoubles, and passes any auction containing a double (spec §5.7).
 */

import {
  type AuctionRecord,
  type Call,
  type CallAction,
  bid as makeBid,
  PASS,
} from "./auction";
import type { BiddingTable, HcpRange } from "./bidding-table";
import { HIGHER_FIRST } from "./bidding-table";
import {
  type Card,
  partnerOf,
  type Seat,
  STRAINS,
  SUITS,
  type Suit,
  sideOf,
} from "./cards";
import {
  bySuit,
  hcp,
  isBalanced,
  isGoodSuit,
  rankIndex,
  suitQuality,
} from "./hands";
import type { SeatView } from "./rubber";

export interface BiddingDecision {
  readonly call: Call;
  readonly explanation: string;
  /**
   * Set only when no system rule matched: the out-of-book gap marker
   * (spec §5.9). The caller records it; the visible explanation is the
   * transparent "no system rule — v1 passes by design".
   */
  readonly gap?: string;
}

/** What the acting seat sees of the current deal's auction. */
interface AuctionContext {
  readonly seat: Seat;
  readonly partner: Seat;
  readonly calls: readonly CallAction[];
  /** The first bid of the auction, or null when nobody has bid yet. */
  readonly firstBid: CallAction | null;
  readonly myNonPass: readonly CallAction[];
  readonly partnerNonPass: readonly CallAction[];
  /** Opponent non-pass calls beyond the opening bid itself. */
  readonly interference: readonly CallAction[];
  readonly anyDouble: boolean;
  /** True when this seat passed before the first bid (a passed hand). */
  readonly passedHand: boolean;
  readonly hcp: number;
  readonly suits: ReturnType<typeof bySuit>;
}

const OUT_OF_BOOK_GAP = "bidding";

/** The brain's entry point: the acting seat's call. */
export function decideBid(
  view: SeatView,
  table: BiddingTable,
): BiddingDecision {
  const ctx = readAuction(view);
  const legal = legalCallSet(view);

  // The Blackwood tail (spec §5.8) shapes the legal set, so recognize
  // it before anything else.
  const tail = tailDecision(ctx, legal, table);
  if (tail !== null) {
    return tail;
  }

  // The four-beat bound (spec §5.9): with the budget spent, pass is
  // the only legal call anyway; the explanation names the rule.
  if (!hasLegalBid(legal)) {
    return pass(table.bounds.fourBeats);
  }

  // The AI never doubles, and passes any doubled or redoubled auction
  // (spec §5.7) — this also covers the human doubling an AI contract.
  if (ctx.anyDouble) {
    return pass(table.overcalls.passesADouble);
  }

  if (ctx.firstBid === null) {
    return openTheBidding(ctx, table, legal);
  }

  const firstSide = sideOf(ctx.firstBid.seat);
  const mySide = sideOf(ctx.seat);

  if (firstSide === mySide) {
    return ctx.firstBid.seat === ctx.partner
      ? decideAsResponder(ctx, table, legal)
      : decideAsOpener(ctx, table, legal);
  }

  // The opponents opened: overcalls and advancer (spec §5.7).
  return decideAsCompetitor(ctx, table, legal);
}

// ---------------------------------------------------------------------------
// Reading the auction
// ---------------------------------------------------------------------------

function readAuction(view: SeatView): AuctionContext {
  const record = currentRecord(view);
  const calls = record === undefined ? [] : record.calls;
  const seat = view.seat;
  const partner = partnerOf(seat);
  const firstBid = calls.find((entry) => entry.call.type === "bid") ?? null;
  const myNonPass = calls.filter(
    (entry) => entry.seat === seat && entry.call.type !== "pass",
  );
  const partnerNonPass = calls.filter(
    (entry) => entry.seat === partner && entry.call.type !== "pass",
  );
  const interference = calls.filter(
    (entry) =>
      entry.seat !== seat &&
      entry.seat !== partner &&
      entry.call.type !== "pass" &&
      entry !== firstBid,
  );
  const passedHand =
    firstBid !== null &&
    calls
      .slice(0, calls.indexOf(firstBid))
      .some((entry) => entry.seat === seat && entry.call.type === "pass");
  return {
    seat,
    partner,
    calls,
    firstBid,
    myNonPass,
    partnerNonPass,
    interference,
    anyDouble: calls.some(
      (entry) => entry.call.type === "double" || entry.call.type === "redouble",
    ),
    passedHand,
    hcp: hcp(view.hand),
    suits: bySuit(view.hand),
  };
}

function currentRecord(view: SeatView): AuctionRecord | undefined {
  return view.auction[view.auction.length - 1];
}

function legalCallSet(view: SeatView): Set<string> {
  const keys = new Set<string>();
  for (const action of view.legal) {
    if (action.type === "call") {
      keys.add(callKey(action.call));
    }
  }
  return keys;
}

function callKey(call: Call): string {
  return call.type === "bid" ? `bid:${call.level}${call.strain}` : call.type;
}

function hasLegalBid(legal: Set<string>): boolean {
  for (const key of legal) {
    if (key.startsWith("bid:")) {
      return true;
    }
  }
  return false;
}

function isLegal(legal: Set<string>, call: Call): boolean {
  return legal.has(callKey(call));
}

function tryCall(
  legal: Set<string>,
  chosen: Call,
  explanation: string,
  fallback: () => BiddingDecision,
): BiddingDecision {
  return isLegal(legal, chosen) ? { call: chosen, explanation } : fallback();
}

function pass(explanation: string): BiddingDecision {
  return { call: PASS, explanation };
}

function outOfBook(table: BiddingTable): BiddingDecision {
  return {
    call: PASS,
    explanation: table.bounds.outOfBook,
    gap: OUT_OF_BOOK_GAP,
  };
}

/** A suit bid's strain; null for pass, X, XX, and NT. */
function bidStrain(action: CallAction): Suit | null {
  return action.call.type === "bid" && action.call.strain !== "NT"
    ? action.call.strain
    : null;
}

function rangeHolds(range: HcpRange, points: number): boolean {
  return points >= range.min && (range.max === null || points <= range.max);
}

function flatCards(ctx: AuctionContext): Card[] {
  return Object.values(ctx.suits).flat();
}

function isBalancedView(ctx: AuctionContext): boolean {
  return isBalanced(flatCards(ctx));
}

function suitLength(ctx: AuctionContext, suit: Suit): number {
  return ctx.suits[suit]?.length ?? 0;
}

// ---------------------------------------------------------------------------
// The Blackwood tail (spec §5.8)
// ---------------------------------------------------------------------------

function aceCount(cards: readonly Card[]): number {
  return cards.filter((card) => card.rank === "A").length;
}

function tailDecision(
  ctx: AuctionContext,
  legal: Set<string>,
  table: BiddingTable,
): BiddingDecision | null {
  // Response stage: the asker's partner sees exactly 5♣ 5♦ 5♥ 5♠.
  const answersLegal = (["♣", "♦", "♥", "♠"] as const).every((suit) =>
    legal.has(`bid:5${suit}`),
  );
  if (answersLegal && !legal.has("pass")) {
    const aces = aceCount(flatCards(ctx));
    const suit = aces === 1 ? "♦" : aces === 2 ? "♥" : aces === 3 ? "♠" : "♣";
    const spec =
      aces >= 1 && aces <= 3
        ? table.blackwood.responses[aces]
        : table.blackwood.responses[0];
    return { call: makeBid(5, suit), explanation: spec?.explanation ?? "" };
  }

  // Place stage: I asked 4NT and partner answered at the 5 level.
  const myAsk = ctx.myNonPass.at(-1);
  const answer = ctx.partnerNonPass.at(-1);
  if (
    myAsk !== undefined &&
    myAsk.call.type === "bid" &&
    myAsk.call.level === 4 &&
    myAsk.call.strain === "NT" &&
    answer !== undefined &&
    answer.call.type === "bid" &&
    answer.call.level === 5
  ) {
    return placeBlackwood(ctx, legal, table, answer.call.strain);
  }
  return null;
}

function placeBlackwood(
  ctx: AuctionContext,
  legal: Set<string>,
  table: BiddingTable,
  answerStrain: string,
): BiddingDecision {
  const trumps = agreedFitStrain(ctx);
  if (trumps === null) {
    return outOfBook(table);
  }
  const shown =
    answerStrain === "♦"
      ? 1
      : answerStrain === "♥"
        ? 2
        : answerStrain === "♠"
          ? 3
          : 0;
  const mine = aceCount(flatCards(ctx));
  // 5♣ shows 0 or 4: with an ace in my own hand, partner showed 0.
  const partnerAces = answerStrain === "♣" ? (mine > 0 ? 0 : 4) : shown;
  const missing = 4 - partnerAces - mine;

  if (missing >= 2) {
    // Sign off in 5 of trumps. With club trumps the 5♣ answer already
    // occupies the bid, so the asker's pass ends the tail instead.
    const signoff = makeBid(5, trumps);
    if (trumps === "♣" || !isLegal(legal, signoff)) {
      return pass(table.blackwood.signoff.explanation);
    }
    return { call: signoff, explanation: table.blackwood.signoff.explanation };
  }

  // 5♠ (3 aces) without the fourth in my hand: the spec table stops
  // here — v1 passes with a gap marker rather than inventing a slam.
  if (answerStrain === "♠" && mine === 0) {
    return {
      call: PASS,
      explanation: table.blackwood.unspecifiedPass,
      gap: OUT_OF_BOOK_GAP,
    };
  }

  // Missing 0 (all four aces) or missing 1 (pinned by the 5♦ row):
  // the small slam in trumps.
  return {
    call: makeBid(6, trumps),
    explanation: table.blackwood.smallSlam.explanation,
  };
}

// ---------------------------------------------------------------------------
// Opening the bidding (spec §5.1)
// ---------------------------------------------------------------------------

function openTheBidding(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const points = ctx.hcp;
  const open = table.openings;
  const oob = () => outOfBook(table);

  // 25–27 balanced opens 3NT before the 22+ strong 2♣ swallows it.
  if (rangeHolds(open.threeNotrump.hcp, points) && isBalancedView(ctx)) {
    return tryCall(legal, makeBid(3, "NT"), open.threeNotrump.explanation, oob);
  }
  if (rangeHolds(open.strongTwoClub.hcp, points)) {
    return tryCall(legal, makeBid(2, "♣"), open.strongTwoClub.explanation, oob);
  }
  if (rangeHolds(open.twoNotrump.hcp, points) && isBalancedView(ctx)) {
    return tryCall(legal, makeBid(2, "NT"), open.twoNotrump.explanation, oob);
  }
  if (rangeHolds(open.oneNotrump.hcp, points) && isBalancedView(ctx)) {
    return tryCall(legal, makeBid(1, "NT"), open.oneNotrump.explanation, oob);
  }

  // Preempts and weak twos: best good suit at each length gate.
  const seven = bestPreemptSuit(ctx, 7, true);
  if (seven !== null && rangeHolds(open.preemptThree.hcp, points)) {
    return tryCall(
      legal,
      makeBid(3, seven),
      open.preemptThree.explanation,
      oob,
    );
  }
  const eight = bestPreemptSuit(ctx, 8, false);
  if (eight !== null && rangeHolds(open.preemptFour.hcp, points)) {
    return tryCall(legal, makeBid(4, eight), open.preemptFour.explanation, oob);
  }
  const six = bestPreemptSuit(ctx, 6, true);
  if (six !== null && rangeHolds(open.weakTwo.hcp, points)) {
    return tryCall(legal, makeBid(2, six), open.weakTwo.explanation, oob);
  }

  if (rangeHolds(open.oneOfASuit.hcp, points)) {
    const suit = openingSuitChoice(ctx);
    if (suit !== null) {
      return tryCall(
        legal,
        makeBid(1, suit),
        `${open.oneOfASuit.explanation}, ${suitLength(ctx, suit)}+ ${suit}`,
        oob,
      );
    }
  }
  return pass(open.pass.explanation);
}

/** Longest qualifying suit; equal length → higher first (§5.1). */
function bestPreemptSuit(
  ctx: AuctionContext,
  minLength: number,
  requireGood: boolean,
): Suit | null {
  let best: Suit | null = null;
  let bestLength = 0;
  for (const suit of SUITS) {
    const cards = ctx.suits[suit];
    if (
      cards === undefined ||
      cards.length < minLength ||
      (requireGood && !isGoodSuit(cards))
    ) {
      continue;
    }
    if (cards.length > bestLength) {
      best = suit;
      bestLength = cards.length;
    }
  }
  return best;
}

/**
 * The 1-of-a-suit opening choice (spec §5.1): longest suit; 5-5/6-6 →
 * higher first; 6-5 → the 6-card suit; a 6-card minor over a 5-card
 * major; 4-4 minors → 1♦; 3-3 minors → 1♣.
 */
function openingSuitChoice(ctx: AuctionContext): Suit | null {
  const candidates = SUITS.filter((suit) => {
    const length = suitLength(ctx, suit);
    const major = suit === "♥" || suit === "♠";
    return major ? length >= 5 : length >= 3;
  });
  if (candidates.length === 0) {
    return null;
  }
  const maxLength = Math.max(
    ...candidates.map((suit) => suitLength(ctx, suit)),
  );
  const longest = candidates.filter(
    (suit) => suitLength(ctx, suit) === maxLength,
  );
  if (longest.length === 1) {
    return longest[0] ?? null;
  }
  const clubs = longest.includes("♣");
  const diamonds = longest.includes("♦");
  if (clubs && diamonds && maxLength === 3) {
    return "♣"; // the pinned 3-3 minor exception
  }
  return HIGHER_FIRST.find((suit) => longest.includes(suit)) ?? null;
}

// ---------------------------------------------------------------------------
// Responding to partner (spec §5.2 / §5.5 / §5.6)
// ---------------------------------------------------------------------------

function decideAsResponder(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const firstBid = ctx.firstBid;
  if (firstBid === null || firstBid.call.type !== "bid") {
    return outOfBook(table);
  }

  // First time speaking: the response tables.
  if (ctx.myNonPass.length === 0) {
    return ctx.interference.length > 0
      ? respondOverInterference(ctx, table, legal)
      : respondToOpening(ctx, table, legal, firstBid);
  }

  // Second time speaking: the responder's final beat (§5.3 / §5.9).
  return responderFinalBeat(ctx, table, legal);
}

function respondToOpening(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  opening: CallAction,
): BiddingDecision {
  if (opening.call.type !== "bid") {
    return outOfBook(table);
  }
  const { level, strain } = opening.call;
  const oob = () => outOfBook(table);

  // Strong 2♣: the waiting response is the only v1 answer (spec §5.6).
  if (level === 2 && strain === "♣") {
    return tryCall(
      legal,
      makeBid(2, "♦"),
      table.strongTwoClub.waiting.explanation,
      oob,
    );
  }
  if (level === 1 && strain === "NT") {
    return respondToOneNotrump(ctx, table, legal);
  }
  if (level === 2 && strain === "NT") {
    return respondToTwoNotrump(ctx, table, legal);
  }
  if ((level === 3 && strain === "NT") || level === 4) {
    // Over 3NT and 4-level preempts: pass (spec §5.5).
    return pass("over the preempt — pass");
  }
  if (level === 1 && strain !== "NT") {
    return respondToOneOfASuit(ctx, table, legal, strain);
  }
  // Weak twos and 3-level suit preempts have no pinned response — gap.
  return outOfBook(table);
}

function respondToOneOfASuit(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  opened: Suit,
): BiddingDecision {
  const responses = table.responses;
  const points = ctx.hcp;
  const support = suitLength(ctx, opened);
  const isMajor = opened === "♥" || opened === "♠";
  const oob = () => outOfBook(table);

  if (rangeHolds(responses.pass.hcp, points)) {
    return pass(responses.pass.explanation);
  }

  if (isMajor) {
    // Jacoby 2NT is off for a passed responder (spec §5.4).
    if (
      !ctx.passedHand &&
      support >= 4 &&
      rangeHolds(responses.jacobyTwoNotrump.hcp, points)
    ) {
      return tryCall(
        legal,
        makeBid(2, "NT"),
        responses.jacobyTwoNotrump.explanation,
        oob,
      );
    }
    if (support >= 4 && rangeHolds(responses.jumpRaiseMajor.hcp, points)) {
      return tryCall(
        legal,
        makeBid(3, opened),
        responses.jumpRaiseMajor.explanation,
        oob,
      );
    }
    if (support >= 5 && rangeHolds(responses.gameJumpMajor.hcp, points)) {
      return tryCall(
        legal,
        makeBid(4, opened),
        responses.gameJumpMajor.explanation,
        oob,
      );
    }
    if (support >= 3 && rangeHolds(responses.singleRaiseMajor.hcp, points)) {
      return tryCall(
        legal,
        makeBid(2, opened),
        responses.singleRaiseMajor.explanation,
        oob,
      );
    }
    // A passed responder's 2NT is natural and invitational 10–12 (§5.4).
    if (
      ctx.passedHand &&
      isBalancedView(ctx) &&
      rangeHolds(responses.jacobyTwoNotrumpNatural.hcp, points)
    ) {
      return tryCall(
        legal,
        makeBid(2, "NT"),
        responses.jacobyTwoNotrumpNatural.explanation,
        oob,
      );
    }
  } else if (
    support >= 4 &&
    rangeHolds(responses.singleRaiseMinor.hcp, points)
  ) {
    return tryCall(
      legal,
      makeBid(2, opened),
      responses.singleRaiseMinor.explanation,
      oob,
    );
  }

  const oneLevel = newSuitAtLevel(ctx, legal, opened, 1);
  if (oneLevel !== null) {
    return {
      call: makeBid(1, oneLevel),
      explanation: responses.oneLevelNewSuit.explanation,
    };
  }

  if (rangeHolds(responses.oneNotrump.hcp, points)) {
    return tryCall(
      legal,
      makeBid(1, "NT"),
      responses.oneNotrump.explanation,
      oob,
    );
  }

  if (!isMajor) {
    if (
      isBalancedView(ctx) &&
      rangeHolds(responses.threeNotrumpOverMinor.hcp, points)
    ) {
      return tryCall(
        legal,
        makeBid(3, "NT"),
        responses.threeNotrumpOverMinor.explanation,
        oob,
      );
    }
    if (
      isBalancedView(ctx) &&
      rangeHolds(responses.twoNotrumpOverMinor.hcp, points)
    ) {
      return tryCall(
        legal,
        makeBid(2, "NT"),
        responses.twoNotrumpOverMinor.explanation,
        oob,
      );
    }
  }

  const twoLevel = newSuitAtLevel(ctx, legal, opened, 2);
  if (
    twoLevel !== null &&
    rangeHolds(responses.twoLevelNewSuit.hcp, points) &&
    suitLength(ctx, twoLevel) >= (isMajor ? 5 : 4)
  ) {
    return {
      call: makeBid(2, twoLevel),
      explanation: responses.twoLevelNewSuit.explanation,
    };
  }

  // Jump shift: 16+ with a 5-card suit, first biddable at the 3 level.
  const jumpSuit = jumpShiftSuit(ctx, legal, opened);
  if (jumpSuit !== null && rangeHolds(responses.jumpShift.hcp, points)) {
    return {
      call: makeBid(3, jumpSuit),
      explanation: responses.jumpShift.explanation,
    };
  }

  return outOfBook(table);
}

function respondToOneNotrump(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const nt = table.notrump;
  const points = ctx.hcp;
  const oob = () => outOfBook(table);

  if (rangeHolds(nt.passRange.hcp, points)) {
    return pass(nt.passRange.explanation);
  }
  const fourCardMajor = (["♥", "♠"] as const).find(
    (suit) => suitLength(ctx, suit) >= 4,
  );
  if (fourCardMajor !== undefined && rangeHolds(nt.stayman.hcp, points)) {
    return tryCall(legal, makeBid(2, "♣"), nt.stayman.explanation, oob);
  }
  const sixCardMajor = (["♥", "♠"] as const).find(
    (suit) => suitLength(ctx, suit) >= 6,
  );
  if (sixCardMajor !== undefined && rangeHolds(nt.naturalMajor.hcp, points)) {
    return tryCall(
      legal,
      makeBid(3, sixCardMajor),
      nt.naturalMajor.explanation,
      oob,
    );
  }
  if (rangeHolds(nt.inviteTwoNotrump.hcp, points)) {
    return tryCall(
      legal,
      makeBid(2, "NT"),
      nt.inviteTwoNotrump.explanation,
      oob,
    );
  }
  if (rangeHolds(nt.gameThreeNotrump.hcp, points)) {
    return tryCall(
      legal,
      makeBid(3, "NT"),
      nt.gameThreeNotrump.explanation,
      oob,
    );
  }
  return outOfBook(table);
}

function respondToTwoNotrump(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const nt = table.notrump.overTwoNotrump;
  const fourCardMajor = (["♥", "♠"] as const).find(
    (suit) => suitLength(ctx, suit) >= 4,
  );
  if (fourCardMajor !== undefined) {
    return tryCall(legal, makeBid(3, "♣"), nt.stayman.explanation, () =>
      outOfBook(table),
    );
  }
  if (rangeHolds(nt.game.hcp, ctx.hcp)) {
    return tryCall(legal, makeBid(3, "NT"), nt.game.explanation, () =>
      outOfBook(table),
    );
  }
  return pass("no major and no game values over 2NT");
}

/**
 * Enemy interference between partner's opening and my response: apply
 * the rules that still fit — here only the single raise — else the
 * out-of-book pass (spec §5.7 note).
 */
function respondOverInterference(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const opening = ctx.firstBid;
  if (opening === null || opening.call.type !== "bid") {
    return outOfBook(table);
  }
  const opened = opening.call.strain;
  if (opened === "NT") {
    return outOfBook(table);
  }
  const openedSuit: Suit = opened;
  const support = suitLength(ctx, openedSuit);
  const needed = openedSuit === "♥" || openedSuit === "♠" ? 3 : 4;
  const raise = makeBid(2, openedSuit);
  if (
    support >= needed &&
    rangeHolds(table.responses.singleRaiseMajor.hcp, ctx.hcp) &&
    isLegal(legal, raise)
  ) {
    return {
      call: raise,
      explanation: `${table.responses.singleRaiseMajor.explanation} — over the interference`,
    };
  }
  return outOfBook(table);
}

// ---------------------------------------------------------------------------
// The responder's final beat (spec §5.3, §5.4, §5.5, §5.6, §5.9)
// ---------------------------------------------------------------------------

function responderFinalBeat(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  if (ctx.interference.length > 0) {
    return outOfBook(table);
  }
  const myResponse = ctx.myNonPass[0];
  const partnerLatest = ctx.partnerNonPass.at(-1);
  if (myResponse === undefined || partnerLatest === undefined) {
    return outOfBook(table);
  }
  if (myResponse.call.type !== "bid" || partnerLatest.call.type !== "bid") {
    return outOfBook(table);
  }

  // Blackwood when the book allows it (spec §5.8), before the default
  // pass, so slam-worthy hands reach the tail.
  const blackwood = blackwoodDecision(ctx, legal, table);
  if (blackwood !== null) {
    return blackwood;
  }

  const askLevel = myResponse.call.level;
  const askStrain = myResponse.call.strain;

  // Stayman follow-ups (spec §5.5).
  if (askLevel === 2 && askStrain === "♣") {
    return staymanFollowUp(ctx, table, legal, partnerLatest, false);
  }
  if (askLevel === 3 && askStrain === "♣") {
    // Stayman over 2NT (or the strong 2♣ opener's 2NT): one level up,
    // effectively game-forcing (spec §5.5).
    return staymanFollowUp(ctx, table, legal, partnerLatest, true);
  }

  // Over 2♣–2♦–2NT: treat opener's 2NT as a 2NT opening (spec §5.6).
  if (
    askLevel === 2 &&
    askStrain === "♦" &&
    partnerLatest.call.level === 2 &&
    partnerLatest.call.strain === "NT"
  ) {
    return respondToTwoNotrump(ctx, table, legal);
  }

  // Over the strong 2♣ opener's long suit: single raise or pass (§5.6).
  if (askLevel === 2 && askStrain === "♦") {
    const partnerSuit = bidStrain(partnerLatest);
    if (partnerSuit === null) {
      return outOfBook(table);
    }
    if (
      suitLength(ctx, partnerSuit) >= 3 &&
      rangeHolds(table.strongTwoClub.responderRaise.hcp, ctx.hcp)
    ) {
      const level = lowestLegalLevel(legal, partnerSuit);
      if (level !== null) {
        return {
          call: makeBid(level, partnerSuit),
          explanation: table.strongTwoClub.responderRaise.explanation,
        };
      }
    }
    return pass("no raise of the strong suit — pass");
  }

  // Jacoby 2NT final (spec §5.4): convert the artificial 3NT to game;
  // otherwise pass the sign-off (Blackwood was checked above).
  if (askLevel === 2 && askStrain === "NT" && !ctx.passedHand) {
    const openedSuit = openedMajorOf(ctx);
    if (openedSuit === null) {
      return outOfBook(table);
    }
    if (partnerLatest.call.level === 3 && partnerLatest.call.strain === "NT") {
      return tryCall(
        legal,
        makeBid(4, openedSuit),
        table.jacob.responderConvertsThreeNotrump.explanation,
        () => outOfBook(table),
      );
    }
    return pass(table.jacob.responderPassSignoff.explanation);
  }

  // Default: beat four closes the auction with a pass (spec §5.3).
  return pass(table.rebids.beatFourPass.explanation);
}

function staymanFollowUp(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  answer: CallAction,
  gameForcing: boolean,
): BiddingDecision {
  if (answer.call.type !== "bid") {
    return outOfBook(table);
  }
  const nt = table.notrump;
  const oob = () => outOfBook(table);
  const answered = answer.call.strain;
  const fitSuit =
    (answered === "♥" || answered === "♠") && suitLength(ctx, answered) >= 4
      ? answered
      : null;

  if (fitSuit !== null) {
    if (gameForcing) {
      return tryCall(
        legal,
        makeBid(4, fitSuit),
        nt.raiseWithFit.game.explanation,
        oob,
      );
    }
    if (rangeHolds(nt.raiseWithFit.invitational.hcp, ctx.hcp)) {
      return tryCall(
        legal,
        makeBid(3, fitSuit),
        nt.raiseWithFit.invitational.explanation,
        oob,
      );
    }
    if (rangeHolds(nt.raiseWithFit.game.hcp, ctx.hcp)) {
      return tryCall(
        legal,
        makeBid(4, fitSuit),
        nt.raiseWithFit.game.explanation,
        oob,
      );
    }
    return pass("a fit, but no values to raise — pass");
  }
  if (gameForcing) {
    // No fit over the 2NT-based Stayman: 3NT it is.
    return tryCall(
      legal,
      makeBid(3, "NT"),
      nt.gameThreeNotrump.explanation,
      oob,
    );
  }
  if (rangeHolds(nt.inviteTwoNotrump.hcp, ctx.hcp)) {
    return tryCall(
      legal,
      makeBid(2, "NT"),
      nt.inviteTwoNotrump.explanation,
      oob,
    );
  }
  if (rangeHolds(nt.gameThreeNotrump.hcp, ctx.hcp)) {
    return tryCall(
      legal,
      makeBid(3, "NT"),
      nt.gameThreeNotrump.explanation,
      oob,
    );
  }
  return pass("nothing to add over the Stayman answer");
}

/** Partner's opened major — the Jacoby responder's trump suit. */
function openedMajorOf(ctx: AuctionContext): Suit | null {
  const opening = ctx.partnerNonPass[0];
  const strain = opening !== undefined ? bidStrain(opening) : null;
  if (strain === "♥" || strain === "♠") {
    return strain;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Blackwood initiation (spec §5.8)
// ---------------------------------------------------------------------------

function blackwoodDecision(
  ctx: AuctionContext,
  legal: Set<string>,
  table: BiddingTable,
): BiddingDecision | null {
  const ask = makeBid(4, "NT");
  if (!isLegal(legal, ask)) {
    return null;
  }
  if (ctx.interference.length > 0 || ctx.anyDouble) {
    return null;
  }
  const trumps = agreedFitStrain(ctx);
  if (trumps === null) {
    return null;
  }
  if (SUITS.some((suit) => suitLength(ctx, suit) === 0)) {
    return null; // the asker holds no void
  }
  const estimate = ctx.hcp + partnerShownMax(ctx, table);
  if (estimate < table.blackwood.combinedHcpMinimum) {
    return null;
  }
  return {
    call: ask,
    explanation: `${table.blackwood.initiation.explanation} (an estimated ${estimate}+ combined)`,
  };
}

/**
 * The agreed trump fit: a strain both of us bid, or the Jacoby 2NT
 * response agreeing the opener's major without naming it.
 */
function agreedFitStrain(ctx: AuctionContext): Suit | null {
  const myStrains = new Set(
    ctx.myNonPass.map(bidStrain).filter((s): s is Suit => s !== null),
  );
  const partnerStrains = new Set(
    ctx.partnerNonPass.map(bidStrain).filter((s): s is Suit => s !== null),
  );
  const opening = ctx.partnerNonPass[0];
  const jacob = ctx.myNonPass.some(
    (entry) =>
      entry.call.type === "bid" &&
      entry.call.level === 2 &&
      entry.call.strain === "NT",
  );
  const openerMajor =
    opening !== undefined &&
    opening.call.type === "bid" &&
    opening.call.level === 1 &&
    jacob
      ? bidStrain(opening)
      : null;
  if (openerMajor === "♥" || openerMajor === "♠") {
    return openerMajor;
  }
  for (const suit of SUITS) {
    if (myStrains.has(suit) && partnerStrains.has(suit)) {
      return suit;
    }
  }
  return null;
}

/**
 * Partner's book maximum for the ≥ 33 estimate — a documented choice:
 * the estimator sums my HCP with the top of the range partner's calls
 * show. A Jacoby sign-off refines the opening range (spec §5.4), and a
 * raise of the agreed fit tops out at the invite's 18 or game's 21.
 */
function partnerShownMax(ctx: AuctionContext, table: BiddingTable): number {
  const shown = table.shownStrength;
  const partnerCalls = ctx.partnerNonPass;
  const opening = partnerCalls[0];
  if (opening === undefined || opening.call.type !== "bid") {
    return shown.defaultRange.max ?? 0;
  }
  const myFirst = ctx.myNonPass[0];
  const latest = partnerCalls.at(-1);
  const latestBid =
    latest !== undefined && latest.call.type === "bid" ? latest.call : null;

  const jacoby =
    myFirst !== undefined &&
    myFirst.call.type === "bid" &&
    myFirst.call.level === 2 &&
    myFirst.call.strain === "NT";
  if (jacoby && latestBid !== null) {
    const openedSuit = bidStrain(opening);
    if (
      latestBid.level === 4 &&
      openedSuit !== null &&
      latestBid.strain === openedSuit
    ) {
      return 15; // the 4M sign-off shows the minimum (§5.4)
    }
    if (latestBid.level === 3 && latestBid.strain === "NT") {
      return 17; // the artificial 3NT shows the medium
    }
    return 21; // 3M or a shape-showing rebid keeps the opening maximum
  }

  const fit = agreedFitStrain(ctx);
  if (fit !== null && latestBid !== null && latestBid.strain === fit) {
    if (latestBid.level === 3) {
      return 18; // the invite over a single raise tops out at 18
    }
    if (latestBid.level === 4) {
      return 21; // a game bid over a limit raise shows 16+
    }
  }

  const { level, strain } = opening.call;
  if (level === 1 && strain === "NT") {
    return shown.openingOneNotrump.max ?? 0;
  }
  if (level === 2 && strain === "NT") {
    return shown.openingTwoNotrump.max ?? 0;
  }
  if (level === 2 && strain === "♣") {
    return shown.strongTwoClub.max ?? 0;
  }
  const partnerOpened = ctx.firstBid?.seat === ctx.partner;
  if (!partnerOpened) {
    return shown.overcall.max ?? 0;
  }
  if (level === 1) {
    return shown.openingOneSuit.max ?? 0;
  }
  return shown.defaultRange.max ?? 0;
}

// ---------------------------------------------------------------------------
// The opener and her rebids (spec §5.3 / §5.4 / §5.5 / §5.6)
// ---------------------------------------------------------------------------

function decideAsOpener(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const firstBid = ctx.firstBid;
  if (firstBid === null || firstBid.call.type !== "bid") {
    return outOfBook(table);
  }
  const response = ctx.partnerNonPass[0];
  if (response === undefined || ctx.interference.length > 0) {
    return outOfBook(table);
  }
  if (response.call.type !== "bid") {
    return outOfBook(table);
  }

  const partnerPassedFirst = ctx.calls
    .slice(0, ctx.calls.indexOf(firstBid))
    .some((entry) => entry.seat === ctx.partner && entry.call.type === "pass");
  const { level, strain } = firstBid.call;

  // Strong 2♣ over the waiting 2♦ (spec §5.6).
  if (level === 2 && strain === "♣") {
    return strongTwoClubRebid(ctx, table, legal);
  }

  // Stayman answers over the 1NT and 2NT openings (spec §5.5).
  if ((level === 1 || level === 2) && strain === "NT") {
    if (
      (response.call.level === 2 || response.call.level === 3) &&
      response.call.strain === "♣"
    ) {
      // The answer sits at the ask's own level: 2x over 1NT, 3x over 2NT.
      return staymanAnswer(ctx, table, legal, response.call.level);
    }
    // Other NT-opening follow-ups are unpinned — out of book.
    return outOfBook(table);
  }

  if (level !== 1 || strain === "NT") {
    return outOfBook(table);
  }
  const opened: Suit = strain;

  // Jacoby 2NT from an unpassed responder (spec §5.4); a passed
  // responder's 2NT is natural and has no pinned opener action.
  if (
    (opened === "♥" || opened === "♠") &&
    response.call.level === 2 &&
    response.call.strain === "NT"
  ) {
    if (partnerPassedFirst) {
      return outOfBook(table);
    }
    return jacobyOpenerRebid(ctx, table, legal, opened);
  }

  return openerRebid(ctx, table, legal, opened, response);
}

function staymanAnswer(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  answerLevel: number,
): BiddingDecision {
  const oob = () => outOfBook(table);
  if (suitLength(ctx, "♥") >= 4) {
    return tryCall(
      legal,
      makeBid(answerLevel, "♥"),
      table.notrump.answerHearts.explanation,
      oob,
    );
  }
  if (suitLength(ctx, "♠") >= 4) {
    return tryCall(
      legal,
      makeBid(answerLevel, "♠"),
      table.notrump.answerSpades.explanation,
      oob,
    );
  }
  return tryCall(
    legal,
    makeBid(answerLevel, "♦"),
    table.notrump.answerNoMajor.explanation,
    oob,
  );
}

function strongTwoClubRebid(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const oob = () => outOfBook(table);
  if (
    isBalancedView(ctx) &&
    rangeHolds(table.strongTwoClub.rebidTwoNotrump.hcp, ctx.hcp)
  ) {
    return tryCall(
      legal,
      makeBid(2, "NT"),
      table.strongTwoClub.rebidTwoNotrump.explanation,
      oob,
    );
  }
  let best: Suit | null = null;
  for (const suit of SUITS) {
    if (
      suitLength(ctx, suit) >= 5 &&
      (best === null || suitLength(ctx, suit) > suitLength(ctx, best))
    ) {
      best = suit;
    }
  }
  if (best !== null) {
    const level = best === "♥" || best === "♠" ? 2 : 3;
    return tryCall(
      legal,
      makeBid(level, best),
      table.strongTwoClub.rebidLongSuit.explanation,
      oob,
    );
  }
  return outOfBook(table);
}

function jacobyOpenerRebid(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  trump: Suit,
): BiddingDecision {
  const rebids = table.jacob.openerRebids;
  const oob = () => outOfBook(table);

  // Shape first: singleton/void, then the good second suit (spec §5.4).
  const shortSuit = SUITS.find(
    (suit) => suit !== trump && suitLength(ctx, suit) <= 1,
  );
  if (shortSuit !== undefined) {
    return tryCall(
      legal,
      makeBid(3, shortSuit),
      rebids.shortSuit.explanation,
      oob,
    );
  }
  const second = SUITS.find((suit) => {
    const cards = ctx.suits[suit];
    if (suit === trump || cards === undefined || cards.length < 5) {
      return false;
    }
    const top = cards[0];
    return (
      top !== undefined &&
      (top.rank === "A" || top.rank === "K" || top.rank === "Q") &&
      isSequential(cards.slice(0, 3))
    );
  });
  if (second !== undefined) {
    return tryCall(
      legal,
      makeBid(4, second),
      rebids.goodSecondSuit.explanation,
      oob,
    );
  }
  if (rangeHolds(rebids.maximumThreeMajor.hcp, ctx.hcp)) {
    return tryCall(
      legal,
      makeBid(3, trump),
      rebids.maximumThreeMajor.explanation,
      oob,
    );
  }
  if (rangeHolds(rebids.mediumThreeNotrump.hcp, ctx.hcp)) {
    return tryCall(
      legal,
      makeBid(3, "NT"),
      rebids.mediumThreeNotrump.explanation,
      oob,
    );
  }
  return tryCall(
    legal,
    makeBid(4, trump),
    rebids.minimumFourMajor.explanation,
    oob,
  );
}

function isSequential(cards: readonly Card[]): boolean {
  for (let i = 1; i < cards.length; i++) {
    const upper = cards[i - 1];
    const lower = cards[i];
    if (
      upper === undefined ||
      lower === undefined ||
      rankIndex(upper.rank) - rankIndex(lower.rank) !== 1
    ) {
      return false;
    }
  }
  return true;
}

function openerRebid(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
  opened: Suit,
  response: CallAction,
): BiddingDecision {
  if (response.call.type !== "bid") {
    return outOfBook(table);
  }
  const rebids = table.rebids;
  const points = ctx.hcp;
  const { level: responseLevel, strain: responseStrain } = response.call;
  const oob = () => outOfBook(table);
  const mediumOrBetter =
    rangeHolds(rebids.medium, points) || rangeHolds(rebids.maximum, points);

  // Partner raised my suit: single raise or limit raise (spec §5.3).
  if (responseStrain === opened) {
    if (responseLevel === 3) {
      if (rangeHolds(rebids.overLimitRaise.pass.hcp, points)) {
        return pass(rebids.overLimitRaise.pass.explanation);
      }
      return tryCall(
        legal,
        makeBid(4, opened),
        rebids.overLimitRaise.game.explanation,
        oob,
      );
    }
    if (responseLevel === 2) {
      if (rangeHolds(rebids.overSingleRaise.pass.hcp, points)) {
        return pass(rebids.overSingleRaise.pass.explanation);
      }
      if (rangeHolds(rebids.overSingleRaise.invite.hcp, points)) {
        return tryCall(
          legal,
          makeBid(3, opened),
          rebids.overSingleRaise.invite.explanation,
          oob,
        );
      }
      return tryCall(
        legal,
        makeBid(4, opened),
        rebids.overSingleRaise.game.explanation,
        oob,
      );
    }
    return outOfBook(table);
  }

  // Partner responded 1NT (6–10): rebid the 6-card suit or show a new
  // one; the 1NT rebid itself is unavailable over partner's 1NT.
  if (responseStrain === "NT") {
    if (responseLevel !== 1) {
      return outOfBook(table);
    }
    if (suitLength(ctx, opened) >= 6) {
      const cheapest = lowestLegalLevel(legal, opened);
      if (cheapest !== null) {
        return tryCall(
          legal,
          makeBid(cheapest, opened),
          rebids.rebidOwnSuit.explanation,
          oob,
        );
      }
    }
    const second = cheapestNewSuit(ctx, legal, opened, points, table);
    if (second !== null) {
      return {
        call: makeBid(second.level, second.suit),
        explanation: second.explanation,
      };
    }
    if (isBalancedView(ctx) && rangeHolds(rebids.twoNotrumpRebid.hcp, points)) {
      return tryCall(
        legal,
        makeBid(2, "NT"),
        rebids.twoNotrumpRebid.explanation,
        oob,
      );
    }
    return outOfBook(table);
  }

  // Partner responded a new suit, forcing one round: the §5.3 order.
  const responseSuit = responseStrain;

  const oneLevel = cheapestNewSuit(ctx, legal, opened, points, table, 1);
  if (oneLevel !== null) {
    return {
      call: makeBid(1, oneLevel.suit),
      explanation: oneLevel.explanation,
    };
  }

  const twoLevel = cheapestNewSuit(ctx, legal, opened, points, table, 2);
  if (twoLevel !== null && twoLevel.level === 2) {
    return {
      call: makeBid(2, twoLevel.suit),
      explanation: twoLevel.explanation,
    };
  }

  if (suitLength(ctx, opened) >= 6) {
    const cheapest = lowestLegalLevel(legal, opened);
    if (cheapest !== null) {
      const chosen = mediumOrBetter
        ? makeBid(cheapest + 1, opened)
        : makeBid(cheapest, opened);
      return tryCall(legal, chosen, rebids.rebidOwnSuit.explanation, oob);
    }
  }

  if (suitLength(ctx, responseSuit) >= 4) {
    const cheapest = lowestLegalLevel(legal, responseSuit);
    if (cheapest !== null) {
      const chosen = mediumOrBetter
        ? makeBid(cheapest + 1, responseSuit)
        : makeBid(cheapest, responseSuit);
      return tryCall(legal, chosen, rebids.raiseResponderSuit.explanation, oob);
    }
  }

  if (isBalancedView(ctx) && rangeHolds(rebids.twoNotrumpRebid.hcp, points)) {
    return tryCall(
      legal,
      makeBid(2, "NT"),
      rebids.twoNotrumpRebid.explanation,
      oob,
    );
  }
  if (isBalancedView(ctx) && rangeHolds(rebids.oneNotrumpRebid.hcp, points)) {
    return tryCall(
      legal,
      makeBid(1, "NT"),
      rebids.oneNotrumpRebid.explanation,
      oob,
    );
  }
  return outOfBook(table);
}

interface NewSuitBid {
  readonly level: number;
  readonly suit: Suit;
  readonly explanation: string;
}

/**
 * The cheapest legal new-suit bid, longest first and up the line on
 * ties; a 2-level bid only with 16+ (spec §5.3).
 */
function cheapestNewSuit(
  ctx: AuctionContext,
  legal: Set<string>,
  opened: Suit,
  points: number,
  table: BiddingTable,
  maxLevel = 2,
): NewSuitBid | null {
  let best: NewSuitBid | null = null;
  for (const suit of STRAINS) {
    if (suit === "NT" || suit === opened || suitLength(ctx, suit) < 4) {
      continue;
    }
    for (let level = 1; level <= maxLevel; level++) {
      if (!legal.has(`bid:${level}${suit}`)) {
        continue;
      }
      const spec =
        level === 1
          ? table.rebids.newSuitOneLevel
          : table.rebids.newSuitTwoLevel;
      if (level === 2 && !rangeHolds(spec.hcp, points)) {
        break;
      }
      if (best === null || suitLength(ctx, suit) > suitLength(ctx, best.suit)) {
        best = { level, suit, explanation: spec.explanation };
      }
      break;
    }
  }
  return best;
}

function lowestLegalLevel(legal: Set<string>, suit: Suit): number | null {
  for (let level = 1; level <= 7; level++) {
    if (legal.has(`bid:${level}${suit}`)) {
      return level;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Overcalls and advancer (spec §5.7)
// ---------------------------------------------------------------------------

function decideAsCompetitor(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  if (ctx.partnerNonPass.length > 0) {
    return ctx.myNonPass.length === 0
      ? advance(ctx, table, legal)
      : outOfBook(table);
  }
  if (ctx.myNonPass.length > 0) {
    return outOfBook(table);
  }
  return overcall(ctx, table, legal);
}

function overcall(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const overcalls = table.overcalls;
  const points = ctx.hcp;
  const oob = () => outOfBook(table);

  // 1NT overcall: 15–18 balanced with a stopper in their suit.
  const theirSuit = theirOpenedSuit(ctx);
  if (
    theirSuit !== null &&
    isBalancedView(ctx) &&
    rangeHolds(overcalls.oneNotrump.hcp, points) &&
    hasStopper(ctx.suits[theirSuit] ?? [])
  ) {
    return tryCall(
      legal,
      makeBid(1, "NT"),
      overcalls.oneNotrump.explanation,
      oob,
    );
  }

  // Suit overcalls: the longest suit clearing the quality gate for the
  // level it must be bid at (7 at the 1 level, 8 at the 2).
  let best: { suit: Suit; level: number } | null = null;
  for (const suit of SUITS) {
    const cards = ctx.suits[suit];
    if (cards === undefined || cards.length < 5) {
      continue;
    }
    const level = lowestLegalLevel(legal, suit);
    if (level === null || level > 2) {
      continue;
    }
    const spec = level === 1 ? overcalls.oneLevel : overcalls.twoLevel;
    if (!rangeHolds(spec.hcp, points)) {
      continue;
    }
    const quality = suitQuality(cards);
    const needed = level === 1 ? 7 : 8;
    if (quality < needed) {
      continue;
    }
    if (
      best === null ||
      cards.length > (ctx.suits[best.suit]?.length ?? 0) ||
      (cards.length === (ctx.suits[best.suit]?.length ?? 0) &&
        HIGHER_FIRST.indexOf(suit) > HIGHER_FIRST.indexOf(best.suit))
    ) {
      best = { suit, level };
    }
  }
  if (best !== null) {
    const spec = best.level === 1 ? overcalls.oneLevel : overcalls.twoLevel;
    return tryCall(
      legal,
      makeBid(best.level, best.suit),
      spec.explanation,
      oob,
    );
  }
  return pass(overcalls.passExplanation);
}

function advance(
  ctx: AuctionContext,
  table: BiddingTable,
  legal: Set<string>,
): BiddingDecision {
  const advancer = table.overcalls.advancer;
  const overcall = ctx.partnerNonPass[0];
  const overcallSuit = overcall !== undefined ? bidStrain(overcall) : null;
  if (overcallSuit === null) {
    return outOfBook(table);
  }
  const oob = () => outOfBook(table);
  const support = suitLength(ctx, overcallSuit);

  if (support >= 4) {
    const raise = lowestLegalLevel(legal, overcallSuit);
    if (raise !== null) {
      return tryCall(
        legal,
        makeBid(raise + 1, overcallSuit),
        advancer.raiseFourCard.explanation,
        oob,
      );
    }
  }
  if (support >= 3 && rangeHolds(advancer.raiseThreeCard.hcp, ctx.hcp)) {
    const raise = lowestLegalLevel(legal, overcallSuit);
    if (raise !== null) {
      return tryCall(
        legal,
        makeBid(raise, overcallSuit),
        advancer.raiseThreeCard.explanation,
        oob,
      );
    }
  }

  if (isBalancedView(ctx) && rangeHolds(advancer.twoNotrump.hcp, ctx.hcp)) {
    return tryCall(
      legal,
      makeBid(2, "NT"),
      advancer.twoNotrump.explanation,
      oob,
    );
  }
  const theirSuit = theirOpenedSuit(ctx);
  if (
    theirSuit !== null &&
    rangeHolds(advancer.oneNotrump.hcp, ctx.hcp) &&
    hasStopper(ctx.suits[theirSuit] ?? [])
  ) {
    return tryCall(
      legal,
      makeBid(1, "NT"),
      advancer.oneNotrump.explanation,
      oob,
    );
  }

  // Own 5+ suit, non-forcing, at the cheapest level.
  const own = bestPreemptSuit(ctx, 5, false);
  if (own !== null) {
    const level = lowestLegalLevel(legal, own);
    if (level !== null) {
      return tryCall(
        legal,
        makeBid(level, own),
        advancer.ownSuit.explanation,
        oob,
      );
    }
  }
  return pass(table.overcalls.passExplanation);
}

/** The suit the opponents opened, when they opened a suit. */
function theirOpenedSuit(ctx: AuctionContext): Suit | null {
  const firstBid = ctx.firstBid;
  if (firstBid === null || firstBid.call.type !== "bid") {
    return null;
  }
  return firstBid.call.strain === "NT" ? null : firstBid.call.strain;
}

/** A stopper: an ace, a guarded king or queen, or a fourth-card jack. */
function hasStopper(cards: readonly Card[]): boolean {
  const top = cards[0];
  if (top === undefined) {
    return false;
  }
  if (top.rank === "A") {
    return true;
  }
  if (top.rank === "K" && cards.length >= 2) {
    return true;
  }
  if (top.rank === "Q" && cards.length >= 3) {
    return true;
  }
  if (top.rank === "J" && cards.length >= 4) {
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// New-suit helpers for responses
// ---------------------------------------------------------------------------

/**
 * A 4+ card new suit biddable at `level`, up the line (spec §5.2):
 * longest first, ties to the cheaper strain.
 */
function newSuitAtLevel(
  ctx: AuctionContext,
  legal: Set<string>,
  opened: Suit,
  level: number,
): Suit | null {
  let best: Suit | null = null;
  for (const suit of STRAINS) {
    if (suit === "NT" || suit === opened || suitLength(ctx, suit) < 4) {
      continue;
    }
    if (!legal.has(`bid:${level}${suit}`)) {
      continue;
    }
    if (
      best === null ||
      suitLength(ctx, suit) > suitLength(ctx, best) ||
      (suitLength(ctx, suit) === suitLength(ctx, best) &&
        STRAINS.indexOf(suit) < STRAINS.indexOf(best))
    ) {
      best = suit;
    }
  }
  return best;
}

/** A 5+ card new suit first biddable at the 3 level (the jump shift). */
function jumpShiftSuit(
  ctx: AuctionContext,
  legal: Set<string>,
  opened: Suit,
): Suit | null {
  let best: Suit | null = null;
  for (const suit of STRAINS) {
    if (suit === "NT" || suit === opened || suitLength(ctx, suit) < 5) {
      continue;
    }
    if (!legal.has(`bid:3${suit}`)) {
      continue;
    }
    if (best === null || suitLength(ctx, suit) > suitLength(ctx, best)) {
      best = suit;
    }
  }
  return best;
}
