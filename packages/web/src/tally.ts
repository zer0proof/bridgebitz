/**
 * The completed-rubber tally (ADR-0001's persistence scope, v1 step ⑧):
 * a lightweight localStorage append — won/lost and final scores — one
 * entry per rubber played to its end. Abandoned rubbers append nothing
 * (no unfinished-rubber bonuses in v1). Parsing is defensive: a
 * corrupted or missing entry never blocks the table.
 */

import type { Scoresheet, Side } from "@bridgebitz/engine";

/** One completed rubber, from the human's perspective (South = N-S). */
export interface TallyEntry {
  readonly winner: Side;
  readonly ns: number;
  readonly ew: number;
}

const KEY = "bridgebitz:rubber-tally";

export function readTally(): TallyEntry[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return []; // storage unavailable — the rubber plays on without a tally
  }
  if (raw === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isTallyEntry);
  } catch {
    return [];
  }
}

export function appendTally(entry: TallyEntry): void {
  const all = readTally();
  all.push(entry);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage unavailable — this rubber simply goes unrecorded
  }
}

function isTallyEntry(value: unknown): value is TallyEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { winner, ns, ew } = value as Record<string, unknown>;
  return (
    (winner === "NS" || winner === "EW") &&
    typeof ns === "number" &&
    typeof ew === "number"
  );
}

/** Both sides' final scores: every below- and above-the-line point. */
export function sheetTotals(sheet: Scoresheet): { NS: number; EW: number } {
  let ns = 0;
  let ew = 0;
  for (const game of sheet.games) {
    for (const entry of game.belowLine) {
      if (entry.side === "NS") {
        ns += entry.points;
      } else {
        ew += entry.points;
      }
    }
  }
  for (const entry of sheet.aboveLine) {
    if (entry.side === "NS") {
      ns += entry.points;
    } else {
      ew += entry.points;
    }
  }
  return { NS: ns, EW: ew };
}

/** The human's won/lost record over the tally. */
export function tallySummary(entries: readonly TallyEntry[]): {
  played: number;
  won: number;
  lost: number;
} {
  let won = 0;
  for (const entry of entries) {
    if (entry.winner === "NS") {
      won += 1;
    }
  }
  return { played: entries.length, won, lost: entries.length - won };
}
