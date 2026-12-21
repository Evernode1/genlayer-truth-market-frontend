// Market phase/label helpers. "closed" is derived from close_at: the
// contract stores only open/resolved/appealed/final/cancelled.
export const LABEL = {
  open: "Betting open",
  closed: "Closed · awaiting resolution",
  resolved: "Resolved · appeal window",
  appealed: "Appealed · recheck pending",
  final: "Final · claims open",
  cancelled: "Cancelled",
};
export const FILTERS = ["", "open", "closed", "resolved", "final", "cancelled"];

export const phaseOf = (m, nowSec = Math.floor(Date.now() / 1000)) => {
  if (!m) return "";
  if (m.status === "open") return nowSec < Number(m.close_at) ? "open" : "closed";
  return m.status;
};
// The "resolved" filter covers both resolved and appealed markets.
export const matchesFilter = (m, filter, nowSec) => {
  if (!filter) return true;
  const phase = phaseOf(m, nowSec);
  if (filter === "resolved") return phase === "resolved" || phase === "appealed";
  return phase === filter;
};
export const when = (s) => (Number(s) ? new Date(Number(s) * 1000).toLocaleString() : "-");
export const same = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
export const isAddr = (a) => /^0x[0-9a-fA-F]{40}$/.test(a || "");
export const pct = (bps) => (Number(bps || 0) / 100).toFixed(1) + "%";
export const countdown = (targetSec, nowSec = Math.floor(Date.now() / 1000)) => {
  const diff = Number(targetSec) - nowSec;
  if (!Number(targetSec)) return "-";
  if (diff <= 0) return "passed";
  const d = Math.floor(diff / 86400), h = Math.floor((diff % 86400) / 3600),
    min = Math.floor((diff % 3600) / 60);
  if (d > 0) return `${d}d ${h}h left`;
  if (h > 0) return `${h}h ${min}m left`;
  return `${Math.max(min, 1)}m left`;
};
