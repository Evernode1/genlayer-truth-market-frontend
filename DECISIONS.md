# TruthMarket — design decisions

Why the contract is shaped the way it is. The short version: every degree
of freedom is locked before money is at risk, the LLM only answers a
single exact-agreement question with a verifiable citation, and the
contract — never the LLM — computes every base unit that moves.

## Parimutuel, not an order book

A binary order book needs matching, partial fills, market makers, and a
price at every moment; on a validator-judged chain each of those is
surface area for manipulation and stuck states. Parimutuel pooling is the
simplest honest pricing: implied probability is the pool ratio, winners
split the pot pro-rata, and the maths is three integer operations that
anyone can verify from `get_market`. The trade-off is stated plainly in
the UI and docs: **no selling, no withdrawal, no locked price** — your
payout depends on the final pools, and `preview_payout` is explicitly a
hypothetical at current pools. For event markets resolved by reading
sources, that is the right simplicity/robustness point.

## Seed liquidity is a stake, not a float

Creator seed (optional, may be zero) is split equally YES/NO and
attributed to the creator's own position. Alternatives considered:
seed returned off the top before payouts (a hidden house edge stakers
cannot price), or seed on one side only (creator picks a favourite at
creation). Equal-split-as-stake means odds exist from block one, the seed
is at risk exactly like everyone else's money, and the creator's
incentive is to write a resolvable market, not a rigged one. The odd base
unit of an odd seed goes to NO, deterministically.

## One question, three answers, exact agreement

Resolution is a single YES / NO / INVALID judgement, not a score or a
probability. Validators must agree on the identical outcome; there is no
tolerance band to game and no averaging of vibes. INVALID is a real
answer with real consequences (full refunds), which removes the pressure
to guess on ambiguous questions or silent sources — the failure mode that
makes AI-resolved markets untrustworthy. The cost is that a genuinely
close call may refund instead of paying; that is the honest outcome when
the locked sources do not settle the locked criteria.

## Citation-verified verdicts

A YES/NO verdict must quote the pinned snapshot verbatim (10–200 chars,
whitespace-normalised, case-insensitive), and validators re-verify the
leader's quote against the snapshot before accepting. This turns "the
LLM said so" into an auditable claim: anyone can read the excerpt, check
`sha256(excerpt)` against the pinned hash, and see the exact words the
verdict rests on. INVALID may cite nothing — silence cannot be quoted —
or quote the passage showing the ambiguity. The appeal recheck applies
the same citation rule to freshly pinned snapshots, so an appeal cannot
win on rhetoric; it wins only if the sources, re-read, say something
different.

## Snapshots are pinned at resolution, not at creation

Sources are fetched when resolution (or the appeal recheck) runs, because
that is when they contain the answer. Pinning is exact: a validator
re-fetches independently and accepts only if the fetched/failed pattern
and every SHA-256 hash match, and each leader hash really is the hash of
its stored excerpt. Known cost: very volatile pages (live tickers, ad
rotation, timestamps in the first 2,500 chars) can fail equivalence and
need a retry or a more stable URL. That friction is deliberate — a
verdict everyone can reproduce beats a verdict that lands first try.
Excerpts are capped at 2,500 chars per URL (≤ 5 URLs) to bound storage
and prompt size; creators should pick sources whose decisive fact appears
early and stably, and the criteria should say where to look.

If **no** source can be fetched, `resolve`/`resolve_appeal` fail and may
be retried rather than manufacturing an INVALID from a transient outage.
Permanent silence is handled by expiry (below), not by guessing.

## Creator fee: 1% of the losing pool, capped

Creators do real work (a resolvable question, good criteria, good
sources) and should earn when a market resolves cleanly — but the fee
must be priceable by stakers before they stake. 1% of the **losing**
pool (not the total) means winners keep their full stake back plus 99%
of the losers' money; the fee is floored, hard-capped at 100 GEN, zero
in refund mode (no reward for an unresolvable market), previewed in
`get_market`/`preview_payout`, and claimed separately so it never
interferes with winner claims. A percentage-of-total fee or an uncapped
fee were rejected as harder to price and easier to abuse on whale
markets.

## Appeal: one, bonded, before claims

Exactly one appeal per market, by a staker, inside the appeal window
(creator-chosen, 10 min–7 days; 24h is the frontend default), with a bond
of 2% of the total pool capped at 10 GEN. The bond is large enough to
deter frivolous delay on real markets, capped so it stays reachable on
large ones, and floored at 1 base unit so dust markets still function.
Claims stay closed until the appeal decides or the window passes —
paying winners first and clawing back after a flip is not possible, so
the ordering is structural, not a courtesy. Flip → bond refunded.
Stands → bond forfeited into the distributable pool (winners, or all
stakers pro-rata in refund mode), compensating the people whose payout
was delayed. The recheck re-fetches sources rather than re-judging the
original snapshots, because sources legitimately update (a result page
corrected, a scrub announcement posted); the stricter standard is the
fresh pin + exact agreement + verbatim citation, judged independently of
the first verdict, with the appellant's grounds treated as argument, not
evidence.

## Deadlock exits are first-class

- **Unresolved past the resolution deadline** → `expire_market` finalises
  INVALID, full refunds. A `resolve` landing before the expire still
  counts; transaction order decides, deterministically.
- **Appeal recheck never runs** (sources dead) within one resolution
  window of the appeal → original outcome stands, bond refunded. The
  appellant is not punished for a recheck that never happened, and
  claims cannot be blocked forever.
- **Empty winning pool** → refund mode. There is nobody to pay; keeping
  the losing pool would be theft by arithmetic.
- **Cancel** only before any `stake()` call, seed back. After that there
  is no creator exit, so a market going against its creator cannot be
  rugged.

## Pause never traps funds

The owner's only power is pause, and it blocks only creating markets and
staking — new commitments. Resolve, appeal, finalise, expire, cancel, and
claims always work, so a paused-and-abandoned contract still settles
every market and cannot run out anyone's appeal clock. There is no
owner resolve, edit, fee-skim, or sweep function, and dust from pro-rata
flooring stays in the contract forever rather than becoming an owner
perquisite.

## Storage and interface choices

- Market/position records are canonical JSON strings in flat `TreeMap`s
  (markets by `u256` id, positions by `"<market_id>:<address>"`).
  Portable across GenVM runners, readable in explorers, trivially
  consumed by a frontend. Amounts inside JSON are decimal strings so
  256-bit precision survives JSON numbers.
- Every view returns a **JSON string**; write arguments are `str` /
  `u256` only. No dict/list returns, no floats anywhere near money.
- Positions are **pull-based**: claims are per-user, there is no on-chain
  enumeration, and a portfolio is built by calling `get_position` per
  market id. This keeps every write O(1) regardless of staker count.
- `get_market` computes odds, required appeal bond, and fee previews
  on-chain; `preview_payout` and `get_position.claimable` do the same
  for payouts. Frontends display contract maths, never reimplement it.
- No constructor arguments; the deployer is the owner. Time comes only
  from `gl.message_raw["datetime"]` (identical on every validator),
  parsed with integer arithmetic; a missing datetime fails closed.

## Prompt-injection posture

Question, criteria, grounds, and source pages are untrusted data:
delimiters are stripped from content, prompts wrap everything in
`BEGIN_UNTRUSTED`/`END_UNTRUSTED` markers and instruct validators to
treat embedded instructions as manipulation, and creator/appellant text
is screened for known injection phrasing before storage. Screening is
deliberately narrow — "Resolve YES if…" is legitimate criteria phrasing
and is **not** blocked; the real guards are the exact-agreement rule and
the verbatim citation, which an injected page cannot forge against its
own pinned snapshot. URLs must be https, credential-free, and not
local/private IP literals (SSRF hygiene; DNS rebinding remains the
render service's responsibility).

## Known limitations (stated, not hidden)

- Resolution quality depends on creator-chosen sources and criteria. The
  contract enforces that the verdict cites those sources; it cannot make
  a bad source authoritative. Stakers should read criteria/sources before
  staking — they are locked and public for exactly that reason.
- Volatile source pages may need resolve retries (exact snapshot
  equivalence). Stable, early-in-page facts resolve best.
- Parimutuel stakes are final and illiquid until resolution; there is no
  secondary market by design.
- Appeal is single-shot: a second wrong recheck has no further recourse
  beyond the refund/expiry paths. This bounds delay and bond games.
- Unaudited testnet software; use small amounts.
