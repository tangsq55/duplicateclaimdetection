// The testing database: one SQLite file, test-data/test.db (not on GitHub). preview-server.js keeps the shared test
// data here: the projects and tasks saved from edit mode, and the staff accounts and teams from the admin page.
// It starts as a copy of js/data.js; data.js itself is never changed. Uses Node's own SQLite (node:sqlite): nothing to install.
//
//   node db/test-db.js           what is in it
//   node db/test-db.js --reset   start again from js/data.js (every change saved in it is lost)
//
// Open test-data/test.db with any SQLite viewer to look inside. The pages still get the same shapes as before
// (window.SHARED and window.DIR_SAVED), so nothing in the browser changed.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'test-data', 'test.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS teams (
  k      TEXT PRIMARY KEY,               -- the team's name
  label  TEXT,                           -- longer name on the chips, when it says more
  colour TEXT NOT NULL,
  note   TEXT,
  prev   TEXT NOT NULL DEFAULT '[]',     -- names it had before (JSON), so old tasks follow a rename
  extra  TEXT,                           -- anything else the page keeps on a team (JSON)
  sort   INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS areas (
  team TEXT NOT NULL REFERENCES teams(k) ON UPDATE CASCADE ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL,
  PRIMARY KEY (team, name));
CREATE TABLE IF NOT EXISTS staff (
  id    TEXT PRIMARY KEY CHECK (id GLOB 'E[0-9][0-9][0-9]*'),   -- employee number, e.g. E123
  name  TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  team  TEXT REFERENCES teams(k) ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED,   -- NULL: no team
  role  TEXT NOT NULL CHECK (role IN ('admin', 'user')),
  photo TEXT,                            -- small picture as a data: URL
  prev  TEXT NOT NULL DEFAULT '[]',
  extra TEXT,
  sort  INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS projects (
  id       TEXT PRIMARY KEY,
  cust     TEXT, pm TEXT,
  done     INTEGER,                      -- phases complete, 0 to 7
  status   TEXT,                         -- ontrack, risk or delayed
  forecast TEXT, slip INTEGER,
  name     TEXT, sector TEXT, model TEXT, po TEXT,
  plan     TEXT, fc TEXT, disc TEXT,     -- JSON: phase windows and design progress
  extra    TEXT,                         -- JSON: sample, demo and anything else
  sort     INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tasks (
  n       INTEGER PRIMARY KEY,           -- its place in the list
  team    TEXT, pic TEXT, area TEXT,
  project TEXT, phase TEXT, due TEXT,
  high    INTEGER NOT NULL DEFAULT 0,    -- high priority
  ok      INTEGER NOT NULL DEFAULT 0,    -- completed
  task    TEXT);
`;

const PROJECT_COLS = ['id', 'cust', 'pm', 'done', 'status', 'forecast', 'slip', 'name', 'sector', 'model', 'po'];
const PROJECT_JSON = ['plan', 'fc', 'disc'];
const j = v => v == null ? null : JSON.stringify(v);
const pj = (v, d) => { if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } };
const nz = v => v === undefined || v === '' ? null : v;
const rest = (o, keys) => { const r = { ...o }; keys.forEach(k => delete r[k]); return Object.keys(r).length ? r : null; };

// js/data.js as the browser sees it, with the staff list directory.js would start from and data.js's fingerprint
function fromDataJs() {
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  const ctx = vm.createContext({ localStorage: store, sessionStorage: store, console });
  ctx.window = ctx;
  for (const f of ['js/data.js', 'js/edit-load.js', 'js/directory.js'])
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  const got = vm.runInContext('({ PIPELINE, TASKS, sig: window.DATA_SIG, dir: window.DIR.data })', ctx);
  return JSON.parse(JSON.stringify(got));
}

function open() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  const meta = {
    get: k => { const r = db.prepare('SELECT value FROM meta WHERE key = ?').get(k); return r ? r.value : null; },
    set: (k, v) => db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, String(v)),
  };
  const tx = fn => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

  /* ---- projects and tasks (edit mode) ---- */
  function putWork(pipeline, tasks) {
    db.exec('DELETE FROM tasks; DELETE FROM projects;');
    const ip = db.prepare(`INSERT INTO projects (${[...PROJECT_COLS, ...PROJECT_JSON, 'extra', 'sort'].join(', ')}) VALUES (${Array(PROJECT_COLS.length + PROJECT_JSON.length + 2).fill('?').join(', ')})`);
    pipeline.forEach((p, i) => ip.run(...PROJECT_COLS.map(k => nz(p[k])), ...PROJECT_JSON.map(k => j(p[k])), j(rest(p, [...PROJECT_COLS, ...PROJECT_JSON])), i));
    const it = db.prepare('INSERT INTO tasks (n, team, pic, area, project, phase, due, high, ok, task) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    tasks.forEach((r, i) => it.run(i, nz(r[0]), nz(r[1]), nz(r[2]), nz(r[3]), nz(r[4]), nz(r[5]), r[6] ? 1 : 0, r[7] ? 1 : 0, nz(r[8])));
  }
  function getWork() {
    const pipeline = db.prepare('SELECT * FROM projects ORDER BY sort').all().map(r => {
      const p = {};
      PROJECT_COLS.forEach(k => { if (r[k] != null) p[k] = r[k]; });
      PROJECT_JSON.forEach(k => { if (r[k] != null) p[k] = pj(r[k]); });
      return Object.assign(p, pj(r.extra, {}));
    });
    const tasks = db.prepare('SELECT * FROM tasks ORDER BY n').all().map(r => [r.team ?? '', r.pic ?? '', r.area ?? '', r.project ?? '', r.phase ?? '', r.due ?? '', r.high, r.ok, r.task ?? '']);
    return { pipeline, tasks };
  }

  /* ---- staff accounts and teams (admin page) ---- */
  function putDir(staff, teams) {
    db.exec('DELETE FROM staff; DELETE FROM areas; DELETE FROM teams;');
    const iT = db.prepare('INSERT INTO teams (k, label, colour, note, prev, extra, sort) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const iA = db.prepare('INSERT INTO areas (team, name, sort) VALUES (?, ?, ?)');
    teams.forEach((t, i) => {
      iT.run(t.k, nz(t.label), t.c, nz(t.note), j(t.prev || []), j(rest(t, ['k', 'label', 'c', 'note', 'prev', 'areas'])), i);
      (t.areas || []).forEach((a, n) => iA.run(t.k, a, n));
    });
    const iS = db.prepare('INSERT INTO staff (id, name, email, team, role, photo, prev, extra, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    staff.forEach((s, i) => iS.run(s.id, s.name, nz(s.email), nz(s.team), s.role, nz(s.photo), j(s.prev || []), j(rest(s, ['id', 'name', 'email', 'team', 'role', 'photo', 'prev'])), i));
  }
  function getDir() {
    const areas = {};
    db.prepare('SELECT * FROM areas ORDER BY team, sort').all().forEach(a => (areas[a.team] = areas[a.team] || []).push(a.name));
    const teams = db.prepare('SELECT * FROM teams ORDER BY sort').all().map(r => {
      const t = { k: r.k };
      if (r.label != null) t.label = r.label;
      t.c = r.colour; t.areas = areas[r.k] || [];
      if (r.note != null) t.note = r.note;
      return Object.assign(t, pj(r.extra, {}), { prev: pj(r.prev, []) });
    });
    const staff = db.prepare('SELECT * FROM staff ORDER BY sort').all().map(r => {
      const s = { id: r.id, name: r.name };
      if (r.email != null) s.email = r.email;
      s.team = r.team ?? ''; s.role = r.role;
      if (r.photo != null) s.photo = r.photo;
      return Object.assign(s, pj(r.extra, {}), { prev: pj(r.prev, []) });
    });
    return { staff, teams };
  }

  // start a store again from data.js
  function seed(which) {
    const d = fromDataJs();
    tx(() => {
      if (which !== 'dir') { putWork(d.PIPELINE, d.TASKS); meta.set('shared.rev', 0); meta.set('shared.sig', d.sig); meta.set('shared.savedAt', ''); }
      if (which !== 'shared') { putDir(d.dir.staff, d.dir.teams); meta.set('dir.rev', 0); meta.set('dir.savedAt', ''); }
      meta.set('seededFrom', d.sig);
    });
  }
  if (meta.get('shared.rev') == null) seed();
  // nothing saved yet but data.js has changed: take the new one (no change is lost)
  else if (+meta.get('shared.rev') === 0 && +meta.get('dir.rev') === 0 && meta.get('seededFrom') !== fromDataJs().sig) seed();

  const STORE = {
    // what the page reads: null until something is saved (the page then uses data.js, which is the same)
    shared: {
      read() {
        const rev = +meta.get('shared.rev'); if (!rev) return null;
        return { v: 2, sig: meta.get('shared.sig'), ...getWork(), rev, savedAt: meta.get('shared.savedAt') };
      },
      ok: d => Array.isArray(d.pipeline) && Array.isArray(d.tasks), need: 'pipeline and tasks',
      write(d) {
        return tx(() => {
          putWork(d.pipeline, d.tasks);
          const rev = +meta.get('shared.rev') + 1;
          meta.set('shared.rev', rev); meta.set('shared.sig', d.sig || ''); meta.set('shared.savedAt', new Date().toISOString());
          return rev;
        });
      },
    },
    dir: {
      read() {
        const rev = +meta.get('dir.rev'); if (!rev) return null;
        return { v: 1, ...getDir(), rev, savedAt: meta.get('dir.savedAt') };
      },
      ok: d => Array.isArray(d.staff) && Array.isArray(d.teams), need: 'staff and teams',
      write(d) {
        return tx(() => {
          putDir(d.staff, d.teams);
          const rev = +meta.get('dir.rev') + 1;
          meta.set('dir.rev', rev); meta.set('dir.savedAt', new Date().toISOString());
          return rev;
        });
      },
    },
  };
  for (const k of ['shared', 'dir']) {
    STORE[k].rev = () => +meta.get(k + '.rev');
    STORE[k].reset = () => seed(k);
  }
  return { db, STORE, seed, file: FILE };
}

module.exports = { open };

// run on its own: show what is in it, or start again
if (require.main === module) {
  const { db, seed } = open();
  if (process.argv.includes('--reset')) { seed(); console.log('Started again from js/data.js.'); }
  const n = t => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  const m = k => (db.prepare('SELECT value FROM meta WHERE key = ?').get(k) || {}).value;
  console.log(`Testing database: ${path.relative(ROOT, FILE)}`);
  console.log(`  projects ${n('projects')}, tasks ${n('tasks')} (${db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE ok = 0').get().n} open)` +
    `  saves: ${m('shared.rev')}${m('shared.savedAt') ? ', last ' + m('shared.savedAt') : ''}`);
  console.log(`  staff ${n('staff')} (${db.prepare("SELECT COUNT(*) AS n FROM staff WHERE role = 'admin'").get().n} admin), teams ${n('teams')}, work areas ${n('areas')}` +
    `  saves: ${m('dir.rev')}${m('dir.savedAt') ? ', last ' + m('dir.savedAt') : ''}`);
  db.close();
}
