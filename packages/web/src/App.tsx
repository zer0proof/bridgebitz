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
 * rubber flow. Step ⑨'s narration rides the status line; autosave and
 * undo (⑩) layer on after this.
 */
function App() {
  const init = useTable((s) => s.init);
  const message = useTable((s) => s.message);
  const phase = useTable((s) => s.phase);
  const interstitial = useTable((s) => s.dealEnd !== null);
  useEffect(() => {
    init();
  }, [init]);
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
