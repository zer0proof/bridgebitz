/**
 * The gap-frequency analysis harness (wayfinder map #30, ticket #33).
 *
 * Drives generated all-AI rubbers — the same fast-check shape as
 * `brain.test.ts`, at scale — with a capture brain that wraps the v1
 * `decideBid` and records the full `SeatView` at every out-of-book
 * bidding decision: the auction so far, the acting seat's hand, and
 * the legal calls available. Bidding gaps are categorized by the
 * auction shape behind them (competitive interference vs unpinned
 * responses/rebids vs auction bounds vs other) and aggregated into a
 * prioritized frequency report for the expanded-book ticket (#34) to
 * weigh against the SAYC research (#31/#32). Play-side gaps are
 * counted only, per the ticket.
 *
 * Run: `npx tsx scripts/gap-frequency.ts` (env: GAP_SEEDS, GAP_OUT).
 * Throwaway research code on the `research/gap-frequency-analysis`
 * branch — never merged, so it deliberately lives outside `src/`
 * (outside the typecheck) and regenerates its report deterministically.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import type { Call, CallAction } from "../src/auction";
import { createAutoDriver } from "../src/auto-driver";
import { decideBid } from "../src/bidding-brain";
import { SAYC_BASIC } from "../src/bidding-table";
import { type BasicBrain, createBrain } from "../src/brain";
import { partnerOf, type Seat, SUITS, sideOf } from "../src/cards";
import { bySuit, hcp } from "../src/hands";
import { createRubber, type SeatView } from "../src/rubber";

/** One out-of-book bidding decision, with the context that shaped it. */
interface GapCapture {
  readonly seed: string;
  readonly deal: number;
  readonly seat: Seat;
  /** 1-based position of this call within the deal's auction. */
  readonly callNo: number;
  readonly vulnerable: boolean;
  /** The calls so far, e.g. `N 1♠ – E pass – S 2NT`. */
  readonly auction: string;
  readonly opening: string;
  readonly openingClass: string;
  readonly role: string;
  readonly category: string;
  readonly shape: string;
  readonly handHcp: number;
  readonly handShape: string;
  readonly legalBids: string[];
}

function callText(call: Call): string {
  switch (call.type) {
    case "pass":
      return "pass";
    case "double":
      return "X";
    case "redouble":
      return "XX";
    case "bid":
      return `${call.level}${call.strain}`;
  }
}

function auctionText(calls: readonly CallAction[]): string {
  return calls
    .map((entry) => `${entry.seat} ${callText(entry.call)}`)
    .join(" – ");
}

function openingText(firstBid: CallAction | null): string {
  return firstBid === null ? "none" : callText(firstBid.call);
}

/** The opening bucket used by the frequency table. */
function openingClass(firstBid: CallAction | null): string {
  if (firstBid === null || firstBid.call.type !== "bid") {
    return "none";
  }
  const { level, strain } = firstBid.call;
  if (level === 1) return strain === "NT" ? "1NT" : "1-suit";
  if (level === 2) {
    if (strain === "NT") return "2NT";
    return strain === "♣" ? "strong-2♣" : "weak-two";
  }
  if (level === 3) return strain === "NT" ? "3NT" : "3-preempt";
  if (level === 4 && strain !== "NT") return "4-preempt";
  return `${level}${strain}`;
}

/** The seat's latest non-pass call, or null when it only passed so far. */
function lastNonPass(
  calls: readonly CallAction[],
  seat: Seat,
): CallAction | null {
  for (let i = calls.length - 1; i >= 0; i--) {
    const entry = calls[i];
    if (
      entry !== undefined &&
      entry.seat === seat &&
      entry.call.type !== "pass"
    ) {
      return entry;
    }
  }
  return null;
}

function classify(view: SeatView): {
  category: string;
  role: string;
  shape: string;
  opening: string;
  openingClass: string;
} {
  const record = view.auction[view.auction.length - 1];
  const calls = record?.calls ?? [];
  const me = view.seat;
  const partner = partnerOf(me);
  const firstBid = calls.find((entry) => entry.call.type === "bid") ?? null;

  // The same interference definition the brain itself uses (§5.7):
  // opponent non-pass calls beyond their opening bid.
  const contested = calls.some(
    (entry) =>
      entry.seat !== me &&
      entry.seat !== partner &&
      entry.call.type !== "pass" &&
      entry !== firstBid,
  );

  const myBeats = calls.filter(
    (entry) => entry.seat === me && entry.call.type !== "pass",
  ).length;

  // The Blackwood tail's place stage: I asked 4NT, partner answered at
  // the five level (the only tail position that can gap).
  const myLast = lastNonPass(calls, me);
  const partnerLast = lastNonPass(calls, partner);
  const tail =
    myLast?.call.type === "bid" &&
    myLast.call.level === 4 &&
    myLast.call.strain === "NT" &&
    partnerLast?.call.type === "bid" &&
    partnerLast.call.level === 5;

  const hasLegalBid = view.legal.some(
    (action) => action.type === "call" && action.call.type === "bid",
  );

  // The ticket's categories, operationally defined at the gap moment.
  let category: string;
  if (!hasLegalBid) {
    category = "auction-bounds";
  } else if (tail) {
    category = "blackwood-tail";
  } else if (contested) {
    category = "competitive-interference";
  } else if (firstBid === null) {
    category = "opening-fallthrough";
  } else if (firstBid.seat === me) {
    category = "unpinned-opener-rebid";
  } else if (firstBid.seat === partner) {
    category = "unpinned-response";
  } else {
    category = "unpinned-competitor";
  }

  // The fine-grained role, beat-numbered (which time this seat speaks).
  let role: string;
  if (tail) {
    role = "tail-asker";
  } else if (firstBid === null) {
    role = "opening";
  } else if (firstBid.seat === me) {
    role = `opener/beat-${myBeats + 1}`;
  } else if (firstBid.seat === partner) {
    role = `responder/beat-${myBeats + 1}`;
  } else {
    // The opponents opened: whoever on our side spoke first is the
    // overcaller, the other is the advancer — the v1 book pins only the
    // overcall itself and the advancer's first call, so any speaking
    // past those is where the competitor side runs out.
    const myFirstBeat = calls.findIndex(
      (entry) => entry.seat === me && entry.call.type !== "pass",
    );
    const partnerFirstBeat = calls.findIndex(
      (entry) => entry.seat === partner && entry.call.type !== "pass",
    );
    const iAmOvercaller =
      myFirstBeat !== -1 &&
      (partnerFirstBeat === -1 || myFirstBeat < partnerFirstBeat);
    role = iAmOvercaller
      ? `overcaller-rebid/beat-${myBeats + 1}`
      : `advancer/beat-${myBeats + 1}`;
  }

  const open = openingText(firstBid);
  const openClass = openingClass(firstBid);
  const shape = `${role} over ${openClass}${contested ? " (contested)" : ""}`;
  return { category, role, shape, opening: open, openingClass: openClass };
}

function captureGap(seed: string, deal: number, view: SeatView): GapCapture {
  const record = view.auction[view.auction.length - 1];
  const calls = record?.calls ?? [];
  const suits = bySuit(view.hand);
  const handShape = [...SUITS]
    .reverse()
    .map((suit) => `${suit}${suits[suit]?.length ?? 0}`)
    .join(" ");
  const legalBids = view.legal
    .filter((action) => action.type === "call" && action.call.type === "bid")
    .map((action) =>
      action.call.type === "bid"
        ? `${action.call.level}${action.call.strain}`
        : "",
    )
    .filter((label) => label !== "");
  const classified = classify(view);
  return {
    seed,
    deal,
    seat: view.seat,
    callNo: calls.length + 1,
    vulnerable: record?.vulnerability[sideOf(view.seat)] ?? false,
    auction: auctionText(calls),
    ...classified,
    handHcp: hcp(view.hand),
    handShape,
    legalBids,
  };
}

function pct(count: number, total: number): string {
  return total === 0 ? "0%" : `${((100 * count) / total).toFixed(1)}%`;
}

function main(): void {
  const seedCount = Number(process.env.GAP_SEEDS ?? 2000);
  const gaps: GapCapture[] = [];
  let deals = 0;
  let callDecisions = 0;
  let playDecisions = 0;
  let playGaps = 0;

  for (let i = 0; i < seedCount; i++) {
    const seed = `gap-${i}`;
    const rubber = createRubber(seed);
    const inner = createBrain({ name: "sayc-basic", level: "basic" });
    const brain: BasicBrain = {
      name: "gap-capture",
      // The exact production decision path — `decideBid` over the same
      // table — with the gap marker visible to the harness.
      bid(view: SeatView) {
        callDecisions += 1;
        const decision = decideBid(view, SAYC_BASIC);
        if (decision.gap !== undefined) {
          gaps.push(captureGap(seed, rubber.status().deal, view));
        }
        return { call: decision.call, explanation: decision.explanation };
      },
      play(view: SeatView) {
        return inner.play(view);
      },
      playExplained(view: SeatView) {
        playDecisions += 1;
        return inner.playExplained(view);
      },
      gapLog() {
        return inner.gapLog();
      },
    };
    const driver = createAutoDriver({ rubber, human: null, brains: brain });
    const status = driver.run();
    if (status.phase !== "complete") {
      throw new Error(`rubber ${seed} did not complete: ${status.phase}`);
    }
    deals += status.deal;
    playGaps += inner.gapLog().filter((gap) => gap.phase === "play").length;
  }

  // ---- Aggregation -------------------------------------------------------

  // All known categories seeded at zero so structural zeros render.
  const byCategory = new Map<string, number>([
    ["competitive-interference", 0],
    ["unpinned-response", 0],
    ["unpinned-opener-rebid", 0],
    ["unpinned-competitor", 0],
    ["blackwood-tail", 0],
    ["auction-bounds", 0],
    ["opening-fallthrough", 0],
    ["other", 0],
  ]);
  const byShape = new Map<
    string,
    {
      count: number;
      category: string;
      examples: GapCapture[];
      hcps: number[];
    }
  >();
  for (const gap of gaps) {
    byCategory.set(gap.category, (byCategory.get(gap.category) ?? 0) + 1);
    const entry = byShape.get(gap.shape) ?? {
      count: 0,
      category: gap.category,
      examples: [],
      hcps: [],
    };
    entry.count += 1;
    entry.hcps.push(gap.handHcp);
    if (entry.examples.length < 3) {
      entry.examples.push(gap);
    }
    byShape.set(gap.shape, entry);
  }
  const categoryRows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const shapeRows = [...byShape.entries()].sort(
    (a, b) => b[1].count - a[1].count,
  );
  const gappedDeals = new Set(gaps.map((gap) => `${gap.seed}:${gap.deal}`))
    .size;

  // ---- Report ------------------------------------------------------------

  const lines: string[] = [];
  const push = (line = "") => lines.push(line);

  push("# Gap-frequency analysis — what fires the v1 bidding gap markers");
  push();
  push(
    "Wayfinder map [#30](https://github.com/zer0proof/bridgebitz/issues/30), ticket [#33](https://github.com/zer0proof/bridgebitz/issues/33). Regenerate with `npx tsx scripts/gap-frequency.ts` (env `GAP_SEEDS`); the run is a pure function of the seed range.",
  );
  push();
  push(
    "The all-AI fast-check rubber harness (`brain.test.ts` shape) driven at scale: every seat played by the v1 SAYC-basic brain, one deterministic rubber per seed `gap-<n>`, the brain's own `decideBid` wrapped so each out-of-book bidding decision is captured with its full context (auction so far, hand, legal calls).",
  );
  push();
  push("## Headline numbers");
  push();
  push("| measure | value |");
  push("| --- | --- |");
  push(`| rubbers (seeds) | ${seedCount} |`);
  push(`| deals played (incl. pass-outs) | ${deals} |`);
  push(`| auction decisions (calls) | ${callDecisions} |`);
  push(
    `| **bidding gaps** | **${gaps.length}** (${pct(gaps.length, callDecisions)} of calls; ${(gaps.length / deals).toFixed(2)} per deal) |`,
  );
  push(
    `| deals with ≥1 bidding gap | ${gappedDeals} (${pct(gappedDeals, deals)}) |`,
  );
  push(
    `| play gaps (counted only, out of scope) | ${playGaps} (${pct(playGaps, playDecisions)} of ${playDecisions} play decisions) |`,
  );
  push();
  push("## Categories");
  push();
  push(
    "Operational definitions, evaluated at the gap moment (the same interference semantics the brain itself uses):",
  );
  push();
  push("| category | definition | count | % of bidding gaps |");
  push("| --- | --- | --- | --- |");
  const definitions: Record<string, string> = {
    "competitive-interference":
      "opponents entered beyond their opening bid (overcalls, raises, takeout-shaped calls) before the gap",
    "unpinned-response":
      "uncontested; partner's side owns the opening, no book row matched (weak twos, preempts, NT follow-ups, fall-throughs)",
    "unpinned-opener-rebid":
      "uncontested; this seat opened, no rebid rule matched (NT follow-ups, fall-throughs)",
    "unpinned-competitor":
      "opponents opened but never called again; our overcall/advancer continuation is unpinned",
    "blackwood-tail":
      "the 4NT asker placing after a 5-level answer (the tail's only gap position)",
    "auction-bounds":
      "no legal bid existed (the four-beat bound) — passes non-gap by design, so expected zero",
    "opening-fallthrough":
      "no bid yet in the auction — opening decisions cannot gap by construction",
    other: "anything else",
  };
  for (const [category, count] of categoryRows) {
    push(
      `| ${category} | ${definitions[category] ?? "—"} | ${count} | ${pct(count, gaps.length)} |`,
    );
  }
  push();
  push("## Frequency by auction shape");
  push();
  push(
    "Beat numbering: the nth time this seat speaks non-pass. Examples show the auction up to the gap, the acting hand (HCP, shape ♠♥♦♣), and the bids that were legal at the gap.",
  );
  push();
  push("| # | auction shape | category | count | % of gaps |");
  push("| --- | --- | --- | --- | --- |");
  let rank = 1;
  for (const [shape, entry] of shapeRows) {
    push(
      `| ${rank} | ${shape} | ${entry.category} | ${entry.count} | ${pct(entry.count, gaps.length)} |`,
    );
    rank += 1;
  }
  push();
  for (const [shape, entry] of shapeRows) {
    const sorted = [...entry.hcps].sort((a, b) => a - b);
    const pick = (q: number): number => {
      const index = Math.min(
        sorted.length - 1,
        Math.max(0, Math.floor((q / 100) * sorted.length)),
      );
      return sorted[index] ?? 0;
    };
    push(
      `<details><summary><code>${shape}</code> — ${entry.count}× (HCP p10 ${pick(10)} / p50 ${pick(50)} / p90 ${pick(90)})</summary>`,
    );
    push();
    for (const example of entry.examples) {
      push(
        `- \`${example.seed}\` deal ${example.deal}, ${example.seat} (call #${example.callNo}${example.vulnerable ? ", vuln" : ""}): \`${example.auction}\` — ${example.handHcp} HCP, ${example.handShape}; legal bids ${example.legalBids.length === 0 ? "none" : example.legalBids.join(" ")}`,
      );
    }
    push("</details>");
    push();
  }

  // ---- Reading the table: structural causes pinned to the v1 code -------

  push("## Structural causes (reading the table against the v1 book)");
  push();
  push(
    "These are properties of the shipped `bidding-brain.ts` / `bidding-table.ts`, so they hold for any run at any scale — the counts above only size them:",
  );
  push();
  push(
    "1. **Any interference switches the declaring-side cascades off wholesale.** `decideAsOpener` and `responderFinalBeat` return out-of-book the moment `interference.length > 0`, and the first response over interference pins only the single raise (`respondOverInterference`). So every contested auction funnels into gaps — that is why `competitive-interference` dominates and why the top shapes are contested opener-rebids and first responses.",
  );
  push(
    "2. **The competitor side has almost no second beat.** After an overcall, the overcaller's rebid is unconditionally out-of-book (`decideAsCompetitor`), and the advancer's ladder covers only raises/1NT/own-suit. The overcaller-rebid and advancer-rebid shapes are the uncontested residue of that.",
  );
  push(
    "3. **The 12-HCP opener has no rebid row.** The 1-suit opening range is 12–21 HCP, but every opener-rebid row starts at 13 (`newSuitOneLevel`, `rebidOwnSuit`, `oneNotrumpRebid` 13–14…). A plain 12-HCP opener after a 1-level response falls through every row — the bulk of the uncontested `opener/beat-2 over 1-suit` examples. An internal inconsistency of the v1 book, not a genuine SAYC gap: the expanded book must reconcile the ranges first.",
  );
  push(
    "4. **Weak twos and 3-level preempts have no pinned responses** (`respondToOpening` marks them out-of-book by design), and 1NT-opening follow-ups beyond Stayman/invitations are unpinned on both sides.",
  );
  push();
  push("## Zeros and blind spots");
  push();
  const boundsCount = byCategory.get("auction-bounds") ?? 0;
  const tailCount = byCategory.get("blackwood-tail") ?? 0;
  const openingCount = byCategory.get("opening-fallthrough") ?? 0;
  const otherCount = byCategory.get("other") ?? 0;
  push(
    `- **Auction bounds never fire a gap** (${boundsCount} here): the four-beat bound passes with its own explanation before any gap can, so "bounds" is a non-category for this measurement — the ticket's third bucket is structurally empty.`,
  );
  push(
    `- **The Blackwood tail is a rounding error** (${tailCount} in ${deals} deals, ${pct(tailCount, gaps.length)}): the 5♠-without-the-fourth-ace pass is the only tail gap position and is vanishingly rare.`,
  );
  push(
    `- **Openings never fall through** (${openingCount}); there were no uncategorized gaps either (${otherCount}).`,
  );
  push(
    "- **Doubles are invisible by design.** The v1 brain never doubles and passes any doubled auction (§5.7), so the whole doubles-and-advances scope of v2 — the largest slice of the research corpus — *cannot appear in gap frequencies*: those auctions pass politely instead of gapping. The frequency table ranks the v1-visible space only; it underestimates the contested space it is about to enter when doubles switch on.",
  );
  push(
    "- **In-book-but-wrong is invisible.** A gap needs *no* rule to match; a matched-but-wrong rule logs a confident call, not a gap. Frequency data cannot rank correctness of the pinned rows — that is the harness's job (map ticket #37).",
  );
  push(
    "- **All-AI auctions only.** Human-side meaning display (#36) and human bidding quirks don't occur here; every auction is four SAYC-basic brains.",
  );
  push();

  const outDir = new URL("../../..", import.meta.url);
  const out =
    process.env.GAP_OUT ??
    new URL("research/gap-frequency-analysis.md", outDir);
  const path = out.protocol === "file:" ? out : new URL(`file://${out}`);
  const text = lines.join("\n");
  mkdirSync(new URL("./research", outDir), { recursive: true });
  writeFileSync(path, `${text}\n`);
  console.log(`wrote ${path.pathname}: ${gaps.length} bidding gaps`);
  console.log(
    `seeds=${seedCount} deals=${deals} calls=${callDecisions} biddingGaps=${gaps.length} playGaps=${playGaps}`,
  );
  // Keep the raw records out of the commit but inspectable: sizes are
  // modest, so log a compact JSON to stderr when GAP_JSON is set.
  if (process.env.GAP_JSON !== undefined) {
    const json = new URL(process.env.GAP_JSON, outDir);
    writeFileSync(json, `${JSON.stringify(gaps, null, 2)}\n`);
  }
}

main();
