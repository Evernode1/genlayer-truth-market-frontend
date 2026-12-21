import { write } from "../genlayer.js";

// Owner-only pause. Pause blocks creating markets and staking only;
// resolving, appealing, finalising, expiring, cancelling, and claiming
// always keep working, so funds and appeal clocks can never be trapped.
export default function Admin({ stats, run, busy }) {
  const paused = !!stats?.paused;
  return (
    <section>
      <h2>Admin</h2>
      <p className="note">
        The contract is currently <strong>{paused ? "paused" : "live"}</strong> for
        new markets and stakes. Pausing never blocks resolution, appeals,
        finalisation, expiry, cancellation, or claims — the owner cannot trap
        funds, edit a market, or decide an outcome.
      </p>
      {paused ? (
        <button type="button" disabled={!!busy}
          onClick={() => run("Unpause contract", (c) => write(c, "unpause"))}>
          Unpause
        </button>
      ) : (
        <button type="button" className="danger" disabled={!!busy}
          onClick={() => run("Pause contract", (c) => write(c, "pause"))}>
          Pause new markets & stakes
        </button>
      )}
    </section>
  );
}
