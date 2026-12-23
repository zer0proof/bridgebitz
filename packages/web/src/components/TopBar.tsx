/**
 * The frame-top bar (spec §6): persistent and minimal — per-side
 * vulnerability dots + games won, the current contract and declarer
 * once the auction ends, and icons to reopen the auction record and
 * open the score modal. Nothing else; details live in the modals.
 * The icons ship disabled here and come alive with the auction UI
 * (step ⑦) and the scoring UI (step ⑧).
 */

import type { Side } from "@bridgebitz/engine";
import { contractLabel, contractName, SIDE_NAME } from "../labels";
import { useTable } from "../store";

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

export function TopBar() {
  const contract = useTable((s) => s.contract);
  return (
    <header className="topbar">
      <div className="sides">
        <SideStatus side="NS" />
        <SideStatus side="EW" />
      </div>
      {contract === null ? (
        <span className="contract pending">Bidding…</span>
      ) : (
        <span className="contract">
          <span aria-hidden="true">{contractLabel(contract)}</span>
          <span className="sr-only">{contractName(contract)}</span>
        </span>
      )}
      <div className="bar-icons">
        <button
          type="button"
          className="bar-icon"
          disabled
          aria-label="Auction record"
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
          disabled
          aria-label="Score sheet"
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
