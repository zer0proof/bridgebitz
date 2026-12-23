/**
 * One face-up card: a real `<button>` (ADR-0002 item 1) — full words in
 * the accessible name, printed-deck art visible (§7.5). The face is a
 * single SVG (viewBox 250×350, poker proportions) so every seat and the
 * trick pile render the identical card, with no font dependency for
 * suits. Anatomy mimics a standard English-pattern deck: serif corner
 * indices with a small suit pip, large pip arrangements for 2–10
 * (lower pips inverted), a large ace pip, and symmetric double-crowned
 * court panels for J/Q/K.
 */

import type { Card, Rank, Suit } from "@bridgebitz/engine";
import { cardName } from "../labels";
import { SUIT_SHAPES } from "./SuitIcon";

const CARD_BG = "#fdfbf2";
const CARD_EDGE = "#c5bfa8";
const GOLD = "#c6a35c";
const COURT_BG = "#faf6e8";

/** Pip columns and rows on the 250×350 card (center 125, 175). */
const COL = { left: 74, center: 125, right: 176 } as const;
const ROW = {
  top: 78,
  upper: 126,
  mid: 175,
  lower: 224,
  bottom: 272,
  high: 68,
  low: 282,
} as const;

interface Pip {
  readonly col: number;
  readonly row: number;
  readonly flip?: boolean;
}

/** Printed-deck pip arrangements for the number cards. */
const NUMBER_PIPS: Partial<Record<Rank, readonly Pip[]>> = {
  "2": [
    { col: COL.center, row: ROW.top },
    { col: COL.center, row: ROW.bottom, flip: true },
  ],
  "3": [
    { col: COL.center, row: ROW.top },
    { col: COL.center, row: ROW.mid },
    { col: COL.center, row: ROW.bottom, flip: true },
  ],
  "4": [
    { col: COL.left, row: ROW.top },
    { col: COL.right, row: ROW.top },
    { col: COL.left, row: ROW.bottom, flip: true },
    { col: COL.right, row: ROW.bottom, flip: true },
  ],
  "5": [
    { col: COL.left, row: ROW.top },
    { col: COL.right, row: ROW.top },
    { col: COL.center, row: ROW.mid },
    { col: COL.left, row: ROW.bottom, flip: true },
    { col: COL.right, row: ROW.bottom, flip: true },
  ],
  "6": [
    { col: COL.left, row: ROW.top },
    { col: COL.right, row: ROW.top },
    { col: COL.left, row: ROW.mid },
    { col: COL.right, row: ROW.mid },
    { col: COL.left, row: ROW.bottom, flip: true },
    { col: COL.right, row: ROW.bottom, flip: true },
  ],
  "7": [
    { col: COL.left, row: ROW.top },
    { col: COL.right, row: ROW.top },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.mid },
    { col: COL.right, row: ROW.mid },
    { col: COL.left, row: ROW.bottom, flip: true },
    { col: COL.right, row: ROW.bottom, flip: true },
  ],
  "8": [
    { col: COL.left, row: ROW.top },
    { col: COL.right, row: ROW.top },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.mid },
    { col: COL.right, row: ROW.mid },
    { col: COL.center, row: ROW.lower, flip: true },
    { col: COL.left, row: ROW.bottom, flip: true },
    { col: COL.right, row: ROW.bottom, flip: true },
  ],
  "9": [
    { col: COL.left, row: ROW.high },
    { col: COL.right, row: ROW.high },
    { col: COL.left, row: ROW.upper },
    { col: COL.right, row: ROW.upper },
    { col: COL.center, row: ROW.mid },
    { col: COL.left, row: ROW.lower, flip: true },
    { col: COL.right, row: ROW.lower, flip: true },
    { col: COL.left, row: ROW.low, flip: true },
    { col: COL.right, row: ROW.low, flip: true },
  ],
  "10": [
    { col: COL.left, row: ROW.high },
    { col: COL.right, row: ROW.high },
    { col: COL.center, row: ROW.upper },
    { col: COL.left, row: ROW.upper },
    { col: COL.right, row: ROW.upper },
    { col: COL.left, row: ROW.lower, flip: true },
    { col: COL.right, row: ROW.lower, flip: true },
    { col: COL.center, row: ROW.lower, flip: true },
    { col: COL.left, row: ROW.low, flip: true },
    { col: COL.right, row: ROW.low, flip: true },
  ],
};

function suitAt(
  suit: Suit,
  cx: number,
  cy: number,
  size: number,
  flip = false,
) {
  const scale = size / 24;
  const transform = [
    `translate(${cx - size / 2} ${cy - size / 2})`,
    `scale(${scale})`,
    flip ? "rotate(180 12 12)" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return <g transform={transform}>{SUIT_SHAPES[suit]}</g>;
}

function CornerIndex({ card }: { card: Card }) {
  return (
    <>
      <text
        x="24"
        y="60"
        fontSize="44"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontWeight="700"
      >
        {card.rank}
      </text>
      {suitAt(card.suit, 36, 78, 26)}
    </>
  );
}

/** A symmetric, double-crowned court panel — our own take on the
 *  English pattern, not a copy of any publisher's court art. */
function CourtPanel({ card }: { card: Card }) {
  return (
    <>
      <rect
        x="32"
        y="28"
        width="186"
        height="294"
        rx="6"
        fill={COURT_BG}
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect
        x="40"
        y="36"
        width="170"
        height="278"
        rx="3"
        fill="none"
        stroke={GOLD}
        strokeWidth="3"
      />
      {/* left and right vertical ornament bars */}
      <rect x="48" y="52" width="10" height="246" fill={GOLD} opacity="0.8" />
      <rect x="192" y="52" width="10" height="246" fill={GOLD} opacity="0.8" />
      {/* top crown, central suit emblem, mirrored bottom crown */}
      <g>
        <path
          d="M84 110 L92 74 L110 94 L125 62 L140 94 L158 74 L166 110 Z"
          fill={GOLD}
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <rect x="84" y="110" width="82" height="9" fill="currentColor" />
        <circle cx="125" cy="58" r="5" fill="currentColor" />
      </g>
      {suitAt(card.suit, 125, 175, 96)}
      <g transform="rotate(180 125 175)">
        <path
          d="M84 110 L92 74 L110 94 L125 62 L140 94 L158 74 L166 110 Z"
          fill={GOLD}
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <rect x="84" y="110" width="82" height="9" fill="currentColor" />
        <circle cx="125" cy="58" r="5" fill="currentColor" />
      </g>
    </>
  );
}

/** The whole printed face; every rendered size scales this one SVG. */
export function CardArt({ card }: { card: Card }) {
  const pips = NUMBER_PIPS[card.rank];
  const court = card.rank === "J" || card.rank === "Q" || card.rank === "K";
  const pipSize = card.rank === "9" || card.rank === "10" ? 52 : 62;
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
      {court && <CourtPanel card={card} />}
      {pips?.map((pip) =>
        suitAt(card.suit, pip.col, pip.row, pipSize, pip.flip),
      )}
      {card.rank === "A" && suitAt(card.suit, 125, 175, 112)}
      <CornerIndex card={card} />
      <g transform="rotate(180 125 175)">
        <CornerIndex card={card} />
      </g>
    </svg>
  );
}

interface CardFaceProps {
  readonly card: Card;
  readonly playable: boolean;
  readonly onPlay?: (card: Card) => void;
}

export function CardFace({ card, playable, onPlay }: CardFaceProps) {
  const red = card.suit === "♦" || card.suit === "♥";
  const className = [
    "card",
    "face",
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
