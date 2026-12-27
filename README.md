# TruthMarket — AI-resolved parimutuel prediction markets on GenLayer

A prediction market is only as good as its resolver. A centralised resolver
can be bribed, censored, or simply wrong with no recourse; a plain smart
contract cannot read the news, a price page, or an official result at all;
and an unstructured "ask an LLM who won" contract is neither auditable nor
reproducible — the question, the sources, and the mapping from verdict to
payout are all mushy, so nobody can price the risk of staking.

**TruthMarket** locks every degree of freedom before money is at risk. The
creator locks a yes/no question, written resolution criteria, 1–5
authoritative source URLs, and betting/resolution/appeal windows — none of
it can ever be edited. Staking is **parimutuel**: implied probability is
the pool ratio, winners split the whole pot pro-rata (minus a 1% creator
fee on the losing pool), and there is no order book and no selling. After
the close, anyone triggers resolution: GenLayer validators fetch the
locked sources live, **pin hash-checked snapshots** on-chain, and must
agree **exactly** on `YES` / `NO` / `INVALID`, with a verbatim citation
quote verified against the pinned snapshot. `INVALID` refunds everyone.
One staker may appeal with a bond for a **stricter citation-verified
recheck** before claims open. Silence is never a trap: unresolved markets
expire into refunds, an empty winning pool refunds, and the owner pause
can never block resolution, appeals, or claims.

| | |
| --- | --- |
| Network | GenLayer Studionet (testnet) |
| Contract address | `0x990A4A9FDEcccD63b1d24135b9482b8e391D17ad` (GenLayer Studionet) — see `DEPLOYMENTS.md` |
| Contract source | `contract/truth_market.py` (identical copy at the repository root: `truth_market.py`; canonical repo: `genlayer-truth-market`) |
| Constructor arguments | None |
| Frontend | `frontend/` — Vite + React + `genlayer-js`, built-in (burner) + browser wallets, same-origin `/api/rpc` proxy |
| Helper page | `truth_market_helper.html` (static function list) |
| Design rationale | `DECISIONS.md` |

## Run the frontend

```
cd frontend
cp .env.example .env   # set VITE_CONTRACT_ADDRESS after deploy
npm install
npm run dev
```

Screens: Home (how it works + open markets), Markets (filter
open/closed/resolved/final/cancelled, odds bars), Market detail / Trade
(`#market-<id>`: stake YES/NO with contract payout preview, resolve,
appeal, finalize, expire, claim, creator-fee claim, pinned snapshots with
hashes and citations), Create, Portfolio (my positions across markets via
`get_position`, claimable totals), Resolution history (outcomes +
verified citations), Stats (platform totals + contract config), Admin
(owner pause — new markets/stakes only). See `frontend/README.md` for the
full screen/function map and Vercel deployment.

## Contract flow (summary)

1. `create_market(question, criteria, source_urls_json, betting_window,
   resolution_window, appeal_window)` payable — optional seed split
   equally YES/NO, attributed to the creator. Terms lock forever.
2. `stake(market_id, "YES"|"NO")` payable before the close; accumulates;
   parimutuel, no selling. `preview_payout` previews hypothetical payouts.
3. `resolve(market_id)` anyone after the close — validators pin sources
   and answer YES/NO/INVALID under exact agreement, citation verified.
4. `appeal(market_id, grounds)` one staker, bond 2% of pool (cap 10 GEN),
   then `resolve_appeal(market_id)` stricter recheck; or `finalize`
   after the appeal window. Claims open only once final.
5. `claim(market_id)` winners pro-rata / refunds; `claim_creator_fee`
   1% of the losing pool (cap 100 GEN). `expire_market` refunds
   unresolved markets and unblocks stalled appeals. `cancel_market`
   returns the seed before any stake. `pause` blocks new markets/stakes
   only.

Views (`get_market`, `get_position`, `preview_payout`,
`get_platform_stats`, `get_config`) all return JSON strings with amounts
as decimal strings.

## Tests

```
python3 -m unittest discover -s tests -v   # 36 offline contract tests
cd frontend && npm install && npm run build
```

This is unaudited testnet software. Use small amounts.
