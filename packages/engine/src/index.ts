/**
 * Bridge Bitz engine — headless, deterministic rubber-bridge state machine.
 *
 * Pure TypeScript, free of any DOM or UI dependency: this package never
 * imports browser globals (enforced structurally — `tsconfig.json` exposes
 * no DOM type libraries, so any accidental DOM usage fails `tsc`).
 *
 * v1 step ② (ticket #10) shipped the deck, the seeded shuffle, and the
 * auction; v1 step ③ (ticket #11) adds the rubber scoresheet: ADR-0001's
 * normative scoring tables as pure functions and the structured
 * `Scoresheet` every `Rubber` exposes. Card play and persistence (step
 * ④) and brains (step ⑤) extend this surface in later PRs.
 */

export type {
  Action,
  CallInput,
  LegalAction,
  PlayAction,
  PlayInput,
} from "./action";
export {
  type AuctionRecord,
  applyCall,
  bid,
  type Call,
  type CallAction,
  type Contract,
  createAuction,
  DOUBLE,
  type Doubling,
  legalCalls,
  PASS,
  REDOUBLE,
} from "./auction";
export {
  type Card,
  cardKey,
  DECK_SIZE,
  makeDeck,
  nextSeat,
  partnerOf,
  RANKS,
  type Rank,
  SEATS,
  type Seat,
  type Side,
  STRAINS,
  type Strain,
  SUITS,
  type Suit,
  seatAt,
  sideOf,
  sortHand,
} from "./cards";
export {
  applyPlay,
  createPlay,
  legalCards,
  type PlayedCard,
  type PlayRecord,
  type PlayState,
  TRICKS_PER_DEAL,
  tricksWonBy,
} from "./play";
export { createRng, type RngSeed } from "./rng";
export {
  createRubber,
  IllegalActionError,
  type Phase,
  type Rubber,
  RubberEngine,
  type RubberScore,
  type SeatView,
  type StepResult,
} from "./rubber";
export {
  type AboveLineEntry,
  type AboveLineReason,
  type BelowLineEntry,
  contractPoints,
  createScoresheet,
  type DealResult,
  type GameLine,
  gamesWonIn,
  insultBonus,
  isVulnerable,
  overtrickPoints,
  requiredTricks,
  type Scoresheet,
  scoreDeal,
  slamBonus,
  undertrickPenalty,
} from "./scoring";

export const ENGINE_NAME = "bridgebitz-engine";
