/*
 * Data layer.
 *
 * With VITE_SCRIPT_URL set, objectives are stored in a Google Sheet through the Apps Script web app
 * in apps-script/Code.gs and shared by everybody who opens the site.
 *
 * Without it the app runs in demo mode: data stays in this browser only.
 */

const SCRIPT_URL = import.meta.env.VITE_SCRIPT_URL || "";

export const sharedMode = Boolean(SCRIPT_URL);

/* ---------- Google Sheet (Apps Script) ---------- */

const ERRORS = {
  bad_password: "Wrong edit password.",
  duplicate: "This Objective ID already exists.",
  missing_fields: "Objective ID and Objective are required.",
  not_found: "That objective no longer exists. Refresh the page.",
  bad_request: "The server did not understand the request.",
};

async function post(body) {
  // No custom headers on purpose: a plain text POST needs no CORS preflight, which Apps Script cannot answer.
  const response = await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify(body) });
  if (!response.ok) throw new Error("Request failed (" + response.status + ")");
  const data = await response.json();
  if (data.error) throw new Error(ERRORS[data.error] || data.error);
  return data;
}

function fromRow(r) {
  return {
    key: r.key,
    id: String(r.id),
    title: String(r.title),
    owner: String(r.owner),
    status: r.status,
    progress: Number(r.progress) || 0,
    confidence: r.confidence,
    target: String(r.target || ""),
    update: String(r.update || ""),
    risk: String(r.risk || ""),
    next: String(r.next || ""),
    updated: r.updated ? new Date(r.updated).toLocaleDateString() : "",
  };
}

/* ---------- Demo mode (this browser only) ---------- */

const LS_KEY = "pi-objectives-demo";
const LS_HISTORY_KEY = "pi-objectives-demo-history";

function localHistoryRead() {
  try { return JSON.parse(localStorage.getItem(LS_HISTORY_KEY)) || []; } catch { return []; }
}

function localHistoryWrite(list) {
  try { localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

function snapshot(o, date) {
  return {
    date, status: o.status, progress: Number(o.progress) || 0, confidence: o.confidence,
    update: o.update || "", risk: o.risk || "", next: o.next || "",
  };
}

function localRead() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; }
}

function localWrite(list) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

/* ---------- public API ---------- */

/** Resolves { objectives, passwordRequired }. */
export async function listObjectives() {
  if (!sharedMode) return { objectives: localRead(), passwordRequired: false };
  const response = await fetch(SCRIPT_URL);
  if (!response.ok) throw new Error("Request failed (" + response.status + ")");
  const data = await response.json();
  if (!data.objectives) throw new Error("Unexpected answer from the Google Apps Script. Check the web app URL and that access is set to Anyone.");
  return { objectives: data.objectives.map(fromRow), passwordRequired: Boolean(data.passwordRequired) };
}

/** Resolves true if the password is right. */
export async function checkPassword(password) {
  if (!sharedMode) return true;
  try {
    return (await post({ action: "check", password })).ok === true;
  } catch {
    return false;
  }
}

/** Create (objective.key empty) or update. Returns the saved key. */
export async function saveObjective(objective, password, recordHistory = true) {
  if (!sharedMode) {
    const list = localRead();
    if (list.some((x) => x.id.toLowerCase() === objective.id.toLowerCase() && x.key !== objective.key)) {
      throw new Error("This Objective ID already exists.");
    }
    const saved = { ...objective, updated: new Date().toLocaleDateString() };
    const now = new Date().toISOString();
    const history = localHistoryRead();
    if (saved.key) {
      const i = list.findIndex((x) => x.key === saved.key);
      if (recordHistory) {
        if (i >= 0 && !history.some((h) => h.key === saved.key)) {
          history.push({ key: saved.key, ...snapshot(list[i], now) });
        }
        history.push({ key: saved.key, ...snapshot(saved, now) });
      }
      if (i >= 0) list[i] = saved; else list.push(saved);
    } else {
      saved.key = "k" + Date.now();
      list.push(saved);
      history.push({ key: saved.key, ...snapshot(saved, now) });
    }
    localWrite(list);
    localHistoryWrite(history);
    return saved.key;
  }
  return (await post({ action: "save", password, objective, recordHistory })).key;
}

export async function deleteObjective(key, password) {
  if (!sharedMode) {
    localWrite(localRead().filter((x) => x.key !== key));
    localHistoryWrite(localHistoryRead().filter((h) => h.key !== key));
    return;
  }
  await post({ action: "delete", password, key });
}

/** Update history for one objective, oldest first. */
export async function listHistory(key) {
  if (!sharedMode) {
    return localHistoryRead().filter((h) => h.key === key).sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  const response = await fetch(SCRIPT_URL + "?action=history&key=" + encodeURIComponent(key));
  if (!response.ok) throw new Error("Request failed (" + response.status + ")");
  const data = await response.json();
  if (!data.history) throw new Error("History is not available. Update the Apps Script code and deploy a new version (see README).");
  return data.history.map((h) => ({
    date: h.date,
    status: h.status,
    progress: Number(h.progress) || 0,
    confidence: h.confidence,
    update: String(h.update || ""),
    risk: String(h.risk || ""),
    next: String(h.next || ""),
  }));
}
