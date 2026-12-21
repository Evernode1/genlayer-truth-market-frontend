# Deployments — contract to address pairing

One contract is submitted: **TruthMarket** (`truth_market.py`, no constructor
arguments). There is no second contract.

| Contract source | Deployed address (GenLayer Studionet) | Status |
| --- | --- | --- |
| `contract/truth_market.py` | `0x64E548D037635C730DD2d343Dbe3a1A742f7674d` | **Current / submitted deployment** (2026-12-21) |
| `truth_market.py` (repository root) | `0x64E548D037635C730DD2d343Dbe3a1A742f7674d` | Byte-identical duplicate copy of `contract/truth_market.py` (same SHA-256 `e79bfd05bf08e24d9ea19ae1a5d879ded48fc96fc440eab67664ecd8d43788be`); not a separate contract, no separate deployment |

Notes for reviewers:

- Deployed from this exact source on GenLayer Studionet on 2026-12-21
  and feature-tested live with small testnet amounts.
- The helper HTML page is a static helper, not a contract; it lists the
  same current address. `tests/` files are tests, with no deployments.
- Earlier development deployments, if any, are superseded; the only
  address to review is `0x64E548D037635C730DD2d343Dbe3a1A742f7674d` on Studionet.
- Frontend (separate repo `Evernode1/genlayer-truth-market-frontend`) reads/writes this same
  address (`VITE_CONTRACT_ADDRESS`, with the same address as the
  built-in default) via a same-origin `/api/rpc` proxy.
