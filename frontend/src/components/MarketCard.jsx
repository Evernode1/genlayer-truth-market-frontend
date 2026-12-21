import { fromWei, short } from "../genlayer.js";
import { LABEL, countdown, pct, phaseOf } from "../format.js";

export function OddsBar({ m }) {
  const yesBps = Number(m.yes_probability_bps ?? 5000);
  return (
    <div>
      <div className="odds" role="img"
        aria-label={`YES ${pct(yesBps)}, NO ${pct(10000 - yesBps)}`}>
        <div className="y" style={{ width: yesBps / 100 + "%" }} />
        <div className="n" style={{ width: (10000 - yesBps) / 100 + "%" }} />
      </div>
      <div className="odds-labels">
        <span className="y">YES {pct(yesBps)} · {fromWei(m.yes_pool)} GEN</span>
        <span className="n">{fromWei(m.no_pool)} GEN · NO {pct(10000 - yesBps)}</span>
      </div>
    </div>
  );
}

export default function MarketCard({ m, selected, nowSec }) {
  const phase = phaseOf(m, nowSec);
  const outcome = m.final_outcome || m.outcome;
  return (
    <article className={"card" + (selected ? " sel" : "")}>
      <button className="cardbtn"
        onClick={() => { window.location.hash = "market-" + m.id; }}>
        <strong>#{m.id} {m.question}</strong>
        <span className="repo">
          by {short(m.creator)} · <span className={"tag " + phase}>{LABEL[phase] || phase}</span>
          {outcome && outcome !== "CANCELLED" ? ` · outcome ${outcome}` : ""}
        </span>
        <span className="reward">{fromWei(m.total_pool)} GEN pool</span>
        <OddsBar m={m} />
        <span className="repo">
          {phase === "open" && `closes ${countdown(m.close_at, nowSec)}`}
          {phase === "closed" && "anyone can resolve now"}
          {phase === "resolved" && `appeal ${countdown(m.appeal_deadline, nowSec)}`}
          {phase === "final" && (m.refund_mode ? "refunds open" : "claims open")}
          {" · "}{Number(m.yes_stakers) + Number(m.no_stakers)} side positions
        </span>
      </button>
    </article>
  );
}
