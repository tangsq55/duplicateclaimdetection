// Local preview with auto refresh.
// Run:  node preview-server.js   then open http://localhost:5500 once.
// Whenever a file in this folder changes, the open tab reloads itself, so no new tab is needed.
// It listens on all network cards, so people on the office network can open http://<this PC's IP>:5500.
// Hidden files and folders (.git and the like) are never served.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = 5500;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const RELOAD = `<script>new EventSource('/__reload').onmessage=()=>location.reload();</script>`;
const clients = new Set();

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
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
  if (!name || name.startsWith('.') || name.startsWith('.git')) return;
  clearTimeout(timer);
  timer = setTimeout(() => { for (const c of clients) c.write('data: reload\n\n'); }, 150);
});
