# Gap-frequency analysis — what fires the v1 bidding gap markers

Wayfinder map [#30](https://github.com/zer0proof/bridgebitz/issues/30), ticket [#33](https://github.com/zer0proof/bridgebitz/issues/33). Regenerate with `npx tsx scripts/gap-frequency.ts` (env `GAP_SEEDS`); the run is a pure function of the seed range.

The all-AI fast-check rubber harness (`brain.test.ts` shape) driven at scale: every seat played by the v1 SAYC-basic brain, one deterministic rubber per seed `gap-<n>`, the brain's own `decideBid` wrapped so each out-of-book bidding decision is captured with its full context (auction so far, hand, legal calls).

## Headline numbers

| measure | value |
| --- | --- |
| rubbers (seeds) | 2000 |
| deals played (incl. pass-outs) | 22785 |
| auction decisions (calls) | 179963 |
| **bidding gaps** | **29095** (16.2% of calls; 1.28 per deal) |
| deals with ≥1 bidding gap | 11220 (49.2%) |
| play gaps (counted only, out of scope) | 45127 (3.9% of 1152372 play decisions) |

## Categories

Operational definitions, evaluated at the gap moment (the same interference semantics the brain itself uses):

| category | definition | count | % of bidding gaps |
| --- | --- | --- | --- |
| competitive-interference | opponents entered beyond their opening bid (overcalls, raises, takeout-shaped calls) before the gap | 20345 | 69.9% |
| unpinned-competitor | opponents opened but never called again; our overcall/advancer continuation is unpinned | 4390 | 15.1% |
| unpinned-opener-rebid | uncontested; this seat opened, no rebid rule matched (NT follow-ups, fall-throughs) | 2861 | 9.8% |
| unpinned-response | uncontested; partner's side owns the opening, no book row matched (weak twos, preempts, NT follow-ups, fall-throughs) | 1494 | 5.1% |
| blackwood-tail | the 4NT asker placing after a 5-level answer (the tail's only gap position) | 5 | 0.0% |
| auction-bounds | no legal bid existed (the four-beat bound) — passes non-gap by design, so expected zero | 0 | 0.0% |
| opening-fallthrough | no bid yet in the auction — opening decisions cannot gap by construction | 0 | 0.0% |
| other | anything else | 0 | 0.0% |

## Frequency by auction shape

Beat numbering: the nth time this seat speaks non-pass. Examples show the auction up to the gap, the acting hand (HCP, shape ♠♥♦♣), and the bids that were legal at the gap.

| # | auction shape | category | count | % of gaps |
| --- | --- | --- | --- | --- |
| 1 | opener/beat-2 over 1-suit (contested) | competitive-interference | 7464 | 25.7% |
| 2 | responder/beat-1 over 1-suit (contested) | competitive-interference | 7029 | 24.2% |
| 3 | overcaller-rebid/beat-2 over 1-suit | unpinned-competitor | 3257 | 11.2% |
| 4 | opener/beat-2 over 1-suit | unpinned-opener-rebid | 2324 | 8.0% |
| 5 | responder/beat-2 over 1-suit (contested) | competitive-interference | 1725 | 5.9% |
| 6 | overcaller-rebid/beat-2 over 1-suit (contested) | competitive-interference | 1713 | 5.9% |
| 7 | responder/beat-1 over 1NT (contested) | competitive-interference | 742 | 2.6% |
| 8 | responder/beat-1 over weak-two | unpinned-response | 711 | 2.4% |
| 9 | opener/beat-2 over 1NT (contested) | competitive-interference | 677 | 2.3% |
| 10 | advancer/beat-1 over 1-suit | unpinned-competitor | 515 | 1.8% |
| 11 | opener/beat-2 over 1NT | unpinned-opener-rebid | 496 | 1.7% |
| 12 | responder/beat-1 over 3-preempt | unpinned-response | 392 | 1.3% |
| 13 | overcaller-rebid/beat-2 over 1NT | unpinned-competitor | 386 | 1.3% |
| 14 | advancer/beat-1 over 1-suit (contested) | competitive-interference | 295 | 1.0% |
| 15 | responder/beat-1 over 1-suit | unpinned-response | 294 | 1.0% |
| 16 | responder/beat-1 over weak-two (contested) | competitive-interference | 154 | 0.5% |
| 17 | opener/beat-2 over strong-2♣ (contested) | competitive-interference | 136 | 0.5% |
| 18 | opener/beat-2 over weak-two (contested) | competitive-interference | 133 | 0.5% |
| 19 | responder/beat-1 over strong-2♣ (contested) | competitive-interference | 124 | 0.4% |
| 20 | responder/beat-2 over 1-suit | unpinned-response | 97 | 0.3% |
| 21 | overcaller-rebid/beat-2 over weak-two | unpinned-competitor | 79 | 0.3% |
| 22 | advancer/beat-1 over weak-two | unpinned-competitor | 63 | 0.2% |
| 23 | overcaller-rebid/beat-2 over strong-2♣ | unpinned-competitor | 52 | 0.2% |
| 24 | responder/beat-2 over 1NT (contested) | competitive-interference | 38 | 0.1% |
| 25 | responder/beat-2 over strong-2♣ (contested) | competitive-interference | 35 | 0.1% |
| 26 | overcaller-rebid/beat-2 over strong-2♣ (contested) | competitive-interference | 29 | 0.1% |
| 27 | overcaller-rebid/beat-2 over 1NT (contested) | competitive-interference | 29 | 0.1% |
| 28 | opener/beat-2 over 2NT | unpinned-opener-rebid | 26 | 0.1% |
| 29 | advancer/beat-1 over strong-2♣ (contested) | competitive-interference | 22 | 0.1% |
| 30 | advancer/beat-1 over strong-2♣ | unpinned-competitor | 20 | 0.1% |
| 31 | opener/beat-2 over strong-2♣ | unpinned-opener-rebid | 15 | 0.1% |
| 32 | advancer/beat-1 over 3-preempt | unpinned-competitor | 14 | 0.0% |
| 33 | tail-asker over 1-suit | blackwood-tail | 5 | 0.0% |
| 34 | advancer/beat-1 over 4-preempt | unpinned-competitor | 4 | 0.0% |

<details><summary><code>opener/beat-2 over 1-suit (contested)</code> — 7464× (HCP p10 12 / p50 13 / p90 17)</summary>

- `gap-1` deal 3, E (call #5): `E 1♦ – S pass – W 2♣ – N 2♠` — 15 HCP, ♠1 ♥4 ♦4 ♣4; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 3, E (call #9): `E 1♦ – S pass – W 2♣ – N 2♠ – E pass – S 4♠ – W pass – N pass` — 15 HCP, ♠1 ♥4 ♦4 ♣4; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 6, N (call #5): `N 1♦ – E 1♥ – S 2♦ – W 3♥` — 12 HCP, ♠5 ♥2 ♦6 ♣0; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over 1-suit (contested)</code> — 7029× (HCP p10 3 / p50 7 / p90 11)</summary>

- `gap-1` deal 16, S (call #5, vuln): `S pass – W pass – N 1♣ – E 1♥` — 3 HCP, ♠3 ♥2 ♦5 ♣3; legal bids 1♠ 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 16, S (call #9, vuln): `S pass – W pass – N 1♣ – E 1♥ – S pass – W 1♠ – N pass – E pass` — 3 HCP, ♠3 ♥2 ♦5 ♣3; legal bids 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-2` deal 2, W (call #5): `W pass – N pass – E 1♣ – S 1♦` — 6 HCP, ♠5 ♥3 ♦3 ♣2; legal bids 1♥ 1♠ 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over 1-suit</code> — 3257× (HCP p10 8 / p50 11 / p90 14)</summary>

- `gap-1` deal 16, E (call #8, vuln): `S pass – W pass – N 1♣ – E 1♥ – S pass – W 1♠ – N pass` — 15 HCP, ♠1 ♥7 ♦4 ♣1; legal bids 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-2` deal 2, S (call #8): `W pass – N pass – E 1♣ – S 1♦ – W pass – N 3♦ – E pass` — 15 HCP, ♠1 ♥3 ♦5 ♣4; legal bids 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-3` deal 3, N (call #6): `W 1♥ – N 1♠ – E pass – S 2NT – W pass` — 8 HCP, ♠6 ♥0 ♦2 ♣5; legal bids 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over 1-suit</code> — 2324× (HCP p10 12 / p50 13 / p90 15)</summary>

- `gap-1` deal 1, N (call #6): `W pass – N 1♣ – E pass – S 1♦ – W pass` — 12 HCP, ♠3 ♥3 ♦2 ♣5; legal bids 1♥ 1♠ 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 7, S (call #6): `E pass – S 1♦ – W pass – N 1♠ – E pass` — 12 HCP, ♠2 ♥4 ♦4 ♣3; legal bids 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 11, S (call #6, vuln): `E pass – S 1♠ – W pass – N 2♣ – E pass` — 12 HCP, ♠5 ♥2 ♦4 ♣2; legal bids 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-2 over 1-suit (contested)</code> — 1725× (HCP p10 6 / p50 8 / p90 11)</summary>

- `gap-1` deal 3, W (call #7): `E 1♦ – S pass – W 2♣ – N 2♠ – E pass – S 4♠` — 12 HCP, ♠2 ♥1 ♦6 ♣4; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 6, S (call #7): `N 1♦ – E 1♥ – S 2♦ – W 3♥ – N pass – E pass` — 8 HCP, ♠5 ♥0 ♦4 ♣4; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-3` deal 1, N (call #8): `E pass – S 1♦ – W pass – N 1♥ – E 1♠ – S pass – W 2♦` — 12 HCP, ♠4 ♥4 ♦1 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over 1-suit (contested)</code> — 1713× (HCP p10 9 / p50 11 / p90 14)</summary>

- `gap-1` deal 3, N (call #8): `E 1♦ – S pass – W 2♣ – N 2♠ – E pass – S 4♠ – W pass` — 10 HCP, ♠5 ♥3 ♦2 ♣3; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 6, E (call #6): `N 1♦ – E 1♥ – S 2♦ – W 3♥ – N pass` — 11 HCP, ♠1 ♥7 ♦1 ♣4; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-1` deal 8, W (call #6): `S 1♦ – W 1♥ – N 2♦ – E pass – S pass` — 13 HCP, ♠2 ♥5 ♦2 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over 1NT (contested)</code> — 742× (HCP p10 3 / p50 6 / p90 10)</summary>

- `gap-6` deal 16, W (call #5): `W pass – N pass – E 1NT – S 2♦` — 5 HCP, ♠4 ♥3 ♦2 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 5, N (call #3): `S 1NT – W 2♦` — 7 HCP, ♠3 ♥4 ♦1 ♣5; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 5, N (call #7): `S 1NT – W 2♦ – N pass – E 4♦ – S pass – W pass` — 7 HCP, ♠3 ♥4 ♦1 ♣5; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over weak-two</code> — 711× (HCP p10 6 / p50 11 / p90 16)</summary>

- `gap-2` deal 4, N (call #4, vuln): `E pass – S 2♦ – W pass` — 11 HCP, ♠4 ♥4 ♦2 ♣3; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-6` deal 19, N (call #3, vuln): `S 2♦ – W pass` — 11 HCP, ♠6 ♥2 ♦2 ♣3; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-10` deal 9, E (call #6, vuln): `N pass – E pass – S pass – W 2♠ – N pass` — 10 HCP, ♠2 ♥2 ♦5 ♣4; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over 1NT (contested)</code> — 677× (HCP p10 15 / p50 16 / p90 17)</summary>

- `gap-6` deal 16, E (call #7): `W pass – N pass – E 1NT – S 2♦ – W pass – N pass` — 15 HCP, ♠3 ♥3 ♦3 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 5, S (call #5): `S 1NT – W 2♦ – N pass – E 4♦` — 17 HCP, ♠5 ♥3 ♦2 ♣3; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 12, E (call #5, vuln): `E 1NT – S pass – W 2♣ – N 2♥` — 15 HCP, ♠4 ♥2 ♦3 ♣4; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over 1-suit</code> — 515× (HCP p10 3 / p50 7 / p90 11)</summary>

- `gap-13` deal 4, N (call #5): `N pass – E 1♠ – S 2♦ – W pass` — 9 HCP, ♠4 ♥4 ♦2 ♣3; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-17` deal 11, N (call #5, vuln): `N pass – E 1♠ – S 1NT – W pass` — 11 HCP, ♠4 ♥2 ♦2 ♣5; legal bids 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-23` deal 1, W (call #4): `N 1♣ – E 1NT – S pass` — 6 HCP, ♠2 ♥4 ♦4 ♣3; legal bids 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over 1NT</code> — 496× (HCP p10 15 / p50 16 / p90 17)</summary>

- `gap-1` deal 18, E (call #6, vuln): `N pass – E 1NT – S pass – W 3NT – N pass` — 17 HCP, ♠5 ♥3 ♦2 ♣3; legal bids 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-3` deal 13, N (call #8, vuln): `E pass – S pass – W pass – N 1NT – E pass – S 3NT – W pass` — 16 HCP, ♠3 ♥4 ♦2 ♣4; legal bids 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 24, E (call #5, vuln): `E 1NT – S pass – W 2NT – N pass` — 17 HCP, ♠3 ♥2 ♦3 ♣5; legal bids 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over 3-preempt</code> — 392× (HCP p10 6 / p50 10 / p90 16)</summary>

- `gap-10` deal 6, N (call #4): `E pass – S 3♠ – W pass` — 8 HCP, ♠2 ♥3 ♦4 ♣4; legal bids 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-19` deal 1, W (call #4): `N pass – E 3♣ – S pass` — 9 HCP, ♠5 ♥2 ♦5 ♣1; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-26` deal 1, W (call #4): `N pass – E 3♣ – S pass` — 15 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over 1NT</code> — 386× (HCP p10 10 / p50 11 / p90 14)</summary>

- `gap-7` deal 5, W (call #6): `S 1NT – W 2♦ – N pass – E 4♦ – S pass` — 10 HCP, ♠2 ♥4 ♦6 ♣1; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-12` deal 3, E (call #7): `W pass – N 1NT – E 2♦ – S pass – W 2♥ – N pass` — 12 HCP, ♠2 ♥1 ♦6 ♣4; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-37` deal 2, N (call #9): `N pass – E pass – S pass – W 1NT – N 2♥ – E pass – S 3♦ – W pass` — 10 HCP, ♠5 ♥5 ♦1 ♣2; legal bids 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over 1-suit (contested)</code> — 295× (HCP p10 3 / p50 9 / p90 16)</summary>

- `gap-1` deal 8, E (call #4): `S 1♦ – W 1♥ – N 2♦` — 9 HCP, ♠4 ♥2 ♦3 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-4` deal 4, S (call #5, vuln): `S pass – W 1♣ – N 1♠ – E 2♣` — 8 HCP, ♠2 ♥4 ♦4 ♣3; legal bids 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-7` deal 16, S (call #6): `E 1♥ – S pass – W 2♥ – N 2♠ – E pass` — 10 HCP, ♠3 ♥3 ♦4 ♣3; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over 1-suit</code> — 294× (HCP p10 11 / p50 12 / p90 16)</summary>

- `gap-19` deal 3, N (call #3): `S 1♠ – W pass` — 12 HCP, ♠2 ♥3 ♦4 ♣4; legal bids 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-27` deal 5, W (call #4): `N pass – E 1♥ – S pass` — 11 HCP, ♠3 ♥2 ♦4 ♣4; legal bids 1♠ 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-27` deal 15, N (call #3, vuln): `S 1♠ – W pass` — 12 HCP, ♠2 ♥4 ♦4 ♣3; legal bids 1NT 2♣ 2♦ 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over weak-two (contested)</code> — 154× (HCP p10 6 / p50 10 / p90 15)</summary>

- `gap-6` deal 4, E (call #3): `W 2♥ – N 2♠` — 16 HCP, ♠1 ♥4 ♦3 ♣5; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-6` deal 4, E (call #7): `W 2♥ – N 2♠ – E pass – S 4♠ – W pass – N pass` — 16 HCP, ♠1 ♥4 ♦3 ♣5; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-30` deal 6, N (call #5, vuln): `N pass – E pass – S 2♦ – W 2♥` — 9 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over strong-2♣ (contested)</code> — 136× (HCP p10 7 / p50 9 / p90 22)</summary>

- `gap-3` deal 15, W (call #5, vuln): `W 2♣ – N pass – E 2♦ – S 2♥` — 9 HCP, ♠4 ♥0 ♦3 ♣6; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-3` deal 15, W (call #9, vuln): `W 2♣ – N pass – E 2♦ – S 2♥ – W pass – N 3♥ – E pass – S pass` — 9 HCP, ♠4 ♥0 ♦3 ♣6; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-5` deal 4, E (call #5): `E 2♣ – S 2♦ – W pass – N 4♦` — 9 HCP, ♠3 ♥3 ♦1 ♣6; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over weak-two (contested)</code> — 133× (HCP p10 7 / p50 9 / p90 10)</summary>

- `gap-6` deal 4, W (call #5): `W 2♥ – N 2♠ – E pass – S 4♠` — 10 HCP, ♠0 ♥6 ♦3 ♣4; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-30` deal 6, S (call #7, vuln): `N pass – E pass – S 2♦ – W 2♥ – N pass – E 2♠` — 8 HCP, ♠0 ♥3 ♦6 ♣4; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-53` deal 9, W (call #6, vuln): `S pass – W 2♥ – N 2♠ – E pass – S 3♣` — 10 HCP, ♠5 ♥6 ♦1 ♣1; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-1 over strong-2♣ (contested)</code> — 124× (HCP p10 3 / p50 10 / p90 14)</summary>

- `gap-5` deal 4, W (call #3): `E 2♣ – S 2♦` — 12 HCP, ♠4 ♥4 ♦1 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-5` deal 4, W (call #7): `E 2♣ – S 2♦ – W pass – N 4♦ – E pass – S pass` — 12 HCP, ♠4 ♥4 ♦1 ♣4; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-8` deal 7, S (call #4, vuln): `W pass – N 2♣ – E 2♥` — 10 HCP, ♠3 ♥3 ♦5 ♣2; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-2 over 1-suit</code> — 97× (HCP p10 8 / p50 8 / p90 9)</summary>

- `gap-15` deal 7, W (call #7, vuln): `E 1♦ – S pass – W 2♣ – N pass – E 4♣ – S pass` — 11 HCP, ♠1 ♥3 ♦5 ♣4; legal bids 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-86` deal 11, S (call #7, vuln): `N 1♣ – E pass – S 2♣ – W pass – N 4♣ – E pass` — 8 HCP, ♠2 ♥3 ♦4 ♣4; legal bids 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-93` deal 8, N (call #9, vuln): `N pass – E pass – S 1♣ – W pass – N 2♣ – E pass – S 4♣ – W pass` — 8 HCP, ♠2 ♥4 ♦3 ♣4; legal bids 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over weak-two</code> — 79× (HCP p10 10 / p50 12 / p90 16)</summary>

- `gap-6` deal 4, N (call #6): `W 2♥ – N 2♠ – E pass – S 4♠ – W pass` — 13 HCP, ♠5 ♥1 ♦4 ♣3; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-30` deal 6, W (call #8): `N pass – E pass – S 2♦ – W 2♥ – N pass – E 2♠ – S pass` — 13 HCP, ♠4 ♥6 ♦1 ♣2; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-53` deal 9, N (call #7): `S pass – W 2♥ – N 2♠ – E pass – S 3♣ – W pass` — 13 HCP, ♠6 ♥2 ♦3 ♣2; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over weak-two</code> — 63× (HCP p10 10 / p50 16 / p90 18)</summary>

- `gap-42` deal 1, N (call #4): `E 2♥ – S pass – W pass` — 16 HCP, ♠3 ♥3 ♦4 ♣3; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-57` deal 3, W (call #3): `E pass – S 2♦` — 15 HCP, ♠2 ♥3 ♦3 ♣5; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-85` deal 18, E (call #4, vuln): `S pass – W pass – N 2♥` — 18 HCP, ♠3 ♥2 ♦3 ♣5; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over strong-2♣</code> — 52× (HCP p10 10 / p50 13 / p90 16)</summary>

- `gap-5` deal 4, S (call #6, vuln): `E 2♣ – S 2♦ – W pass – N 4♦ – E pass` — 15 HCP, ♠4 ♥3 ♦6 ♣0; legal bids 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-12` deal 5, S (call #6, vuln): `E 2♣ – S 2♥ – W pass – N 4♥ – E pass` — 10 HCP, ♠3 ♥5 ♦2 ♣3; legal bids 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-107` deal 12, W (call #7, vuln): `E pass – S 2♣ – W 2♥ – N pass – E 2♠ – S pass` — 13 HCP, ♠2 ♥7 ♦2 ♣2; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-2 over 1NT (contested)</code> — 38× (HCP p10 8 / p50 9 / p90 11)</summary>

- `gap-7` deal 12, W (call #7, vuln): `E 1NT – S pass – W 2♣ – N 2♥ – E pass – S 3♣` — 10 HCP, ♠4 ♥1 ♦5 ♣3; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-61` deal 7, E (call #7, vuln): `W 1NT – N pass – E 2♣ – S 2♠ – W pass – N pass` — 9 HCP, ♠1 ♥6 ♦4 ♣2; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-78` deal 3, N (call #9): `N pass – E pass – S 1NT – W pass – N 2♣ – E 2♥ – S pass – W 3♣` — 11 HCP, ♠6 ♥2 ♦3 ♣2; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>responder/beat-2 over strong-2♣ (contested)</code> — 35× (HCP p10 3 / p50 9 / p90 14)</summary>

- `gap-3` deal 15, E (call #7, vuln): `W 2♣ – N pass – E 2♦ – S 2♥ – W pass – N 3♥` — 6 HCP, ♠4 ♥5 ♦1 ♣3; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-43` deal 13, S (call #8, vuln): `W pass – N 2♣ – E pass – S 2♦ – W 2♥ – N pass – E 3♥` — 15 HCP, ♠6 ♥1 ♦4 ♣2; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-150` deal 2, N (call #7): `S 2♣ – W pass – N 2♦ – E 2♥ – S pass – W 4♥` — 14 HCP, ♠7 ♥2 ♦2 ♣2; legal bids 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over strong-2♣ (contested)</code> — 29× (HCP p10 10 / p50 11 / p90 16)</summary>

- `gap-3` deal 15, S (call #8, vuln): `W 2♣ – N pass – E 2♦ – S 2♥ – W pass – N 3♥ – E pass` — 16 HCP, ♠3 ♥5 ♦4 ♣1; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-43` deal 13, W (call #9): `W pass – N 2♣ – E pass – S 2♦ – W 2♥ – N pass – E 3♥ – S pass` — 11 HCP, ♠3 ♥6 ♦3 ♣1; legal bids 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-150` deal 2, E (call #8): `S 2♣ – W pass – N 2♦ – E 2♥ – S pass – W 4♥ – N pass` — 16 HCP, ♠2 ♥5 ♦4 ♣2; legal bids 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>overcaller-rebid/beat-2 over 1NT (contested)</code> — 29× (HCP p10 10 / p50 11 / p90 12)</summary>

- `gap-7` deal 12, N (call #8): `E 1NT – S pass – W 2♣ – N 2♥ – E pass – S 3♣ – W pass` — 11 HCP, ♠1 ♥7 ♦4 ♣1; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-78` deal 3, E (call #10): `N pass – E pass – S 1NT – W pass – N 2♣ – E 2♥ – S pass – W 3♣ – N pass` — 11 HCP, ♠2 ♥7 ♦3 ♣1; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-194` deal 1, E (call #8): `S 1NT – W pass – N 2♣ – E 2♦ – S pass – W 3♣ – N pass` — 14 HCP, ♠3 ♥3 ♦6 ♣1; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over 2NT</code> — 26× (HCP p10 20 / p50 20 / p90 21)</summary>

- `gap-20` deal 7, N (call #8): `E pass – S pass – W pass – N 2NT – E pass – S 3NT – W pass` — 20 HCP, ♠3 ♥3 ♦4 ♣3; legal bids 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-48` deal 6, W (call #5, vuln): `W 2NT – N pass – E 3NT – S pass` — 20 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-171` deal 10, N (call #7, vuln): `S pass – W pass – N 2NT – E pass – S 3NT – W pass` — 20 HCP, ♠2 ♥5 ♦3 ♣3; legal bids 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over strong-2♣ (contested)</code> — 22× (HCP p10 15 / p50 16 / p90 17)</summary>

- `gap-246` deal 15, N (call #6, vuln): `W 2♣ – N pass – E 2♦ – S pass – W 3♣` — 15 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-270` deal 3, N (call #4): `E 2♣ – S pass – W 2♦` — 16 HCP, ♠4 ♥3 ♦2 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-270` deal 3, N (call #8): `E 2♣ – S pass – W 2♦ – N pass – E 3♣ – S pass – W pass` — 16 HCP, ♠4 ♥3 ♦2 ♣4; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over strong-2♣</code> — 20× (HCP p10 8 / p50 11 / p90 18)</summary>

- `gap-8` deal 7, W (call #5): `W pass – N 2♣ – E 2♥ – S pass` — 11 HCP, ♠6 ♥2 ♦2 ♣3; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-132` deal 2, W (call #6): `S pass – W pass – N 2♣ – E 2♠ – S pass` — 8 HCP, ♠2 ♥4 ♦3 ♣4; legal bids 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-136` deal 7, N (call #6, vuln): `W pass – N pass – E 2♣ – S 2♥ – W pass` — 11 HCP, ♠5 ♥2 ♦4 ♣2; legal bids 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>opener/beat-2 over strong-2♣</code> — 15× (HCP p10 22 / p50 22 / p90 25)</summary>

- `gap-158` deal 6, S (call #8): `W pass – N pass – E pass – S 2♣ – W pass – N 2♦ – E pass` — 25 HCP, ♠4 ♥4 ♦1 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-647` deal 1, W (call #7): `E pass – S pass – W 2♣ – N pass – E 2♦ – S pass` — 23 HCP, ♠1 ♥4 ♦4 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-717` deal 7, N (call #7, vuln): `S pass – W pass – N 2♣ – E pass – S 2♦ – W pass` — 22 HCP, ♠4 ♥4 ♦1 ♣4; legal bids 2♥ 2♠ 2NT 3♣ 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>advancer/beat-1 over 3-preempt</code> — 14× (HCP p10 16 / p50 17 / p90 18)</summary>

- `gap-10` deal 6, W (call #3): `E pass – S 3♠` — 17 HCP, ♠2 ♥4 ♦3 ♣4; legal bids 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-545` deal 2, N (call #3): `S pass – W 3♣` — 18 HCP, ♠4 ♥4 ♦3 ♣2; legal bids 3♦ 3♥ 3♠ 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-691` deal 4, E (call #2): `N 3♠` — 16 HCP, ♠3 ♥3 ♦3 ♣4; legal bids 3NT 4♣ 4♦ 4♥ 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

<details><summary><code>tail-asker over 1-suit</code> — 5× (HCP p10 12 / p50 14 / p90 15)</summary>

- `gap-222` deal 7, E (call #12, vuln): `S pass – W 1♣ – N pass – E 1♥ – S pass – W 2♥ – N pass – E 4NT – S pass – W 5♠ – N pass` — 14 HCP, ♠3 ♥6 ♦2 ♣2; legal bids 5NT 6♣ 6♦ 6♥ 6♠ 6NT
- `gap-631` deal 2, N (call #12): `E pass – S 1♠ – W pass – N 2NT – E pass – S 3♥ – W pass – N 4NT – E pass – S 5♠ – W pass` — 15 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 5NT 6♣ 6♦ 6♥ 6♠ 6NT
- `gap-914` deal 6, W (call #12): `N pass – E 1♠ – S pass – W 2♣ – N pass – E 4♣ – S pass – W 4NT – N pass – E 5♠ – S pass` — 14 HCP, ♠3 ♥1 ♦4 ♣5; legal bids 5NT 6♣ 6♦ 6♥ 6♠ 6NT
</details>

<details><summary><code>advancer/beat-1 over 4-preempt</code> — 4× (HCP p10 15 / p50 18 / p90 18)</summary>

- `gap-106` deal 8, S (call #4, vuln): `W pass – N pass – E 4♠` — 18 HCP, ♠2 ♥5 ♦3 ♣3; legal bids 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-119` deal 9, E (call #2, vuln): `N 4♥` — 15 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
- `gap-471` deal 5, E (call #3): `W pass – N 4♥` — 18 HCP, ♠4 ♥2 ♦4 ♣3; legal bids 4♠ 4NT 5♣ 5♦ 5♥ 5♠ 5NT 6♣ 6♦ 6♥ 6♠ 6NT 7♣ 7♦ 7♥ 7♠ 7NT
</details>

## Structural causes (reading the table against the v1 book)

These are properties of the shipped `bidding-brain.ts` / `bidding-table.ts`, so they hold for any run at any scale — the counts above only size them:

1. **Any interference switches the declaring-side cascades off wholesale.** `decideAsOpener` and `responderFinalBeat` return out-of-book the moment `interference.length > 0`, and the first response over interference pins only the single raise (`respondOverInterference`). So every contested auction funnels into gaps — that is why `competitive-interference` dominates and why the top shapes are contested opener-rebids and first responses.
2. **The competitor side has almost no second beat.** After an overcall, the overcaller's rebid is unconditionally out-of-book (`decideAsCompetitor`), and the advancer's ladder covers only raises/1NT/own-suit. The overcaller-rebid and advancer-rebid shapes are the uncontested residue of that.
3. **The 12-HCP opener has no rebid row.** The 1-suit opening range is 12–21 HCP, but every opener-rebid row starts at 13 (`newSuitOneLevel`, `rebidOwnSuit`, `oneNotrumpRebid` 13–14…). A plain 12-HCP opener after a 1-level response falls through every row — the bulk of the uncontested `opener/beat-2 over 1-suit` examples. An internal inconsistency of the v1 book, not a genuine SAYC gap: the expanded book must reconcile the ranges first.
4. **Weak twos and 3-level preempts have no pinned responses** (`respondToOpening` marks them out-of-book by design), and 1NT-opening follow-ups beyond Stayman/invitations are unpinned on both sides.

## Zeros and blind spots

- **Auction bounds never fire a gap** (0 here): the four-beat bound passes with its own explanation before any gap can, so "bounds" is a non-category for this measurement — the ticket's third bucket is structurally empty.
- **The Blackwood tail is a rounding error** (5 in 22785 deals, 0.0%): the 5♠-without-the-fourth-ace pass is the only tail gap position and is vanishingly rare.
- **Openings never fall through** (0); there were no uncategorized gaps either (0).
- **Doubles are invisible by design.** The v1 brain never doubles and passes any doubled auction (§5.7), so the whole doubles-and-advances scope of v2 — the largest slice of the research corpus — *cannot appear in gap frequencies*: those auctions pass politely instead of gapping. The frequency table ranks the v1-visible space only; it underestimates the contested space it is about to enter when doubles switch on.
- **In-book-but-wrong is invisible.** A gap needs *no* rule to match; a matched-but-wrong rule logs a confident call, not a gap. Frequency data cannot rank correctness of the pinned rows — that is the harness's job (map ticket #37).
- **All-AI auctions only.** Human-side meaning display (#36) and human bidding quirks don't occur here; every auction is four SAYC-basic brains.

