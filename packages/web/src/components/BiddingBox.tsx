/**
 * The two-step bidding box (spec §6, ADR-0002 item 2): level, then
 * strain, plus Pass / X / XX, docked at the very bottom of the screen
 * below South's cards so the center auction and the whole hand stay
 * visible while entering a bid. Dimmed with `aria-disabled` until it is
 * South's turn; arrow keys navigate within each step group, Enter/Space
 * picks, Escape backs out the chosen level, and focus returns here on
 * South's turn.
 */

import {
  bid,
  type Call,
  DOUBLE,
  PASS,
  REDOUBLE,
  STRAINS,
  type Strain,
} from "@bridgebitz/engine";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { levelWord, STRAIN_NAME } from "../labels";
import { useTable } from "../store";
import { SuitGlyph } from "./SuitIcon";

const LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;

function sameCall(a: Call, b: Call): boolean {
  if (a.type !== b.type) {
    return false;
  }
  return (
    a.type !== "bid" ||
    (b.type === "bid" && a.level === b.level && a.strain === b.strain)
  );
}

function nextIndex(index: number, length: number, key: string): number | null {
  if (key === "ArrowRight" || key === "ArrowDown") {
    return (index + 1) % length;
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return (index - 1 + length) % length;
  }
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return length - 1;
  }
  return null;
}

export function BiddingBox() {
  const phase = useTable((s) => s.phase);
  const actor = useTable((s) => s.actor);
  const legalCalls = useTable((s) => s.legalCalls);
  const submit = useTable((s) => s.call);

  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [levelFocus, setLevelFocus] = useState(0);
  const [strainFocus, setStrainFocus] = useState(0);
  const levelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const strainRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const passRef = useRef<HTMLButtonElement | null>(null);
  const wasTurn = useRef(false);

  const turn = phase === "auction" && actor === "S";
  const isLegal = (call: Call) =>
    legalCalls.some((legal) => sameCall(legal, call));
  const legalLevel = (level: number) =>
    STRAINS.some((strain) => isLegal(bid(level, strain)));
  const legalStrain = (strain: Strain) =>
    selectedLevel !== null && isLegal(bid(selectedLevel, strain));
  const anyLegalBid = LEVELS.some(legalLevel);

  /** Focus comes back to the box whenever South is to call. */
  useEffect(() => {
    if (turn && !wasTurn.current) {
      const target: HTMLElement | null = anyLegalBid
        ? (levelRefs.current[levelFocus] ?? null)
        : passRef.current;
      target?.focus();
    }
    wasTurn.current = turn;
  }, [turn, anyLegalBid, levelFocus]);

  function submitCall(call: Call) {
    if (!turn || !isLegal(call)) {
      return;
    }
    setSelectedLevel(null);
    submit(call);
    // Keep focus in the box (it becomes aria-disabled, not disabled).
    (anyLegalBid ? levelRefs.current[levelFocus] : passRef.current)?.focus();
  }

  function chooseLevel(index: number) {
    const level = LEVELS[index];
    if (!turn || level === undefined || !legalLevel(level)) {
      return;
    }
    const firstStrain = STRAINS.findIndex((strain) =>
      isLegal(bid(level, strain)),
    );
    setSelectedLevel(level);
    setLevelFocus(index);
    setStrainFocus(Math.max(0, firstStrain));
    strainRefs.current[Math.max(0, firstStrain)]?.focus();
  }

  function onActivateKeyDown(event: KeyboardEvent, action: () => void) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  }

  function onLevelKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      onActivateKeyDown(event, () => chooseLevel(index));
      return;
    }
    const next = nextIndex(index, LEVELS.length, event.key);
    if (next === null) {
      return;
    }
    event.preventDefault();
    setLevelFocus(next);
    levelRefs.current[next]?.focus();
  }

  function onStrainKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      const strain = STRAINS[index];
      if (strain !== undefined && selectedLevel !== null) {
        onActivateKeyDown(event, () => submitCall(bid(selectedLevel, strain)));
      }
      return;
    }
    const next = nextIndex(index, STRAINS.length, event.key);
    if (next === null) {
      return;
    }
    event.preventDefault();
    setStrainFocus(next);
    strainRefs.current[next]?.focus();
  }

  function onBoxKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && selectedLevel !== null) {
      event.preventDefault();
      setSelectedLevel(null);
      levelRefs.current[levelFocus]?.focus();
    }
  }

  return (
    <section
      className={`bidding-box${turn ? " your-turn" : ""}`}
      aria-label="Bidding box"
      aria-disabled={!turn}
      onKeyDown={onBoxKeyDown}
    >
      <p className="bid-hint" aria-hidden="true">
        Level → Strain
      </p>
      <fieldset className="bid-group">
        <legend className="sr-only">Choose a level</legend>
        {LEVELS.map((level, index) => {
          const enabled = turn && legalLevel(level);
          return (
            <button
              key={level}
              ref={(node) => {
                levelRefs.current[index] = node;
              }}
              type="button"
              className={`bid-btn level-btn${selectedLevel === level ? " chosen" : ""}`}
              aria-disabled={!enabled}
              aria-pressed={selectedLevel === level}
              tabIndex={levelFocus === index ? 0 : -1}
              onClick={() => chooseLevel(index)}
              onKeyDown={(event) => onLevelKeyDown(event, index)}
            >
              <span aria-hidden="true">{level}</span>
              <span className="sr-only">{levelWord(level)}</span>
            </button>
          );
        })}
      </fieldset>
      <fieldset className="bid-group">
        <legend className="sr-only">Choose a strain</legend>
        {STRAINS.map((strain, index) => {
          const enabled = turn && legalStrain(strain);
          return (
            <button
              key={strain}
              ref={(node) => {
                strainRefs.current[index] = node;
              }}
              type="button"
              className={`bid-btn strain-btn${selectedLevel === null ? " unchosen" : ""}`}
              aria-disabled={!enabled}
              tabIndex={
                selectedLevel !== null && strainFocus === index ? 0 : -1
              }
              onClick={() => {
                if (selectedLevel !== null) {
                  submitCall(bid(selectedLevel, strain));
                }
              }}
              onKeyDown={(event) => onStrainKeyDown(event, index)}
            >
              {strain === "NT" ? (
                <span aria-hidden="true" className="bid-nt">
                  NT
                </span>
              ) : (
                <SuitGlyph
                  suit={strain}
                  className={`bid-suit${strain === "♦" || strain === "♥" ? " red" : ""}`}
                />
              )}
              <span className="sr-only">{STRAIN_NAME[strain]}</span>
            </button>
          );
        })}
      </fieldset>
      <fieldset className="bid-group bid-actions">
        <legend className="sr-only">Other calls</legend>
        <button
          ref={passRef}
          type="button"
          className="bid-btn action-btn"
          aria-disabled={!(turn && isLegal(PASS))}
          onClick={() => submitCall(PASS)}
          onKeyDown={(event) =>
            onActivateKeyDown(event, () => submitCall(PASS))
          }
        >
          <span aria-hidden="true">Pass</span>
          <span className="sr-only">pass</span>
        </button>
        <button
          type="button"
          className="bid-btn action-btn"
          aria-disabled={!(turn && isLegal(DOUBLE))}
          onClick={() => submitCall(DOUBLE)}
          onKeyDown={(event) =>
            onActivateKeyDown(event, () => submitCall(DOUBLE))
          }
        >
          <span aria-hidden="true">X</span>
          <span className="sr-only">double</span>
        </button>
        <button
          type="button"
          className="bid-btn action-btn"
          aria-disabled={!(turn && isLegal(REDOUBLE))}
          onClick={() => submitCall(REDOUBLE)}
          onKeyDown={(event) =>
            onActivateKeyDown(event, () => submitCall(REDOUBLE))
          }
        >
          <span aria-hidden="true">XX</span>
          <span className="sr-only">redouble</span>
        </button>
      </fieldset>
    </section>
  );
}
