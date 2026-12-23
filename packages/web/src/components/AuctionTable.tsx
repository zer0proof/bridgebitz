/**
 * The auction table (spec §6, ADR-0002 item 5): a real scoresheet-style
 * `<table>` centered on the felt while the auction is live, hidden once
 * play begins and reopenable from the top-bar icon for review. N/E/S/W
 * column labels keep every call under the seat that made it; AI
 * explanations are surfaced as focusable text in the call's cell.
 */

import { type CallAction, SEATS, type Seat, seatAt } from "@bridgebitz/engine";
import { SEAT_NAME, SIDE_NAME } from "../labels";
import { useTable } from "../store";
import { CallLabel } from "./CallLabel";

type Cell = CallAction | undefined;

/** Group the calls into rows of four, columned by seat from the dealer. */
function callRows(
  calls: readonly CallAction[],
  dealer: Seat,
): Array<Partial<Record<Seat, Cell>>> {
  const offset = SEATS.indexOf(dealer);
  const rows: Array<Partial<Record<Seat, Cell>>> = [];
  calls.forEach((entry, index) => {
    const position = offset + index;
    const row = Math.floor(position / SEATS.length);
    rows[row] ??= {};
    const cell = rows[row];
    if (cell !== undefined) {
      cell[seatAt(position)] = entry;
    }
  });
  return rows;
}

export function AuctionTable() {
  const auction = useTable((s) => s.auction);
  const phase = useTable((s) => s.phase);
  const actor = useTable((s) => s.actor);
  const auctionOpen = useTable((s) => s.auctionOpen);
  if (auction === null) {
    return null;
  }
  const visible = phase === "auction" || auctionOpen;
  if (!visible) {
    return null;
  }
  const rows = callRows(auction.calls, auction.dealer);
  const vulnerable = auction.vulnerability;
  const vulText =
    vulnerable.NS && vulnerable.EW
      ? "both sides"
      : vulnerable.NS
        ? SIDE_NAME.NS
        : vulnerable.EW
          ? SIDE_NAME.EW
          : "neither side";
  return (
    <section
      id="auction-record"
      className="auction-panel"
      aria-label="Auction record"
    >
      <table className="auction-table">
        <caption>
          Auction
          <span className="sr-only">
            {` — ${SEAT_NAME[auction.dealer]} dealer, ${vulText} vulnerable`}
          </span>
        </caption>
        <thead>
          <tr>
            <th scope="col" className="round-col">
              <span className="sr-only">Round</span>
            </th>
            {SEATS.map((seat) => (
              <th
                key={seat}
                scope="col"
                className={actor === seat ? "active" : ""}
              >
                <span aria-hidden="true">{seat}</span>
                <span className="sr-only">{SEAT_NAME[seat]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: auction rows are append-only; position is their identity
            <tr key={index}>
              <th scope="row" className="round-col">
                {index + 1}
              </th>
              {SEATS.map((seat) => {
                const entry = row[seat];
                return (
                  <td
                    key={seat}
                    className={
                      entry === undefined
                        ? ""
                        : `call-cell${actor === seat && phase === "auction" ? " active" : ""}`
                    }
                  >
                    {entry === undefined ? (
                      <span aria-hidden="true" className="empty-cell">
                        ·
                      </span>
                    ) : (
                      <div className="call-entry">
                        <div className="call-value">
                          <CallLabel call={entry.call} />
                          <span className="sr-only">
                            {` by ${SEAT_NAME[entry.seat]}`}
                          </span>
                        </div>
                        {entry.explanation === undefined ? null : (
                          <span
                            className="call-explanation"
                            // biome-ignore lint/a11y/noNoninteractiveTabindex: ADR-0002 §7.5 requires AI bid explanations to be focusable text
                            tabIndex={0}
                            title={entry.explanation}
                          >
                            {entry.explanation}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
