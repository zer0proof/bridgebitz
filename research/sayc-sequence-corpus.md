# Research: SAYC bidding-sequence corpus

Ticket: zer0proof/bridgebitz#32 ("Research: SAYC bidding-sequence corpus", wayfinder:research, part of map #30).
Snapshot date: 2027-01-01. Facts only. All sources below were fetched and read directly on that date (curl + pdftotext/HTML extraction); every quote was verified against the fetched text of the cited page. Where a source gives only a hand *class* (no exact hand), the entry is marked **(class)**; entries with a dealable hand are marked **(exact hand)**. Nothing here is invented or padded — sequences that could not be followed back to a primary source are recorded as dead ends instead of catalogued.

Purpose: a test-input catalogue for validating the v2 bidding brain — each entry will be replayed through the brain and the brain's call compared with the sourced call; every difference triaged (known limitation / bug / unknown limitation). **SAYC only**: treatments from 2/1, Precision, Bridge Bulletin Standard, and other systems are never catalogued as expected answers; documented divergences are listed in the Conflicts section instead.

## Headline facts

- **Real, source-attributable SAYC sequences exist in four usable tiers**, and a fully curated corpus of **103 entries** (below) is achievable from them: (1) the ACBL **SAYC System Booklet** (SP3, Rev. 1/06) and **SAYC Convention Card** — first-party, SAYC-named, dozens of printed example auctions; (2) named-teacher sites — **kwbridge.com** (Karen Walker), **bridgebum.com** (SAYC-labelled per-opening pages with full-deal annotated auctions), **BBO News** (Lidor quizzes with published answers, Joan Butts, Rob Barrington), **bridgetricks.com**; (3) **Richard Pavlicek's bidding polls** (rpbridge.net, 36 polls, 208–~1,600 entrants each, vote tallies + his verdicts, stated Standard American defaults); (4) **BBO discussion forums** (public; expert answerers often quoting the booklet verbatim).
- **61 of the 103 entries carry at least one exact 13-card hand** (~115 individual dealable hands appear, counting both hands of the full-deal auctions); the other 42 are class-level rules, marked **(class)**. **76 entries have 2+ independent sources agreeing**; the rest are single-source but owner-attributed. The v2 priority areas dominate: competitive doubles and advances (sections A–C, 38 entries), overcall raises/competitive overcalls/balancing (D–E, 19), weak-two responses/preempt competition (F, 11), opener-over-natural-2NT / jump-shift shapes (G, 9).
- **The single most load-bearing fact for corpus use:** "SAYC as played" is not "SAYC as written." Eight conflict areas are documented below (limit-raise length, cue-bid-raise forcing status, negative-double ceiling, 1m–2NT, 4th-suit forcing, low-level penalty doubles, double of their 1NT overcall, jump-response-to-a-double). The corpus takes the **ACBL booklet as normative** and flags variants — exactly the triage vocabulary ("known limitation") the v2 harness needs.
- **Dead ends confirmed:** Bridgewinners (answers are login-walled comments), BBO *Learn to Play Bridge* (email-registration + Windows-only; teaches "BBO Basic", which deviates from SAYC), ACBL Bridge Bulletin / "It's Your Call" (member-only; IYC uses Bridge Bulletin Standard, which ACBL says is "more than SAYC, but less than a full-blown 2/1 system"), BBO myhands/vugraph and ACBL hand records (no public archive declares a SAYC card), JS-walled quiz apps (bridgetricks quizzes, saycbridge, lkforge), and error-carrying third-party summary tables (bridge2math.gatech.edu, jkorpela.fi — e.g. 1♣–2NT listed as 10–12 invitational; the booklet says 13–15 game-forcing).
- **Enough verified material exists for well over 200 further entries** without new research: Pavlicek's 36 polls × 6 problems (= 216 exact-hand problems, ~45 SAYC-consistent ones harvested here), Karen Walker's per-topic AT-THE-TABLE quizzes, and bridgebum's per-opening SAYC pages each carry more examples than catalogued below. The curation bottleneck is confirmation, not supply.

---

# Part (a): Source landscape

## 1. The four tiers, with URLs and formats

| # | Source | Owner / author | Format | SAYC-explicit? | Priority-area coverage | Access |
|---|---|---|---|---|---|---|
| 1 | **ACBL SAYC System Booklet** ("SP3 (bk)", Rev. Jan 2006, #170358) — `https://cdn.acbl.org/documentLibrary/play/sayc_book.pdf` (ACBL's own link `https://web2.acbl.org/documentLibrary/play/sayc_book.pdf` also live) | American Contract Bridge League (first-party) | 8-page text PDF; dozens of printed example auctions ("1NT — 2♦ / 2♥ = …" ladders); one auction with an exact hand | Yes ("ACBL SAYC SYSTEM BOOKLET") | Excellent: competitive section (neg doubles through 2♠, cue-bid raises, redouble meanings, doubles by level), weak-two 2NT feature-ask, responder rules incl. 2/1-promises-rebid | Free |
 | 2 | **ACBL SAYC Convention Card** ("SP1-937", Rev. 1/06, © 1988 ACBL) — `https://cdn.acbl.org/documentLibrary/play/sayc_card.pdf` (use the cdn mirror; web2 Cloudflare-blocks curl) | ACBL (first-party) | 2-page filled-in card | Yes ("ACBL STANDARD YELLOW CARD") | Corroborates booklet: DOPI slam-interference agreement, responses over opp's takeout double, natural overcalls over opp's 1NT, minor-suit double-raise ranges | Free |
| 3 | **Earlier booklet edition** ("Revised April, 2003") — `https://bridgehands.com/Conventions/SAYC_System_Notes.pdf` | ACBL (mirror) | PDF, clean suit glyphs | Yes | Cross-checks every ambiguous 2006 transcription; range differences 2003→2006 documented (see §3) | Free |
| 4 | **ACBL Bidding Toolkit / Commonly Used Conventions** — `https://acbl.org/category/bidding-toolkit/` (article pages live) | ACBL (official teaching; originally Bridge Bulletin "Play Bridge" 2004–05) | HTML articles with concrete hands + stated answers (overcalls ×2, negative double, takeout-double responses, Stayman, transfers, Jacoby 2NT, weak twos ×2, Michaels, Blackwood, DOPI) | **No** — standard American that matches the booklet wherever cited (per-entry consistency flagged) | Excellent: overcall raises with exact hands, neg-double opener rebids with exact hands, weak-two feature hands | Free |
| 5 | **ACBL "Mike's Bidding Quiz"** — `https://acbl.org/mikes-bidding-quiz/` | Mike Lawrence (syndicated), posted on acbl.org | HTML quiz with answer | No (standard American, SAYC-consistent) | Takeout-double advance with exact hand | Free |
| 6 | **kwbridge.com** — Karen Walker (named © on every page; author of *Bridge for Beginners and Beyond*) | Karen Walker | HTML articles with inline auctions + **AT THE TABLE quiz hands with answers** (comp.htm: 8 exact takeout-double-advance hands; bal1.htm: 8 balancing hands; rebids.htm: ~15 opener-rebid hands); PDFs (cuebids.pdf) | SAYC-anchored: dup.htm names SAYC and links her transfers/neg-double/Michaels/weak-two/Jacoby-2NT articles as SAYC-card topics; basics.htm is "Standard American Bidding (5-Card Major System)" | Excellent: doubles & advances, penalty-double contexts, weak-two responses, opener rebids incl. 2NT/jump shifts, balancing | Free |
| 7 | **bridgebum.com** — unbylined articles, site © Jeff Tang (no page names Dan O'Neil; some articles bylined Danny Kleinman / Marc Smith) | Jeff Tang (site) | Per-convention articles + **four per-opening SAYC pages** (sayc_1h/1s/1d/1c.php), each with opening-decision hands, response hands, rebid tables, "In Competition" SAYC rules, and 4–6 full-deal annotated auctions (both hands given, every call footnoted) | **Yes** ("SAYC One Heart (1H) Opening Bid" etc.; sayc.php reproduces the ACBL SAYC treatise and links the official PDFs) | Excellent across all priority areas; the richest explicitly-SAYC full-auction source found | Free |
| 8 | **rpbridge.net** — Richard Pavlicek (ACBL Grand Life Master) | Richard Pavlicek | **Bidding polls** (index `rpbc.htm`): 36 polls Sep 2000–Jul 2006, 6 problems each; every problem = exact hand (S,H,D,C) + vulnerability + scoring + full auction diagram + fixed legal-call list; archived results = per-call vote counts/percentages + Pavlicek's 1–10 awards + written analysis; analyses pages 7w08…8w96 | Polls state: "Assume both sides use Standard American bidding … 15-17 notrumps, five-card majors and weak two-bids … only basic conventions." His methods page `7g13.htm` is the site's SAYC-equivalent reference | Excellent: 13 takeout-double/advance problems, 8 penalty doubles, 3+ negative doubles, overcall raises, 6 weak-two-response problems, opener-rebid-over-2NT | Free; **site-wide "may not be distributed without permission"** |
| 9 | **BBO discussion forums** — `forums.bridgebase.com` | Individual posters, incl. named experts: Adam W. Meyerson ("awm"), Stephen Tu, Joan/… plus strong regulars (blackshoe, mycroft, Zelandakh, smerriman, helene_t, EricK, epeeist, neilkaz, pilowsky) | Q&A threads; booklet text frequently quoted verbatim | Threads are usually explicit ("in SAYC …") | Excellent for settling booklet-vs-practice conflicts; hand-record threads too | Public; topic URLs need the full slug (`/forums/topic/<id>-<slug>`) |
| 10 | **BBO News** — `news.bridgebase.com` | Oren Lidor (named teacher, 5 bridge books), Joan Butts (ABF National Teaching Coordinator), Rob Barrington, Larry Cohen | Lesson articles + **quizzes with published answers and full reasoning in static HTML** (quiz hands are graphics; hand features come from the answer text) | Framed as standard/SAYC-consistent teaching | Excellent: takeout + negative double quizzes (10 Q each with answers), raising-over-double (Jordan 2NT, redouble, preemptive raises) | Free |
| 11 | **"SAYC Annotated" PDF** — `https://www.bridgewebs.com/withbill/SAYC%20Annotated.pdf` | Club teacher ("WAS"), annotated reproduction of the ACBL booklet (Jan 2006 revision), Jan 2025 | PDF, includes the rarely-reproduced competitive/defensive/redouble sections | Reproduces SAYC booklet verbatim | Settles several forum disagreements; used here as a print cross-check for booklet wording | Free |
| 12 | **bridgetricks.com** — Alessandro Calmanovici | named author | SAYC guide + per-convention pages with **worked full-deal example auctions (both hands)**; updated Sept 2026 | Yes (`/resources/sayc`) | neg-double (2 full deals incl. trap-pass/reopening double), takeout double | Free; quizzes JS-walled |
| 13 | **bridgedom.com** — SAYC explainer | blog | HTML summary incl. "which bids are forcing" list + conventions-not-in-SAYC FAQ | Yes | Good secondary confirmation of forcing statuses | Free |
| 14 | **practicebridgebidding.com** — Erik Ellsworth (named in page JSON-LD) | named author | **Machine-readable SAYC rule set embedded in page source** ("THE SYSTEM (SAYC defaults)": neg X through 2S, tko 12/17+, advancer 0–8/9–11/12+, Jordan on, redouble 10+, opener-rebid NT ranges …) | Yes ("what Standard American (SAYC) says and why") | A numeric cross-check for the whole card | Free |

## 2. Formats found

1. **Printed auction ladders in a system booklet** (tier 1) — auction fragments with meaning assignments; normative but usually class-level (only one exact hand in the whole booklet).
2. **Teaching articles with example hands** (tiers 4, 6, 7, 12) — exact hand + expected call, sometimes a fully annotated auction with both hands.
3. **Quiz-with-published-answers** (tiers 5, 6, 10) — the best format for a validation corpus: hand + auction + answer + reasoning. Karen Walker's AT THE TABLE sections and the Lidor quizzes are the strongest.
4. **Voting polls with archived results** (tier 8) — exact hand + vulnerability + scoring + auction + per-call vote tallies + expert verdict; the only source that quantifies consensus (useful for triage: a 25% consensus is a known-limitation case, a 64% consensus is close to a rule).
5. **Forum Q&A** (tier 9) — attributable to named experts, frequently verbatim booklet quotes; good for pinning contested meanings.
6. **An embedded rules engine** (tier 14) — the only machine-readable SAYC card found.

## 3. Editions and attributability cautions (facts that affect corpus values)

- **Booklet edition matters.** 2003 → 2006 range changes (both verified in the PDFs): 1NT response to 1M 6–10 → 6–9; 2-level new-suit response 11+ → 10+; limit raise 10–12 → 10–11 dummy; opener minimum rebid 13–16 → 13–15, medium 17–18 → 16–18; 3NT response to a minor opening 16–17 → 16–18. **Use 2006 values.**
- **The booklet has one internal inconsistency** (both editions): "A below-game jump response to a takeout double is invitational" (interference section) vs "A responder's jump shift after a double is to play … like a weak two-bid" (competitive section). Both are catalogued as printed; the ACBL teaching article follows the "invitational" reading. Corpus entry D5 documents both lines.
- **The booklet's "conventions cancelled by intervention" example prints the overcall without parentheses** ("1♥ — 2♠ — 2NT = natural (12–14 HCP)") in both editions; catalogued as printed.
- **The SAYC card's two-column layout** makes some extracted cells ambiguous (e.g. "VS. OPP'S OPENING PREEMPTS / 2NT/Weak 2 = 16–19 HCP Bal."); those were not catalogued.
- **Karen Walker's deviations from the booklet** (flagged, not used as answers): 2NT opening 20–22 (booklet 20–21); weak-two 5–10 (booklet 5–11). **ACBL Bidding Toolkit deviations** (flagged, not used): Jacoby 2NT rebid ranges (3NT = 14–15 / 3M = 16+ vs booklet 3NT = 15–17 / 3♥ = 18+), limit raise 10–12 vs 10–11, neg-double-then-2M "10 HCP" vs booklet "11 or more", takeout-double jump responses 9–11 "invitational" vs the booklet's "to play" line, weak-two "5 to 10" in part 1 (booklet and part 2 say 5–11).
- **Bridgebum deviation** (flagged, not catalogued): its takeout-double article treats a double of their natural 1NT overcall (1♦–1NT–X) as takeout; Karen Walker and standard American make that double penalty. Corpus prefers the penalty reading (the booklet is silent there).

## 4. Dead ends (investigated, not usable)

- **Bridgewinners (bridgewinners.com)** — article bodies public, but answers/consensus live in JS-loaded, login-walled comment threads ("25 Comments — Getting Comments…" with no content). The one SAYC-adjacent problem found discussed Puppet Stayman, not SAYC. Its store sells *Standard Bidding with SAYC* (Downey/Pomer) as an eBook — a print source, not fetchable.
- **BBO "Learn to Play Bridge" (Fred Gitelman)** — behind an email-registration form on acbl.org/learn and Windows-only software; no public HTML/PDF of its bidding lessons. Community descriptions say it teaches "BBO Basic", a SAYC derivative using slow-arrival instead of strong jump shifts — a deviation source even if it were readable.
- **ACBL Bridge Bulletin / "It's Your Call"** — member-only. IYC uses **Bridge Bulletin Standard**, which ACBL itself describes as "more than SAYC, but less than a full-blown 2/1 system" (`acbl.org/bridgebulletinstandard`); includes RKC, Smolen, Lebensohl, NMF, Snapdragon. One IYC expert: "In SAYC, there's probably no known default here." **IYC answers must never be used as SAYC expected answers.**
- **Past-game archives** — BBO myhands and vugraph are login-walled; ACBL hand records don't publicly declare a system card. No attributable "SAYC card declared + calls known" archive exists. (BBO robots play 2/1, not SAYC.)
- **JS-walled quiz apps** — bridgetricks quizzes (incl. a 100-question SAYC quiz; answers load from a Supabase-backed JS app), saycbridge.com and lkforge.com simulators (opaque engines; saycbridge says it follows the ACBL pamphlet + Downey/Pomer but nothing is readable), bridgedummy.com (404s; interactive only).
- **Error-carrying summary tables** — bridge2math.gatech.edu and jkorpela.fi SAYC tables contain errors vs. the booklet (e.g. 1♣–2NT as 10–12 invitational). Documented, not used as authority.
- **kwbridge dup.htm's SAYC convention card is an image** — no machine-readable auctions from the card itself.
- **bridgebum 404s** — sayc_1nt/2nt/2c/2d/3nt.php, responses_to_a_2c_opening.php, conventions.php, sitemap.xml (1NT content lives at 1nt_15_17.php; the convention index is bridge_bidding_conventions.php).

## 5. Conflicts: SAYC-as-written vs SAYC-as-played (prefer booklet; flag variant)

1. **1M–3M limit-raise length** — booklet: 3+ trumps ("3♥ = limit raise (10–11 dummy points with three or more hearts)"; awm: "SAYC is that 1M-3M shows 3+ card support … influence from 2/1 GF methods bleeding over") vs most standard books: 4 trumps (Siegmund: "the large majority of standard bidding books have always said the jump raise showed 4").
2. **Cue-bid raise of opener's major after an overcall** — booklet: game-forcing ("1♠ — (2♣) — 3♣ = game force; usually a raise"; Zelandakh: "In SAYC, it is game forcing; in most other systems it is not") vs common practice: limit-raise-or-better, forcing one round (blackshoe; Karen Walker respcomp/adv-oc; bridgebum "In Competition"; Barrington).
3. **Negative-double ceiling** — booklet: through 2♠, higher doubles penalty (Stephen Tu: "negative doubles only go up to 2 spades, and doubling a 3x preempt is supposedly penalty. This is considered kind of ancient practice") vs modern practice: through 3♠+ (Oren Lidor's quiz answers use a 3-level negative double; flagged as variant).
4. **1m–2NT** — booklet: 13–15, game-forcing; 3NT = 16–18 (pilowsky quoting the booklet; smerriman) vs common practice: 11–12 invitational (neilkaz: "Most play that 1m-2NT shows 11-12"; bridgebum flags the variant; bridge2math's 10–12 is simply wrong).
5. **4th-suit forcing** — awm: "artificial and forcing one round in SAYC, but not necessarily to game" vs helene_t: forcing to game. Booklet text supports one-round-force reading ("the bid may be artificial/conventional").
6. **Up-the-line vs. prefer-the-major over 1♣** — booklet: up-the-line, so 4♦+4M responds 1♦ (Stephen Tu; helene_t) vs awm's personal tendency to bid the major unless diamonds are much stronger. Style, not method conflict — corpus uses up-the-line.
7. **Low-level penalty doubles** — booklet: penalty doubles of 3-level preempts and of 4♥/4♠ game openings (and Pavlicek's stated defaults make direct-seat doubles of preempts penalty) vs Larry Cohen's modern rule "no penalty doubles on the one- or two-level" (BBO News).
8. **Double of their natural 1NT overcall** — Karen Walker: always penalty ("good 9+ HCP") vs bridgebum: takeout. Booklet silent; corpus prefers the standard penalty reading and flags the bridgebum deviation.
9. **(Booklet-internal)** jump response to a takeout double: "invitational" (interference section) vs "to play" (competitive section) — see §3.
10. **(Meta)** "Pickup SAYC" is not booklet SAYC — smerriman: "SAYC has no flexibility … Most people who claim to play SAYC don't actually play SAYC at all." Casual-table data (BBO pickup games) will not match booklet-based expected answers; meta-threads 57067, 86882, 89717, 91228 document exactly where.

## 6. Reuse / licensing notes

- ACBL booklet + card: distributed freely from acbl.org; the card states "© 1988 by ACBL"; no open license. Private test-corpus use is low risk; do not republish wholesale.
- rpbridge.net: "Material on this site may not be distributed in any form without permission. © 2000–2026 Richard Pavlicek" (republication request form exists). Short quotes here are for research/validation.
- kwbridge.com, bridgebum.com, bridgetricks.com, bridgedom.com, practicebridgebidding.com, BBO News ("© Bridge Base On Line, LLC"): copyrighted teaching material, no reuse grant. Short quotes for a private validation corpus only. Bidding *sequences and calls themselves are facts* (not copyrightable expression); this file keeps quotes short and attributes everything.
- BBO forum posts: user-contributed under forum TOS; quoted sparingly with named attribution.

---

# Part (b): The corpus — 102 curated sequences

**Conventions.** Auctions are written from the deciding seat's perspective; opponents' calls in parentheses; X = double, XX = redouble; "?" marks the decision point. Hands are normalized to the engine's compact notation (♠♥♦♣, T = 10; e.g. `♠AQJ43 ♥K2 ♦Q94 ♣J87`), S–H–D–C order. Vulnerability and seats are given **where the source gives them** (Pavlicek polls always do; most teaching examples give only relative seats, so entries say e.g. "RHO opens 1♣"). Entries marked **(class)** carry a hand description rather than a dealable 13-card hand; entries marked **(exact hand)** can be dealt and replayed as-is. Quotes are exact from the fetched source (or marked "(paraphrase)"). "Booklet" = ACBL SAYC System Booklet Rev. Jan 2006; "card" = ACBL SAYC Convention Card Rev. 1/06; "toolkit" = ACBL Bidding Toolkit articles on acbl.org.

Priority mapping (map #30 / ticket #32): sections **A–E** are the v2 new-coverage areas (competitive auctions, doubles and advances, negative doubles, overcall raises); **F** covers v1's known gap (responses to weak twos); **G** covers the other v1 gap (opener over natural 2NT / jump shifts); H–K are core SAYC.

## A. Takeout double, its advances, and the doubling side (15 entries)

**E01 · takeout double: shape and strength requirements** — (class)
- Context: RHO opens one of a suit; direct seat.
- Hand / class: 12–16 HCP, shortness in their suit, 3+ cards in every other suit; or 17+ with any shape unsuitable for a 1NT overcall.
- Expected call: X (takeout).
- Sources: Oren Lidor, "The Takeout Double and how to respond to it", BBO News 2022-11-24 — "What do you need to bid a takeout double? 1. 12+ points. 2. Shortness in opponent's suit. 3. At least 3 cards … in ALL other suits (between 12 and 16 points) … If you have 17+ points … double with ANY distribution" (news.bridgebase.com/2022/11/24/the-takeout-double-and-how-to-respond-to-it); practicebridgebidding.com embedded SAYC defaults "tko: 12, tkoStrong: 17" (Erik Ellsworth); Karen Walker, kwbridge comp.htm — "Double (1H - DBL) = 12+ points, shortness in the opponent's suit, 3+ cards in all unbid suits."
- Notes: 3 independent sources agree on the 12/17 thresholds.

**E02 · too strong for an overcall: double, then bid the suit** — (exact hand)
- Context: RHO opens; you hold 17–20 with one good suit.
- Hand: ♠KJ ♥AQJ1084 ♦AK65 ♣7.
- Expected call: X now, then freely bid hearts at your next turn (double-then-bid-suit = 17–20, 5+ cards).
- Sources: Karen Walker, kwbridge comp.htm — "One long suit and great strength (17+ points) … start with a takeout double that forces partner to respond. Then 'overrule' partner's choice by freely bidding your heart suit"; Oren Lidor, BBO News takeout-double quiz Q9 — "By bidding 2♥ on your second bid you're showing 17-20 points and 5+ cards"; ACBL "Overcalls — Part 1" (toolkit) — "Doubling and bidding your own suit typically shows 18 or more HCP" (acbl.org/overvalls-part-1/).
- Corroboration: booklet, defensive section — overcalls show 8–16 points; "double and bid the long suit with a stronger hand."

**E03 · responder's ladder over RHO's takeout double of 1♦** — (class)
- Context: 1♦ – (X) – ?
- Hand / class: responder classes as listed.
- Expected calls: 1♥/1♠ = forcing, point count not limited; 2♣ = non-forcing, 6–10, usually a six-card suit; 2NT = limit raise (10+) or better; XX = 10+ but prefer 1♥/1♠/2NT; 3♦ = preemptive, good trump support, <10.
- Sources: booklet p. 2 — "If RHO makes a takeout double: 1♦ — (Double) — 1♥, 1♠ = forcing … 2♣ = non-forcing (6–10 points, usually a six-card suit). — 2NT = limit raise (at least 10 points) or better. — Redouble = 10 points or more, but it is better to make a more descriptive bid … — 3♦ = preemptive, good trump support but fewer than 10 points" (cdn.acbl.org/documentLibrary/play/sayc_book.pdf).
- Corroboration: card "New Suit Force 1-level / Other 2NT = Limit Raise or Better over Majors & Minors"; BBO forums thread 57067 (neilkaz, on the 2NT = Jordan agreement being "on the SAYC card").

**E04 · jump shift by responder after a takeout double is to play** — (class)
- Context: 1♦ – (X) – 2♥ / 2♠ / 3♣.
- Hand / class: weak hand, six-plus card suit.
- Expected call: the jump (to play, like a weak two / preemptive three).
- Sources: booklet p. 2 — "A responder's jump shift after a double is to play: 1♦ — (Double) — 2♥, 2♠, 3♣ = six-plus card suit, like a weak two-bid or preemptive three-bid"; reproduced in the withbill "SAYC Annotated" PDF (bridgewebs.com/withbill/SAYC%20Annotated.pdf).
- Notes (known limitation candidate): the booklet elsewhere says "A below-game jump response to a takeout double is invitational" (interference section, both editions) — an internal contradiction. The ACBL takeout-double teaching article follows the "invitational" reading; Karen Walker (comp.htm quiz) teaches the jump advance as "a 'good' 8 up to around 11 points." Booklet-primary here; flag both lines in triage.

**E05 · advancer's ladder over partner's takeout double** — (class)
- Context: partner doubles RHO's one-of-a-suit opening; RHO passes.
- Hand / class: advancer classes as listed.
- Expected calls: 0–8 → longest/best suit at cheapest level (especially a major); 9–11 → jump one level, 4+ cards (invitational); 12+ → bid game or cue-bid opener's suit; 6–10 with stopper → 1NT; 11–12 with stopper → 2NT.
- Sources: Joan Butts, "Lesson Notes: Responding to Partner's Takeout Double", BBO News 2021-06-09 — "0-8 points - bid your longest or best suit … 9-11 points - jump a level … 12+ points - bid to game or cue bid the opener … 11-12 points - bid no trumps, jumping a level" (news.bridgebase.com/2021/06/09/lesson-notes-the-responding-to-a-takeout-doubles-with-joan-butts); Oren Lidor (BBO News 2022) same ladder; bridgebum takeout_double.php response table (0–9 / 10–12 jump / cuebid 10+ artificial and forcing); practicebridgebidding defaults "adCheapMax: 8, adJump: [9,11], adCue: 12, adNT1: [6,10], adNT2: [11,12]".
- Notes: 4 independent encodings agree to within a point; booklet's forcing mechanism is the cue-bid ("To force, responder cuebids opener's suit").

**E06 · advance with two equal-length suits: choose the major; 3-card "cheapest major" when too weak for 1NT** — (exact hands ×2)
- Context: 1♣ by LHO – X by partner – pass by RHO – ?
- Hands and expected calls: (a) ♠Q9 ♥J983 ♦Q754 ♣632 → **1♥** ("with two suits of equal length, you should choose the major"); (b) ♠J42 ♥1092 ♦642 ♣Q1073 → **1♥** ("too weak to bid notrump. Your only alternative is a 3-card suit, so try your cheapest major (and pray). Do not panic and pass!").
- Source: Karen Walker, kwbridge comp.htm, AT THE TABLE quiz hands 1–2 (kwbridge.com/comp.htm).
- Corroboration: ladder E05 (0–8 → cheapest suit, especially a major).

**E07 · jump advance shows a "good 8 to around 11"** — (exact hand)
- Context: 1♣ – X – pass – ?
- Hand: ♠K2 ♥QJ93 ♦A986 ♣632.
- Expected call: 2♥ (jump = invitational, good 8 ~ 11 points).
- Source: Karen Walker, kwbridge comp.htm quiz hand 3 — "Bid 2H. The jump tells partner that you have fair values (a 'good' 8 up to around 11 points)."
- Notes: same booklet-internal-contradiction flag as E04 (booklet "to play" vs "invitational" lines).

**E08 · 1NT / 2NT advances with a stopper** — (exact hands ×2)
- Context: 1♣ – X – pass – ?
- Hands and expected calls: (a) ♠982 ♥KJ ♦K1072 ♣Q1082 → **1NT** (7–10, club stopper); (b) ♠104 ♥943 ♦KJ1065 ♣AQ5 → **2NT** (11–12, stoppers; invites game).
- Source: Karen Walker, kwbridge comp.htm quiz hands 4–5.
- Corroboration: Butts/Lidor ladders (E05); bridgebum table (cheapest NT = 7–10 with stopper; jump NT = 11–12).

**E09 · jump straight to game on playing strength** — (exact hand)
- Context: 1♣ – X – pass – ?
- Hand: ♠KQ1084 ♥4 ♦AJ106 ♣743.
- Expected call: 4♠ ("with your strong suits and a singleton, this hand is worth much more than its 10 high-card points. Jump to game to show your great playing strength.").
- Source: Karen Walker, kwbridge comp.htm quiz hand 6.

**E10 · game-forcing advance: cue-bid opener's suit** — (exact hand)
- Context: 1♣ – X – pass – ?
- Hand: ♠AJ84 ♥AQ94 ♦Q5 ♣J103.
- Expected call: 2♣ (artificial cue-bid, 12+; then 4♥ over partner's 2♥, 4♠ over 2♠, 3NT over 2NT).
- Source: Karen Walker, kwbridge comp.htm quiz hand 7 — "The artificial cuebid of their suit forces partner to tell you more."
- Corroboration: Oren Lidor quiz Q7 — game values with no stopper → cue-bid 2♠, "This is a cue bid, and it shows your strength and lets partner know that you're going to game" (news.bridgebase.com/2022/11/24/quiz-the-takeout-double); booklet — "To force, responder cuebids opener's suit"; Pavlicek poll 7y88 Problem 2 (doubler's second-round cue-bid as forcing raise, 38% consensus).

**E11 · passing partner's takeout double converts it to penalty** — (exact hand)
- Context: 1♣ (LHO) – X (partner) – pass (RHO) – ?
- Hand: ♠A4 ♥63 ♦Q75 ♣QJ10753.
- Expected call: Pass ("your pass 'converts' partner's takeout double to a penalty double").
- Source: Karen Walker, kwbridge comp.htm quiz hand 8.
- Corroboration (2 independent sources, exact hands): Joan Butts (BBO News 2021) — "you pass, and convert partner's takeout double into a penalty" with ♠53 ♥KJ10986 ♦A98 ♣97; Oren Lidor quiz Q7 — "you're very strong in points and in opponent's suit … you need to PASS. This leaves partner's double as penalty"; Pavlicek poll 7w64 Problem 6 — Pass converting the double (43% consensus, both vul, IMPs, exact hand ♠A932 ♥532 ♦94 ♣AJ63).

**E12 · free bid over the opponents' raise of the doubled suit** — (exact hand)
- Context: 1♥ – X – 2♥ – ? (East has raised; you are the doubler's partner).
- Hand: ♠KQ86 ♥964 ♦K964 ♣107.
- Expected call: 2♠ ("Because East has bid, you could pass … BUT with a few points, you should still bid").
- Source: Joan Butts, BBO News lesson notes 2021 (full hand + auction + expected call).

**E13 · 13 points and two stoppers → 3NT** — (class; features from answer text)
- Context: (1♥) – X – (pass) – ?; you hold 13 HCP with two heart stoppers and no 5-card side major.
- Expected call: 3NT ("You have 13 points and your partner promised 12+. … You also have 2 stoppers in Heart = Bid 3NT. And what about Spades? – You don't need to have stoppers in Spades, only in opponent's suit.").
- Source: Oren Lidor, "Quiz - The Takeout Double", BBO News 2022-11-24, published answer (news.bridgebase.com/2022/11/24/quiz-the-takeout-double).
- Corroboration: bridgebum table — 3NT = balanced with stopper, signoff ~13–15 HCP.

**E14 · Jordan 2NT: limit-raise-or-better over the takeout double of your major** — (exact hands ×2, full auctions)
- Context: West (opener) 1♥/1♠, North X, East (responder) ?
- Hands and full auctions: (a) Opener ♠AT5 ♥AQ873 ♦AT2 ♣63, Responder ♠97 ♥KT92 ♦KQ4 ♣Q752 → 1♥ – X – **2NT** (Jordan) – pass – 4♥ – all pass; (b) Opener ♠KQ872 ♥Q5 ♦A97 ♣J73, Responder ♠A953 ♥AK76 ♦QJ3 ♣85 → 1♠ – X – **2NT** – pass – 3♠ (minimum signoff) – 4♠.
- Source: bridgebum jordan_2nt.php — two full deals with every call footnoted ("2NT (1) … Limit raise or better", "3S (2) … Signoff", "4S (3) … Bidding game with extras").
- Corroboration: booklet p. 2 — "2NT = limit raise (at least 10 points) or better" over RHO's takeout double (the Jordan agreement, unnamed in the booklet); Rob Barrington, BBO News 2023-10-13 — "JORDAN: After the opponent's takeout double the direct bid of 2NT will show invitational or better values (11+) and at least a 9 card fit"; neilkaz (BBO forums 57067) — Jordan is "on the SAYC card."
- Notes: range wording differs slightly (booklet "at least 10", Barrington "11+") — flag in triage.

**E15 · advance of a takeout double with a flat 8-count: 1NT** — (exact hand)
- Context: E-W vul, IMPs; East pass – South pass – West 1♦ – North X – East pass – South ? (advancer holds ♠7 ♥983 ♦AK97 ♣Q8543, ~8 HCP, singleton spade).
- Expected call: 1NT (37%/1035 entrants; next 3♣ 25%, 2♣ 26%).
- Source: Richard Pavlicek, Bidding Poll "Tales of the Wild West" (Jan 2005) Problem 1, rpbridge.net/8w24.htm — "Systemically, the 1 NT response shows 6-9 HCP, which puts this hand at the top end" (consensus 37%; Pavlicek accepts the voters' arguments).
- Notes: poll context gives vulnerability + scoring + exact hand — the fullest context of any source in the corpus.

## B. Negative doubles (12 entries)

**E16 · the booklet's three negative-double auctions, and the 2♠ ceiling** — (class)
- Context: 1♣ – (1♦) – ?; 1♦ – (1♥) – ?; 1♦ – (1♠) – ?.
- Hand / class and expected calls: X = 4–4 or better in the majors (over 1♣–1♦); X = exactly four spades (1♠ promises five) (over 1♦–1♥); X = four hearts and 6+ points, or five hearts and 5–10 (over 1♦–1♠). Ceiling: "The negative double is used through 2♠."
- Sources: booklet p. 2 (cdn.acbl.org/documentLibrary/play/sayc_book.pdf); reproduced in withbill "SAYC Annotated" PDF; quoted on BBO forums thread 86601 post #17 (pilowsky).
- Corroboration: bridgebum negative_double.php sequence table — "1C | 1D | Dbl Usually Shows 4-4 in the majors" etc.; practicebridgebidding defaults "negThru: '2S', negX1: 6, negX2: 8."

**E17 · above 2♠, strict SAYC makes the double penalty — a documented variant boundary** — (class)
- Context: partner opens 1M; RHO preempts 3♥/3♠ or higher.
- Hand / class: good hand, no 4-card unbid major, defensive values.
- Expected call (strict booklet SAYC): X = penalty (negatives only through 2♠).
- Source: Stephen Tu, BBO forums thread "How to cope with pre-emptive overcall" (2012) — "if playing 'SAYC' strictly by the notes, negative doubles only go up to 2 spades, and doubling a 3x preempt is supposedly penalty. This is considered kind of ancient practice" (bridgebase.com/forums/topic/52556-how-to-cope-with-pre-emptive-overcall).
- Variant (do NOT test as SAYC without flag): Oren Lidor's negative-double quiz Q6 answers X on a good hand over a 3♥ weak jump overcall ("You have a good hand for a negative double to find a possible 4-4 Spade fit") — modern takeout-oriented treatment, flagged in the source notes as a variant vs the booklet.

**E18 · opener's rebid after partner's negative double: raise with four** — (exact hand)
- Context: you opened 1♣; LHO overcalled 1♠; partner doubled (negative, showing hearts); RHO passed.
- Hand (opener): ♠A7 ♥QJ63 ♦876 ♣AQ62.
- Expected call: 2♥ ("This strongly suggests at least four hearts and appropriate values. If RHO passes, you have an easy 2♥ rebid. (Note that this does not promise extra values; you're just 'raising' partner's hearts.)").
- Source: ACBL, "Negative Double" (toolkit) (acbl.org/negative-double/).
- Corroboration: Karen Walker negdbl.htm — opener with 4-card support for the doubled suit always shows it.

**E19 · 1♣ – (1♦): bid the 4-card major, reserve the double for both majors** — (exact hand)
- Context: RHO opens 1♣, LHO overcalls 1♦, you are East in the responding seat with ♠AJ95 ♥Q8 ♦QT62 ♣987.
- Expected call: 1♠ ("In this auction (a 1♣ opening and a 1♦ overcall), a 1♥ or 1♠ response may be made on a four-card suit. The negative double should be reserved for a hand with both majors.").
- Source: ACBL, "Negative Double" (toolkit) (acbl.org/negative-double/).
- Corroboration: booklet E16 line 1 (X = 4–4 in the majors, so with only one 4-card major, bid it).

**E20 · 1♣/1♦ – (1♥) – 1♠ shows five; opener raises on three/four at the 2-level** — (class)
- Context: partner opened 1♣/1♦; RHO overcalled 1♥; you responded 1♠; it's opener's second turn.
- Hand / class: opener with 3–4 spades, minimum (12–14).
- Expected call: 2♠ ("the a 1♠ bid by partner after the 1♥ overcall shows 5 cards in Spades. If partner had only 4 cards in Spades they would've doubled (a negative double), which is why you can support Spades at the 2 level").
- Source: Oren Lidor, "Quiz - The Negative Double", BBO News 2022-12-14, published answer Q5 (news.bridgebase.com/2022/12/14/quiz-the-negative-double).
- Corroboration: booklet — a 1-level major response "shows 11 or more points and a five-card or longer suit" after interference at the two level (and up-the-line/5-card logic); the auction is also a Karen Walker negdbl.htm example class.

**E21 · negative double with one 4-card major, then 3NT** — (exact hands ×2)
- Context: partner opens 1♦, RHO overcalls 1♥.
- Hands and expected calls: (a) ♠A1073 ♥AQ ♦92 ♣K10962 → **X** (shows 4 spades; keeps 4–4 fit findable), then 3NT if partner doesn't raise spades; (b) ♠762 ♥KQ75 ♦94 ♣QJ93 → **X** (values for a response + 4-card heart suit).
- Source: Karen Walker, kwbridge negdbl.htm (kwbridge.com/negdbl.htm).
- Corroboration: bridgebum negative_double.php — 1♦-(1♥)-X = 4 spades with 6+ pts or 5+ spades 6–9 pts (matches booklet E16 line 3).

**E22 · negative double at the two level, then invitational 2NT** — (exact hand)
- Context: partner opens 1♦; RHO overcalls 2♣.
- Hand: ♠K983 ♥J2 ♦Q732 ♣AJ7.
- Expected calls: X (at least one 4-card major); over partner's 2♥ → 2NT (invitational, club stopper, denies 4 hearts, promises 4 spades).
- Source: Karen Walker, kwbridge negdbl.htm.
- Corroboration: free-bid vs negative-double thresholds — Stephen Tu, BBO forums thread 75824: "double shows roughly 8+ points, at least one unbid 4cd major" while a 2-level free bid needs 10/11+ (bridgebase.com/forums/topic/75824-negative-doubles-free-bids).

**E23 · free bid promises five, negative double four — and the two-unbid-majors exception** — (exact hands ×2)
- Context: partner opens; RHO overcalls.
- Hands and expected calls: (a) partner 1♦, RHO 1♥, you hold ♠QJ1083 ♥874 ♦A92 ♣74 → **1♠** (free bid = 5-card suit; X would show only four); (b) partner 1♣, RHO 1♦, you hold ♠43 ♥K753 ♦Q62 ♣QJ83 → **1♥** ("This is the exception to a freebid promising 5 cards. In this auction — where there are two unbid majors — a 1-level freebid promises just 4 cards").
- Source: Karen Walker, kwbridge negdbl.htm.
- Corroboration: Lidor quiz Q4/E16 — with both majors, X; with one, bid it.

**E24 · trap pass, reopening double, pass for penalty** — (exact hands, full auction)
- Context: North opens 1♣, East overcalls 1♠; South holds ♠KJT94 ♥85 ♦KT62 ♣Q3 (9 pts, strong spades behind the overcaller); North holds ♠A ♥KJ73 ♦Q84 ♣AJ952 (singleton spade).
- Expected calls (full auction): 1♣ – 1♠ – **pass** (trap) – pass – **X** (reopening, short in their suit) – pass – pass – pass (penalty).
- Source: Alessandro Calmanovici, bridgetricks.com "Negative Double" (bridgetricks.com/resources/negative-double) — "Reopen with a double when you are short in the overcalled suit, even with a minimum. If partner had a penalty double of the overcall, this is the only way to collect it."
- Corroboration: Karen Walker negdbl.htm — ♠3 ♥Q43 ♦KQ1087 ♣A754 over partner's 1♠-(2♦): "pass (smoothly) … If partner is short in diamonds … he'll reopen with a takeout double. You can pass this double for penalties."

**E25 · negative double = both majors over 2♣, with opener's follow-ups** — (class)
- Context: 1♦ – (2♣) – ?; responder with both majors (or one long major, weak).
- Expected calls: X (2♥ would show 10+ and 5); then pass opener's 2♥/2♠ (minimum + 4 cards); pass 2♦ (long diamonds, no 4-card major); opener can jump or cue-bid 3♣ with game-force values.
- Source: Oren Lidor, "Quiz - The Negative Double" Q4 (news.bridgebase.com/2022/12/14/quiz-the-negative-double).
- Corroboration: Karen Walker negdbl.htm 2-level example class; booklet through-2♠ ceiling (E16).

**E26 · double-then-bid-the-suit = weak long-suit pattern (sign-off)** — (exact hand)
- Context: awm's example from a declared-SAYC BBO hand-record thread: partner opens 1♦; RHO overcalls 1♠; you hold long hearts, fewer than 10 points.
- Hand (illustrative, quoted from the thread): ♠QT9654 ♥72 ♦63 ♣A84 with the analogous long-spades shape → X (negative, showing the unbid 4-card major in that auction), then bid the long suit later = weaker than a direct bid.
- Expected call pattern: X then 2♥ with long hearts and <10; a direct 2♥ needs 10+ and 5.
- Sources: awm (Adam W. Meyerson), BBO forums thread "Bidding a low-point hand with extreme shape" (2017) — "In SAYC the usual way to do this is a negative double … In SAYC bidding two spades shows more strength, so you double" (bridgebase.com/forums/topic/77146-bidding-a-low-point-hand-with-extreme-shape); Oren Lidor negative-double quiz Q9 — "To sign off with long Spades and a weak hand partner needs to Double first and later on bid 2♠."
- Notes: pattern-level agreement between an expert forum answer and a published quiz answer.

**E27 · negative double of a 3-level preemptive overcall (poll)** — (exact hand)
- Context: N-S vul, IMPs; West pass, North 1♦, East 3♠, South holds ♠AK3 ♥AJ73 ♦87 ♣AJ3 (4 hearts, ~17 HCP).
- Expected call: X (negative) — 590/1401 entrants (42%); next 3NT 27%; Pavlicek agrees.
- Source: Richard Pavlicek, Bidding Poll "Deutschland's Vienna Coup" (Jul 2006) Problem 1, rpbridge.net/8w96.htm — "this problem was essentially a two-horse race between double (speculative and perhaps aggressive) and 3 NT."
- Notes: modern-practice treatment above the 2♠ booklet ceiling — catalogue with E17's flag; valuable as a triage case (booklet-penalty vs poll-takeout).

## C. Penalty doubles, redoubles, and 4NT-for-takeout (11 entries)

**E28 · redouble of their double at the four level = penalty** — (class)
- Context: 4♠ – (X) – ?
- Expected call: XX = penalty.
- Source: booklet p. 2 — "To play if: Your side is at the four level or higher: 4♠ — (Double) — Redouble = Penalty."
- Corroboration: card "SOS Redoubles" block context; withbill reproduction.

**E29 · redouble of a takeout double of your 1♠ = 10+** — (class)
- Context: 1♠ – (X) – ?
- Expected call: XX = 10+ points ("A good hand if their double is for takeout").
- Source: booklet p. 2.
- Corroboration: Rob Barrington (BBO News 2023) — "all we are showing [with the redouble] is a good 10 points or more"; Karen Walker rdbl.htm — "A redouble followed by a minimum raise of partner's suit shows invitational values (11-12 support points)"; practicebridgebidding "rdbl: 10".

**E30 · redouble of their double of your transfer = penalty** — (class)
- Context: 1NT – pass – 2♦ – (X) – ?
- Expected call: XX = penalty, good diamond suit.
- Source: booklet p. 2 — "The opponents double a conventional bid: 1NT — (Pass) — 2♦ — (Double) / Redouble = Penalty, good diamond suit."
- Corroboration: bridgebum 1nt_15_17.php "In Competition" — "if a transfer bid is doubled, opener may pass with only 2-card support (redouble = good holding in transfer suit)."

**E31 · SOS redouble when your side is doubled for penalty below game** — (exact hands ×2)
- Context: your side is doubled for penalty in a trump suit at the three level or lower (booklet example: 1♦ – pass – pass – X – pass – pass – ?).
- Hands and expected calls: (a) (responder side) ♠5432 ♥— ♦JT987 ♣J753 → **XX** = SOS, support for at least two unbid suits, demands partner bid; (b) ♠6 ♥T8753 ♦JT752 ♣54 → **XX**, "planning to correct to 2D if partner bids 2C."
- Sources: booklet p. 2 — "SOS, requesting a different suit … responder can support at least two of the unbid suits"; bridgebum sos_redouble.php (two full examples; "The SAYC bidding system advises playing SOS redoubles through the 3-level").
- Corroboration: practicebridgebidding engine defaults.

**E32 · opener's redouble when the takeout double is passed around** — (exact hands ×2)
- Context: you opened 1♣; LHO doubled (takeout); two passes back to you.
- Hands and expected calls: (a) ♠AQ8 ♥K864 ♦1054 ♣A92 → **XX** (SOS — "asks partner to rescue you by bidding his longest suit"); (b) opener ♠AQ2 ♥J976 ♦AQJ ♣T83 → **XX** ("A redouble is compelling despite imperfect shape").
- Sources: Karen Walker, kwbridge rdbl.htm (kwbridge.com/rdbl.htm); bridgebum sos_redouble.php.
- Corroboration: booklet's SOS-redouble rule (E31).

**E33 · doubles of opening bids by level: partscore takeout, game penalty** — (class)
- Context: direct-seat double of an opening bid.
- Expected calls: X of an opening partscore bid (4♦ or lower) = takeout; X of an opening game bid (4♥ or higher) = penalty.
- Sources: booklet p. 2 — "A double is for takeout over an opening partscore bid (4♦ or lower); penalty over opening game bids (4♥ or higher)"; bridgetricks.com SAYC guide — "Double of a suit opening — Takeout through 4♦, penalty from 4♥ up."
- Variant (flag): Larry Cohen, BBO News (Jan 2024) — "No penalty doubles on the one- or two-level" (modern judgment rule).

**E34 · double of a 1NT opening = penalty, 17–18+** — (class + context table)
- Context: RHO opens 1NT (strong).
- Expected call: X = penalty, showing at least 17–18 points (and a strong suit to lead).
- Source: Karen Walker, kwbridge comp.htm — "your double is not for takeout. A double of 1NT is for penalty, showing at least 17-18 points."
- Corroboration (context table, same source, penaltydbl.htm): doubles that are penalty by context include 1♥–1NT–X; 1♦–P–1♠–1NT–X; 2♠–3♥–X (partner preempted); 1♠–P–2♠–3♣–X (fit found); 1♣–(X)–1♠–(X) (they bid a suit your double showed).
- Notes: card's over-opp's-1NT column lists natural suit overcalls (no Cappelletti/DONT in SAYC) — penalty X of 1NT is the standard complement.

**E35 · direct-seat double of a preemptive overcall = penalty (stated method)** — (exact hand)
- Context: both vul, IMPs; South 1♣ – West pass – North 1♦ – East 3♠ – South holds ♠Q2 ♥AQ32 ♦Q97 ♣AKJ4 (18 HCP balanced).
- Expected call: X (penalty, as the problem defines) — 691/1409 entrants (49%); Pavlicek himself would pass.
- Source: Richard Pavlicek, Bidding Poll "The Verdict in 48 Hours" (Sep 2004) Problem 4, rpbridge.net/8w08.htm.
- Notes: a stated-method datum (strict-SAYC E17 line); Pavlicek notes some voters reinterpreted the double as takeout — a documented real-world drift worth a triage label.

**E36 · double of the raised overcall = penalty** — (exact hand)
- Context: none vul, IMPs; North 1♦ – East pass – South 1♥ – West 2♠ (intermediate) – North 3♦ – East 3♠ – South holds ♠J64 ♥K1095 ♦106 ♣AQJ9.
- Expected call: X (penalty, defined) — 305 (38%); Pavlicek prefers 4♦ and notes "this is defined as penalty, not card-showing as many people play."
- Source: Richard Pavlicek, Bidding Poll "Aces and Plum Blossoms" (Mar 2002) Problem 4, rpbridge.net/7w80.htm.

**E37 · penalty double of their sacrifice over your 3NT** — (exact hand)
- Context: E-W vul, IMPs; North 1♣ – East 3♥ – South 3NT – West 4♥ – pass – pass – South holds ♠1096 ♥K4 ♦QJ1076 ♣AK7.
- Expected call: X (penalty) — 334 (64%), the strongest consensus in the Pavlicek material; Pavlicek dissents (4NT).
- Source: Richard Pavlicek, Bidding Poll "Catch a Falling Star" (May 2001) Problem 6, rpbridge.net/7w40.htm.

**E38 · 4NT over their 4♠ opening/raise = takeout (when no fit shown)** — (exact hand)
- Context: E-W vul, IMPs; West 1♠ – North 2♦ – East 4♠ – South holds ♠8 ♥A9762 ♦J7 ♣KQ976 (5–5 in the unbid suits, ~10 HCP).
- Expected call: 4NT (takeout) — 658 (44%); X 29%.
- Source: Richard Pavlicek, Bidding Poll "Fair Winds on the Plateau" (Nov 2005) Problem 3, rpbridge.net/8w64.htm — with the disambiguation rule: "Over an enemy 4 H or 4 S, 4 NT is Blackwood if (1) our side has shown a fit, (2) partner has made a jump bid, or (3) partner has acted and less than two suits are unshown … Otherwise, 4 NT is for takeout."

## D. Competitive overcalls, overcall raises, cue-bids, balancing (11 entries)

**E39 · an overcall does not deny opening strength** — (exact hand)
- Context: RHO opens 1♣; you hold ♠AKJ63 ♥K2 ♦KT93 ♣53.
- Expected call: 1♠ ("You should overcall 1♠. Yes, you have an opening hand, but 1♠ does not deny that.").
- Source: ACBL, "Overcalls — Part 1" (toolkit) (acbl.org/overvalls-part-1/).
- Corroboration: booklet — overcalls show 8–16 points; card — "SIMPLE OVERCALL [8] to [16] HCP"; Karen Walker basics.htm (1-level overcall = 10+ with a good 5-card suit, e.g. ♠762 ♥AQ1087 ♦K96 ♣43 → 1♥).

**E40 · weak jump overcall = the matching weak-two/preempt hand** — (exact hands)
- Context: RHO opens 1♥; you hold ♠KQ10943 ♥643 ♦Q75 ♣4.
- Expected call: 2♠ ("A jump overcall … is a weak bid. It shows a long, strong suit with few, if any, tricks outside (usually around 5-9 points).").
- Source: Karen Walker, kwbridge comp.htm.
- Corroboration: booklet p. 6 — "Jump overcalls are preemptive, showing the same value as an opening bid at the same level: (1♦) — 2♠ = a hand that would open a weak two-bid in spades. — 3♣ = a hand that would open 3♣"; bridgebum weak_jump_overcalls.php examples (♠T92 ♥5 ♦AKT982 ♣J32 → 2♦ over 1♣; ♠5 ♥KJT9732 ♦A2 ♣J32 → 3♥ over 1♦–(1♠)).

**E41 · advancer's simple raise: 6–10 support points, prefer support to 1NT** — (exact hand)
- Context: 1♦ – 1♠ – pass – ?; you (advancer) hold ♠K52 ♥1065 ♦AT42 ♣J43.
- Expected call: 2♠ ("You have support for partner, so bid 2♠. It's true that you have diamonds stopped, but don't bid 1NT. It's more important to show partner your support.").
- Source: ACBL, "Overcalls — Part 2" (toolkit) (acbl.org/overcalls-part-2/).

**E42 · advancer's preemptive jump raise: 4–6 support points, 4+ trumps** — (exact hand)
- Context: 1♦ – 1♠ – pass – ?; you hold ♠KT42 ♥42 ♦T4 ♣Q7542.
- Expected call: 3♠ ("This is preemptive and weak. … you have distributional values. The 3♠ bid sends that message to partner, and obstructs the opponents.").
- Source: ACBL, "Overcalls — Part 2" (toolkit).
- Corroboration: Karen Walker adv-oc.htm — jump raise = preemptive, 4+ trumps, ~4–7 HCP, no outside ace/king, e.g. ♠82 ♥K965 ♦Q10964 ♣62 → 3♥ over 1♣–1♥–(1♠); bridgebum weak_jump_overcalls.php advances.

**E43 · advancer's cue-bid of opener's suit = limit raise or better** — (exact hands ×2)
- Context: 1♦ – 1♠ – pass – ? (advancer, 11+ support points).
- Hands and expected calls: (a) ♠K642 ♥K106 ♦AT42 ♣43 → **2♦** cue-bid ("Your 11 support points is a limit raise"); (b) ♠K742 ♥AK4 ♦A4 ♣J432 → **2♦** again ("promises a limit raise, but may be better").
- Source: ACBL, "Overcalls — Part 2" (toolkit).
- Corroboration: Karen Walker adv-oc.htm — 1♣–1♥–(1♠) with ♠A3 ♥Q105 ♦KJ97 ♣8764 → 2♣ cue-bid, "support and at least 10-11 points."

**E44 · overcaller's rebid over the cue-bid: grade the hand** — (exact hands ×3)
- Context: 1♣ – 1♠ – pass – 2♣ (advancer's cue-bid) – pass – ?
- Hands and expected calls: (a) ♠AQ1043 ♥43 ♦K84 ♣1053 → **2♠** ("Your hand is too weak to make game if partner has only limit-raise strength"); (b) ♠AQ1043 ♥73 ♦AK4 ♣KJT → **4♠** ("Partner has a limit raise (or better) so you accept his invitation"); (c) ♠AQ1043 ♥53 ♦A84 ♣KT4 → **2♦** (new suit, possibly only three cards — "you do not have enough to go directly to game").
- Source: ACBL, "Overcalls — Part 2" (toolkit).
- Corroboration: booklet p. 6 — "(1♦) — 1♠ — (Pass) — 2♦ / (Pass) — 2♠ = minimum overcall. — other = extra strength (11 or 12 points minimum)"; withbill reproduction; bridgedom.com summary.

**E45 · cue-bid raise of OPENER's major after an overcall — the documented conflict** — (exact hand contexts)
- Context A (booklet): partner opened 1♠; RHO overcalled 2♣; you hold a game-forcing raise.
- Expected call (booklet-primary): 3♣ (cue-bid of RHO's suit = **game force**, usually a raise).
- Sources A: booklet p. 2 — "Cuebidding right-hand opponent's suit shows values for game without clear direction … 1♠ — (2♣) — 3♣ = game force; usually a raise"; Zelandakh, BBO forums thread 58322 (2013) — "In SAYC, it is game forcing; in most other systems it is not" (bridgebase.com/forums/topic/58322-cuebid-after-oponent-overcalls).
- Context B (teaching sites): partner opened 1♥; RHO overcalled 1♠; you hold invitational-or-better support.
- Expected call (practice): 2♠ cue-bid = **limit raise or better** (11 support points), 3♥ jump = weak preemptive raise.
- Sources B: Karen Walker respcomp/adv-oc — "Cuebid after partner opens a major (1H-[1S]-2S) = Game-forcing hand (12+ points), usually with support" in her respcomp table, while adv-oc.htm grades the 2-level cue-bid as invitational-or-better; bridgebum sayc_1h "In Competition" — "A cue bid of the overcaller's suit shows a Limit Raise or better in hearts. This shows 4+ hearts and 10+ points."
- Notes: conflict #2 (Part a §5). Booklet line is the 3-level cue-bid; teaching sites describe the 2-level cue-bid. Corpus carries the booklet answer as primary and every 2-level cue-bid case as flag-variant. Also blackshoe (thread 58322): "many people … play the cue bid as a limit raise or better, forcing one round."

**E46 · overcaller's rebid over an 8–11 new-suit response: extra values** — (exact hand)
- Context: E-W vul, IMPs; East 1♥ – South 2♣ (overcall) – West pass – North 2♠ (new-suit response to the overcall) – East pass – South holds ♠93 ♥Q6 ♦A63 ♣AK10752 (~15 HCP, 6 clubs).
- Expected call: 3♣ — 624/1295 entrants (48%).
- Source: Richard Pavlicek, Bidding Poll "Second Place Rose Garden" (Jul 2005) Problem 3, rpbridge.net/8w48.htm, with the structural footnote: "Two-level overcalls show 13-18 points. A new-suit response shows 8-11 points and is nonforcing, so with a better hand responder must cue-bid first then show his suit, or jump."
- Notes: Pavlicek dissents ("I disagree with 3 C") — a judgment spread to note in triage; the footnote itself is the method datum.

**E47 · opener's competitive re-raise over the raised overcall** — (exact hand)
- Context: both vul, IMPs; South 1♥ – West 1♠ – North 2♥ – East 2♠ – South holds ♠A3 ♥KQ10875 ♦A9 ♣972 (opener, 15 HCP, 6 hearts).
- Expected call: 3♥ (competitive) — 306 (52%); Pavlicek prefers 4♥.
- Source: Richard Pavlicek, Bidding Poll "Bidding with Finess" (Jul 2001) Problem 6, rpbridge.net/7w48.htm.

**E48 · balancing over a one-bid: 8 exact-hand quiz** — (exact hands, selection)
- Context: 1♠ by LHO – pass – pass – ? (you in the pass-out seat). Selected hands and expected calls: (a) ♠KQ3 ♥Q4 ♦AJ86 ♣QJ92 → **1NT** ("about the strongest hand you should have for a balancing 1NT"); (b) ♠3 ♥QJ92 ♦A874 ♣K1032 → **X** (takeout, 10+); (c) ♠7 ♥AQJ108 ♦Q54 ♣AK103 → **X** (too strong for a 1♠ balance; plan to rebid 2♥); (d) ♠QJ74 ♥7 ♦Q7654 ♣AQ7 → **pass** (nothing to say).
- Source: Karen Walker, kwbridge "Balancing Over One-Bids" (bal1.htm), AT THE TABLE quiz (kwbridge.com/bal1.htm); ranges: suit bid 8–14, balancing 1NT ~11–14 (13–15 over a major), jump in new suit 13–16 invites, double takeout 10+.
- Corroboration: booklet — "A reopening bid means much the same as a direct seat bid, though it can be lighter at the minimum end. A reopening 1NT after an opponent has opened shows 10–15 points."

**E49 · responder competes after his 1NT was overcalled** — (exact hand)
- Context: E-W vul, IMPs; North 1♠ – East pass – South 1NT – West 2♥ – pass – pass – South holds ♠5 ♥86 ♦A9432 ♣AQ982 (5–5 minors).
- Expected call: 3♣ — 580 (40%); Pavlicek agrees ("Any attempt to show both minors would surely get you overboard facing a known minimum"; an unusual 2NT here would be "natural showing a maximum [1 NT response]").
- Source: Richard Pavlicek, Bidding Poll "Swan Song Nets Huge Loss" (Mar 2005) Problem 2, rpbridge.net/8w32.htm.

**E50 · natural 1NT overcall: 15–18 with a stopper; 2♣ (Stayman) is the only convention** — (class)
- Context: RHO opens one of a suit; you are balanced with a stopper.
- Expected calls: 1NT overcall = 15–18, balanced, preferably stoppered; advancer's only conventional response is 2♣ = Stayman.
- Source: booklet p. 6 — "A 1NT overcall shows 15–18 points and a balanced hand (preferably a stopper in opener's suit). No conventional responses are used by the responder to the 1NT overcall except 2♣, which is Stayman."
- Corroboration: card — "DIRECT NT OVERCALLS: 1NT 15 to 18 HCP"; Pavlicek poll 8w72 Problem 1 (consensus 1♥ natural at 14 HCP both-vul; "Most experts would balk at a vulnerable 1 NT overcall with 15 HCP" — implies the 15–18 band).

**E51 · reopening seat: 2NT natural invitational after partner's 1-level response was overcalled** — (exact hand)
- Context: none vul, matchpoints; North 1♦ – East pass – South 1♠ – West 2♣ – North pass – East pass – South holds ♠KJ943 ♥52 ♦K76 ♣A103 (11–12 HCP balanced, club stopper).
- Expected call: 2NT (natural, invitational) — 118 (57%); the 3♣ cue-bid got 17%.
- Source: Richard Pavlicek, Bidding Poll "Yesterday, Once More" (Sep 2000) Problem 1, rpbridge.net/7w08.htm — with bonus method datum: "In 1978 not one expert chose to double because it is penalty in standard bidding" (responder's double on this auction = penalty; support doubles called out as non-standard).

## E. Michaels cue-bid, Unusual 2NT, conventions-cancelled-by-intervention (6 entries)

**E52 · Michaels cue-bid auctions** — (exact hands)
- Context: RHO opens.
- Hands and expected calls: (a) over 1♣ with ♠AT985 ♥KQ432 ♦4 ♣82 → **2♣** (Michaels: 5+ hearts and 5+ spades; "The Michaels cuebid is forcing"); (b) after 1♣–(1♠) with ♠6 ♥A75432 ♦AKT98 ♣T → **2♣** ("The ACBL's SAYC system stipulates that a cuebid of either suit is Michaels" when the opponents have bid two suits); (c) over 1♦ with ♠AKQ98 ♥KQJ92 ♦K5 ♣7 → **2♦** (Michaels, both majors), then jump to game in the major partner picks.
- Sources: booklet p. 6 — "(1♦) — 2♦ = at least 5–5 in the majors, 8 points or more. (1♠) — 2♠ = at least 5–5 in hearts and a minor; 10 points or more" (cdn.acbl.org/documentLibrary/play/sayc_book.pdf); bridgebum michaels_cuebid.php (exact hands; "5-5 or longer in two suits" in the SAYC overcall table); Karen Walker michaels.htm (hand c).
- Corroboration: card — "DIRECT CUEBID … Two Suits … Michaels (5-5) or Longer."

**E53 · advancer's 2NT asks the Michaels cue-bidder for his minor** — (class + exact hand)
- Context: (1♥) – 2♥ (Michaels: spades + a minor) – pass – ?
- Hand (illustrative): ♠xx ♥xx ♦Qxxx ♣Jxxxx → 2NT; cue-bidder then bids 3♣ (clubs) or 3♦ (diamonds).
- Expected calls: 2NT = asks for the minor; 3♣/3♦ answers.
- Source: booklet p. 2 — "Responder may bid 2NT over a major suit cuebid to ask for partner's minor. (1♥) — 2♥ — (Pass) — 2NT (asks for the minor). (Pass) — 3♣ = club suit. — 3♦ = diamond suit."
- Corroboration: bridgebum michaels_cuebid.php response table (2NT example hand as above; also 2♥/2♠ signoffs, 3♣ artificial game-interest, 3♥/3♠ preemptive with 4-card support).

**E54 · Unusual 2NT overcall: two lowest unbid suits, 5–5** — (exact hands)
- Context: RHO opens and another suit is overcalled or passed.
- Hands and expected calls (bridgebum): (a) over 1♥–(1♠) with ♠76 ♥9 ♦AJT84 ♣KJ982 → **2NT** (5+ clubs, 5+ diamonds); (b) over 1C–(1NT) with ♠7 ♥A9832 ♦AJT842 ♣J → **2NT** (5+ hearts, 5+ diamonds); (c) over 1♥–(2♦) with ♠AQJ872 ♥32 ♦— ♣KQJT9 → **2NT** (5+ clubs, 5+ spades — the two lowest unbid).
- Sources: booklet p. 6 — "A jump overcall of 2NT shows at least 5–5 in the lowest two unbid suits. This is called the 'unusual notrump'"; bridgebum unusual_2nt.php (exact hands).
- Corroboration: card "Unusual 2 NT = 2 Lowest Unbid"; bridgetricks conventions list.

**E55 · advancing the Unusual 2NT** — (class)
- Context: partner made an Unusual 2NT overcall.
- Expected calls: bid the suit with most tolerance (cheapest with equal length); weak with 4+ support → preemptive jump ("4C is preemptive and non-forcing, promising at least 4 clubs"); good hand → cue-bid the opponents' suit (support + game/slam interest, forcing one round); fourth-suit bid = natural 6+, non-forcing.
- Source: bridgebum unusual_2nt.php — "With a good hand, partner can cue bid the opponents' suit. This typically shows support for at least one of partner's suits, and interest in game or slam."

**E56 · conventions are cancelled by intervention (Jacoby 2NT, transfer responses)** — (class)
- Context: 1♥ – (2♠ overcall) – 2NT; and 2♣ – (X) – 2♦.
- Hand / class: responder, balanced 12–14 HCP (first); natural positive to the strong 2♣ (second).
- Expected calls: 2NT = natural 12–14 HCP (NOT Jacoby 2NT); 2♦ over 2♣–(X) = natural and positive.
- Source: booklet p. 2 — "Unless otherwise noted elsewhere, any bid or double by an opponent cancels a convention intended for non-competitive sequences. Examples: 1♥ — 2♠ — 2NT = natural (12–14 HCP). … 2♣ — Double — 2♦ = natural and positive" (printed without parentheses in both editions — transcription quirk noted in Part a §3).
- Corroboration: withbill reproduction; BBO forums thread 86601 (same passage quoted).

**E57 · over their Michaels/Unusual 2NT: double = 10+ balanced; cue-bid a shown suit = game force** — (class)
- Context: the opponents use Michaels or the unusual notrump over your 1♠ opening (e.g. 1♠ – (2♠)).
- Expected calls: X = at least 10 points, probably balanced; cue-bid one of their shown suits (e.g. 3♥ over 1♠–(2♠)) = force to game.
- Source: booklet p. 2 — "If the opponents use a convention (such as Michaels or the unusual notrump), you can double to show at least 10 points, or you can cuebid one of their shown suits to force to game. 1♠ — (2♠) — 3♥ = game force. — Double = at least 10 points, probably balanced."
- Corroboration: withbill reproduction.

## F. Weak twos and preempt competition (10 entries)

**E58 · weak-two opening examples, vulnerability-aware** — (exact hands)
- Context: first/second seat opening decision.
- Hands and expected calls (ACBL toolkit): ♠AQ10743 ♥87 ♦QT3 ♣42 → 2♠; ♠87 ♥KQ9642 ♦76 ♣QT2 → 2♥; not vulnerable ♠AJ7632 ♥42 ♦KT ♣874 → 2♠; not vulnerable ♠Q53 ♥5 ♦KJ8763 ♣853 → 2♦; **not vulnerable** ♠87 ♥KQT743 ♦876 ♣53 → 2♥.
- Source: ACBL, "Weak Can Be Strong" parts 1–2 (toolkit) — "A weak two-bid is typically a six-card suit in the 5–11 high-card point range" (part 2; part 1's "5 to 10" is an internal inconsistency — booklet and part 2 agree on 5–11) (acbl.org/weak-can-be-strong/, acbl.org/weak-can-be-strong-part-2/).
- Corroboration: booklet weak-two definition; bridgebum weak_two.php ("the SAYC bidding system espouses 5-11 HCP"). Karen Walker's 5–10 is a flagged deviation.

**E59 · 2NT over a weak two = forcing feature-ask (on even over intervention)** — (class, anchor)
- Context: partner opens 2♦/2♥/2♠ (weak); also applies after the opponents double or bid.
- Hand / class: responder with game interest.
- Expected calls: 2NT = forcing, game interest; opener rebids the suit with a minimum (5–8), shows a "feature" (ace or king) with a maximum, or raises to 3NT without a feature; any raise of opener's suit = to play (RONF — "Raise Only Non-Force"); a new suit = forcing one round, 5+ cards; 3NT response = to play.
- Sources: booklet p. 5 — "A 2NT response is forcing, showing game interest. (This applies also if the opponents intervene with a double or a bid.) Opener rebids his suit with a minimum weak two (5–8 points). With a maximum hand opener bids another suit to show a 'feature' (ace or king in that suit); lacking a feature, he raises to 3NT and lets responder place the contract." (cdn.acbl.org/documentLibrary/play/sayc_book.pdf).
- Corroboration (2 independent): bridgetricks.com SAYC guide — "Over a weak two, a new suit is forcing for one round, a raise is to play and may be preemptive, and 2NT is the only strong inquiry"; bridgebum weak_two.php response table ("2NT | Strong, artificial forcing bid … asks opener to show a feature").

**E60 · answering the feature-ask: maximum shows the feature, minimum does not** — (exact hands ×2)
- Context: you opened 2♠; partner bids 2NT (feature ask).
- Hands and expected calls: (a) ♠AQJ743 ♥87 ♦63 ♣K53 (maximum) → **3♣** (feature = ♣K); (b) ♠QJ7432 ♥87 ♦63 ♣K53 (minimum) → **3♠** ("Over the 2NT inquiry, you should rebid 3♠. Do not rebid 3♣. Yes, you have a feature, but to show it, you should have more than a minimum.").
- Source: ACBL, "Weak Can Be Strong — Part 2" (toolkit) (acbl.org/weak-can-be-strong-part-2/).
- Corroboration: booklet E59 rule, verbatim match; Pavlicek's methods note "2 NT only force; asks for feature if not minimum."

**E61 · 2♥ – 2NT – 3♣ (feature) – ? → 4♥** — (exact hand)
- Context: E-W vul, IMPs; West pass – North 2♥ (weak) – East pass – South 2NT – West pass – North 3♣ (feature) – East pass – South holds ♠A8732 ♥A ♦AQJ3 ♣Q94 (~16 HCP).
- Expected call: 4♥ — 700/1401 entrants (50%); 3NT 25%; Pavlicek agrees.
- Source: Richard Pavlicek, Bidding Poll "Deutschland's Vienna Coup" (Jul 2006) Problem 3, rpbridge.net/8w96.htm — "In the default methods, 2 NT is the only force below game … Showing a feature indicates more than a minimum."

**E62 · the raise-to-five ask over a feature-showing weak two** — (exact hand)
- Context: none vul, total points; West pass – North 2♥ – East pass – South 2NT – West pass – North 3♥ (feature, i.e. not minimum) – East pass – South holds ♠AK104 ♥K6 ♦AK8 ♣KQ108 (22 HCP).
- Expected call: 5♥ — 435 (30%); Pavlicek agrees with its logic (his try is 4♣), with the rule: "Raises to five in a major ask for (1) control in the enemy suit if they have bid, (2) control in the unbid suit if only one unbid suit exists, else (3) good trumps relative to the bidding."
- Source: Richard Pavlicek, Bidding Poll "Stolen Crown Blinds Union" (May 2005) Problem 4, rpbridge.net/8w40.htm.

**E63 · responder's choices over a weak two: pass a misfit; invite via 2NT; raise is not invitational** — (exact hands ×2)
- Context: partner opens a weak two.
- Hands and expected calls: (a) ♠QJ52 ♥J ♦KQ732 ♣AQJ (16 pts, misfit for partner's 2♥) → **pass** ("but 4♠ if partner had opened 2♠"); (b) ♠J854 ♥6 ♦KQ65 ♣KQ73 over partner's 2♠ → **2NT**, then 4♠ if opener answers 3♣/3♦ (feature), only 3♠ if he answers 3♥.
- Source: Karen Walker, kwbridge weak2.htm (kwbridge.com/weak2.htm).
- Corroboration: single raise "furthers the preempt; it is not an invitation to game" (Karen Walker pre-respond.htm); bridgebum weak_two.php — simple raise = "Raise Only Non Forcing."

**E64 · three weak-two response hands, obstructive to game-going** — (exact hands ×3)
- Context: West pass, North 2♦ (weak), East pass, South ?
- Hands and expected calls: (a) ♠AJ3 ♥52 ♦T942 ♣K542 → **3♦** (obstructive raise, non-forcing); (b) ♠AKJ ♥AT3 ♦K9652 ♣42 → **2NT** ("plan to rebid 4♦ unless partner shows a minimum via 3♦"); (c) ♠AKJ2 ♥KQJ5 ♦6 ♣K743 over partner's 2♠ → **4♠**.
- Source: bridgebum weak_two.php (SAYC-named article; exact hands with answers).

**E65 · advancing a takeout double of their preempt: 4-level cue-bid shows the two unbid majors** — (class)
- Context: RHO opens a weak two/three; partner doubles (takeout); also advancer over partner's overcall of a preempt.
- Expected calls: cheapest bid of longest unbid suit = 0–8; jump in suit = 8–11 invitational; cue-bid their suit or jump to game = 11+; 3NT with a stopper = 11–12+ without major length; **4-level cue-bid after a minor preempt = both majors** ([3♣]–X–pass–4♣); **after a major preempt = both minors** ([2♥]–X–pass–4♥); pass for penalty only per the Rule of Nine.
- Source: Karen Walker, kwbridge advance.htm ("Advancing partner's bid over their preempt").
- Corroboration: Pavlicek's stated defaults agree doubles of preempts are takeout through 4♦.

**E66 · direct seat over their weak two: double, 2NT overcall, jump overcall forces game** — (class)
- Context: RHO opens a weak two or three-bid.
- Expected calls (Karen Walker preempts.htm): double = 12+ (14+ over a 3-bid) with shortness and 3–4+ cards in the unbid suits, or 18+ with a long suit; double-then-bid-suit = 17+ strong 5+ suit; 2NT overcall = 14–18 balanced with stopper(s); jump overcall (2♥–3♠) = 16+ very strong 6+ suit, forces game and asks for a cue-bid.
- Source: kwbridge preempts.htm (Leaping Michaels rows in the same table are beyond SAYC — excluded).
- Corroboration: Pavlicek poll 7w16 Problem 3 — opener's double of the cue-raise of an overcall is takeout "even though there is only one unbid suit" (46% consensus).

**E67 · their 6♠ push over partner's jump: pass is not forcing; double** — (exact hand)
- Context: N-S vul, IMPs; West 2♠ (weak) – North 4♦ – East 6♠ – South holds ♠K3 ♥A104 ♦10653 ♣QJ82 (~9 HCP, defensive values).
- Expected call: X — 93 (46%); 6NT 29%.
- Source: Richard Pavlicek, Bidding Poll "Start Spreadin' the News" (Nov 2000) Problem 4, rpbridge.net/7w16.htm — with the SAYC-consistent rule quoted: "it is almost universally accepted that if one side makes a weak bid, a jump bid by the other side is not weak" (partner's 4♦ = good hand).
- Notes: includes Pavlicek's forcing-pass rule ("The bidding must suggest that our side holds at least 23 HCP" for a pass to be forcing) — useful fallback-bidder calibration.

**E68 · advance-of-double sequence over a weak two, no Lebensohl: 3NT on values** — (exact hand)
- Context: N-S vul, IMPs; East 2♦ (weak) – South X – West pass – North 3♣ (natural, 0–9) – East pass – South holds ♠AQ97 ♥AK73 ♦A108 ♣93 (18 HCP, 4–4 majors).
- Expected call: 3NT — 291 (25%) among valid votes ("None" cop-out option took 37%); Pavlicek: "Many players use Lebensohl in this situation … All well and good, but not in this poll. No shortcuts!"
- Source: Richard Pavlicek, Bidding Poll "Turin Polls Raise Cain" (Jul 2004) Problem 6, rpbridge.net/7y96.htm.
- Notes: doubles SAYC's no-Lebensohl structure; the partner's 3♣ is natural 0–9 by the stated footnote.

## G. Opener over natural 2NT, jump shifts, and the 2/1 structure (9 entries)

**E69 · 1♣/1♦ – 2NT = 13–15 game-forcing (3NT = 16–18)** — (class)
- Context: partner opens 1♣ or 1♦; you are balanced with no 4-card major.
- Expected calls: 2NT = 13–15, game-forcing; 3NT = 16–18. ("There is no forcing minor-suit raise.")
- Sources: booklet p. 5 — "Responses of 2NT and 3NT are standard: 1♣ — 2NT = 13–15, game forcing — 3NT = 16–18" (cdn.acbl.org/documentLibrary/play/sayc_book.pdf); quoted verbatim on BBO forums (pilowsky, thread 86601; smerriman: "1m - 2N is game forcing in SAYC").
- Variant (flag, do NOT test as SAYC): "Most play that 1m-2NT shows 11-12" (neilkaz, thread 57067); bridgebum sayc_1d.php labels the 10–12 usage a non-SAYC variant explicitly.

**E70 · opener's third bid after partner's invitational 2NT: what is forcing** — (exact hand)
- Context: none vul, total points; South 1♦ – West pass – North 1♥ – East pass – South 2♣ – West pass – North 2NT (natural invitational, spade stopper) – East pass – South holds ♠T ♥A7 ♦AK932 ♣KJ974 (~17 HCP, 5–5 minors).
- Expected call: 3NT — 451 (42%); 3♣ 34%; Pavlicek agrees.
- Source: Richard Pavlicek, Bidding Poll "This Land Is Your Land" (Jul 2003) Problem 4, rpbridge.net/7y48.htm — "Most standard textbooks are silent on this issue, but the accepted philosophy is that opener's third bid after an invitational 2 NT is nonforcing (1) if rebidding a lower-ranked second suit or (2) if bidding the same suit three times. Note that 3 D, 3 H or 3 S would be forcing."
- Notes: the cleanest statement found anywhere of the opener-over-natural-2NT forcing structure — v1's gap shape.

**E71 · opener's natural 2NT rebid after a one-level response = 18/19–20** — (exact hands)
- Context: you opened 1-of-a-suit, partner responded 1-level, you are balanced without support.
- Hands and expected calls: (a) ♠AQ ♥Q62 ♦KQ7 ♣KQJ94 over 1♣–1♥ → **2NT** (18–19); (b) Pavlicek's poll hand ♠KQ4 ♥K5 ♦A3 ♣AQJ853 (21 HCP, 6 clubs) after 1♣–1♠ → **2NT** (natural 19–20) — 407 (39%); (c) full auction (bridgebum sayc_1c.php): Opener ♠AJ2 ♥AT3 ♦AK5 ♣K743, Responder ♠KT853 ♥KQ94 ♦T2 ♣92 → 1♣ – 1♠ – **2NT** (18–19) – 3♥ (3-card support) – 3♠ – 4♠ – all pass.
- Sources: Karen Walker rebids.htm ("A balanced hand of 18-19 points … If you don't have 4 cards in his major, jump to 2NT"); Richard Pavlicek poll "Starry, Starry Night" (Jan 2003) Problem 1, rpbridge.net/7y24.htm; bridgebum sayc_1c.php.
- Notes: Karen gives 18–19, Pavlicek's voters 19–20, booklet's medium band 16–18 with a separate 2NT jump — flag the ±1 range spread in triage; all three sources agree 2NT-here-is-natural-and-not-the-1NT-range.

**E72 · 2/1 promises a rebid; opener's 2NT rebid is forcing; 18–19 via 2NT–then–natural 4NT** — (class)
- Context: 1♠ – 2♦ (or 2♣) – 2NT; and showing 18–19 after a 2/1.
- Hand / class: opener 18–19 balanced over a 2/1; responder with a minimum 2/1 (e.g. ♠xx ♥AJx ♦QT9xx ♣Kxx).
- Expected calls: opener's 2NT = forcing, responder can not pass; responder limits with 2♠/2NT/3♣/3♦ (2NT passable only at absolute minimum); to show 18–19 later, bid 4NT natural over partner's 3NT ("In SAYC, in theory you should be able to bid 2nt, forcing (2/1 promises rebid). Over partner's expected rebid you can then bid 4nt (natural, not blkwood)").
- Sources: booklet p. 4 — "NOTE: Responder promises to bid again if he responded with a new suit at the two level unless opener's rebid is at the game level"; mycroft quoting the booklet verbatim in BBO forums thread 84335 (2020); Stephen Tu in thread 58298 (2013) (bridgebase.com/forums/topic/84335-sayc-21-response-and-openers-rebid, topic/58298-showing-18-or-19-points-in-sayc).
- Corroboration: bridgedom.com — "in SAYC, two-over-one is not forcing to game. It promises 10+ points and another bid."

**E73 · responder's second-round ladder after opener's suit rebid** — (class)
- Context: 1♠ – 2♣ – 2♥ – ? and 1♠ – 2♣ – 2♦ – ?.
- Expected calls: over 2♥ — 2NT/3♣/3♥ = invitation to game (10–11); 2♠ = preference, not forcing (11–12, doubleton); 3♦ = game force, could be conventional; 3♠ = game force. Over 2♦ — forcing one round; responder limits with 2♠, 2NT, 3♣, or 3♦; "He should not pass, since opener could have 18 points."
- Source: booklet p. 4 (both ladders printed).
- Corroboration: mycroft's verbatim booklet quotes in thread 84335; withbill reproduction.

**E74 · after a 1NT rebid by opener, new suits are non-forcing; to force, reverse or jump shift** — (class)
- Context: 1♥ – 1♠ – 1NT – ?; 1♣ – 1♥ – 1NT – ?
- Expected calls: 2♣/2♦ = non-forcing; a reverse (1♣–1♥–1NT–2♠) or jump shift (…3♦) = game force.
- Source: booklet p. 4 — "However, after a 1NT rebid by opener, bids of a new suit at the next higher level are non-forcing. … Second-round forcing bids following a 1NT rebid by opener: a reverse or jump shift into a new suit is a game force."
- Corroboration: withbill reproduction; bridgedom.com forcing-list ("A new suit by responder (unless opener has just rebid 1NT)").

**E75 · strong jump shift by opener: big hand, slam-inviting** — (exact hands)
- Context: you opened 1M, partner responded 1NT/1-level; you hold 18+ with a second suit (or a huge one-suiter).
- Hands and expected calls: (a) Pavlicek's poll hand ♠— ♥AKQJT954 ♦K ♣K65 (9 hearts, 16 HCP) after 1♥–1♠ → **3♣** jump shift — 622 (44%), Pavlicek agrees; (b) Karen Walker rebids.htm: ♠KQJ73 ♥5 ♦AK ♣AQ1075 (18+) after 1♠–1NT → **3♣** ("This is called a jump shift, and it forces partner to game level"); ♠A ♥AJ1043 ♦KQJT ♣A65 (18–19+) after 1♥–1♠ → **3♦**.
- Sources: Richard Pavlicek poll "The Legend of King Arthur" (Sep 2005) Problem 1, rpbridge.net/8w56.htm; Karen Walker rebids.htm; booklet — responder's strong jump shifts "Invites a slam" (cross-quoted on BBO forums thread 28149: "Both system play SJS" — P_Marlowe).
- Notes: 3 independent sources; the booklet's slow-arrival-averse structure matches all three (v1's brain must NOT treat these as weak).

**E76 · responder's rebid after opener's natural 2NT over a 2/1: repeating the suit is NONforcing** — (exact hand)
- Context: none vul, IMPs; West pass – North 1♥ – East pass – South 2♦ (2/1) – West pass – North 2NT – East pass – South holds ♠QT52 ♥— ♦AQJT732 ♣K10 (~13 HCP, 7 diamonds).
- Expected call: 3♠ (non-forcing attempt to reach 3NT) — 514 (41%); Pavlicek prefers 3NT ("Three diamonds would be the perfect call if it were forcing, but of course it's not.").
- Source: Richard Pavlicek, Bidding Poll "On Top of the World" (May 2004) Problem 5, rpbridge.net/7y88.htm.
- Notes: pins the "2/1 not game-forcing, natural continuations" structure — a v1 gap shape.

**E77 · fourth-suit artificial, forcing one round** — (class)
- Context: 1♥ – 1♠ – 2♣ – 2♦ (the fourth suit).
- Hand / class: responder with no better bid.
- Expected call: 2♦ = one-round force, may be artificial/conventional.
- Sources: booklet p. 4 — "After opener rebids in a suit, a new suit by responder is forcing. If the new suit is the fourth suit, the bid may be artificial/conventional. 1♥ — 1♠ / 2♣ — 2♦ = one-round force, could be conventional"; awm (BBO forums 89717) — "4th suit is artificial and forcing one round in SAYC, but not necessarily to game."
- Variant (flag): helene_t (same thread): "I think forcing to game, there is no explicit exception for this." Pavlicek poll 7w08 Problem 5 (61% chose natural 2NT over 2♦ fourth-suit at matchpoints, both vul — a different shape, listed as context).
- Notes: conflict #4; booklet-primary.

## H. 1NT/2NT openings: conventions and interference (10 entries)

**E78 · Jacoby transfers: acceptance and super-acceptance** — (exact hands ×2, full auctions)
- Context: you open 1NT; responder bids 2♦ (transfer to hearts).
- Hands and full auctions: (a) Opener ♠AJT ♥K76 ♦QT74 ♣AK3, Responder ♠972 ♥QJ932 ♦K5 ♣654 → 1NT – 2♦ – **2♥** (normal acceptance) – pass; (b) Opener ♠AJT5 ♥K432 ♦A9 ♣AJ7, Responder ♠KQ832 ♥Q8 ♦T875 ♣92 → 1NT – 2♥ – **3♠** (super-acceptance, 4-card support + maximum) – 4♠.
- Sources: booklet p. 1 — "1NT — 2♦ / 2♥ = normal acceptance of the transfer. / 3♥ = 17 points and four-card heart support"; bridgebum jacoby_transfers.php (two full annotated deals).
- Corroboration: Karen Walker trans.htm — "2D = Transfer to 2H, showing 5+ hearts and any strength. The 1NT opener must bid 2H."

**E79 · after the accepted transfer: invitational, forcing, choice, placing** — (class + exact hands)
- Context: 1NT – 2♦ – 2♥ – ? (hearts transferred and accepted; the 2♥-transfer ladder is symmetric).
- Expected calls: pass (partscore); 2NT = invitational with exactly five; 3♥ = invitational with 6+; new suit = natural, game-forcing, shows unbalanced; 3NT = choice between 3NT and 4M; 4M = placing with 6+.
- Sources: booklet p. 1 (ladder as printed for the 2♥ transfer); ACBL "Jacoby Transfers" (toolkit) — "bid 2NT after partner accepts. This tells partner you have exactly five hearts, a balanced hand and invitational values"; bridgebum jacoby_transfers.php full deals, e.g. Responder ♠AJT52 ♥QT954 ♦9 ♣76 → 1NT – 2♦ – 2♥ – **2♠** (invitational, 5 hearts + 5 spades) – 3♥ (opener accepts with 3-card support).
- Notes: 2 independent sources agree on every rung.

**E80 · the 2♠ relay: minor-suit busts** — (class)
- Context: 1NT – 2♠; opener must bid 3♣.
- Expected calls: 1NT – 2♠ – 3♣ – pass (club bust) or 3♦ (diamond bust; opener passes).
- Sources: booklet p. 1 — "1NT — 2♠ / 3♣ — Pass = club bust — 3♦ = diamond bust (notrump opener passes)."
- Corroboration: bridgebum 1nt_15_17.php response table — "2S | Artificial, showing a weak 6+ card minor suit. Opener is required to bid 3C."

**E81 · Stayman: hands, rebids, and follow-ups** — (exact hands + class)
- Context: partner opens 1NT; you hold a 4-card major with at least game-invitational values (examples: ♠AT98 ♥KJT9 ♦532 ♣64; ♠KQJ52 ♥Q432 ♦T97 ♣J; ♠QJ32 ♥AQ987 ♦5 ♣T32).
- Expected calls: 2♣ (Stayman); opener: 2♦ denies a 4-card major, 2♥ = 4 hearts (may have 4 spades), 2♠ = 4 spades denies 4 hearts; responder's follow-ups per the bridgebum table (e.g. over 2♦: 2♥ = 4♠+5♥ invitational; 3♥ = 4♠+5♥ game-forcing; 3NT = signoff); over 2♥ with invitational values and four spades → 2NT, "I held four cards in the other major, and I have invitational strength" (opener passes minimum / bids 3NT maximum); after 2♥ with game values and four spades → 3NT (opener corrects to 4♠ with four).
- Sources: bridgebum stayman.php (4 example hands + full rebid tables, "consistent with the SAYC bidding system"); ACBL "Stayman" (toolkit) — the 2NT-invitational and 3NT-promises-4♠ lines with exact hands (acbl.org/stayman-2/).
- Corroboration: booklet p. 1 Stayman ladder; card.

**E82 · their double of your 1NT: all conventional responses stay ON** — (class)
- Context: 1NT – (X) – ?
- Expected calls: 2♣ = Stayman; 2♦ = transfer to hearts (conventional responses "on").
- Source: booklet p. 2 — "If an opponent doubles, all conventional responses are 'on.' For example: 1NT — (Double) — 2♣ = Stayman / 1NT — (Double) — 2♦ = transfer to hearts."
- Corroboration: bridgebum 1nt_15_17.php "In Competition" — "If the opponents double 1NT, then Stayman and Jacoby Transfers are still 'on'."

**E83 · their overcall of your 1NT: conventions OFF; cue-bid = game-forcing Stayman substitute** — (class)
- Context: 1NT – (2♥ overcall) – ?
- Expected calls: bids natural (transfers/Stayman off); cue-bid of their suit (2NT is the natural exception level) with game-forcing strength = Stayman substitute.
- Sources: booklet p. 2 — "If an opponent bids over your 1NT opener, conventional responses like Stayman and transfers are 'off.' Bids are natural except for a cuebid, which may be used with game forcing strength as a substitute for Stayman"; Stephen Tu, BBO forums thread 77116 — "but not part of official sayc, which specifies stayman only" (bridgebase.com/forums/topic/77116-when-do-stayman-jacoby-transfer-apply).
- Corroboration: bridgebum "In Competition" (overcall → transfers off).

**E84 · their double of your transfer: bid the suit only with a real fit** — (class)
- Context: 1NT – pass – 2♦ – (X) – ?
- Expected calls: 2♥ = real fit for hearts ("I'm bidding voluntarily, so I have a real fit with you"); pass with only two hearts.
- Source: booklet p. 2, quoted via withbill reproduction and BBO forums.
- Corroboration: bridgebum 1nt_15_17.php — "if a transfer bid is doubled, opener may pass with only 2-card support."

**E85 · Gerber over notrump; and 1NT–4NT is natural** — (class)
- Context: 1NT – 4♣; and 1NT – 4NT direct.
- Expected calls: 4♦ = 0/4 aces, 4♥ = 1, 4♠ = 2, 4NT = 3; then 5♣ asks kings (5♦ = 0/4 …). "4♣ IS GERBER OVER ANY 1NT OR 2NT BY PARTNER, INCLUDING A REBID OF 1NT OR 2NT." A direct 4NT over 1NT is natural and invites 6NT ("slam invitational only because 4♣ is available as Gerber").
- Source: booklet p. 1.
- Corroboration: card slam-conventions block; bridgebum 1nt_15_17.php (4C = Gerber; 4NT quantitative).

**E86 · Jacoby 2NT and opener's rebids** — (class + exact hands)
- Context: partner opens 1♥/1♠; you hold 4+ trumps and 13+ dummy points.
- Expected calls: 2NT = game-forcing raise; opener: 3-of-a-side-suit = singleton/void there ("Other bids deny a short suit"); 4-of-a-side-suit = good 5-card second suit; 4M = minimum; 3NT = medium (15–17); 3M = maximum (18+).
- Sources: booklet p. 3 (cdn.acbl.org/documentLibrary/play/sayc_book.pdf); BBO forums thread 51118 quoting the "SAYC Booklet" method; Karen Walker jac2nt.htm ("3C, 3D or 3H = Singleton or void in that suit … 3NT = 15-18 pts., balanced … 4S = Minimum hand (12-14 pts.), no singleton").
- Variant (flag, not answers): ACBL "Jacoby 2NT" toolkit article's rebid ranges (3NT = 14–15 / 3M = 16+) deviate from the booklet's 15–17 / 18+; bridgebum full deals (e.g. Opener ♠Q52 ♥AKT93 ♦AT87 ♣5, Responder ♠AJ9863 ♥62 ♦53 ♣Q62 → 1♥ – **2NT** – 4♥ minimum signoff) match the booklet.
- Corroboration: C-3/awm — "SAYC has 1M-2NT as a game-forcing raise"; bridgetricks SAYC guide ("A SAYC auction" example).

**E87 · 2NT (20–21) and 3NT (25–27) openings: Stayman, transfers, Gerber** — (class + exact hand)
- Context: partner opens 2NT or 3NT.
- Expected calls: 2NT – 3♣ = Stayman; 3♦/3♥ = transfers to hearts/spades; 4♣ = Gerber; 4NT = slam invitation in notrump. 3NT – 4♣ = Stayman; 4♦/4♥ = transfers.
- Sources: booklet p. 7; Pavlicek poll "Deutschland's Vienna Coup" Problem 5 — over North's 2NT (footnote 20–21) with ♠1087653 ♥532 ♦Q76 ♣Q4 the consensus (51%) is **3♥ (transfer) then 3NT** over the 3♠ completion (rpbridge.net/8w96.htm; "1. Jacoby transfer." — transfers are part of SAYC over 2NT).
- Notes: Pavlicek's own methods say 20–22; the booklet and bridgebum say 20–21 (Karen Walker's 20–22 is the same flagged deviation).

## I. The strong 2♣ opening (3 entries)

**E88 · responses to 2♣: waiting 2♦, natural positives, 2NT balanced** — (class)
- Context: partner opens 2♣ (strong, artificial).
- Expected calls: 2♦ = conventional/waiting (could be a good hand unsuited to a positive); 2♥/2♠/3♣/3♦ = natural, game-forcing, at least a five-card suit and 8 points; 2NT = balanced 8 HCP.
- Sources: booklet p. 5; BBO forums thread "Bidding after strong 2C opening" — epeeist paraphrasing the booklet (April 2003 rev.) and EricK: "In SAYC 2♣ is GF except on balanced hands when it only forcing to 2NT … You are GF except in the single sequence 2♣–2♦–2NT" (bridgebase.com/forums/topic/4545-bidding-after-strong-2c-opening).
- Corroboration: card; bridgebum sayc_1c.php opening examples (♠AKQJ72 ♥AK ♦A9 ♣K83 → 2♣: "Playing SAYC, open the bidding with 2C, which is strong and artificial").

**E89 · 2♣ – 2♦ – 2NT (22–24): 2NT-opening responses apply** — (class)
- Context: opener rebids 2NT over the waiting response.
- Expected calls: 3♣ = Stayman; 3♦/3♥ = Jacoby transfers; 4♣ = Gerber; 4NT = slam invitation in notrump.
- Source: booklet p. 5 — "If opener rebids 2NT after a 2♦ response (showing 22–24 points), the same responses are used as over a 2NT opening."
- Notes: a direct v1-gap-shape (opener over 2NT rebid); booklet-internal, corroborated by the engine test file's §5.6 pattern.

**E90 · 2♣ – 2♦ – 2♥ – 2♠ – ? : 3♥ is NOT forcing** — (class)
- Context: opener rebid a suit over the waiting response; responder answered 2♠ naturally.
- Expected call: opener's 3♥ = not forcing ("the bidding is forcing to 3 of opener's major or 4 of opener's minor").
- Source: booklet p. 5.
- Corroboration: epeeist/EricK thread quotes (E88) — the forcing bound applies in all 2♣–2♦ continuations.

## J. Core openings, responses, and rebids (9 entries)

**E91 · SAYC 1♥ opening decisions** — (exact hands)
- Context: opening decision, first seat.
- Hands and expected calls (bridgebum sayc_1h.php): ♠2 ♥KJ963 ♦AJ52 ♣A54 → **1♥**; ♠KJ83 ♥AK652 ♦Q72 ♣6 (4–5 majors) → **1♥** ("unless playing the Flannery convention (not a part of SAYC)"); ♠KQ983 ♥AJT864 ♦52 ♣— (6 hearts + 5 spades) → **1♥**, plan to bid spades twice; ♠T ♥AKQT872 ♦A5 ♣Q52 (7 hearts) → **4♥**, not 1♥; ♠KQT ♥AT753 ♦K7 ♣KJ2 (balanced) → **1NT**.
- Source: bridgebum sayc_1h.php — "SAYC is a 5-card major bidding system. A 1H opener shows 13-22 points and 5+ hearts."

**E92 · SAYC minor-opening decisions** — (exact hands)
- Context: opening decision, first seat.
- Hands and expected calls (bridgebum sayc_1d/sayc_1c.php): ♠62 ♥AJ42 ♦AJ52 ♣KT9 → **1♦** ("SAYC does not permit opening 4-card majors"); ♠KQJ ♥A873 ♦T87 ♣KJ5 (3–3 minors) → **1♣**; ♠AK54 ♥T873 ♦T87 ♣AK (4–4 minors) → **1♦** ("SAYC advises 1D with 4-4 minors; opinions vary"); ♠7 ♥AKQ ♦AJ5 ♣AKQ875 → **2♣** ("too strong for 1C … 22+ HCP or a trick short of game"); ♠AT873 ♥A62 ♦AJ876 ♣— (5–5 major+minor) → **1♠**.
- Sources: bridgebum sayc_1d.php, sayc_1c.php (explicitly SAYC).
- Corroboration: booklet — 1♣/1♦ openings; strong artificial 2♣ at 22+.

**E93 · 5–5 in two suits: open the higher** — (class)
- Context: opening decision with 5–5 (or 6–6) in spades and clubs.
- Expected call: 1♠ ("Open the higher of long suits of equal length: 5-5 or 6-6").
- Sources: booklet (opening-bid rules); awm & helene_t, BBO forums thread 89717 — helene_t: "With 5-5 in Spades and Clubs I often open One Club …" — awm/helene_t: "In SAYC you don't do that."
- Notes: an explicitly-settled booklet rule; opening 1♣ with 5♠5♣ is an old-fashioned style, not SAYC.

**E94 · the full 1♥ response ladder (booklet anchor)** — (class)
- Context: partner opens 1♥.
- Expected calls: 1♠ = 4+ spades, 6+ points, tends to deny heart fit; 1NT = 6–9, denies 4 spades or 3 hearts, NOT forcing; 2♣/2♦ = 10+ points, 4+ of the suit; 2♥ = 3+ support, 6–10 dummy; **2NT = Jacoby 2NT, 13+ dummy**; 2♠/3♣/3♦ = strong jump shifts, slam-inviting; **3♥ = limit raise, 10–11 dummy points with three or more hearts**; 3NT = 15–17 HCP balanced with two-card support; 4♥ = usually 5+ hearts, a singleton/void, <10 HCP.
- Source: booklet p. 3 (cdn.acbl.org/documentLibrary/play/sayc_book.pdf).
- Notes: the limit-raise "three or more hearts" is conflict #1 (many books say 4) — awm: "SAYC is that 1M-3M shows 3+ card support … influence from 2/1 GF methods bleeding over" (BBO forums 54436). Booklet-primary.

**E95 · 1♠ – 2♥ promises five; 2♣/2♦ promise four** — (class)
- Context: responding to 1♠ at the two level.
- Expected calls: 2♥ = 10+ points and at least five hearts; 2♣/2♦ = 10+ points, at least four of the suit.
- Sources: mycroft (booklet context) and Stephen Tu, BBO forums thread 84335 — "the 1♠-2♥ auction shows five cards and two of a minor is normally four"; booklet ("2♣, 2♦ = 10 points or more, promises at least four of the suit").
- Corroboration: withbill annotation agrees.

**E96 · up-the-line: over 1♣ with 4♦+4M, respond 1♦** — (class)
- Context: partner opens 1♣; you hold four diamonds and a 4-card major, 6+ points.
- Expected call: 1♦ (booklet's up-the-line; do not skip diamonds to bid the 4-card major).
- Sources: Stephen Tu, BBO forums thread 52538 — "If you are strictly playing 'SAYC' by the book … it specifies 'up-the-line' bidding, so you shouldn't skip diamonds especially 5+ to bid a 4 cd major"; helene_t (89717): "In principle 1♦."
- Variant (flag): awm (89717) prefers the major unless diamonds are much stronger — style, not method. Also Tu (same thread): over 1♦ with a 4-card major and 5–6 clubs and <13, respond the major; with ~13+ GF, bid 2♣ then spades.

**E97 · sign-off vs invite after opener's suit rebid** — (class)
- Context: 1♥ – 1♠ – 2♣ – ? (6–9); 1♥ – 1♠ – 2♦ – ? (10–11).
- Expected calls: over 2♣ — pass/2♥/2♠ = sign-off in partscore (6–9); over 2♦ — 2NT, 3♦, 3♥, 3♠ = inviting game (10–11).
- Source: booklet p. 4 — "Bids available for a sign-off in partscore: Pass, 1NT, 2 of a previously bid suit. … Bids available for inviting game: 2NT, 3 of a previously bid suit."
- Corroboration: Karen Walker rebids.htm teaching quiz covers the same shapes.

**E98 · responder's jump in his own previously-bid suit is invitational, not forcing** — (class)
- Context: 1♣ – 1♥ – 1♠ – ? (opener has rebid spades).
- Hand / class: responder with invitational values and club support.
- Expected call: 3♣ = invitational to game, NOT forcing.
- Source: awm (Adam W. Meyerson), BBO forums thread 89717 post #3 — "Jumps to the three-level in suits that your side has already bid are normally invitational to game (but not forcing). This includes 1♣-1♥-1♠-3♣" (bridgebase.com/forums/topic/89717-questions-about-bidding-system-within-sayc).
- Corroboration: mw64ahw (same thread, post #9): "1♣-1♥-1♠-3♣ would be a limit raise so invitational."

**E99 · reverses by opener are forcing one round, ~18** — (exact hand)
- Context: opener's reverse after a one-level response, e.g. 1♣ – 1♥ – 2♠.
- Hand / class: ~18 points up to a 2♣-opening hand; about an ace less after a two-level response.
- Expected call: the reverse (forcing one round).
- Sources: blackshoe, BBO forums thread 89717 post #13 — "A reverse by opener after a one level response in SA is forcing for one round and should have about 18 points"; awm (same thread): "Reverses are normally played as forcing … and show more than a minimum opening"; Karen Walker rebids.htm — with ♠KJ76 ♥AJ982 ♦105 ♣KJ over 1♥–1NT: **pass**, "Your hand isn't strong enough to make a reverse rebid of 2S."
- Corroboration: booklet's 16–18 "medium" rebid band.

## K. Slam conventions (4 entries)

**E100 · Blackwood: the ace-ask ladder** — (exact hand)
- Context: 1♠ – 3♠ (limit raise) – 4NT – ?; responder holds ♠A976 ♥AT3 ♦94 ♣K863.
- Expected call: 5♥ (two aces: 5♣ = 0/4, 5♦ = 1, 5♥ = 2, 5♠ = 3; 5NT then asks kings, guaranteeing all four aces).
- Sources: booklet p. 7; ACBL "Blackwood" (toolkit) — "If responder held this hand … she would bid 5♥" (acbl.org/blackwood/). Plain Blackwood, not RKC (the toolkit's RKC discussion and all 1430 variants are excluded as non-SAYC).
- Corroboration: card slam block.

**E101 · the Grand Slam Force (5NT)** — (class)
- Context: a jump to 5NT with an agreed suit.
- Expected calls: 6 of the agreed suit = fewer than two of the top three honors; 7 = two of the three (A, K, Q).
- Source: booklet p. 7 — "5NT — 6 of the agreed suit = fewer than two top honors (A, K or Q). — 7 of the agreed suit = two of the three top honors."
- Corroboration: card ("Grand Slam Force" listed); bridgebum sayc.php slam table.

**E102 · interference over your ace-ask: DOPI** — (class + exact context)
- Context: their suit bid intervenes over your 4♣ (Gerber) or 4NT (Blackwood); their suit lower-ranking than yours.
- Expected calls: Double = 0 aces; Pass = 1; next suit = 2; etc.
- Sources: card — "After Interference over 4♣ or 4 NT: Double = 0, Pass = 1, Next Suit = 2, Etc." (cdn.acbl.org/documentLibrary/play/sayc_card.pdf); ACBL "DOPI, ROPI and DEPO" (toolkit) worked example 1♠ – 3♣ – 4NT – (5♣) – ? — double with zero, pass with one, 5♦ shows two (acbl.org/dopi-ropi-and-depo/).
- Notes: ROPI/DEPO/1430 variants excluded as non-SAYC; the SAYC card sanctions only this DOPI-style agreement.

**E103 · Jacoby-2NT slam auctions with cue-bids (full deals)** — (exact hands ×3, full auctions)
- Context: uncontested; opener opens 1M, responder raises 2NT (Jacoby).
- Full auctions: (a) Karen Walker jac2nt.htm: Opener ♠KJ832 ♥A65 ♦T ♣A954, Responder ♠A10764 ♥KQ5 ♦872 ♣K7 → 1♠ – 2NT – **3♦** (singleton) – 4NT – 5♥ (two aces) – 6♠; (b) same page: Opener ♠QJ10543 ♥AKJ ♦32 ♣K9, Responder ♠AK72 ♥105 ♦KQ54 ♣A62 → 1♠ – 2NT – **3♠** (denies singleton, good distributional opener) – 4♣ (cue-bid) – 4♥ (cue-bid) – 6♠; (c) bridgebum jacoby_2nt.php: Opener ♠AK843 ♥A932 ♦J ♣T98, Responder ♠QJ52 ♥KQ ♦A862 ♣Q53 → 1♠ – 2NT – 3♦ (singleton) – 4♦ – 4♥ – **4♠** ("A willingness to stop in game, implying concern about the club suit").
- Sources: Karen Walker, kwbridge jac2nt.htm (kwbridge.com/jac2nt.htm); bridgebum jacoby_2nt.php — full annotated auctions.
- Notes: tests Jacoby-2NT rebids + cue-bid discipline + Blackwood in one sequence; both sources match the booklet's Jacoby-2NT structure (E86).

---

# Part (c): Coverage, curation rules, and how to extend

## 1. Coverage scorecard

| Section | Area | Entries | Exact-hand blocks | Map/priority relevance |
|---|---|---|---|---|
| A | Takeout double & advances | E01–E15 (15) | 10 | v2 new coverage (competitive doubles) |
| B | Negative doubles | E16–E27 (12) | 6 | v2 new coverage |
| C | Penalty doubles, redoubles, 4NT-takeout | E28–E38 (11) | 5 | v2 new coverage (AI doubles) |
| D | Overcalls, overcall raises, cue-bids, balancing | E39–E51 (13) | 10 | v2 new coverage (competitive auctions) |
| E | Michaels, Unusual 2NT, conventions-cancelled | E52–E57 (6) | 3 | v2 new coverage |
| F | Weak twos & preempt competition | E58–E68 (11) | 8 | **v1 known gap** (responses to weak twos) |
| G | Opener over natural 2NT / jump shifts / 2-1 structure | E69–E77 (9) | 5 | **v1 known gap** |
| H | 1NT/2NT conventions & interference | E78–E87 (10) | 4 | core + competitive-1NT |
| I | Strong 2♣ | E88–E90 (3) | 0 | core |
| J | Core openings/responses/rebids | E91–E99 (9) | 3 | core filler |
| K | Slam conventions (incl. DOPI) | E100–E103 (4) | 3 | core + interference |
| | **Total** | **103** | **61 blocks / ~115 hands** | |

Triage-ready extras baked into the entries: 8 documented conflict areas with booklet-primary answers and named variants (Part a §5, E17, E27, E45, E69, E77, E94, …); a booklet-internal contradiction on jump responses to a takeout double (E04/E07); 6 poll entries with sub-50% consensus (E15, E27, E35, E36, E62, E76) that are natural "known-limitation" triage candidates.

## 2. Curation rules used (what was excluded and why)

- **Never catalogued as expected answers:** 2/1 game-force treatments (incl. Pavlicek's "Popular Conventions" layer and kwbridge 2over1.htm), Precision, Acol, Bridge Bulletin Standard, "BBO Basic" (slow arrival), Lebensohl (explicitly off in E68's poll), Drury, inverted minors, splinters, mixed raises, fit-showing jumps, support doubles (E45 note), responsive doubles, negative free bids, New Minor Forcing, Roman Key Card / 1430, Puppet Stayman, Smolen, Texas transfers, Cappelletti/DONT, Ogust, maximal/DSI doubles, Leaping Michaels, "Weak can be strong" part-1's 5–10 range, bridgebum's takeout treatment of a double of their 1NT overcall, and every flagged toolkit/teacher deviation listed in Part a §3.
- **The ACBL booklet is normative** where sources disagree; variants are recorded, never tested as the expected call without a flag.
- **Only sequences actually read on fetched pages are catalogued.** No entry was reconstructed from memory, search snippets, or another writer's description; unfetchable material is in the dead-end list instead.
- **Edition discipline:** all booklet quotes are the Jan 2006 edition; the 2003 edition was used only to disambiguate transcriptions and to document range changes (Part a §3).

## 3. How the corpus maps onto the replay harness

- **Exact-hand entries** replay directly: the hand is already in the engine's compact notation (♠♥♦♣, T = 10 — matches `packages/engine/src/test-hands.ts`); the auction context gives seats and (where the source provides it) vulnerability; the expected call is the sourced one. Full-auction entries (E14, E24, E71c, E78, E103) give every call in order, so they double as multi-step replay cases with both hands.
- **(class) entries are rules, not deals.** For replay, a harness must instantiate a hand within the class (and mark it generated), or assert at the rule level (the brain's chosen call must fall in the class's legal call set). The class definitions are quoted from the source, so either use is source-grounded.
- **Consensus-strength metadata** (vote percentages in the Pavlicek entries) is included so the harness can weigh differences: a miss on a 64%-consensus entry (E37) is a likelier bug; a miss on a 25% entry (E15's poll, E62) is a likelier known-limitation.
- **The 2006-edition pins** (opening/rebid ranges in Part a §3) should be loaded as the reference card when judging calls, since several entries cite ranges the 2003 edition printed differently.

## 4. Where to extend without new research (supply exceeds curation)

- **Pavlicek's poll archive** (rpbridge.net/rpbc.htm → analyses pages 7w08…8w96): 36 polls × 6 problems = 216 exact-hand problems with vulnerability, scoring, and vote tallies; ~45 were SAYC-consistent and harvested here (the rest test non-basic conventions or his own system — read the per-problem footnotes). The richest veins for the v2 competitive areas.
- **Karen Walker's AT THE TABLE quizzes** (kwbridge comp.htm, bal1.htm, rebids.htm, weak2.htm): ~30 more exact-hand quiz answers beyond those catalogued, incl. a penalty-double context table (penaltydbl.htm) and a cue-bid meanings PDF (cuebids.pdf).
- **bridgebum's four SAYC opening pages** (sayc_1h/1s/1d/1c.php): each holds 4–6 full-deal annotated auctions; ~15 were catalogued, roughly as many more remain (incl. the "In Competition" blocks for 1♦/1♣).
- **BBO News quizzes** (Lidor's takeout/negative-double series, 10 answers each): hands are graphics, so hand details must be taken from the answer text — the catalogued ones are the ones whose hands the answers describe fully.
- **ACBL Bidding Toolkit** (acbl.org/category/bidding-toolkit/): more exact-hand articles on Stayman/transfers/Jacoby 2NT/weak twos/Michaels than catalogued; check each against the booklet before use (deviations listed in Part a §3).
- The ACBL booklet and card themselves remain the normative anchor for any additional class-level rule the harness needs (full text at the two acbl.org URLs in Part a §1).




