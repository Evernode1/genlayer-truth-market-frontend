import { fromWei } from "../genlayer.js";
import { LABEL, phaseOf, when } from "../format.js";

// Resolution history: every market validators have decided, with the
// outcome, reason, and verified citation from the pinned snapshots.
export default function History({ markets, nowSec }) {
  const decided = markets.filter(
    (m) => ["resolved", "appealed", "final"].includes(m.status));
  if (decided.length === 0)
    return <p className="empty">No resolutions yet. Closed markets anyone resolves will appear here with their citations.</p>;
  return (
    <section>
      <h2>Resolution history</h2>
      {decided.map((m) => {
        const outcome = m.final_outcome || m.outcome;
        const citation = m.appeal_citation?.quote ? m.appeal_citation : m.citation;
        const phase = phaseOf(m, nowSec);
        return (
          <article className="detail" key={m.id}>
            <h3>#{m.id} {m.question}</h3>
            <p className="meta">
              <span className={"tag " + phase}>{LABEL[phase] || phase}</span>{" "}
              resolved {when(m.resolved_at)} · pool {fromWei(m.total_pool)} GEN
              {m.appealed ? ` · appealed (was ${m.pre_appeal_outcome})` : ""}
              {m.resolution_kind === "expired_unresolved" ? " · expired unresolved" : ""}
            </p>
            <p className={"outcome " + outcome}>{outcome}
              {m.refund_mode && m.status === "final" ? " · refunds" : ""}</p>
            {(m.appeal_reason || m.reason) && <p className="note">{m.appeal_reason || m.reason}</p>}
            {citation?.quote && (
              <blockquote className="cite">“{citation.quote}”
                <span className="repo"> — source #{Number(citation.url_index) + 1}, verified against its pinned snapshot</span>
              </blockquote>
            )}
            <button type="button" className="ghost"
              onClick={() => { window.location.hash = "market-" + m.id; }}>
              View market & snapshots
            </button>
          </article>
        );
      })}
    </section>
  );
}
