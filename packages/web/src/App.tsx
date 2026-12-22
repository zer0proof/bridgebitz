import { DECK_SIZE } from "@bridgebitz/engine";

function App() {
  return (
    <main>
      <h1>Bridge Bitz</h1>
      <p>Solo rubber bridge against three AI seats.</p>
      <p>Engine linked — {DECK_SIZE}-card deck ready to deal.</p>
    </main>
  );
}

export default App;
