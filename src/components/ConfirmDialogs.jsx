import { useState } from "react";
import Modal from "./Modal.jsx";

export function DeleteDialog({ objective, onConfirm, onClose }) {
  return (
    <Modal open={Boolean(objective)} onClose={onClose}>
      {objective && (
        <>
          <h2>Delete objective?</h2>
          <p className="dialog-text">
            Delete {objective.id} ({objective.title})? This cannot be undone.
          </p>
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onClose}>Cancel</button>
            <button type="button" className="danger" onClick={() => onConfirm(objective)}>Delete</button>
          </div>
        </>
      )}
    </Modal>
  );
}

function UnlockForm({ onUnlock, onClose }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const ok = await onUnlock(value);
    if (!ok) { setError("Wrong password."); setBusy(false); }
  }

  return (
    <form onSubmit={submit}>
      <h2>Unlock editing</h2>
      <p className="dialog-text">Enter the edit password to add, update or delete objectives.</p>
      <input type="password" autoComplete="off" autoFocus placeholder="Edit password" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="form-error">{error}</div>
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="primary" disabled={busy}>Unlock</button>
      </div>
    </form>
  );
}

export function UnlockDialog({ open, onUnlock, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      {open && <UnlockForm onUnlock={onUnlock} onClose={onClose} />}
    </Modal>
  );
}
