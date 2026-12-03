import { useEffect, useState } from "react";
import { listHistory } from "../api.js";
import StatusBadge from "./StatusBadge.jsx";

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function signed(n) {
  return (n > 0 ? "+" : "") + n;
}

/* Small line chart of progress over time */
function Trend({ entries }) {
  if (entries.length < 2) return null;
  const W = 560;
  const H = 90;
  const pad = 14;
  const x = (i) => pad + (i * (W - pad * 2)) / (entries.length - 1);
  const y = (v) => H - pad - (v / 100) * (H - pad * 2);
  const points = entries.map((e, i) => x(i) + "," + y(e.progress)).join(" ");
  return (
    <svg className="trend" viewBox={"0 0 " + W + " " + H} role="img" aria-label="Progress over time">
      <line x1={pad} x2={W - pad} y1={y(0)} y2={y(0)} stroke="#e4e7ec" />
      <line x1={pad} x2={W - pad} y1={y(100)} y2={y(100)} stroke="#e4e7ec" strokeDasharray="3 3" />
      <polyline points={points} fill="none" stroke="#2563eb" strokeWidth="2" />
      {entries.map((e, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(e.progress)} r="4" fill="#2563eb" />
          <text x={x(i)} y={y(e.progress) - 8} textAnchor="middle" fontSize="10" fill="#475467">{e.progress}%</text>
        </g>
      ))}
    </svg>
  );
}

export default function HistoryPanel({ objectiveKey }) {
  const [entries, setEntries] = useState(null);   // null = loading
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listHistory(objectiveKey)
      .then((list) => { if (!cancelled) setEntries(list); })
      .catch((e) => { if (!cancelled) { setError(e.message); setEntries([]); } });
    return () => { cancelled = true; };
  }, [objectiveKey]);

  if (entries === null) return <div className="history"><h3>Update history</h3><p className="history-note">Loading history...</p></div>;

  if (error) return <div className="history"><h3>Update history</h3><p className="history-note">{error}</p></div>;

  if (entries.length === 0) {
    return (
      <div className="history">
        <h3>Update history</h3>
        <p className="history-note">No history yet. Each time this objective is updated, a snapshot is saved here so you can compare week to week.</p>
      </div>
    );
  }

  const latest = entries[entries.length - 1];
  const previous = entries.length > 1 ? entries[entries.length - 2] : null;
  const delta = previous ? latest.progress - previous.progress : null;
  const newestFirst = [...entries].reverse();

  return (
    <div className="history">
      <h3>Update history <span className="history-count">{entries.length} {entries.length === 1 ? "entry" : "entries"}</span></h3>

      {previous && (
        <div className="history-change">
          <strong>Since the previous update ({formatDate(previous.date)}):</strong>{" "}
          progress {previous.progress}% to {latest.progress}% ({signed(delta)} points)
          {previous.status !== latest.status && (<>, status changed from <StatusBadge status={previous.status} /> to <StatusBadge status={latest.status} /></>)}
        </div>
      )}

      <Trend entries={entries} />

      <div className="history-list">
        {newestFirst.map((e, i) => {
          const older = newestFirst[i + 1];
          const d = older ? e.progress - older.progress : null;
          return (
            <div className="history-entry" key={e.date + "-" + i}>
              <div className="history-head">
                <strong>{formatDate(e.date)}</strong>
                <StatusBadge status={e.status} />
                <span>{e.progress}%{d !== null && <span className={"delta " + (d > 0 ? "up" : d < 0 ? "down" : "")}> ({signed(d)})</span>}</span>
                <span className="history-conf">Confidence: {e.confidence}</span>
              </div>
              {e.update && <div className="history-text"><em>Accomplishments:</em> {e.update}</div>}
              {e.risk && <div className="history-text"><em>Risks / blockers:</em> {e.risk}</div>}
              {e.next && <div className="history-text"><em>Next steps:</em> {e.next}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
