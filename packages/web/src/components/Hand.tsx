/**
 * The hands (spec §6): South face up at the bottom, card backs for
 * every hidden player (never count badges), and the dummy face up in
 * suit columns once revealed. Turn feedback is at the card level
 * (§6/§7.8): the acting hand's legal cards lift and outline; the rest
 * dim. When the human declares, the dummy's cards are theirs to play.
 *
 * The hand and the dummy are named `<fieldset>` groups — the semantic
 * element behind `role="group"` — so a screen reader announces the
 * grouping while the cards stay individually focusable.
 */

import { type Card, cardKey, type Seat, SUITS } from "@bridgebitz/engine";
import { SEAT_NAME } from "../labels";
import { useTable } from "../store";
import { CardFace } from "./CardFace";

function useIsLegal(): {
  active: (seat: Seat) => boolean;
  isLegal: (card: Card) => boolean;
} {
  const legal = useTable((s) => s.legal);
  const legalHand = useTable((s) => s.legalHand);
  return {
    active: (seat: Seat) => legalHand === seat,
    isLegal: (card: Card) =>
      legal.some((held) => cardKey(held) === cardKey(card)),
  };
}

export function SouthHand() {
  const cards = useTable((s) => s.southHand);
  const playCard = useTable((s) => s.playCard);
  const { active, isLegal } = useIsLegal();
  const mine = active("S");
  const mid = (cards.length - 1) / 2;
  return (
    <fieldset className="hand">
      <legend className="sr-only">Your hand</legend>
      {cards.map((card, index) => (
        <span
          key={cardKey(card)}
          className="fan-slot"
          style={{ transform: `rotate(${(index - mid) * 3.2}deg)` }}
        >
          <CardFace
            card={card}
            size="card--hand"
            playable={mine && isLegal(card)}
            onPlay={playCard}
          />
        </span>
      ))}
    </fieldset>
  );
}

export function DummyHand({
  seat,
  cards,
}: {
  seat: Seat;
  cards: readonly Card[];
}) {
  const playCard = useTable((s) => s.playCard);
  const { active, isLegal } = useIsLegal();
  const mine = active(seat);
  return (
    <fieldset className="dummy">
      <legend className="sr-only">Dummy — {SEAT_NAME[seat]}</legend>
      {SUITS.map((suit) => {
        const inSuit = cards.filter((card) => card.suit === suit);
        if (inSuit.length === 0) {
          return null;
        }
        return (
          <span key={suit} className="suit-col">
            {inSuit.map((card) => (
              <CardFace
                key={cardKey(card)}
                card={card}
                size="card--small"
                playable={mine && isLegal(card)}
                onPlay={playCard}
              />
            ))}
          </span>
        );
      })}
    </fieldset>
  );
}

/** Card backs for a hidden player; purely visual, so fully hidden. */
export function Backs({
  count,
  orientation,
}: {
  count: number;
  orientation: "row" | "column";
}) {
  if (count <= 0) {
    return null;
  }
  return (
    <div className={`backs backs--${orientation}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: identical decorative backs; position is the only identity
          key={index}
          className={`back${orientation === "column" ? " back--side" : ""}`}
        />
      ))}
    </div>
  );
}
