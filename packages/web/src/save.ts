/**
 * The live-rubber autosave (ADR-0001's persistence scope, v1 step ⑩):
 * `(seed, action log, scoresheet)` in localStorage, rewritten after
 * every action, resumed by replay on the next load. The log is the
 * truth; the scoresheet rides along as the consistency check
 * `resumeRubber` holds the replay against. Completed rubbers never
 * live here (the store clears the save when the rubber ends — the
 * tally is their record); parsing is defensive, and a corrupted or
 * unavailable save never blocks the table.
 */

import type { RubberSave } from "@bridgebitz/engine";

const KEY = "bridgebitz:rubber-save";

export function readSave(): RubberSave | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return null; // storage unavailable — a fresh rubber is dealt
  }
  if (raw === null) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isSaveShaped(parsed)) {
    return null;
  }
  return parsed;
}

export function writeSave(save: RubberSave): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // storage unavailable — this rubber plays on unsaved
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage unavailable — nothing to clear
  }
}

/**
 * Shallow shape check only: `resumeRubber` is the real validator (it
 * replays the log and throws if the replay does not reproduce the
 * saved scoresheet), and the store catches that throw and deals fresh.
 */
function isSaveShaped(value: unknown): value is RubberSave {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { seed, log, scoresheet } = value as Record<string, unknown>;
  return (
    typeof seed === "string" &&
    Array.isArray(log) &&
    typeof scoresheet === "object" &&
    scoresheet !== null &&
    Array.isArray((scoresheet as Record<string, unknown>).games) &&
    Array.isArray((scoresheet as Record<string, unknown>).aboveLine)
  );
}
