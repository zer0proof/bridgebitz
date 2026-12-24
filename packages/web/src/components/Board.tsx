/**
 * The felt board (spec §6): one fixed AA-validated green (ADR-0002
 * item 6), rounded rectangle, four identical seat-oriented hands, and
 * the positional trick display in the center. The four played cards
 * form a "+": straight (exact 90° for East/West), each offset slightly
 * off-center toward its hand so all four are readable in the pile.
 */

import { cardKey, type Seat } from "@bridgebitz/engine";
import { cardName, SEAT_NAME } from "../labels";
import { useTable } from "../store";
import { AuctionTable } from "./AuctionTable";
import { CardArt } from "./CardFace";
import { Hand } from "./Hand";

function SeatBadge({ seat }: { seat: Seat }) {
  const dealer = useTable((s) => s.dealer);
  const actor = useTable((s) => s.actor);
  const phase = useTable((s) => s.phase);
  const dummySeat = useTable((s) => (s.dummy === null ? null : s.dummy.seat));
  const turn = actor === seat && phase !== "complete";
  return (
    <div className={`seat-badge${turn ? " turn" : ""}`}>
      <span className="seat-name">{SEAT_NAME[seat]}</span>
      {dummySeat === seat ? <span className="dummy-tag">Dummy</span> : null}
      {dealer === seat ? <span className="dealer-tag">Dealer</span> : null}
    </div>
  );
}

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
          "trick-card",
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
              <CardArt card={played.card} />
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
          <Hand seat="N" />
        </div>
        <div className="seat seat-w">
          <SeatBadge seat="W" />
          <Hand seat="W" />
        </div>
        <div className="seat seat-e">
          <SeatBadge seat="E" />
          <Hand seat="E" />
        </div>
        <TrickDisplay />
        <AuctionTable />
        <div className="seat seat-s">
          <SeatBadge seat="S" />
          <Hand seat="S" />
        </div>
      </div>
    </div>
  );
}
