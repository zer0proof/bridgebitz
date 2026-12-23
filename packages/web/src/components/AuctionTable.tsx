/**
 * The auction table (spec §6, ADR-0002 item 5): a real scoresheet-style
 * `<table>` centered on the felt while the auction is live, hidden once
 * play begins and reopenable from the top-bar icon for review. N/E/S/W
 * column labels keep every call under the seat that made it; cells show
 * only the bid symbol, with AI explanations on hover (`title`) and as
 * focusable screen-reader text (§7.5). The table starts with a fixed
 * number of empty rows so its size stays put in ordinary auctions,
 * growing only when an auction runs past that many rounds.
 */

import { type CallAction, SEATS, type Seat, seatAt } from "@bridgebitz/engine";
import { SEAT_NAME, SIDE_NAME } from "../labels";
import { useTable } from "../store";
import { CallLabel } from "./CallLabel";

/** Rounds shown from the first call; longer auctions append rows. */
const BASE_ROWS = 7;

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
  const callsByRow = callRows(auction.calls, auction.dealer);
  const rowCount = Math.max(BASE_ROWS, callsByRow.length);
  const displayRows = Array.from({ length: rowCount }, (_, round) => ({
    round,
    cells: callsByRow[round] ?? {},
  }));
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
          {displayRows.map(({ round, cells }) => (
            <tr key={round}>
              <th scope="row" className="round-col">
                {round + 1}
              </th>
              {SEATS.map((seat) => {
                const entry = cells[seat];
                return (
                  <td
                    key={seat}
                    title={entry?.explanation}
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
                      <span
                        className="call-entry"
                        tabIndex={entry.explanation === undefined ? -1 : 0}
                      >
                        <CallLabel call={entry.call} />
                        <span className="sr-only">
                          {` by ${SEAT_NAME[entry.seat]}`}
                        </span>
                        {entry.explanation === undefined ? null : (
                          <span className="call-explanation sr-only">
                            {entry.explanation}
                          </span>
                        )}
                      </span>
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
