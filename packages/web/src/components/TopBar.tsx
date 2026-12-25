/**
 * The frame-top bar (spec §6): persistent and minimal — per-side
 * vulnerability dots + games won, the current contract and declarer
 * once the auction ends, and icons to reopen the auction record and
 * open the score modal. Nothing else; details live in the modals.
 * The auction icon reopens the record during play (step ⑦); the score
 * icon opens the score modal any time (step ⑧). Step ⑩ adds the two
 * action controls the spec's polish must-haves call for (§7.8): undo
 * and redo, free within the current hand (ADR-0001) — disabled while
 * the pump is driving AI seats, behind the deal-end interstitial, and
 * when the human has nothing of their own to take back.
 */

import type { Contract, Side, Strain } from "@bridgebitz/engine";
import { contractName, SEAT_NAME, SIDE_NAME } from "../labels";
import { useTable } from "../store";
import { KeyboardHelp } from "./KeyboardHelp";
import { SuitGlyph } from "./SuitIcon";

function SideStatus({ side }: { side: Side }) {
  const gamesWon = useTable((s) => s.score.gamesWon[side]);
  const vulnerable = useTable((s) => s.score.vulnerable[side]);
  const games = `${gamesWon} ${gamesWon === 1 ? "game" : "games"} won`;
  const spoken = vulnerable
    ? `${SIDE_NAME[side]}: ${games}, vulnerable`
    : `${SIDE_NAME[side]}: ${games}`;
  return (
    <span className="side-status">
      {/* Visible: compact. Spoken: full words (§7.5). */}
      <span aria-hidden="true">
        {side}
        <span className={`vul-dot${vulnerable ? " vul" : ""}`} />
        {gamesWon}
        {vulnerable ? <span className="vul-word">vul</span> : null}
      </span>
      <span className="sr-only">{spoken}</span>
    </span>
  );
}

/** "4♠ by East" on screen; "four spades by East" spoken (§7.5). */
function ContractStatus({ contract }: { contract: Contract }) {
  return (
    <span className="contract">
      <span aria-hidden="true" className="contract-symbol">
        {contract.level}
        {contract.strain === "NT" ? (
          <span className="strain-nt">NT</span>
        ) : (
          <SuitGlyph
            suit={contract.strain}
            className={`strain-icon${isRedStrain(contract.strain) ? " red" : ""}`}
          />
        )}
        {` by ${SEAT_NAME[contract.declarer]}`}
        {contract.doubling === "none" ? "" : ` ${contract.doubling}`}
      </span>
      <span className="sr-only">{contractName(contract)}</span>
    </span>
  );
}

function isRedStrain(strain: Strain): boolean {
  return strain === "♦" || strain === "♥";
}

export function TopBar() {
  const contract = useTable((s) => s.contract);
  const phase = useTable((s) => s.phase);
  const auction = useTable((s) => s.auction);
  const auctionOpen = useTable((s) => s.auctionOpen);
  const toggleAuction = useTable((s) => s.toggleAuction);
  const scoreOpen = useTable((s) => s.scoreOpen);
  const interstitial = useTable((s) => s.dealEnd !== null);
  const toggleScore = useTable((s) => s.toggleScore);
  const canUndo = useTable((s) => s.canUndo);
  const canRedo = useTable((s) => s.canRedo);
  const pumping = useTable((s) => s.pumping);
  const undo = useTable((s) => s.undo);
  const redo = useTable((s) => s.redo);
  const canReview = phase === "play" && auction !== null;
  const actionFrozen = pumping || interstitial;
  return (
    <header className="topbar">
      <div className="sides">
        <SideStatus side="NS" />
        <SideStatus side="EW" />
      </div>
      {contract === null ? (
        <span className="contract pending">Bidding…</span>
      ) : (
        <ContractStatus contract={contract} />
      )}
      <div className="bar-icons">
        <button
          type="button"
          className="bar-icon"
          disabled={!canUndo || actionFrozen}
          aria-label="Undo your last bid or play"
          onClick={undo}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>
        <button
          type="button"
          className="bar-icon"
          disabled={!canRedo || actionFrozen}
          aria-label="Redo what you took back"
          onClick={redo}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m15 14 5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
          </svg>
        </button>
        <KeyboardHelp />
        <button
          type="button"
          className="bar-icon"
          disabled={!canReview}
          aria-label="Auction record"
          aria-expanded={canReview ? auctionOpen : undefined}
          aria-controls={
            canReview && auctionOpen ? "auction-record" : undefined
          }
          onClick={toggleAuction}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect x="4" y="3" width="16" height="18" rx="2" />
            <path d="M8 8h8M8 12h8M8 16h5" />
          </svg>
        </button>
        <button
          type="button"
          className="bar-icon"
          aria-label="Score sheet"
          aria-expanded={scoreOpen || interstitial}
          aria-controls={scoreOpen || interstitial ? "score-modal" : undefined}
          onClick={toggleScore}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M5 4h14v16H5z" />
            <path d="M9 8h6M9 12h6M9 16h6" />
          </svg>
        </button>
      </div>
    </header>
  );
}
