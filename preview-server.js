// Local preview with auto refresh.
// Run:  node preview-server.js   then open http://localhost:5500 once.
// Whenever a file in this folder changes, the open tab reloads itself, so no new tab is needed.
// It listens on all network cards, so people on the office network can open http://<this PC's IP>:5500.
// Hidden files and folders (.git and the like) are never served.
// Shared test data: edit mode saves its projects and tasks here (test-data/edits.json), for everyone who opens the
// dashboard to see; data.js is never changed. /__shared.js hands it to the page, POST /__shared saves, DELETE clears.
// The same for the staff accounts and teams the admin page manages: test-data/directory.json, /__dir.js and /__dir.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = 5500;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const RELOAD = `<script>new EventSource('/__reload').onmessage=()=>location.reload();</script>`;
const clients = new Set();
// each store: its file, the name the page reads it as, and what a save must hold
const STORES = {
  shared: { file: path.join(ROOT, 'test-data', 'edits.json'), glob: 'SHARED', ok: d => Array.isArray(d.pipeline) && Array.isArray(d.tasks), need: 'pipeline and tasks' },
  dir: { file: path.join(ROOT, 'test-data', 'directory.json'), glob: 'DIR_SAVED', ok: d => Array.isArray(d.staff) && Array.isArray(d.teams), need: 'staff and teams' },
};
const readStore = st => { try { return JSON.parse(fs.readFileSync(st.file, 'utf8')); } catch (e) { return null; } };
function shared(req, res, st) {
  const STORE = st.file;
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (req.method === 'DELETE') { fs.rm(STORE, { force: true }, () => send(200, { rev: 0 })); return; }
  if (req.method !== 'POST') return send(405, { error: 'POST or DELETE' });
  let body = '';
  req.on('data', c => { body += c; if (body.length > 4e6) { send(413, { error: 'Too big' }); req.destroy(); } });
  req.on('end', () => {
    let m; try { m = JSON.parse(body); } catch (e) { return send(400, { error: 'Not JSON' }); }
    const d = m && m.data;
    if (!d || !st.ok(d)) return send(400, { error: 'Needs ' + st.need });
    // someone else saved since this page loaded: theirs is kept, this save is turned back
    const cur = readStore(st), rev = cur ? cur.rev || 0 : 0;
    if ((m.base || 0) !== rev) return send(409, { rev });
    const out = { ...d, rev: rev + 1, savedAt: new Date().toISOString() };
    fs.mkdirSync(path.dirname(STORE), { recursive: true });
    fs.writeFile(STORE, JSON.stringify(out), e => e ? send(500, { error: 'Could not write' }) : send(200, { rev: out.rev }));
  });
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const m = url.match(/^\/__(shared|dir)(\.js)?$/);
  if (m) {
    const st = STORES[m[1]];
    if (!m[2]) return shared(req, res, st);
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('window.' + st.glob + ' = ' + JSON.stringify(readStore(st)).replace(/</g, '\\u003c') + ';');
  }
  const file = path.join(ROOT, url === '/' ? 'project-dashboard.html' : url);
  const rel = path.relative(ROOT, file);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(p => p.startsWith('.'))) {
    res.writeHead(403); return res.end();
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (ext === '.html') data = data.toString().replace('</body>', RELOAD + '</body>');
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => console.log(`Preview: http://localhost:${PORT} (office network: http://<this PC's IP>:${PORT})`));

// Tell open tabs to reload when a file changes (debounced: editors save in several steps).
let timer;
fs.watch(ROOT, { recursive: true }, (event, name) => {   // recursive: css/ and js/ too
  if (!name || name.startsWith('.') || name.startsWith('test-data')) return;   // a save to the test data doesn't reload everyone's tab
  clearTimeout(timer);
  timer = setTimeout(() => { for (const c of clients) c.write('data: reload\n\n'); }, 150);
});
