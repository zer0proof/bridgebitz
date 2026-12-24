/**
 * The score modal (spec §6, v1 step ⑧): opens from the top-bar icon
 * with close mechanics (Escape, Close button, focus back to the icon),
 * and auto-opens at the end of every deal as the deal-end
 * interstitial — the deal's full result off the structured scoresheet,
 * acknowledged before the next deal is driven (Escape will not skip
 * acknowledgment). On rubber completion it shows the rubber result and
 * offers a new rubber; abandoning a rubber discards it with no
 * unfinished-rubber bonuses, leaving the completed-rubber tally
 * untouched (ADR-0001).
 */

import type { Side } from "@bridgebitz/engine";
import { useEffect, useRef, useState } from "react";
import { SIDE_NAME } from "../labels";
import { type DealEnd, useTable } from "../store";
import { tallySummary } from "../tally";
import {
  ContractSymbol,
  closedGameBy,
  dealEntries,
  Scorepad,
} from "./Scorepad";

/** The deal's headline: contract, made or down, and the score it produced. */
function DealResult({ dealEnd }: { dealEnd: DealEnd }) {
  const sheet = useTable((s) => s.sheet);
  const { deal, contract, passedOut } = dealEnd;
  const { below, above } = dealEntries(sheet, deal);
  const gameWinner = closedGameBy(sheet, deal);

  if (passedOut) {
    return (
      <div className="deal-result">
        <p className="headline">{`Deal ${deal} passed out`}</p>
        <p className="detail">
          No score — the partscores below the line carry toward the next game.
        </p>
      </div>
    );
  }

  if (contract === null) {
    return null;
  }

  const made = below.length > 0;
  const belowEntry = below[0];
  return (
    <div className="deal-result">
      <p className="headline">
        <ContractSymbol contract={contract} />
        <span aria-hidden="true">{` — ${made ? "made" : "down"}`}</span>
        <span className="sr-only">{made ? " — made" : " — went down"}</span>
      </p>
      {made && belowEntry !== undefined ? (
        <p className="detail">
          <span aria-hidden="true">
            {`${belowEntry.points} below the line to ${belowEntry.side}`}
          </span>
          <span className="sr-only">
            {`${belowEntry.points} points below the line to ${SIDE_NAME[belowEntry.side]}`}
          </span>
          {gameWinner !== null ? (
            <span className="game-note">{` — game to ${SIDE_NAME[gameWinner]}!`}</span>
          ) : null}
        </p>
      ) : null}
      {above.map((entry) => (
        <p className="detail" key={`${entry.reason}-${entry.side}`}>
          <span aria-hidden="true">
            {`${entry.points} above the line to ${entry.side} (${entry.reason})`}
          </span>
          <span className="sr-only">
            {`${entry.points} points above the line to ${SIDE_NAME[entry.side]} — ${entry.reason}`}
          </span>
        </p>
      ))}
    </div>
  );
}

/** The rubber result: who won, at what score, with the rubber bonus. */
function RubberResult({ winner }: { winner: Side }) {
  const sheet = useTable((s) => s.sheet);
  const games = sheet.games.filter((game) => game.wonBy !== null);
  const nsGames = games.filter((game) => game.wonBy === "NS").length;
  const ewGames = games.length - nsGames;
  const score =
    winner === "NS" ? `${nsGames}–${ewGames}` : `${ewGames}–${nsGames}`;
  return (
    <div className="deal-result rubber-result">
      <p className="headline">{`${SIDE_NAME[winner]} win the rubber, ${score}`}</p>
    </div>
  );
}

export function ScoreModal() {
  const sheet = useTable((s) => s.sheet);
  const dealEnd = useTable((s) => s.dealEnd);
  const scoreOpen = useTable((s) => s.scoreOpen);
  const phase = useTable((s) => s.phase);
  const tally = useTable((s) => s.tally);
  const toggleScore = useTable((s) => s.toggleScore);
  const acknowledgeDeal = useTable((s) => s.acknowledgeDeal);
  const newRubber = useTable((s) => s.newRubber);
  const abandonRubber = useTable((s) => s.abandonRubber);
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const open = scoreOpen || dealEnd !== null;
  const complete = sheet.rubberWinner !== null;
  const primaryRef = useRef<HTMLButtonElement | null>(null);

  // Focus moves into the dialog when it opens and back to whatever had
  // it when it closes. Escape closes the review modal — but never the
  // deal-end interstitial: acknowledgment is required (spec §6).
  useEffect(() => {
    if (!open) {
      return;
    }
    const restore = document.activeElement;
    primaryRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      // The deal-end interstitial refuses Escape by design; the
      // keyboard-help popover (⑨) sits above this dialog and keeps its
      // own Escape — this one holds while help is open.
      if (
        event.key === "Escape" &&
        useTable.getState().dealEnd === null &&
        !useTable.getState().helpOpen
      ) {
        useTable.getState().toggleScore();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (restore instanceof HTMLElement && document.contains(restore)) {
        restore.focus();
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const summary = tallySummary(tally);
  const title =
    dealEnd !== null
      ? complete
        ? "Rubber complete"
        : `Deal ${dealEnd.deal} result`
      : "Rubber scoresheet";

  return (
    <div className="modal-backdrop">
      <div
        id="score-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="score-modal-title"
        className="score-modal"
      >
        <div className="modal-heading">
          <h2 id="score-modal-title">{title}</h2>
          {dealEnd === null ? (
            <button
              type="button"
              className="modal-close"
              aria-label="Close score sheet"
              onClick={toggleScore}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ) : null}
        </div>
        {dealEnd !== null && !complete ? (
          <DealResult dealEnd={dealEnd} />
        ) : null}
        {complete ? <RubberResult winner={sheet.rubberWinner ?? "NS"} /> : null}
        <Scorepad sheet={sheet} />
        <p className="tally-line">
          <span aria-hidden="true">
            {`Completed rubbers — ${summary.played} played · ${summary.won} won · ${summary.lost} lost`}
          </span>
          <span className="sr-only">
            {`Completed rubbers: ${summary.played} played, ${summary.won} won, ${summary.lost} lost`}
          </span>
        </p>
        <div className="modal-actions">
          {!complete && phase !== "complete" ? (
            confirmAbandon ? (
              <>
                <span className="abandon-note">
                  Abandon this rubber? It is discarded with no bonus.
                </span>
                <button
                  type="button"
                  className="btn danger"
                  onClick={abandonRubber}
                >
                  Abandon
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setConfirmAbandon(false);
                  }}
                >
                  Keep playing
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn subtle"
                onClick={() => {
                  setConfirmAbandon(true);
                }}
              >
                Abandon rubber
              </button>
            )
          ) : null}
          {complete ? (
            <button
              type="button"
              className="btn primary"
              ref={primaryRef}
              onClick={newRubber}
            >
              Start a new rubber
            </button>
          ) : null}
          {dealEnd !== null && !complete ? (
            <button
              type="button"
              className="btn primary"
              ref={primaryRef}
              onClick={acknowledgeDeal}
            >
              Deal the next hand
            </button>
          ) : null}
          {dealEnd !== null && complete ? (
            <button type="button" className="btn" onClick={acknowledgeDeal}>
              Review the table
            </button>
          ) : null}
          {dealEnd === null ? (
            <button
              type="button"
              className="btn primary"
              ref={primaryRef}
              onClick={toggleScore}
            >
              Close
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
