// Local preview with auto refresh.
// Run:  node preview-server.js   then open http://localhost:5500 once.
// Whenever a file in this folder changes, the open tab reloads itself, so no new tab is needed.
// It listens on all network cards, so people on the office network can open http://<this PC's IP>:5500.
// Hidden files and folders (.git and the like) are never served.
// Shared test data lives in the testing database, test-data/test.db (db/test-db.js): the projects and tasks edit mode
// saves, for everyone who opens the dashboard to see (data.js is never changed): /__shared.js hands them to the page,
// POST /__shared saves, DELETE starts again from data.js. The same for the staff accounts and teams the admin page
// manages: /__dir.js and /__dir. The test-data and db folders are never served.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = 5500;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const RELOAD = `<script>new EventSource('/__reload').onmessage=()=>location.reload();</script>`;
const clients = new Set();
const DB = require('./db/test-db.js').open();
// each store: the name the page reads it as, and how the database reads, checks and saves it
const STORES = { shared: { glob: 'SHARED', ...DB.STORE.shared }, dir: { glob: 'DIR_SAVED', ...DB.STORE.dir } };
const readStore = st => st.read();
function shared(req, res, st) {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (req.method === 'DELETE') { try { st.reset(); send(200, { rev: 0 }); } catch (e) { send(500, { error: 'Could not start again' }); } return; }
  if (req.method !== 'POST') return send(405, { error: 'POST or DELETE' });
  let body = '';
  req.on('data', c => { body += c; if (body.length > 4e6) { send(413, { error: 'Too big' }); req.destroy(); } });
  req.on('end', () => {
    let m; try { m = JSON.parse(body); } catch (e) { return send(400, { error: 'Not JSON' }); }
    const d = m && m.data;
    if (!d || !st.ok(d)) return send(400, { error: 'Needs ' + st.need });
    // someone else saved since this page loaded: theirs is kept, this save is turned back
    const rev = st.rev();
    if ((m.base || 0) !== rev) return send(409, { rev });
    // the database checks it too (employee numbers, unique names, roles, teams that exist)
    try { send(200, { rev: st.write(d) }); } catch (e) { send(400, { error: 'Does not fit the database: ' + e.message }); }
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
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(p => p.startsWith('.')) || /^(test-data|db)$/i.test(rel.split(path.sep)[0])) {
    res.writeHead(403); return res.end();
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (ext === '.html') data = data.toString().replace('</body>', RELOAD + '</body>');
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => console.log(`Preview: http://localhost:${PORT} (office network: http://<this PC's IP>:${PORT})\nTesting database: ${path.relative(ROOT, DB.file)}`));

// Tell open tabs to reload when a file changes (debounced: editors save in several steps).
let timer;
fs.watch(ROOT, { recursive: true }, (event, name) => {   // recursive: css/ and js/ too
  if (!name || name.startsWith('.') || name.startsWith('test-data')) return;   // a save to the test data doesn't reload everyone's tab
  clearTimeout(timer);
  timer = setTimeout(() => { for (const c of clients) c.write('data: reload\n\n'); }, 150);
});
