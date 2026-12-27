# TruthMarket (frontend)

React + Vite + `genlayer-js`. Covers every function of
`contract/truth_market.py`: creators lock a yes/no question, resolution
criteria, and 1–5 authoritative sources; anyone stakes YES or NO
parimutuel-style (implied probability = pool ratio, no selling); after
the close anyone triggers resolution and GenLayer validators answer
YES / NO / INVALID under exact agreement from hash-pinned source
snapshots with a verbatim verified citation; one bonded appeal forces a
stricter recheck before claims open; winners claim pro-rata, the creator
claims 1% of the losing pool, and INVALID / empty-winning-pool /
unresolved markets refund everyone.

## Run

```
cd frontend
cp .env.example .env      # set VITE_CONTRACT_ADDRESS to your deployed contract
npm install
npm run dev
```

**Deployment status:** deployed on GenLayer Studionet at
`0x990A4A9FDEcccD63b1d24135b9482b8e391D17ad` (see `../DEPLOYMENTS.md`),
which is the built-in `DEFAULT_ADDRESS` in `src/genlayer.js`.
`VITE_CONTRACT_ADDRESS` in the hosting environment overrides it.

Open the printed URL and connect a wallet (below), then fund the account
with GEN from the Studio faucet/accounts page. Reads and writes go through
a same-origin `/api/rpc` proxy (Vercel function in `api/rpc.js`) with a
direct-endpoint fallback, because some browsers/networks cannot reach
`studio.genlayer.com` directly.

## Wallets

The header **Connect wallet** button offers three ways in:

1. **Create a built-in wallet** — a fresh key generated in the browser,
   encrypted with your password (PBKDF2 + AES-GCM) and stored in
   `localStorage` (`tm.wallet.v1`). Reloading shows **Unlock 0x…**; the
   Account modal can reveal/copy the key, lock it, or forget it from this
   device. Testnets only.
2. **Import a private key** — an existing testnet key, stored encrypted
   the same way.
3. **Browser wallet** — any EVM wallet found via EIP-6963 (MetaMask,
   Rabby, Coinbase Wallet, Trust, OKX, Phantom, Brave…), with phone deep
   links when none is injected. Connecting asks the wallet to switch to
   GenLayer Studionet (chain 61999), adding the chain if needed; a wrong
   network shows an amber dot and a switch banner. The last browser
   wallet auto-reconnects on reload (`tm.lastInjected`).

Writes sign either with the built-in wallet's local `genlayer-js`
account or through the browser wallet's own provider; reads always go to
the chain endpoint via the proxy/fallback.

## What each screen does

| Screen | Contract calls |
| --- | --- |
| Header stats, paused banner, owner tag | `get_platform_stats`, `get_config` |
| Home | hero, how it works, open-market cards |
| Markets (phase filter chips, odds bars) | `get_platform_stats` (`next_market_id`) + `get_market(id)` enumeration; phase derived from `close_at` |
| Market detail (`#market-<id>`) | `preview_payout` (live stake preview), `stake` (payable), `cancel_market`, `resolve`, `appeal` (payable, exact `appeal_bond_required`), `resolve_appeal`, `finalize`, `expire_market`, `claim`, `claim_creator_fee` — each shown only for the right role/state; pinned snapshots, hashes, and citations displayed |
| Create | `create_market` (payable optional seed; question/criteria/1–5 source URLs; betting/resolution/appeal windows in hours) |
| Portfolio | `get_position(market_id, me)` for every market; positions, claimable total, inline `claim` |
| Resolution history | resolved/appealed/final markets with outcome, reason, and verified citation |
| Stats | `get_platform_stats`, `get_config` (fees, bond, windows, lifecycle) |
| Admin (owner only) | `pause` / `unpause` (blocks new markets and stakes only) |

## Structure

```
frontend/src/
  App.jsx              shell: data loading, hash pages, transaction runner, activity log
  genlayer.js          clients (proxy/direct fallback, built-in / browser wallet), wei helpers, Studionet switch, deployed DEFAULT_ADDRESS
  wallet.js            built-in wallet crypto (PBKDF2 + AES-GCM), EIP-6963 discovery, deep links
  useWallet.js         wallet state machine: none / burner-locked / burner-unlocked / injected
  format.js            phase/label/filter helpers, odds and countdown formatting
  main.jsx             entry point with an error boundary
  components/          Wallet (connect/unlock/account modals), MarketCard (+OddsBar),
                       MarketDetail, CreateMarket, Portfolio, History, Stats, Admin
frontend/api/rpc.js    same-origin JSON-RPC proxy to GenLayer Studionet
```

## Safety in the UI

- Money is `BigInt` wei only. GEN text is parsed with a strict regex,
  never floats; `u256` arguments are passed as `BigInt`.
- The appeal bond, creator-fee previews, payout previews, and claimable
  amounts all come from the contract (`get_market`, `preview_payout`,
  `get_position`) — the UI never reimplements fee/bond/payout maths.
- Buttons are disabled while a transaction is pending, and every action
  shows a plain success or error message. Contract-side rules are
  enforced on-chain; the UI only mirrors them.
- Views return JSON strings; `read()` in `src/genlayer.js` parses them
  (and tolerates Map/bigint decodings defensively).

## Deploy on Vercel

Import this `frontend/` folder as a Vercel project (framework preset
**Vite**, root directory `frontend`). `vercel.json` builds with
`npm run build`, serves `dist`, and rewrites `/((?!api/).*)` to
`index.html` so hash routing and the `/api/rpc` function coexist. Set
`VITE_CONTRACT_ADDRESS` (and optionally `VITE_GENLAYER_NETWORK=studionet`)
in Project → Settings → Environment Variables. Testnet only; never use a
mainnet key. A built-in wallet's key never leaves the visitor's browser
(encrypted at rest, decrypted in memory only while unlocked);
browser-wallet signing happens in the visitor's wallet.
