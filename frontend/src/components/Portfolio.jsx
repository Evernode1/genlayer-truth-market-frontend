import { fromWei, write } from "../genlayer.js";
import { LABEL, phaseOf } from "../format.js";
import { OddsBar } from "./MarketCard.jsx";

// My positions across every market, from get_position per market id
// (positions are pull-based; there is no on-chain enumeration).
export default function Portfolio({ markets, positions, me, run, busy, nowSec }) {
  if (!me) return <p className="empty">Connect a wallet to see your positions.</p>;
  const mine = markets
    .map((m) => ({ m, p: positions[String(m.id)] }))
    .filter(({ p }) => p && BigInt(p.total_staked || 0) > 0n);
  const claimableTotal = mine.reduce(
    (sum, { p }) => sum + BigInt(p.claimable || 0), 0n);
  if (mine.length === 0)
    return <p className="empty">No positions yet. Stake YES or NO on an open market.</p>;
  return (
    <section>
      <h2>Portfolio</h2>
      <p className="note">
        {mine.length} position(s) · claimable now {fromWei(claimableTotal)} GEN.
        Stakes are parimutuel and cannot be sold; payouts settle at resolution.
      </p>
      <div className="grid">
        {mine.map(({ m, p }) => {
          const phase = phaseOf(m, nowSec);
          const claimable = BigInt(p.claimable || 0);
          return (
            <article className="card" key={m.id}>
              <div className="cardbtn" style={{ cursor: "default" }}>
                <strong>#{m.id} {m.question}</strong>
                <span className="repo">
                  <span className={"tag " + phase}>{LABEL[phase] || phase}</span>
                  {(m.final_outcome || m.outcome) ? ` · ${m.final_outcome || m.outcome}` : ""}
                </span>
                <OddsBar m={m} />
                <span className="repo">
                  you: {fromWei(p.yes)} YES · {fromWei(p.no)} NO
                  {p.claimed ? ` · claimed ${fromWei(p.payout)} GEN` : ""}
                  {claimable > 0n ? ` · claimable ${fromWei(claimable)} GEN` : ""}
                </span>
                <span>
                  <button type="button" className="ghost"
                    onClick={() => { window.location.hash = "market-" + m.id; }}>
                    Open market
                  </button>
                  {claimable > 0n && (
                    <button type="button" disabled={!!busy}
                      onClick={() => run("Claim payout", (client) =>
                        write(client, "claim", [BigInt(m.id)]))}>
                      Claim {fromWei(claimable)} GEN
                    </button>
                  )}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
