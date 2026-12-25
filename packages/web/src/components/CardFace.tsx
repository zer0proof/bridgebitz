/**
 * One face-up card: a real `<button>` (ADR-0002 item 1) — full words in
 * the accessible name, compact symbols visible (§7.5). The face is a
 * single SVG (viewBox 250×350, poker proportions) so every seat and the
 * trick pile render the identical card, with no font dependency for
 * suits.
 *
 * The art is the refined modern design locked on #25 (variant B): an
 * oversized bold sans corner index with a small suit pip beside it,
 * compact geometric pips, and duotone letter courts — the upper half a
 * suit-color block with a white rank and pip, the lower half pale with
 * the mirrored suit-colored rank and pip across a thin accent divider.
 * It is our own typographic deck, not a copy of any publisher's art.
 */

import type { Card, Rank, Suit } from "@bridgebitz/engine";
import type { KeyboardEvent } from "react";
import { cardName } from "../labels";
import { SUIT_SHAPES } from "./SuitIcon";

const CARD_BG = "#ffffff";
const CARD_EDGE = "#dde3e9";
const COURT_LOWER = "#f2f5f8";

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

/** Pip arrangements for the number cards — compact, geometric. */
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

/** The oversized sans index: rank with a small pip beside it (#25). */
function CornerIndex({ card }: { card: Card }) {
  return (
    <>
      <text
        x="18"
        y="56"
        fontSize="52"
        fontFamily="system-ui, 'Segoe UI', sans-serif"
        fontWeight="800"
        letterSpacing="-2"
      >
        {card.rank}
      </text>
      {suitAt(card.suit, 70, 40, 22)}
    </>
  );
}

/**
 * The duotone letter court (#25): upper half a suit-color block carrying
 * a white rank and pip; lower half pale, carrying the mirrored
 * suit-colored rank and pip; a thin accent divider between them.
 */
function CourtPanel({ card }: { card: Card }) {
  return (
    <>
      <rect x="26" y="22" width="198" height="306" rx="11" fill={COURT_LOWER} />
      <path
        d="M26 33 Q26 22 37 22 L213 22 Q224 22 224 33 L224 175 L26 175 Z"
        fill="currentColor"
      />
      <text
        x="125"
        y="138"
        textAnchor="middle"
        fontSize="126"
        fontFamily="system-ui, 'Segoe UI', sans-serif"
        fontWeight="800"
        fill="#ffffff"
      >
        {card.rank}
      </text>
      <g fill="#ffffff">{suitAt(card.suit, 125, 104, 42)}</g>
      <g transform="rotate(180 125 175)">
        <text
          x="125"
          y="138"
          textAnchor="middle"
          fontSize="126"
          fontFamily="system-ui, 'Segoe UI', sans-serif"
          fontWeight="800"
          fill="currentColor"
        >
          {card.rank}
        </text>
        {suitAt(card.suit, 125, 104, 42)}
      </g>
      <line
        x1="26"
        y1="175"
        x2="224"
        y2="175"
        stroke="currentColor"
        strokeWidth="2"
      />
    </>
  );
}

/** The whole printed face; every rendered size scales this one SVG. */
export function CardArt({ card }: { card: Card }) {
  const pips = NUMBER_PIPS[card.rank];
  const court = card.rank === "J" || card.rank === "Q" || card.rank === "K";
  const pipSize = card.rank === "9" || card.rank === "10" ? 44 : 50;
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
        rx="20"
        fill={CARD_BG}
        stroke={CARD_EDGE}
        strokeWidth="2"
      />
      {court && <CourtPanel card={card} />}
      {pips?.map((pip) =>
        suitAt(card.suit, pip.col, pip.row, pipSize, pip.flip),
      )}
      {card.rank === "A" && suitAt(card.suit, 125, 175, 90)}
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
  /**
   * The roving tabindex (ADR-0002 item 1): the hand hands each card
   * `0` when it holds the hand's one tab stop, `-1` otherwise, plus the
   * key handler that moves the stop and the focus tracking that keeps
   * it when a played card unmounts.
   */
  readonly tabIndex?: number;
  readonly buttonRef?: (node: HTMLButtonElement | null) => void;
  readonly onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  readonly onFocus?: () => void;
}

export function CardFace({
  card,
  playable,
  onPlay,
  tabIndex,
  buttonRef,
  onKeyDown,
  onFocus,
}: CardFaceProps) {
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
      ref={buttonRef}
      type="button"
      className={className}
      aria-label={cardName(card)}
      aria-disabled={playable ? undefined : "true"}
      tabIndex={tabIndex}
      onClick={playable ? () => onPlay?.(card) : undefined}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    >
      <CardArt card={card} />
    </button>
  );
}
