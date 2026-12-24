/**
 * The card back (#25's locked variant B): a micro-dot navy field inside
 * concentric cream hairline frames with a small central diamond emblem
 * and a white border — the same 250×350 SVG coordinate system as the
 * face, so backs are exactly the same size as every face-up card.
 */

import { useId } from "react";

const WHITE = "#ffffff";
const EDGE = "#dde3e9";
const NAVY = "#1e3346";
const CREAM = "#a8c9de";

export function CardBack() {
  const patternId = `cardback-${useId().replace(/:/g, "")}`;
  return (
    <svg
      className="card back-art"
      viewBox="0 0 250 350"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern
          id={patternId}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="7" cy="7" r="1.3" fill="#5e88ab" opacity="0.65" />
        </pattern>
      </defs>
      <rect
        x="2"
        y="2"
        width="246"
        height="346"
        rx="20"
        fill={WHITE}
        stroke={EDGE}
        strokeWidth="2"
      />
      <rect x="12" y="12" width="226" height="326" rx="13" fill={NAVY} />
      <rect
        x="20"
        y="20"
        width="210"
        height="310"
        rx="9"
        fill={`url(#${patternId})`}
      />
      <rect
        x="28"
        y="28"
        width="194"
        height="294"
        rx="6"
        fill="none"
        stroke={CREAM}
        strokeWidth="1.2"
      />
      <g transform="translate(125 175)">
        <rect
          x="-30"
          y="-46"
          width="60"
          height="92"
          rx="8"
          fill="#162a3c"
          stroke={CREAM}
          strokeWidth="1.5"
        />
        <path
          d="M0 -26 L19 0 L0 26 L-19 0 Z"
          fill="none"
          stroke="#e5edf2"
          strokeWidth="2.5"
        />
        <path d="M0 -9 L7 0 L0 9 L-7 0 Z" fill="#e5edf2" />
      </g>
    </svg>
  );
}
