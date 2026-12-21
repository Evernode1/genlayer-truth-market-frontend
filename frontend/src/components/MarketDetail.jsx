import { useEffect, useState } from "react";
import { errText, fromWei, read, short, toWei, write } from "../genlayer.js";
import { LABEL, countdown, pct, phaseOf, same, when } from "../format.js";
import { OddsBar } from "./MarketCard.jsx";

function Snapshots({ title, snapshots, citation }) {
  if (!snapshots?.length) return null;
  return (
    <div className="subbox">
      <h3>{title}</h3>
      {citation?.quote && (
        <blockquote className="cite">
          “{citation.quote}”
          <span className="repo"> — cited from source #{Number(citation.url_index) + 1}, verified verbatim against the pinned snapshot</span>
        </blockquote>
      )}
      {snapshots.map((s, i) => (
        <div className="snap" key={i}>
          <p><a href={s.url} target="_blank" rel="noreferrer">{s.url}</a>{" "}
            <span className="tag">{s.ok ? "pinned" : "fetch failed"}</span></p>
          {s.ok && <p className="hash">sha256 {s.hash}</p>}
          {s.ok && <p className="excerpt">{s.excerpt}</p>}
        </div>
      ))}
    </div>
  );
}

export default function MarketDetail({ m, me, position, run, busy, nowSec }) {
  const [side, setSide] = useState("YES");
  const [amount, setAmount] = useState("1");
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [grounds, setGrounds] = useState("");
  const phase = phaseOf(m, nowSec);
  const id = BigInt(m.id);
  const isCreator = same(me, m.creator);
  const hasStake = position && BigInt(position.total_staked || 0) > 0n;
  const claimable = position ? BigInt(position.claimable || 0) : 0n;
  const outcome = m.final_outcome || m.outcome;

  // Live payout preview from the contract (never local maths).
  useEffect(() => {
    let cancelled = false;
    setPreview(null); setPreviewError(null);
    if (phase !== "open" || !amount.trim()) return;
    let wei;
    try { wei = toWei(amount); } catch { return; }
    if (wei <= 0n) return;
    const t = setTimeout(() => {
      read("preview_payout", [id, side, wei])
        .then((p) => { if (!cancelled) setPreview(p); })
        .catch((e) => { if (!cancelled) setPreviewError(errText(e)); });
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, side, phase, m.yes_pool, m.no_pool]);

  const act = (label, fn, value = 0n) => run(label, (client) => write(client, fn, [id], value));

  return (
    <section className="detail" aria-label={`Market ${m.id}`}>
      <h2>#{m.id} {m.question}</h2>
      <p className="meta">
        <span className={"tag " + phase}>{LABEL[phase] || phase}</span>{" "}
        created by {short(m.creator)}{isCreator ? " (you)" : ""} · {when(m.created_at)}
        {BigInt(m.seed || 0) > 0n && <> · seed {fromWei(m.seed)} GEN</>}
      </p>
      <OddsBar m={m} />
      <dl className="kv">
        <div><dt>Total pool</dt><dd>{fromWei(m.total_pool)} GEN</dd></div>
        <div><dt>Betting closes</dt><dd>{when(m.close_at)} ({countdown(m.close_at, nowSec)})</dd></div>
        <div><dt>Resolution deadline</dt><dd>{when(m.resolution_deadline)}</dd></div>
        <div><dt>Stakers</dt><dd>{m.yes_stakers} YES · {m.no_stakers} NO</dd></div>
        <div><dt>Creator fee if YES / NO</dt>
          <dd>{fromWei(m.creator_fee_if_yes)} / {fromWei(m.creator_fee_if_no)} GEN</dd></div>
        {position && hasStake && (
          <div><dt>Your position</dt>
            <dd>{fromWei(position.yes)} YES · {fromWei(position.no)} NO
              {position.claimed ? ` · claimed ${fromWei(position.payout)} GEN` : ""}</dd></div>
        )}
      </dl>

      <div className="subbox">
        <h3>Resolution criteria (locked)</h3>
        <p className="req">{m.criteria}</p>
        <h3>Authoritative sources (locked)</h3>
        <ul className="qlist">
          {(m.source_urls || []).map((u) => (
            <li key={u}><a href={u} target="_blank" rel="noreferrer">{u}</a></li>
          ))}
        </ul>
        <p className="hint">
          Parimutuel market: implied probability is the pool ratio, winners split
          the pot pro-rata (minus the 1% creator fee on the losing pool), stakes
          cannot be sold or withdrawn. INVALID, an empty winning pool, or an
          unresolved market past its deadline refunds everyone.
        </p>
      </div>

      {phase === "open" && (
        <div className="subbox">
          <h3>Stake</h3>
          <div className="sidetoggle" role="group" aria-label="Choose a side">
            <button type="button" className={side === "YES" ? "on-yes" : ""}
              onClick={() => setSide("YES")}>YES · {pct(m.yes_probability_bps)}</button>
            <button type="button" className={side === "NO" ? "on-no" : ""}
              onClick={() => setSide("NO")}>NO · {pct(m.no_probability_bps)}</button>
          </div>
          <label>Amount (GEN)
            <input value={amount} inputMode="decimal"
              onChange={(e) => setAmount(e.target.value)} />
          </label>
          {preview && (
            <p className="note">
              If {side} wins at current pools: payout {fromWei(preview.payout_if_wins)} GEN
              (profit {fromWei(preview.profit_if_wins)} GEN, {(Number(preview.multiple_bps) / 10000).toFixed(2)}×).
              Later stakes move the final odds — this is not a locked price.
            </p>
          )}
          {previewError && <p className="err">{previewError}</p>}
          <button type="button" disabled={!!busy}
            onClick={() => {
              let wei; try { wei = toWei(amount); } catch (e) { alert(e.message); return; }
              run(`Stake ${side}`, (client) => write(client, "stake", [id, side], wei));
            }}>
            Stake {amount || "0"} GEN on {side}
          </button>
          {isCreator && Number(m.stake_tx_count) === 0 && (
            <button type="button" className="ghost" disabled={!!busy}
              onClick={() => act("Cancel market", "cancel_market")}>
              Cancel market (seed back)
            </button>
          )}
        </div>
      )}

      {phase === "closed" && (
        <div className="subbox">
          <h3>Resolution</h3>
          <p className="note">
            Betting is closed. Anyone can trigger resolution: validators fetch the
            locked sources live, pin hash-checked snapshots, and must agree exactly
            on YES / NO / INVALID with a verbatim citation.
          </p>
          <button type="button" disabled={!!busy} onClick={() => act("Resolve market", "resolve")}>
            Resolve from sources
          </button>
          {nowSec > Number(m.resolution_deadline) && (
            <button type="button" className="ghost" disabled={!!busy}
              onClick={() => act("Expire market (refunds)", "expire_market")}>
              Expire — refund everyone
            </button>
          )}
        </div>
      )}

      {(phase === "resolved" || phase === "appealed" || phase === "final") && outcome && (
        <div className="subbox">
          <h3>{phase === "final" ? "Final outcome" : "Resolved outcome"}</h3>
          <p className={"outcome " + outcome}>{outcome}
            {m.refund_mode && phase === "final" ? " · refunds" : ""}</p>
          {(m.appeal_reason || m.reason) && <p className="note">{m.appeal_reason || m.reason}</p>}
          {m.appealed && (
            <p className="note">
              Appealed by {short(m.appellant)} (bond {fromWei(m.appeal_bond)} GEN,
              pre-appeal outcome {m.pre_appeal_outcome}
              {m.bond_disposition ? `, bond ${m.bond_disposition.replaceAll("_", " ")}` : ""}).
            </p>
          )}
        </div>
      )}

      {phase === "resolved" && (
        <div className="subbox">
          <h3>Appeal window</h3>
          <p className="note">
            Claims open after {when(m.appeal_deadline)} ({countdown(m.appeal_deadline, nowSec)}),
            or immediately after an appeal recheck. One staker may appeal with a bond
            of {fromWei(m.appeal_bond_required)} GEN (2% of pool, capped): refunded if
            the outcome flips, forfeited to the pool if it stands.
          </p>
          {hasStake && nowSec <= Number(m.appeal_deadline) && (
            <>
              <label>Appeal grounds
                <textarea value={grounds} rows={3} maxLength={1000}
                  placeholder="Why is this outcome wrong under the locked criteria?"
                  onChange={(e) => setGrounds(e.target.value)} />
              </label>
              <button type="button" disabled={!!busy || grounds.trim().length < 10}
                onClick={() => run("Appeal resolution", (client) =>
                  write(client, "appeal", [id, grounds.trim()],
                    BigInt(m.appeal_bond_required)))}>
                Appeal with {fromWei(m.appeal_bond_required)} GEN bond
              </button>
            </>
          )}
          {nowSec > Number(m.appeal_deadline) && (
            <button type="button" disabled={!!busy} onClick={() => act("Finalize market", "finalize")}>
              Finalize — open claims
            </button>
          )}
        </div>
      )}

      {phase === "appealed" && (
        <div className="subbox">
          <h3>Appeal recheck</h3>
          <p className="note">
            Anyone can run the stricter recheck: sources are fetched and pinned
            again and validators must agree exactly, citation verified verbatim.
            Claims open as soon as it decides.
          </p>
          <button type="button" disabled={!!busy}
            onClick={() => act("Run appeal recheck", "resolve_appeal")}>
            Run appeal recheck
          </button>
          {nowSec > Number(m.appealed_at) + Number(m.resolution_window_seconds) && (
            <button type="button" className="ghost" disabled={!!busy}
              onClick={() => act("Expire appeal (original stands)", "expire_market")}>
              Expire appeal — original outcome, bond back
            </button>
          )}
        </div>
      )}

      {phase === "final" && (
        <div className="subbox">
          <h3>Claims</h3>
          <p className="note">
            {m.refund_mode
              ? `Refund mode: every stake comes back pro-rata from ${fromWei(m.distributable)} GEN.`
              : `Winners split ${fromWei(m.distributable)} GEN pro-rata; creator fee ${fromWei(m.creator_fee)} GEN.`}
            {" "}Claimed so far: {fromWei(m.claims_paid)} GEN in {m.claim_count} claim(s).
          </p>
          {claimable > 0n && (
            <button type="button" disabled={!!busy} onClick={() => act("Claim payout", "claim")}>
              Claim {fromWei(claimable)} GEN
            </button>
          )}
          {hasStake && claimable === 0n && !position.claimed && (
            <p className="hint">Your side did not win; there is no payout for this position.</p>
          )}
          {isCreator && BigInt(m.creator_fee || 0) > 0n && !m.creator_fee_claimed && (
            <button type="button" className="secondary" disabled={!!busy}
              onClick={() => act("Claim creator fee", "claim_creator_fee")}>
              Claim creator fee {fromWei(m.creator_fee)} GEN
            </button>
          )}
        </div>
      )}

      {phase === "cancelled" && (
        <p className="banner">This market was cancelled by its creator before any stake; the seed was returned.</p>
      )}

      <Snapshots title="Resolution snapshots" snapshots={m.snapshots} citation={m.citation} />
      <Snapshots title="Appeal recheck snapshots" snapshots={m.appeal_snapshots}
        citation={m.appeal_citation} />
    </section>
  );
}
