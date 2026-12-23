import { useEffect } from "react";
import { BiddingBox } from "./components/BiddingBox";
import { Board } from "./components/Board";
import { TopBar } from "./components/TopBar";
import { useTable } from "./store";
import "./app.css";

/**
 * The Bridge Bitz shell — v1 step ⑦ (ticket #15): the dark frame, the
 * felt table, the center auction record, the bottom two-step bidding
 * box, and card play. The scoring UI (⑧), accessibility pass (⑨), and
 * autosave/undo (⑩) layer on after this.
 */
function App() {
  const init = useTable((s) => s.init);
  const message = useTable((s) => s.message);
  const phase = useTable((s) => s.phase);
  useEffect(() => {
    init();
  }, [init]);
  return (
    <div className="app">
      <TopBar />
      <main className="table-area">
        <h1 className="sr-only">Bridge Bitz</h1>
        <p className="status" aria-live="polite">
          {message}
        </p>
        <Board />
      </main>
      {phase === "auction" ? <BiddingBox /> : null}
    </div>
  );
}

export default App;
