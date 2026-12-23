/**
 * The felt board (spec §6): one fixed AA-validated green (ADR-0002
 * item 6), rounded rectangle, seats N/E/S/W around it, the positional
 * trick display in the center — the four played cards placed by seat.
 * The completed trick stays up (winner outlined, dimmed) until the
 * next trick's first card, so the result is readable at a glance.
 */

import { type Card, cardKey, type Seat } from "@bridgebitz/engine";
import { cardName, SEAT_NAME } from "../labels";
import { useTable } from "../store";
import { Backs, DummyHand, SouthHand } from "./Hand";

function SeatBadge({ seat }: { seat: Seat }) {
  const dealer = useTable((s) => s.dealer);
  const actor = useTable((s) => s.actor);
  const phase = useTable((s) => s.phase);
  const turn = actor === seat && phase !== "complete";
  return (
    <div className={`seat-badge${turn ? " turn" : ""}`}>
      <span className="seat-name">{SEAT_NAME[seat]}</span>
      {dealer === seat ? <span className="dealer-tag">Dealer</span> : null}
    </div>
  );
}

function OpponentSeat({ seat }: { seat: "N" | "E" | "W" }) {
  const hand = useTable((s) => s.hands.find((h) => h.seat === seat));
  const dummySeat = useTable((s) => (s.dummy === null ? null : s.dummy.seat));
  if (dummySeat === seat) {
    return <DummyHand seat={seat} cards={hand?.cards ?? EMPTY} />;
  }
  return (
    <Backs
      count={hand?.backs ?? 13}
      orientation={seat === "N" ? "row" : "column"}
    />
  );
}

const EMPTY: readonly Card[] = [];

function TrickDisplay() {
  const trick = useTable((s) => s.trick);
  const number = useTable((s) => s.trickNumber);
  const live = useTable((s) => s.trickLive);
  if (trick === null) {
    return null;
  }
  return (
    <div className={`trick-zone${live ? "" : " done"}`}>
      <span className="trick-number">Trick {number}</span>
      {trick.plays.map((played) => {
        const red = played.card.suit === "♦" || played.card.suit === "♥";
        const won = trick.winner === played.seat;
        const className = [
          "card",
          "face",
          "card--trick",
          red ? "red" : "",
          won ? "won" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={cardKey(played.card)}
            className={`trick-slot p${played.seat}`}
          >
            <div className={className}>
              <span className="corner" aria-hidden="true">
                {played.card.rank}
                <small>{played.card.suit}</small>
              </span>
              <span className="sr-only">
                {SEAT_NAME[played.seat]} played {cardName(played.card)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Board() {
  return (
    <div className="board-area">
      <div className="felt">
        <div className="seat seat-n">
          <SeatBadge seat="N" />
          <OpponentSeat seat="N" />
        </div>
        <div className="seat seat-w">
          <SeatBadge seat="W" />
          <OpponentSeat seat="W" />
        </div>
        <div className="seat seat-e">
          <SeatBadge seat="E" />
          <OpponentSeat seat="E" />
        </div>
        <TrickDisplay />
        <div className="seat seat-s">
          <SeatBadge seat="S" />
          <SouthHand />
        </div>
      </div>
    </div>
  );
}
