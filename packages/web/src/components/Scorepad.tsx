/**
 * The rubber scorepad (spec §6, step ⑧): the structured `Scoresheet`
 * rendered as-is — real `<table>`s with scoped headers (§7.5), one table
 * above the line and one per game below it, plus running totals. The UI
 * never re-derives a score: every point shown comes straight from a
 * sheet entry, and the deal tags let the deal-end interstitial
 * highlight the just-finished deal's entries.
 */

import type {
  AboveLineReason,
  Contract,
  Scoresheet,
  Side,
  Strain,
} from "@bridgebitz/engine";
import { contractName, SIDE_NAME } from "../labels";
import { sheetTotals } from "../tally";
import { SuitGlyph } from "./SuitIcon";

const REASON_LABEL: Record<AboveLineReason, string> = {
  overtricks: "Overtricks",
  undertricks: "Undertricks",
  slam: "Slam bonus",
  insult: "Insult",
  rubberBonus: "Rubber bonus",
};

/** "4♠X" on screen; "four spades by East, doubled" spoken (§7.5). */
export function ContractSymbol({ contract }: { contract: Contract }) {
  return (
    <span className="contract-symbol">
      <span aria-hidden="true">
        {contract.level}
        {contract.strain === "NT" ? (
          <span className="strain-nt">NT</span>
        ) : (
          <SuitGlyph
            suit={contract.strain}
            className={`strain-icon${isRedStrain(contract.strain) ? " red" : ""}`}
          />
        )}
        {contract.doubling === "none" ? "" : ` ${contract.doubling}`}
      </span>
      <span className="sr-only">{contractName(contract)}</span>
    </span>
  );
}

function isRedStrain(strain: Strain): boolean {
  return strain === "♦" || strain === "♥";
}

function SideColumns() {
  return (
    <>
      <th scope="col">
        <span aria-hidden="true">N-S</span>
        <span className="sr-only">North–South, we</span>
      </th>
      <th scope="col">
        <span aria-hidden="true">E-W</span>
        <span className="sr-only">East–West, they</span>
      </th>
    </>
  );
}

function PointsCell({ points }: { points: number }) {
  return <td>{points === 0 ? null : points}</td>;
}

/** One above-the-line row: the reason and the deal it came from. */
function AboveRow({
  reason,
  deal,
  side,
  points,
}: {
  reason: AboveLineReason;
  deal: number;
  side: Side;
  points: number;
}) {
  return (
    <tr>
      <th scope="row">
        <span aria-hidden="true">
          {REASON_LABEL[reason]}
          <span className="deal-ref"> · d{deal}</span>
        </span>
        <span className="sr-only">
          {`${REASON_LABEL[reason]}, deal ${deal}`}
        </span>
      </th>
      {side === "NS" ? <PointsCell points={points} /> : <td />}
      {side === "EW" ? <PointsCell points={points} /> : <td />}
    </tr>
  );
}

/** One below-the-line row: the contract made, and its deal. */
function BelowRow({
  contract,
  deal,
  side,
  points,
}: {
  contract: Contract;
  deal: number;
  side: Side;
  points: number;
}) {
  return (
    <tr>
      <th scope="row">
        <ContractSymbol contract={contract} />
        <span aria-hidden="true" className="deal-ref">{` · d${deal}`}</span>
        <span className="sr-only">{`, deal ${deal}`}</span>
      </th>
      {side === "NS" ? <PointsCell points={points} /> : <td />}
      {side === "EW" ? <PointsCell points={points} /> : <td />}
    </tr>
  );
}

export function Scorepad({ sheet }: { sheet: Scoresheet }) {
  const totals = sheetTotals(sheet);
  return (
    <div className="scorepad">
      <table className="score-table">
        <caption>Above the line</caption>
        <thead>
          <tr>
            <th scope="col">
              <span aria-hidden="true">Entry</span>
              <span className="sr-only">Entry</span>
            </th>
            <SideColumns />
          </tr>
        </thead>
        <tbody>
          {sheet.aboveLine.length === 0 ? (
            <tr>
              <th scope="row">—</th>
              <td colSpan={2} className="empty-cell">
                Nothing yet
              </td>
            </tr>
          ) : (
            sheet.aboveLine.map((entry) => (
              <AboveRow
                key={`${entry.deal}-${entry.reason}-${entry.side}`}
                reason={entry.reason}
                deal={entry.deal}
                side={entry.side}
                points={entry.points}
              />
            ))
          )}
        </tbody>
      </table>
      {sheet.games.map((game, index) => (
        <table className="score-table" key={game.wonBy ?? `open-${index}`}>
          <caption>
            {`Game ${index + 1}`}
            {game.wonBy === null
              ? " — in progress"
              : ` — won by ${SIDE_NAME[game.wonBy]}`}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <span aria-hidden="true">Contract</span>
                <span className="sr-only">Contract</span>
              </th>
              <SideColumns />
            </tr>
          </thead>
          <tbody>
            {game.belowLine.length === 0 ? (
              <tr>
                <th scope="row">—</th>
                <td colSpan={2} className="empty-cell">
                  Nothing yet
                </td>
              </tr>
            ) : (
              game.belowLine.map((entry) => (
                <BelowRow
                  key={entry.deal}
                  contract={entry.contract}
                  deal={entry.deal}
                  side={entry.side}
                  points={entry.points}
                />
              ))
            )}
          </tbody>
        </table>
      ))}
      <p className="totals-line">
        <span aria-hidden="true">
          {`Totals — N-S ${totals.NS} · E-W ${totals.EW}`}
        </span>
        <span className="sr-only">
          {`Totals: North–South ${totals.NS}, East–West ${totals.EW}`}
        </span>
      </p>
    </div>
  );
}

/** The just-finished deal's entries, straight off the sheet. */
export function dealEntries(
  sheet: Scoresheet,
  deal: number,
): {
  below: Array<{ side: Side; points: number; contract: Contract }>;
  above: Array<{ side: Side; points: number; reason: AboveLineReason }>;
} {
  const below = sheet.games
    .flatMap((game) => game.belowLine)
    .filter((entry) => entry.deal === deal)
    .map((entry) => ({
      side: entry.side,
      points: entry.points,
      contract: entry.contract,
    }));
  const above = sheet.aboveLine
    .filter((entry) => entry.deal === deal)
    .map((entry) => ({
      side: entry.side,
      points: entry.points,
      reason: entry.reason,
    }));
  return { below, above };
}

/** True when this deal's entry closed the game it sits in. */
export function closedGameBy(sheet: Scoresheet, deal: number): Side | null {
  for (const game of sheet.games) {
    const last = game.belowLine[game.belowLine.length - 1];
    if (game.wonBy !== null && last !== undefined && last.deal === deal) {
      return game.wonBy;
    }
  }
  return null;
}
