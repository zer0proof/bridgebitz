/**
 * Seeded deterministic RNG.
 *
 * The engine must be fully replayable from `(seed, action log)`, so every
 * random draw comes from a named, independent stream derived from the seed:
 * the first dealer comes from the "first-dealer" stream and deal `n`'s
 * shuffle from the "deal:n" stream. Replaying a rubber therefore never
 * depends on how many draws happened before — a deal is a pure function of
 * (seed, deal number).
 *
 * cyrb128 + sfc32: small, well-known, dependency-free, uniform in [0, 1).
 */

export type RngSeed = string | number;

export function createRng(seed: RngSeed, stream: string): () => number {
  return sfc128(...cyrb128(`${String(seed)}\u0000${stream}`));
}

function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h2 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h3 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h4 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h1 ^ (h4 >>> 19), 2716044179);
  return [
    (h1 ^ h2 ^ h3 ^ h4) >>> 0,
    (h2 ^ h1) >>> 0,
    (h3 ^ h1) >>> 0,
    (h4 ^ h1) >>> 0,
  ];
}

function sfc128(
  a: number,
  b: number,
  c: number,
  d: number,
): () => number {
  return () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
