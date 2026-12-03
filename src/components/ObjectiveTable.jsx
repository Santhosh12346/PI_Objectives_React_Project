import { useEffect } from "react";
import StatusBadge from "./StatusBadge.jsx";

export default function ObjectiveTable({
  rows, total, canWrite, highlightKey, onDetail, onEdit, onDelete, containerRef,
}) {
  useEffect(() => {
    if (!highlightKey) return;
    const el = document.getElementById("objective-" + highlightKey);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightKey, rows]);

  return (
    <section className="table-container" ref={containerRef}>
      <table>
        <thead>
          <tr>
            <th>Objective</th>
            <th>Owner / Team</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Confidence</th>
            <th>Target</th>
            <th>Last Updated</th>
            {canWrite && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={canWrite ? 8 : 7} className="no-results">
                {total
                  ? "No PI objectives match the current filter."
                  : canWrite
                    ? "No objectives yet. Click + Add Objective to create the first one."
                    : "No objectives have been added yet."}
              </td>
            </tr>
          )}
          {rows.map((o) => {
            const progress = Math.max(0, Math.min(100, Number(o.progress) || 0));
            return (
              <tr
                key={o.key}
                id={"objective-" + o.key}
                className={highlightKey === o.key ? "objective-highlight" : ""}
              >
                <td>
                  <a
                    href={"#objective-" + o.key}
                    className="objective-link"
                    onClick={(e) => { e.preventDefault(); onDetail(o); }}
                  >
                    {o.id}
                  </a>
                  <span className="objective-name" title={o.title}>{o.title}</span>
                </td>
                <td>{o.owner}</td>
                <td><StatusBadge status={o.status} /></td>
                <td className="progress-wrapper">
                  <span className="progress-bar">
                    <span className="progress-value" style={{ display: "block", width: progress + "%" }} />
                  </span>
                  {progress}%
                </td>
                <td>{o.confidence}</td>
                <td>{o.target}</td>
                <td>{o.updated}</td>
                {canWrite && (
                  <td className="actions">
                    <button type="button" className="secondary" onClick={() => onEdit(o)}>Update</button>{" "}
                    <button type="button" className="danger" onClick={() => onDelete(o)}>Delete</button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
