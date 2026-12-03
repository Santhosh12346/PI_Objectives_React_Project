/**
 * PI Objectives - backend that stores data in THIS Google Sheet.
 * Paste this whole file into: Google Sheet > Extensions > Apps Script.
 * Then deploy it as a Web app (see README, step 1).
 */

// >>> CHANGE THIS to the edit password. Leave '' (empty) to let everyone edit. <<<
const EDIT_PASSWORD = 'CHANGE-ME-PASSWORD';

const SHEET_NAME = 'Objectives';
const HISTORY_SHEET = 'History';
const HISTORY_HEADERS = ['hid', 'key', 'id', 'date', 'status', 'progress', 'confidence',
                         'update', 'risk', 'next'];
const HEADERS = ['key', 'id', 'title', 'owner', 'status', 'progress', 'confidence',
                 'target', 'update', 'risk', 'next', 'updated'];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, sh.getMaxRows(), HEADERS.length).setNumberFormat('@'); // keep everything as text
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function getHistorySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HISTORY_SHEET);
  if (!sh) {
    sh = ss.insertSheet(HISTORY_SHEET);
    sh.getRange(1, 1, sh.getMaxRows(), HISTORY_HEADERS.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, HISTORY_HEADERS.length).setValues([HISTORY_HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Every history row for one objective, oldest first
function readHistory_(key) {
  const sh = getHistorySheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, HISTORY_HEADERS.length).getValues();
  return values
    .filter(function (row) { return row[1] === key; })
    .map(function (row) {
      const o = {};
      HISTORY_HEADERS.forEach(function (h, i) { o[h] = row[i]; });
      o.progress = Number(o.progress) || 0;
      return o;
    })
    .sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; });
}

// Add one snapshot row to the History tab
function appendHistory_(key, o, dateIso) {
  const sh = getHistorySheet_();
  const next = Math.max(2, sh.getLastRow() + 1);
  sh.getRange(next, 1, 1, HISTORY_HEADERS.length).setNumberFormat('@').setValues([[
    Utilities.getUuid(), key, o.id, dateIso, o.status, o.progress, o.confidence,
    o.update, o.risk, o.next
  ]]);
}

function deleteHistory_(key) {
  const sh = getHistorySheet_();
  const last = sh.getLastRow();
  if (last < 2) return;
  const keys = sh.getRange(2, 2, last - 1, 1).getValues();
  for (let i = keys.length - 1; i >= 0; i--) {   // bottom up so row numbers stay valid
    if (keys[i][0] === key) sh.deleteRow(i + 2);
  }
}

function readAll_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  return values
    .filter(function (row) { return row[0] !== ''; })
    .map(function (row) {
      const o = {};
      HEADERS.forEach(function (h, i) { o[h] = row[i]; });
      o.progress = Number(o.progress) || 0;
      return o;
    });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function passwordOk_(p) {
  return EDIT_PASSWORD === '' || p === EDIT_PASSWORD;
}

function clean_(input) {
  const pick = function (v, max) { return String(v == null ? '' : v).slice(0, max); };
  const oneOf = function (v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; };
  return {
    id: pick(input.id, 60).trim(),
    title: pick(input.title, 300).trim(),
    owner: pick(input.owner, 120).trim(),
    status: oneOf(input.status, ['green', 'amber', 'red'], 'green'),
    progress: Math.max(0, Math.min(100, Number(input.progress) || 0)),
    confidence: oneOf(input.confidence, ['High', 'Medium', 'Low'], 'Medium'),
    target: pick(input.target, 200),
    update: pick(input.update, 4000),
    risk: pick(input.risk, 4000),
    next: pick(input.next, 4000)
  };
}

// Read: returns all objectives
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'history') {
    return json_({ history: readHistory_(String(e.parameter.key || '')) });
  }
  const sh = getSheet_();
  return json_({ objectives: readAll_(sh), passwordRequired: EDIT_PASSWORD !== '' });
}

// Write: save / delete / check
function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'bad_request' }); }

  if (req.action === 'check') return json_({ ok: passwordOk_(req.password) });
  if (!passwordOk_(req.password)) return json_({ error: 'bad_password' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getSheet_();
    const all = readAll_(sh);

    if (req.action === 'save') {
      const o = clean_(req.objective || {});
      if (!o.id || !o.title) return json_({ error: 'missing_fields' });
      const key = req.objective.key || '';
      const dup = all.some(function (x) { return String(x.id).toLowerCase() === o.id.toLowerCase() && x.key !== key; });
      if (dup) return json_({ error: 'duplicate' });

      const rowValues = function (k) {
        return [k, o.id, o.title, o.owner, o.status, o.progress, o.confidence,
                o.target, o.update, o.risk, o.next, new Date().toISOString()];
      };

      if (key) {
        const idx = all.findIndex(function (x) { return x.key === key; });
        if (idx < 0) return json_({ error: 'not_found' });
        // all[] skips blank rows, so find the real sheet row by key
        const keys = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        let rowNo = -1;
        for (let i = 0; i < keys.length; i++) { if (keys[i][0] === key) { rowNo = i + 2; break; } }
        sh.getRange(rowNo, 1, 1, HEADERS.length).setValues([rowValues(key)]);
        if (req.recordHistory !== false) {
          // First recorded update of an older objective: keep what it looked like before as the starting point
          if (readHistory_(key).length === 0) {
            const before = all[idx];
            appendHistory_(key, before, before.updated || new Date().toISOString());
          }
          appendHistory_(key, o, new Date().toISOString());
        }
        return json_({ key: key });
      }
      const newKey = Utilities.getUuid();
      const next = Math.max(2, sh.getLastRow() + 1);
      sh.getRange(next, 1, 1, HEADERS.length).setNumberFormat('@').setValues([rowValues(newKey)]);
      appendHistory_(newKey, o, new Date().toISOString());
      return json_({ key: newKey });
    }

    if (req.action === 'delete') {
      if (sh.getLastRow() < 2) return json_({ ok: true });
      const keys = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (let i = 0; i < keys.length; i++) {
        if (keys[i][0] === req.key) { sh.deleteRow(i + 2); break; }
      }
      deleteHistory_(req.key);
      return json_({ ok: true });
    }

    return json_({ error: 'bad_request' });
  } finally {
    lock.releaseLock();
  }
}
