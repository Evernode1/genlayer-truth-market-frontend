import { fromWei } from "../genlayer.js";

export default function Stats({ stats, cfg }) {
  if (!stats) return <p className="empty">Loading platform stats…</p>;
  const rows = [
    ["Markets created", stats.markets],
    ["Stake transactions", stats.stakes],
    ["Resolved", stats.resolved],
    ["Appeals", stats.appeals],
    ["Finalized", stats.finalized],
    ["Cancelled", stats.cancelled],
    ["Expired (refunded / recheck timeout)", stats.expired],
    ["Claims paid", stats.claims],
    ["Total staked (incl. seed)", fromWei(stats.total_staked) + " GEN"],
    ["Total paid out", fromWei(stats.total_paid_out) + " GEN"],
    ["Creator fees claimed", fromWei(stats.total_creator_fees) + " GEN"],
    ["Appeal bonds forfeited", fromWei(stats.total_bonds_forfeited) + " GEN"],
    ["Paused (new markets/stakes only)", stats.paused ? "yes" : "no"],
    ["Owner", stats.owner],
  ];
  return (
    <section>
      <h2>Platform stats</h2>
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>
        ))}
      </dl>
      {cfg && (
        <>
          <h2>Contract configuration</h2>
          <dl className="kv">
            <div><dt>Pricing</dt><dd>{cfg.pricing}</dd></div>
            <div><dt>Creator fee</dt>
              <dd>{Number(cfg.creator_fee_bps) / 100}% of losing pool, cap {fromWei(cfg.max_creator_fee)} GEN</dd></div>
            <div><dt>Appeal bond</dt>
              <dd>{Number(cfg.appeal_bond_bps) / 100}% of pool, cap {fromWei(cfg.max_appeal_bond)} GEN</dd></div>
            <div><dt>Source URLs per market</dt><dd>1–{cfg.max_source_urls} (https, pinned + hashed)</dd></div>
            <div><dt>Betting window</dt>
              <dd>{Number(cfg.min_betting_window_seconds) / 60} min – {Number(cfg.max_betting_window_seconds) / 86400} days</dd></div>
            <div><dt>Appeal window</dt>
              <dd>{Number(cfg.min_appeal_window_seconds) / 60} min – {Number(cfg.max_appeal_window_seconds) / 86400} days</dd></div>
          </dl>
          <h3>Lifecycle</h3>
          <ol className="qlist">{(cfg.lifecycle || []).map((s) => <li key={s}>{s}</li>)}</ol>
          <h3>Deadlock exits</h3>
          <ul className="qlist">{(cfg.deadlock_exits || []).map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
    </section>
  );
}
