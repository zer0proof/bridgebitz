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
import {
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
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

  // The roving tabindex (ADR-0002 item 1): one tab stop per hand,
  // Left/Right (plus Up/Down on the sideways East/West hands) walking
  // card to card, Home/End jumping to the ends. The stop clamps at the
  // edges — a hand is a physical row, not a wrap-around selector like
  // the bidding box. Every card stays focusable even when unplayable
  // (aria-disabled + dimmed); this covers South's own hand and the
  // revealed dummy, whichever the human is playing from.
  const [focusIndex, setFocusIndex] = useState(0);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastFocused = useRef<string | null>(null);
  const wasMine = useRef(false);
  const fieldRef = useRef<HTMLFieldSetElement | null>(null);
  const sideways = seat === "E" || seat === "W";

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
  const roving = Math.min(focusIndex, Math.max(0, cards.length - 1));

  function focusCard(index: number): void {
    const clamped = Math.max(0, Math.min(index, cards.length - 1));
    setFocusIndex(clamped);
    buttonRefs.current[clamped]?.focus();
  }

  function onCardKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ): void {
    const key = event.key;
    const next =
      key === "ArrowRight" || (sideways && key === "ArrowDown")
        ? index + 1
        : key === "ArrowLeft" || (sideways && key === "ArrowUp")
          ? index - 1
          : key === "Home"
            ? 0
            : key === "End"
              ? cards.length - 1
              : null;
    if (next === null) {
      return;
    }
    event.preventDefault();
    focusCard(next);
  }

  // When the focused card is played it unmounts and the browser drops
  // focus to <body>; put it back on the roving card so the hand keeps
  // the keyboard. Only this hand's own focus is ever restored.
  useEffect(() => {
    const key = lastFocused.current;
    if (key === null || cards.some((card) => cardKey(card) === key)) {
      return;
    }
    lastFocused.current = null;
    if (document.activeElement === document.body) {
      buttonRefs.current[roving]?.focus();
    }
  }, [cards, roving]);

  // When this hand becomes the one to play from, focus moves into it:
  // the leftmost legal card, or the leftmost card when the whole hand
  // is legal. The declarer's shuttle between own hand and dummy — two
  // focus trips per trick — is the case that needs it (⑨ review
  // nitpick 1). Focus is never stolen while a dialog holds it (the
  // score sheet, the help popover, the deal-end interstitial) or when
  // this hand already has it. The helpers are inlined so the effect
  // depends only on state, not on per-render functions.
  useEffect(() => {
    if (mine && !wasMine.current) {
      const { helpOpen, scoreOpen, dealEnd } = useTable.getState();
      const root = fieldRef.current;
      if (
        !helpOpen &&
        !scoreOpen &&
        dealEnd === null &&
        root !== null &&
        !root.contains(document.activeElement)
      ) {
        const firstLegal = cards.findIndex((card) =>
          legal.some((held) => cardKey(held) === cardKey(card)),
        );
        const target = Math.max(
          0,
          Math.min(firstLegal === -1 ? 0 : firstLegal, cards.length - 1),
        );
        setFocusIndex(target);
        buttonRefs.current[target]?.focus();
      }
    }
    wasMine.current = mine;
  }, [mine, cards, legal]);

  return (
    <fieldset
      ref={fieldRef}
      className={`hand hand--${seat.toLowerCase()}${quiet ? " quiet" : ""}`}
    >
      <legend className="sr-only">{label}</legend>
      {faceUp
        ? cards.map((card, index) => (
            <span key={cardKey(card)} className="slot">
              <CardFace
                card={card}
                playable={mine && isLegal(card)}
                onPlay={playCard}
                tabIndex={index === roving ? 0 : -1}
                buttonRef={(node) => {
                  buttonRefs.current[index] = node;
                }}
                onKeyDown={(event) => onCardKeyDown(event, index)}
                onFocus={() => {
                  lastFocused.current = cardKey(card);
                }}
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
