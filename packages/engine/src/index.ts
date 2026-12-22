/**
 * Bridge Bitz engine — headless, deterministic rubber-bridge state machine.
 *
 * Pure TypeScript, free of any DOM or UI dependency: this package never
 * imports browser globals (enforced structurally — `tsconfig.json` exposes
 * no DOM type libraries, so any accidental DOM usage fails `tsc`).
 *
 * v1 step ② (ticket #10) ships the deck, the seeded shuffle, and the
 * auction: `createRubber(seed)`, `legalActions()`, `step(action)`, the
 * append-only `log()`, and per-seat `view()` projections. Rubber scoring
 * (step ③), card play and persistence (step ④), and brains (step ⑤)
 * extend this surface in later PRs.
 */

export {
  type Action,
  type AuctionRecord,
  applyCall,
  bid,
  type Call,
  type CallAction,
  type Contract,
  createAuction,
  DOUBLE,
  type Doubling,
  type LegalAction,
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
export { createRng, type RngSeed } from "./rng";
export {
  createRubber,
  IllegalActionError,
  type Phase,
  type PlayRecord,
  type Rubber,
  RubberEngine,
  type RubberScore,
  type SeatView,
  type StepResult,
} from "./rubber";

export const ENGINE_NAME = "bridgebitz-engine";
