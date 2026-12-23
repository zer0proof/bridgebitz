/**
 * The card back: cream border, deep indigo field, symmetric lattice and
 * central medallion — the same 250×350 SVG coordinate system as the
 * face, so backs are exactly the same size as every face-up card.
 */

import { useId } from "react";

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
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path
            d="M0 11 L11 0 L22 11 L11 22 Z"
            fill="none"
            stroke="#3c5a85"
            strokeWidth="1.6"
          />
          <circle cx="11" cy="11" r="1.4" fill="#c6a35c" />
        </pattern>
      </defs>
      <rect
        x="2"
        y="2"
        width="246"
        height="346"
        rx="17"
        fill="#f4f0e2"
        stroke="#c5bfa8"
        strokeWidth="3"
      />
      <rect
        x="14"
        y="14"
        width="222"
        height="322"
        rx="10"
        fill="#1d2f4e"
        stroke="#c6a35c"
        strokeWidth="3"
      />
      <rect
        x="26"
        y="26"
        width="198"
        height="298"
        rx="5"
        fill={`url(#${patternId})`}
        stroke="#8aa3c7"
        strokeWidth="1.5"
      />
      <g transform="translate(125 175)">
        <rect
          x="-44"
          y="-68"
          width="88"
          height="136"
          rx="44"
          fill="#162742"
          stroke="#c6a35c"
          strokeWidth="3"
        />
        <path
          d="M0 -48 L28 0 L0 48 L-28 0 Z"
          fill="none"
          stroke="#c6a35c"
          strokeWidth="2.5"
        />
        <path d="M0 -20 L12 0 L0 20 L-12 0 Z" fill="#c6a35c" />
      </g>
    </svg>
  );
}
