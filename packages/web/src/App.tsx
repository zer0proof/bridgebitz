import { useEffect } from "react";
import { Board } from "./components/Board";
import { TopBar } from "./components/TopBar";
import { useTable } from "./store";
import "./app.css";

/**
 * The Bridge Bitz shell — v1 step ⑥ (ticket #14): the dark frame, the
 * felt table, and card play. The auction UI (⑦), scoring UI (⑧), the
 * accessibility pass (⑨), and autosave/undo (⑩) layer on after this.
 */
function App() {
  const init = useTable((s) => s.init);
  const message = useTable((s) => s.message);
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
    </div>
  );
}

export default App;
