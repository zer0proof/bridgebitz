/**
 * One hand component for every seat (spec §6, refined per #24's review):
 * identical card size, identical straight overlapping layout, oriented
 * to its seat — North/South horizontal, East/West sideways. A hidden
 * hand, the revealed dummy, and the human's own hand differ only in
 * whether their cards are face up, and whether the human controls them.
 * No suit columns, no fan arc, no smaller dummy cards. When the whole
 * hand is legal (#25), the hand carries the `quiet` class: a very quiet
 * warm edge instead of a per-card lift.
 */

import { type Card, cardKey, type Seat } from "@bridgebitz/engine";
import { SEAT_NAME } from "../labels";
import { useTable } from "../store";
import { CardBack } from "./CardBack";
import { CardFace } from "./CardFace";

export function Hand({ seat }: { seat: Seat }) {
  const southHand = useTable((s) => s.southHand);
  const opponent = useTable((s) => s.hands.find((h) => h.seat === seat));
  const dummySeat = useTable((s) => (s.dummy === null ? null : s.dummy.seat));
  const legal = useTable((s) => s.legal);
  const legalHand = useTable((s) => s.legalHand);
  const playCard = useTable((s) => s.playCard);

  const faceUp = seat === "S" || dummySeat === seat;
  const cards: readonly Card[] = faceUp
    ? seat === "S"
      ? southHand
      : (opponent?.cards ?? [])
    : [];
  const backs = faceUp ? 0 : (opponent?.backs ?? 13);
  const mine = legalHand === seat;
  const isLegal = (card: Card) =>
    legal.some((held) => cardKey(held) === cardKey(card));
  // #25: when the whole hand is legal (opening lead, free discard) the
  // hand gets a very quiet warm edge instead of a per-card lift.
  const quiet =
    mine && cards.length > 0 && cards.every((card) => isLegal(card));
  const label = faceUp
    ? seat === "S"
      ? "Your hand"
      : `Dummy — ${SEAT_NAME[seat]}`
    : `${SEAT_NAME[seat]}'s hand`;

  return (
    <fieldset
      className={`hand hand--${seat.toLowerCase()}${quiet ? " quiet" : ""}`}
    >
      <legend className="sr-only">{label}</legend>
      {faceUp
        ? cards.map((card) => (
            <span key={cardKey(card)} className="slot">
              <CardFace
                card={card}
                playable={mine && isLegal(card)}
                onPlay={playCard}
              />
            </span>
          ))
        : Array.from({ length: backs }, (_, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: identical decorative backs; position is the only identity
              key={index}
              className="slot"
            >
              <CardBack />
            </span>
          ))}
    </fieldset>
  );
}
