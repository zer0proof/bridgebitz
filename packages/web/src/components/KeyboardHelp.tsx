/**
 * The "?" keyboard-help popover (spec §7.8, ADR-0002): the shortcuts
 * that make the whole table operable by keyboard, opened from the
 * top-bar icon or the "?" key from anywhere, closed with "?" or
 * Escape, with focus moved in on open and returned on close. It rides
 * above every other surface (the score modal included), and the score
 * modal holds its Escape while this is open.
 */

import { useEffect, useRef } from "react";
import { useTable } from "../store";

/** One shortcut row: the keys, then what they do. */
const SHORTCUTS: ReadonlyArray<{ keys: string; does: string }> = [
  {
    keys: "Arrow keys",
    does: "move within a hand card by card, and within the bidding box level to strain",
  },
  { keys: "Home / End", does: "jump to the first / last card of the hand" },
  {
    keys: "Enter or Space",
    does: "play the focused card, or pick the focused bid",
  },
  { keys: "Escape", does: "back out a chosen level, or close any open panel" },
  {
    keys: "Ctrl+Z",
    does: "take back to your previous bid or play — free within the current hand; the AI seats replay identically",
  },
  {
    keys: "Ctrl+Shift+Z",
    does: "redo what you took back, AI turns included (Ctrl+Y works too)",
  },
  {
    keys: "?",
    does: "open and close this help, from anywhere",
  },
];

export function KeyboardHelp() {
  const helpOpen = useTable((s) => s.helpOpen);
  const toggleHelp = useTable((s) => s.toggleHelp);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // "?" anywhere toggles the help.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "?") {
        event.preventDefault();
        useTable.getState().toggleHelp();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // While open: Escape closes, focus moves in and comes back.
  useEffect(() => {
    if (!helpOpen) {
      return;
    }
    const restore = document.activeElement;
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        useTable.getState().toggleHelp();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (restore instanceof HTMLElement && document.contains(restore)) {
        restore.focus();
      }
    };
  }, [helpOpen]);

  return (
    <>
      <button
        type="button"
        className="bar-icon help-icon"
        aria-label="Keyboard help"
        aria-expanded={helpOpen}
        aria-controls={helpOpen ? "keyboard-help" : undefined}
        onClick={toggleHelp}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M9 9a3 3 0 1 1 4.6 2.5c-1 .7-1.6 1.3-1.6 2.5" />
          <path d="M12 17.5h.01" />
          <rect x="3" y="4" width="18" height="16" rx="3" />
        </svg>
      </button>
      {helpOpen ? (
        <div className="help-backdrop">
          <div
            id="keyboard-help"
            role="dialog"
            aria-modal="true"
            aria-labelledby="keyboard-help-title"
            className="help-popover"
          >
            <div className="modal-heading">
              <h2 id="keyboard-help-title">Keyboard help</h2>
              <button
                ref={closeRef}
                type="button"
                className="modal-close"
                aria-label="Close keyboard help"
                onClick={toggleHelp}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <ul className="help-list">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.keys}>
                  <span className="help-keys">{shortcut.keys}</span>
                  <span className="help-does">{shortcut.does}</span>
                </li>
              ))}
            </ul>
            <p className="help-note">
              The status line under the top bar narrates every call and card as
              it happens; the auction record and the score sheet are the
              permanent record to review. Cards you may not play stay focusable
              but disabled, never hidden from the keyboard.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
