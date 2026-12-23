/**
 * One face-up card: a real `<button>` (ADR-0002 item 1) — compact
 * symbol visible, full words in the accessible name (§7.5). Unplayable
 * cards stay focusable with `aria-disabled` plus the dimmed style; the
 * roving tabindex within a hand lands with the accessibility pass
 * (step ⑨).
 */

import type { Card } from "@bridgebitz/engine";
import { cardName } from "../labels";

export type CardSize = "card--hand" | "card--small" | "card--trick";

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
      <span className="corner" aria-hidden="true">
        {card.rank}
        <small>{card.suit}</small>
      </span>
      <span className="pip" aria-hidden="true">
        {card.suit}
      </span>
    </button>
  );
}
