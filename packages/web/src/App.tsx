import { useEffect } from "react";
import { BiddingBox } from "./components/BiddingBox";
import { Board } from "./components/Board";
import { ScoreModal } from "./components/ScoreModal";
import { TopBar } from "./components/TopBar";
import { useTable } from "./store";
import "./app.css";

/**
 * The Bridge Bitz shell — v1 steps ⑥–⑧: the dark frame, the felt
 * table, the center auction record, the bottom two-step bidding box,
 * card play, and the score modal with its deal-end interstitial and
 * rubber flow. Step ⑨'s narration rides the status line. Step ⑩ boots
 * through the autosave — the saved rubber replays, or a fresh one is
 * dealt — and takes Ctrl+Z / Ctrl+Shift+Z for undo and redo.
 */
function App() {
  const boot = useTable((s) => s.boot);
  const message = useTable((s) => s.message);
  const phase = useTable((s) => s.phase);
  const interstitial = useTable((s) => s.dealEnd !== null);
  useEffect(() => {
    boot();
  }, [boot]);

  // Undo/redo from anywhere: the platform convention, guarded by the
  // store (never past the current hand, never mid-pump). Listed in the
  // keyboard-help popover.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          useTable.getState().redo();
        } else {
          useTable.getState().undo();
        }
      } else if (key === "y") {
        event.preventDefault();
        useTable.getState().redo();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div className="app">
      <TopBar />
      <main className="table-area">
        <h1 className="sr-only">Bridge Bitz</h1>
        <p className="status" role="status" aria-live="polite">
          {message}
        </p>
        <Board />
      </main>
      {/* The bidding box waits behind the deal-end interstitial: the
          finished deal is acknowledged before the next auction starts. */}
      {phase === "auction" && !interstitial ? <BiddingBox /> : null}
      <ScoreModal />
    </div>
  );
}

export default App;
