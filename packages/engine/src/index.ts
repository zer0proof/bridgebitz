/**
 * Bridge Bitz engine — headless, deterministic rubber-bridge state machine.
 *
 * Pure TypeScript, free of any DOM or UI dependency: this package never
 * imports browser globals (enforced structurally — `tsconfig.json` exposes
 * no DOM type libraries, so any accidental DOM usage fails `tsc`).
 */

export const ENGINE_NAME = "bridgebitz-engine";

/** A bridge deck holds 52 cards, dealt as four hands of 13. */
export const DECK_SIZE = 52;
