import { useCallback, useEffect, useState } from "react";
import { ADDRESS, IS_DEPLOYED, NETWORK, errText, fromWei, read, short } from "./genlayer.js";
import { FILTERS, LABEL, matchesFilter } from "./format.js";
import useWallet from "./useWallet.js";
import WalletButton from "./components/Wallet.jsx";
import MarketCard from "./components/MarketCard.jsx";
import MarketDetail from "./components/MarketDetail.jsx";
import CreateMarket from "./components/CreateMarket.jsx";
import Portfolio from "./components/Portfolio.jsx";
import History from "./components/History.jsx";
import Stats from "./components/Stats.jsx";
import Admin from "./components/Admin.jsx";

const PAGES = ["home", "markets", "create", "portfolio", "history", "stats", "admin"];
const parseHash = () => {
  const h = window.location.hash.replace(/^#/, "");
  const m = /^market-(\d+)$/.exec(h);
  if (m) return { page: "markets", id: m[1] };
  return { page: PAGES.includes(h) ? h : "home", id: null };
};

export default function App() {
  const wallet = useWallet();
  const [cfg, setCfg] = useState(null);
  const [stats, setStats] = useState(null);
  const [list, setList] = useState([]);
  const [positions, setPositions] = useState({});
  const [filter, setFilter] = useState("");
  const [route, setRoute] = useState(parseHash);
  const [one, setOne] = useState(null);
  const [loading, setLoading] = useState(true);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(null);             // { ok, text }
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 30000);
    return () => clearInterval(t);
  }, []);

  const me = wallet.address;
  const refresh = useCallback(async () => {
    if (!IS_DEPLOYED) { setLoading(false); return; }
    try {
      const [s, c] = await Promise.all([read("get_platform_stats"), read("get_config")]);
      setStats(s); setCfg({ ...c, paused: s.paused });
      const next = Number(s.next_market_id) || 1;
      const ids = Array.from({ length: Math.max(0, Math.min(next - 1, 100)) },
        (_, i) => next - 1 - i);
      const got = await Promise.allSettled(ids.map((id) => read("get_market", [BigInt(id)])));
      const markets = got.filter((g) => g.status === "fulfilled").map((g) => g.value);
      setList(markets);
      if (me) {
        const pos = await Promise.allSettled(
          markets.map((m) => read("get_position", [BigInt(m.id), me])));
        const byId = {};
        pos.forEach((p, i) => {
          if (p.status === "fulfilled") byId[String(markets[i].id)] = p.value;
        });
        setPositions(byId);
      } else setPositions({});
    } catch (e) { setMsg({ ok: false, text: "Could not read the contract: " + errText(e) }); }
    finally { setLoading(false); }
  }, [me]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const f = () => setRoute(parseHash());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const selId = route.id;
  const sel = list.find((m) => String(m.id) === selId)
    || (one && String(one.id) === selId ? one : null);
  useEffect(() => {
    if (selId && IS_DEPLOYED && !list.find((m) => String(m.id) === selId)) {
      read("get_market", [BigInt(selId)]).then(setOne).catch(() => setOne(null));
    }
  }, [selId, list]);

  const isOwner = !!me && !!stats?.owner
    && me.toLowerCase() === String(stats.owner).toLowerCase();
  const page = route.page === "admin" && !isOwner ? "home" : route.page;
  const shown = list.filter((m) => matchesFilter(m, filter, nowSec));
  const openMarkets = list.filter((m) => matchesFilter(m, "open", nowSec));

  async function run(label, fn) {
    if (!IS_DEPLOYED) {
      setMsg({ ok: false, text: "Contract not deployed yet: set VITE_CONTRACT_ADDRESS after deploy." });
      return false;
    }
    if (!wallet.client) {
      setMsg({ ok: false, text: wallet.mode === "burner-locked" ? "Unlock your wallet first." : "Connect your wallet first." });
      return false;
    }
    if (wallet.wrongNetwork) {
      setMsg({ ok: false, text: "Your wallet is on a different network. Switch it to GenLayer Studionet first." });
      return false;
    }
    setBusy(label); setMsg(null);
    const note = (ok, hash) => setLog((l) => [{ label, ok, hash, at: Date.now() }, ...l].slice(0, 8));
    try {
      const hash = await fn(wallet.client);
      note(true, hash); setMsg({ ok: true, text: `${label} confirmed.` });
      await refresh();
      wallet.refreshBalance();
      return true;
    } catch (e) {
      note(false); setMsg({ ok: false, text: `${label} failed: ${errText(e)}` });
      return false;
    } finally { setBusy(""); }
  }
  const go = (p) => { window.location.hash = p; };

  return (
    <main className="wrap">
      <header className="top">
        <div><h1>TruthMarket</h1><p className="sub">Parimutuel YES/NO markets, resolved by GenLayer validators from locked sources.</p></div>
        <WalletButton w={wallet} isOwner={isOwner} />
      </header>

      {!IS_DEPLOYED && (
        <p className="banner">Contract not deployed yet — set <code>VITE_CONTRACT_ADDRESS</code> after
          deploying <code>contract/truth_market.py</code> (see DEPLOYMENTS.md). Browsing the
          interface works; market data and transactions unlock once an address is configured.</p>
      )}
      {wallet.wrongNetwork && (
        <p className="banner">Your wallet is on a different network.
          <button type="button" className="linkbtn" onClick={() => wallet.switchNetwork()}>
            Switch to GenLayer Studionet</button>
          {wallet.networkError && <> {wallet.networkError}</>}
        </p>
      )}
      {stats?.paused && <p className="banner">The contract is paused for new markets and stakes. Resolution, appeals, and claims still work.</p>}
      {stats && (
        <dl className="stats">
          <div><dt>Markets</dt><dd>{stats.markets}</dd></div>
          <div><dt>Resolved</dt><dd>{stats.resolved}</dd></div>
          <div><dt>Total staked</dt><dd>{fromWei(stats.total_staked)} GEN</dd></div>
          <div><dt>Total paid out</dt><dd>{fromWei(stats.total_paid_out)} GEN</dd></div>
        </dl>
      )}

      <nav className="tabs" role="tablist">
        {["home", "markets", "create", "portfolio", "history", "stats",
          ...(isOwner ? ["admin"] : [])].map((t) => (
          <button key={t} role="tab" aria-selected={page === t} onClick={() => go(t)}>
            {{ home: "Home", markets: "Markets", create: "Create", portfolio: "Portfolio",
               history: "Resolution history", stats: "Stats", admin: "Admin" }[t]}
          </button>
        ))}
      </nav>
      {msg && <p className={msg.ok ? "ok" : "err"} role="status">{msg.text}</p>}
      {busy && <p className="hint" aria-busy="true">{busy}… waiting for validator acceptance.</p>}

      {page === "home" && (
        <section>
          <div className="hero">
            <h2>Stake YES or NO. Validators read the sources. Truth pays.</h2>
            <p>Every market locks its question, resolution criteria, and 1–5 authoritative
              sources before anyone stakes. Pricing is parimutuel — implied probability is
              the pool ratio and winners split the pot pro-rata. After the close, GenLayer
              validators fetch the sources live, pin hash-checked snapshots, and must agree
              exactly on YES, NO, or INVALID (full refunds), citation verified verbatim.
              One bonded appeal can force a stricter recheck before claims open.</p>
            <button onClick={() => go("create")}>Create a market</button>
            <button className="ghost" onClick={() => go("markets")}>Browse markets</button>
          </div>
          <h2>How it works</h2>
          <ol className="steps">
            <li><strong>1. Create & seed</strong>Lock question, criteria, sources, windows. Optional seed splits equally YES/NO.</li>
            <li><strong>2. Stake</strong>GEN on YES or NO before the close; stakes accumulate, no selling.</li>
            <li><strong>3. Resolve</strong>Anyone triggers it; validators pin sources and answer YES / NO / INVALID exactly.</li>
            <li><strong>4. Appeal</strong>One staker, 2% bond, stricter citation recheck. Flip refunds the bond.</li>
            <li><strong>5. Claim</strong>Winners claim pro-rata; creator claims 1% of the losing pool.</li>
            <li><strong>Refunds</strong>INVALID, empty winning pool, or unresolved past deadline refunds everyone.</li>
          </ol>
          {openMarkets.length > 0 && (
            <>
              <h2>Open for betting</h2>
              <div className="grid">
                {openMarkets.slice(0, 6).map((m) => (
                  <MarketCard key={m.id} m={m} nowSec={nowSec} />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {page === "markets" && (
        <section>
          <div className="chips">
            {FILTERS.map((f) => (
              <button key={f || "all"} className={filter === f ? "on" : ""}
                onClick={() => setFilter(f)}>{f ? LABEL[f] : "All"}</button>
            ))}
            <button className="ghost" onClick={refresh}>Refresh</button>
          </div>
          {loading && <p className="empty" aria-busy="true">Loading markets…</p>}
          {!loading && shown.length === 0 && (
            <p className="empty">{IS_DEPLOYED
              ? "No markets here yet. Create the first one from the Create tab."
              : "No contract configured yet — markets will appear after deploy."}</p>
          )}
          <div className="grid">
            {shown.map((m) => (
              <MarketCard key={m.id} m={m} selected={sel?.id === m.id} nowSec={nowSec} />
            ))}
          </div>
          {selId && !sel && !loading && <p className="empty">Market #{selId} could not be loaded.</p>}
          {sel && (
            <MarketDetail key={sel.id} m={sel} me={me}
              position={positions[String(sel.id)]} run={run} busy={busy} nowSec={nowSec} />
          )}
        </section>
      )}
      {page === "create" && (
        <CreateMarket cfg={cfg} me={me} run={run} busy={busy} goMarkets={() => go("markets")} />
      )}
      {page === "portfolio" && (
        <Portfolio markets={list} positions={positions} me={me} run={run} busy={busy} nowSec={nowSec} />
      )}
      {page === "history" && <History markets={list} nowSec={nowSec} />}
      {page === "stats" && <Stats stats={stats} cfg={cfg} />}
      {page === "admin" && isOwner && <Admin stats={stats} run={run} busy={busy} />}

      {log.length > 0 && (
        <aside className="log" aria-label="Recent activity">
          <h3>Recent activity</h3>
          <ul>{log.map((x) => <li key={x.at} className={x.ok ? "ok" : "err"}>{x.label}: {x.ok ? "confirmed" : "failed"}{x.hash ? ` · tx ${short(x.hash)}` : ""} · {new Date(x.at).toLocaleTimeString()}</li>)}</ul>
        </aside>
      )}
      <footer className="foot">Contract {IS_DEPLOYED ? short(ADDRESS) : "not deployed yet"} on {NETWORK}. Amounts are in GEN. This software is unaudited: use small amounts.</footer>
    </main>
  );
}
