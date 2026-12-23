/**
 * One face-up card: a real `<button>` (ADR-0002 item 1) — full words in
 * the accessible name, compact art visible (§7.5). The face is a
 * single SVG (viewBox 250×350, poker proportions) so every size —
 * hand, dummy, trick — renders the identical card, and nothing depends
 * on font coverage for suit glyphs. Unplayable cards stay focusable
 * with `aria-disabled` plus the dimmed style; the roving tabindex
 * within a hand lands with the accessibility pass (step ⑨).
 *
 * The face follows a real deck: corner indices top-left and mirrored
 * bottom-right, standard pip arrangements for 2–10 (lower pips rotated
 * 180° like printed cards), a large pip for the ace, and framed courts
 * for J/Q/K. Tuning this look is the card-face prototype node on the
 * map; this is the baseline it starts from.
 */

import type { Card, Rank, Suit } from "@bridgebitz/engine";
import { cardName } from "../labels";
import { SUIT_SHAPES } from "./SuitIcon";

export type CardSize = "card--hand" | "card--small" | "card--trick";

const CARD_BG = "#fdfbf2";
const CARD_EDGE = "#c5bfa8";

/** Pip columns and rows on the 250×350 card (center 125, 175). */
const COL = { left: 73, center: 125, right: 177 } as const;
const ROW = {
  a: 70,
  b: 123,
  c: 175,
  d: 227,
  e: 280,
  upper: 96,
  lower: 254,
} as const;

interface Pip {
  readonly col: number;
  readonly row: number;
  readonly flip?: boolean;
}

/** Standard printed-deck pip arrangements for the number cards. */
const NUMBER_PIPS: Partial<Record<Rank, readonly Pip[]>> = {
  "2": [
    { col: COL.center, row: ROW.a },
    { col: COL.center, row: ROW.e, flip: true },
  ],
  "3": [
    { col: COL.center, row: ROW.a },
    { col: COL.center, row: ROW.c },
    { col: COL.center, row: ROW.e, flip: true },
  ],
  "4": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "5": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.center, row: ROW.c },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "6": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.left, row: ROW.c },
    { col: COL.right, row: ROW.c },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "7": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.c },
    { col: COL.right, row: ROW.c },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "8": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.c },
    { col: COL.right, row: ROW.c },
    { col: COL.center, row: ROW.lower, flip: true },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "9": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.left, row: ROW.b },
    { col: COL.right, row: ROW.b },
    { col: COL.center, row: ROW.c },
    { col: COL.left, row: ROW.d, flip: true },
    { col: COL.right, row: ROW.d, flip: true },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
  "10": [
    { col: COL.left, row: ROW.a },
    { col: COL.right, row: ROW.a },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.b },
    { col: COL.right, row: ROW.b },
    { col: COL.left, row: ROW.d, flip: true },
    { col: COL.right, row: ROW.d, flip: true },
    { col: COL.center, row: ROW.lower, flip: true },
    { col: COL.left, row: ROW.e, flip: true },
    { col: COL.right, row: ROW.e, flip: true },
  ],
};

const PIP_SIZE = 40;
const SCALE = PIP_SIZE / 24;

function PipAt({ suit, pip }: { suit: Suit; pip: Pip }) {
  const transform = [
    `translate(${pip.col - PIP_SIZE / 2} ${pip.row - PIP_SIZE / 2})`,
    `scale(${SCALE})`,
    pip.flip ? "rotate(180 12 12)" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return <g transform={transform}>{SUIT_SHAPES[suit]}</g>;
}

function CornerIndex({ card }: { card: Card }) {
  return (
    <>
      <text x="27" y="66" fontSize="56" fontWeight="700">
        {card.rank}
      </text>
      <g transform="translate(27 74) scale(1.42)">{SUIT_SHAPES[card.suit]}</g>
    </>
  );
}

/** The whole printed face; every rendered size scales this one SVG. */
export function CardArt({ card }: { card: Card }) {
  const pips = NUMBER_PIPS[card.rank];
  const court = card.rank === "J" || card.rank === "Q" || card.rank === "K";
  return (
    <svg
      className="face-art"
      viewBox="0 0 250 350"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="2"
        y="2"
        width="246"
        height="346"
        rx="17"
        fill={CARD_BG}
        stroke={CARD_EDGE}
        strokeWidth="3"
      />
      <CornerIndex card={card} />
      <g transform="rotate(180 125 175)">
        <CornerIndex card={card} />
      </g>
      {pips?.map((pip) => (
        <PipAt key={`${pip.col}-${pip.row}`} suit={card.suit} pip={pip} />
      ))}
      {card.rank === "A" && (
        <g transform="translate(63 113) scale(5.2)">{SUIT_SHAPES[card.suit]}</g>
      )}
      {court && (
        <>
          <rect
            x="24"
            y="24"
            width="202"
            height="302"
            rx="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            opacity="0.55"
          />
          <text
            x="125"
            y="168"
            textAnchor="middle"
            fontSize="158"
            fontWeight="650"
          >
            {card.rank}
          </text>
          <g transform="translate(95 192) scale(2.6)">
            {SUIT_SHAPES[card.suit]}
          </g>
        </>
      )}
    </svg>
  );
}

interface CardFaceProps {
  readonly card: Card;
  readonly playable: boolean;
  /** Where the card is drawn: hand, dummy, or the trick display. */
  readonly size: CardSize;
  readonly onPlay?: (card: Card) => void;
}

export function CardFace({ card, playable, size, onPlay }: CardFaceProps) {
  const red = card.suit === "♦" || card.suit === "♥";
  const className = [
    "card",
    "face",
    size,
    red ? "red" : "",
    playable ? "playable" : "dimmed",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={className}
      aria-label={cardName(card)}
      aria-disabled={playable ? undefined : "true"}
      onClick={playable ? () => onPlay?.(card) : undefined}
    >
      <CardArt card={card} />
    </button>
  );
}
