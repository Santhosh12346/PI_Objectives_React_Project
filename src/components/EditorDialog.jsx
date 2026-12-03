import { useState } from "react";
import Modal from "./Modal.jsx";

function nextObjectiveId(objectives) {
  let n = 1;
  const ids = new Set(objectives.map((o) => o.id.toLowerCase()));
  while (ids.has("pi-obj-" + String(n).padStart(2, "0"))) n++;
  return "PI-OBJ-" + String(n).padStart(2, "0");
}

/* `objective` is null when adding. Remounted per use via `key`, so the form always starts fresh. */
function Form({ objective, objectives, onSave, onClose }) {
  const [f, setF] = useState(() => ({
    key: objective?.key || "",
    id: objective?.id || nextObjectiveId(objectives),
    owner: objective?.owner || "",
    title: objective?.title || "",
    status: objective?.status || "green",
    progress: objective?.progress ?? 0,
    confidence: objective?.confidence || "High",
    target: objective?.target || "",
    update: objective?.update || "",
    risk: objective?.risk || "",
    next: objective?.next || "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [recordHistory, setRecordHistory] = useState(true);

  const set = (name) => (e) => setF((prev) => ({ ...prev, [name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    const id = f.id.trim();
    if (objectives.some((o) => o.id.toLowerCase() === id.toLowerCase() && o.key !== f.key)) {
      setError("This Objective ID already exists.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...f,
        id,
        owner: f.owner.trim(),
        title: f.title.trim(),
        target: f.target.trim(),
        progress: Math.max(0, Math.min(100, Number(f.progress) || 0)),
      }, recordHistory);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <h2>{objective ? "Update PI Objective" : "Add PI Objective"}</h2>
      <form onSubmit={submit}>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="f-id">Objective ID</label>
            <input id="f-id" required value={f.id} onChange={set("id")} />
          </div>
          <div className="form-group">
            <label htmlFor="f-owner">Owner / Team</label>
            <input id="f-owner" required value={f.owner} onChange={set("owner")} />
          </div>
          <div className="form-group full">
            <label htmlFor="f-title">Objective</label>
            <input id="f-title" required value={f.title} onChange={set("title")} />
          </div>
          <div className="form-group">
            <label htmlFor="f-status">RAG Status</label>
            <select id="f-status" value={f.status} onChange={set("status")}>
              <option value="green">On Track</option>
              <option value="amber">At Risk</option>
              <option value="red">Off Track</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="f-progress">Progress %</label>
            <input id="f-progress" type="number" min="0" max="100" required value={f.progress} onChange={set("progress")} />
          </div>
          <div className="form-group">
            <label htmlFor="f-conf">Confidence</label>
            <select id="f-conf" value={f.confidence} onChange={set("confidence")}>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="f-target">Target</label>
            <input id="f-target" placeholder="Iteration 5 / PI End" value={f.target} onChange={set("target")} />
          </div>
          <div className="form-group full">
            <label htmlFor="f-update">Status Update / Accomplishments</label>
            <textarea id="f-update" rows="2" value={f.update} onChange={set("update")} />
          </div>
          <div className="form-group full">
            <label htmlFor="f-risk">Risks / Blockers</label>
            <textarea id="f-risk" rows="2" value={f.risk} onChange={set("risk")} />
          </div>
          <div className="form-group full">
            <label htmlFor="f-next">Next Steps</label>
            <textarea id="f-next" rows="2" value={f.next} onChange={set("next")} />
          </div>
        </div>
        {objective && (
          <label className="history-check">
            <input type="checkbox" checked={recordHistory} onChange={(e) => setRecordHistory(e.target.checked)} />
            Record this update in the history (untick only to fix a typo)
          </label>
        )}
        <div className="form-error">{error}</div>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={saving}>{saving ? "Saving..." : "Save Objective"}</button>
        </div>
      </form>
    </>
  );
}

export default function EditorDialog({ state, objectives, onSave, onClose }) {
  /* state: null (closed) | { objective: obj | null, nonce } */
  return (
    <Modal open={Boolean(state)} onClose={onClose}>
      {state && (
        <Form key={state.nonce} objective={state.objective} objectives={objectives} onSave={onSave} onClose={onClose} />
      )}
    </Modal>
  );
}
