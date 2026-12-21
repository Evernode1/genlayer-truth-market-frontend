import { useState } from "react";
import { toWei, write } from "../genlayer.js";

// Hours (fractions allowed, e.g. 0.5) -> whole seconds, contract-checked.
const hoursToSeconds = (text, label) => {
  const hours = Number(text);
  if (!Number.isFinite(hours) || hours <= 0) throw new Error(label + " must be a positive number of hours");
  return BigInt(Math.round(hours * 3600));
};

export default function CreateMarket({ cfg, me, run, busy, goMarkets }) {
  const [question, setQuestion] = useState("");
  const [criteria, setCriteria] = useState("");
  const [urls, setUrls] = useState("");
  const [bettingHours, setBettingHours] = useState("24");
  const [resolutionHours, setResolutionHours] = useState("72");
  const [appealHours, setAppealHours] = useState("24");
  const [seed, setSeed] = useState("0");
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      const sourceUrls = urls.split("\n").map((u) => u.trim()).filter(Boolean);
      if (sourceUrls.length < 1 || sourceUrls.length > 5)
        throw new Error("Provide 1-5 source URLs, one per line.");
      if (!question.trim().endsWith("?")) throw new Error("The question must end with '?'");
      const seedWei = seed.trim() === "" ? 0n : toWei(seed);
      const ok = await run("Create market", (client) =>
        write(client, "create_market", [
          question.trim(), criteria.trim(), JSON.stringify(sourceUrls),
          hoursToSeconds(bettingHours, "Betting window"),
          hoursToSeconds(resolutionHours, "Resolution window"),
          hoursToSeconds(appealHours, "Appeal window"),
        ], seedWei));
      if (ok) goMarkets();
    } catch (err) { setError(err.message || String(err)); }
  }

  return (
    <form onSubmit={submit}>
      <h2>Create a market</h2>
      <p className="note">
        Question, criteria, sources, and windows lock forever at creation — stakers
        price exactly what you write here. Optional seed liquidity is split equally
        between YES and NO and attributed to you: it wins, loses, or refunds like
        any stake. You earn 1% of the losing pool (capped at 100 GEN) if the
        market resolves YES/NO; nothing on a refund.
      </p>
      <label>Question (must end with ?)
        <input value={question} maxLength={300} required
          placeholder="Will the example rocket launch before January?"
          onChange={(e) => setQuestion(e.target.value)} />
      </label>
      <label>Resolution criteria (exactly how YES / NO / INVALID is decided)
        <textarea value={criteria} rows={4} maxLength={2000} required
          placeholder="Resolve YES if the official mission page reports a successful liftoff before 1 January, NO if it reports a scrub past that date, INVALID otherwise."
          onChange={(e) => setCriteria(e.target.value)} />
      </label>
      <label>Authoritative source URLs (1-5 public https URLs, one per line)
        <textarea value={urls} rows={3} required
          placeholder={"https://example.com/mission/status"}
          onChange={(e) => setUrls(e.target.value)} />
      </label>
      <div className="row">
        <label>Betting window (hours, min 10 min)
          <input value={bettingHours} inputMode="decimal" required
            onChange={(e) => setBettingHours(e.target.value)} />
        </label>
        <label>Resolution window (hours after close)
          <input value={resolutionHours} inputMode="decimal" required
            onChange={(e) => setResolutionHours(e.target.value)} />
        </label>
        <label>Appeal window (hours, min 10 min)
          <input value={appealHours} inputMode="decimal" required
            onChange={(e) => setAppealHours(e.target.value)} />
        </label>
        <label>Seed liquidity (GEN, may be 0)
          <input value={seed} inputMode="decimal"
            onChange={(e) => setSeed(e.target.value)} />
        </label>
      </div>
      {cfg && <p className="hint">
        Limits from the contract: betting {Number(cfg.min_betting_window_seconds) / 60} min–
        {Number(cfg.max_betting_window_seconds) / 86400} days, appeal bond 2% of pool
        (cap 10 GEN), creator fee 1% of losing pool (cap 100 GEN).
      </p>}
      {!me && <p className="hint">Connect a wallet to create a market.</p>}
      {error && <p className="err" role="alert">{error}</p>}
      <button type="submit" disabled={!!busy}>Create market</button>
    </form>
  );
}
