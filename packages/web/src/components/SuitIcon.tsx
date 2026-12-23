/**
 * Suit shapes as filled SVG paths on a 24×24 grid, filled with
 * `currentColor`. The web client never relies on Unicode suit
 * characters for anything rendered — font coverage for ♣♦♥♠ is
 * unreliable (emoji substitution, missing glyphs), so every suit
 * drawn on screen is one of these vectors.
 */

import type { Suit } from "@bridgebitz/engine";
import type { ReactNode } from "react";

export const SUIT_SHAPES: Record<Suit, ReactNode> = {
  "♣": (
    <>
      <circle cx="12" cy="6.3" r="4.3" />
      <circle cx="6.6" cy="13.2" r="4.3" />
      <circle cx="17.4" cy="13.2" r="4.3" />
      <path d="M12 11c-.2 4-1 7.7-3 10h6c-2-2.3-2.8-6-3-10Z" />
    </>
  ),
  "♦": (
    <path d="M12 1.8C13.4 6 16.6 9.6 19.8 12 16.6 14.4 13.4 18 12 22.2 10.6 18 7.4 14.4 4.2 12 7.4 9.6 10.6 6 12 1.8Z" />
  ),
  "♥": (
    <path d="M12 21.3 10.55 19.9C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.55 11.4L12 21.3Z" />
  ),
  "♠": (
    <path d="M12 1.5C8.8 6.7 4 9.3 4 13.6c0 2.6 2 4.6 4.4 4.6 1.1 0 2.1-.4 2.9-1-.3 2-1 3.6-2.5 4.8h6.4c-1.5-1.2-2.2-2.8-2.5-4.8.8.6 1.8 1 2.9 1 2.4 0 4.4-2 4.4-4.6 0-4.3-4.8-6.9-8-12.1Z" />
  ),
};

/** A standalone suit icon (top bar, future bidding box). */
export function SuitGlyph({
  suit,
  className,
}: {
  suit: Suit;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {SUIT_SHAPES[suit]}
    </svg>
  );
}
