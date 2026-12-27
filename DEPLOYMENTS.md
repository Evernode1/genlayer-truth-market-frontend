# Deployments — contract to address pairing

One contract is submitted: **TruthMarket** (`truth_market.py`, no constructor
arguments). There is no second contract.

| Contract source | Deployed address (GenLayer Studionet) | Status |
| --- | --- | --- |
| `contract/truth_market.py` | `0x990A4A9FDEcccD63b1d24135b9482b8e391D17ad` | **Current / submitted deployment** (2026-12-27, case-sensitive citation fix) |
| `truth_market.py` (repository root) | `0x990A4A9FDEcccD63b1d24135b9482b8e391D17ad` | Byte-identical duplicate copy of `contract/truth_market.py` (same SHA-256 `6e931d6ca57f6226bf01f1844de02cbc5d4878d44819337e2e1c843ac7f1cd3f`); not a separate contract, no separate deployment |

Notes for reviewers:

- Deployed from this exact source on GenLayer Studionet on 2026-12-27
  and feature-tested live with small testnet amounts.
- The helper HTML page is a static helper, not a contract; it lists the
  same current address. `tests/` files are tests, with no deployments.
- Earlier development deployments, if any, are superseded; the only
  address to review is `0x990A4A9FDEcccD63b1d24135b9482b8e391D17ad` on Studionet.
- Frontend (separate repo `Evernode1/genlayer-truth-market-frontend`) reads/writes this same
  address (`VITE_CONTRACT_ADDRESS`, with the same address as the
  built-in default) via a same-origin `/api/rpc` proxy.
