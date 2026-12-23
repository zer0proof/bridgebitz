/**
 * A call as compact bridge notation on screen (`1NT`, `1♥`, `Pass`,
 * `X`, `XX`) and full words for assistive tech ("one no-trump",
 * "pass", "double"), per spec §7.5. Suit symbols are vectors, never
 * Unicode glyphs — font coverage for ♣♦♥♠ is unreliable (SuitIcon).
 */

import type { Call } from "@bridgebitz/engine";
import { callName } from "../labels";
import { SuitGlyph } from "./SuitIcon";

export function CallLabel({ call }: { call: Call }) {
  const red =
    call.type === "bid" && (call.strain === "♦" || call.strain === "♥");
  return (
    <>
      <span aria-hidden="true" className={`call-symbol${red ? " red" : ""}`}>
        {call.type === "bid" ? (
          <>
            {call.level}
            {call.strain === "NT" ? (
              <span className="call-nt">NT</span>
            ) : (
              <SuitGlyph suit={call.strain} className="call-suit" />
            )}
          </>
        ) : call.type === "pass" ? (
          "Pass"
        ) : call.type === "double" ? (
          "X"
        ) : (
          "XX"
        )}
      </span>
      <span className="sr-only">{callName(call)}</span>
    </>
  );
}
