import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkPassword, deleteObjective, listObjectives, saveObjective, sharedMode } from "./api.js";
import KpiBar from "./components/KpiBar.jsx";
import ObjectiveTable from "./components/ObjectiveTable.jsx";
import EditorDialog from "./components/EditorDialog.jsx";
import DetailDialog from "./components/DetailDialog.jsx";
import { DeleteDialog, UnlockDialog } from "./components/ConfirmDialogs.jsx";

const REFRESH_MS = 60000;

function readStoredPassword() {
  try { return sessionStorage.getItem("editPassword") || ""; } catch { return ""; }
}

export default function App() {
  const [objectives, setObjectives] = useState([]);
  const [passwordRequired, setPasswordRequired] = useState(true);
  const [banner, setBanner] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [highlightKey, setHighlightKey] = useState(null);

  const [password, setPassword] = useState(readStoredPassword);
  const [editor, setEditor] = useState(null);       // { objective, nonce }
  const [detail, setDetail] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [unlockOpen, setUnlockOpen] = useState(false);

  const tableRef = useRef(null);
  const anyDialogOpen = Boolean(editor || detail || deleting || unlockOpen);

  /* In shared mode editing needs the password; in demo mode anyone can edit. */
  const canWrite = !sharedMode || !passwordRequired || Boolean(password);

  const reload = useCallback(async () => {
    try {
      const data = await listObjectives();
      setObjectives(data.objectives);
      setPasswordRequired(data.passwordRequired);
      setBanner("");
    } catch (e) {
      setBanner("Could not load objectives: " + e.message);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (anyDialogOpen) return undefined;
    const t = setInterval(reload, REFRESH_MS);
    return () => clearInterval(t);
  }, [reload, anyDialogOpen]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return objectives.filter((o) => {
      if (filter && o.status !== filter) return false;
      if (!q) return true;
      return [o.id, o.title, o.owner].join(" ").toLowerCase().includes(q);
    });
  }, [objectives, query, filter]);

  function chooseFilter(value) {
    setFilter(value);
    setQuery("");
    setHighlightKey(null);
    if (tableRef.current) tableRef.current.scrollTop = 0;
  }

  function lock() {
    setPassword("");
    try { sessionStorage.removeItem("editPassword"); } catch { /* ignore */ }
  }

  async function unlock(value) {
    if (!(await checkPassword(value))) return false;
    setPassword(value);
    try { sessionStorage.setItem("editPassword", value); } catch { /* ignore */ }
    setUnlockOpen(false);
    return true;
  }

  async function handleSave(objective, recordHistory = true) {
    try {
      const key = await saveObjective(objective, password, recordHistory);
      setEditor(null);
      setQuery("");
      setFilter("");
      await reload();
      setHighlightKey(key);
    } catch (e) {
      if (/password/i.test(e.message)) lock();
      throw e;
    }
  }

  async function handleDelete(objective) {
    setDeleting(null);
    try {
      await deleteObjective(objective.key, password);
      await reload();
    } catch (e) {
      if (/password/i.test(e.message)) lock();
      setBanner("Could not delete: " + e.message);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="header-title">
            <h1>PI Objectives Status</h1>
            <p>Track delivery health, progress, risks and next steps across the PI</p>
          </div>
          {sharedMode && passwordRequired && !password && (
            <button type="button" className="secondary" onClick={() => setUnlockOpen(true)}>Unlock editing</button>
          )}
          {sharedMode && passwordRequired && password && (
            <button type="button" className="secondary" onClick={lock}>Lock editing</button>
          )}
          {canWrite && (
            <button type="button" className="primary" onClick={() => setEditor({ objective: null, nonce: Date.now() })}>
              + Add Objective
            </button>
          )}
        </div>
      </header>

      <main className="content">
        {!sharedMode && (
          <div className="banner">
            Demo mode: objectives are saved only in this browser. Connect the Google Sheet backend (see README) so everyone sees the same data.
          </div>
        )}
        {banner && <div className="banner">{banner}</div>}

        <KpiBar objectives={objectives} filter={filter} onFilter={chooseFilter} />

        <section className="toolbar">
          <input
            className="search"
            type="search"
            placeholder="Search objective, owner, team or Objective ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="status-filter" value={filter} onChange={(e) => chooseFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="green">On Track</option>
            <option value="amber">At Risk</option>
            <option value="red">Off Track</option>
          </select>
        </section>

        <ObjectiveTable
          rows={rows}
          total={objectives.length}
          canWrite={canWrite}
          highlightKey={highlightKey}
          containerRef={tableRef}
          onDetail={(o) => { setHighlightKey(o.key); setDetail(o); }}
          onEdit={(o) => setEditor({ objective: o, nonce: Date.now() })}
          onDelete={setDeleting}
        />

        <div className="footer">
          <span>Showing {rows.length} of {objectives.length} objectives</span>
          <span>Scroll inside the table to view additional objectives</span>
        </div>
      </main>

      <EditorDialog state={editor} objectives={objectives} onSave={handleSave} onClose={() => setEditor(null)} />
      <DetailDialog
        objective={detail}
        canWrite={canWrite}
        onClose={() => setDetail(null)}
        onUpdate={(o) => { setDetail(null); setEditor({ objective: o, nonce: Date.now() }); }}
      />
      <DeleteDialog objective={deleting} onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      <UnlockDialog open={unlockOpen} onUnlock={unlock} onClose={() => setUnlockOpen(false)} />
    </div>
  );
}
