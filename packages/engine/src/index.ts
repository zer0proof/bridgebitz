/**
 * Bridge Bitz engine — headless, deterministic rubber-bridge state machine.
 *
 * Pure TypeScript, free of any DOM or UI dependency: this package never
 * imports browser globals (enforced structurally — `tsconfig.json` exposes
 * no DOM type libraries, so any accidental DOM usage fails `tsc`).
 *
 * v1 step ② (ticket #10) shipped the deck, the seeded shuffle, and the
 * auction; step ③ (ticket #11) the rubber scoresheet; step ④ (ticket
 * #12) card play, the full SeatView, undo/redo, and save/resume. Step ⑤
 * (ticket #13) adds the brains — the SAYC-basic bidding tables, the
 * heuristic card play, the pluggable `Brain` contract with gap
 * markers — and the AutoDriver that drives AI seats through the engine.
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
  type AutoDriver,
  type AutoDriverOptions,
  controllerOf,
  createAutoDriver,
} from "./auto-driver";
export {
  type BiddingDecision,
  decideBid,
} from "./bidding-brain";
export {
  type BiddingTable,
  formatRange,
  HIGHER_FIRST,
  type RuleSpec,
  SAYC_BASIC,
} from "./bidding-table";
export {
  type BasicBrain,
  type Brain,
  type BrainConfig,
  createBrain,
  type GapRecord,
} from "./brain";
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
  areTouching,
  bySuit,
  cardBeats,
  cheapestWinner,
  HCP_VALUES,
  hcp,
  highestCard,
  interiorSequenceTop,
  isBalanced,
  isGoodSuit,
  isProtected,
  lowestCard,
  QUALITY_HONORS,
  qualityHonorCount,
  rankAt,
  rankIndex,
  type SuitMap,
  suitLength,
  suitQuality,
  topHonorCount,
  topTouchingRun,
} from "./hands";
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
export {
  contractOfAuction,
  decidePlay,
  type PlayDecision,
} from "./play-brain";
export { createRng, type RngSeed } from "./rng";
export {
  createRubber,
  IllegalActionError,
  type Phase,
  type Rubber,
  RubberEngine,
  type RubberSave,
  type RubberScore,
  resumeRubber,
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
