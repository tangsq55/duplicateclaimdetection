/* Small helpers every page uses. */

/* ============ helpers ============ */
const $ = s => document.querySelector(s);
// which way the page last moved (1 down, -1 up): during a page turn the 3D page being left keeps its last
// picture instead of drawing every frame, so only one 3D scene draws at a time
let scrollDir = 0;
{ let y0 = scrollY; addEventListener('scroll', () => { const y = scrollY; if (y !== y0) scrollDir = Math.sign(y - y0); y0 = y; }, { passive: true }); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const slides = [...document.querySelectorAll('.slide')];

// The logo orange, and how to paint it in the 3D scenes.
// Those scenes are lit and then passed through a film-like tone curve (ACES), which turns a lit orange paler and
// yellower (#f69320 shows as about #edb44b). The blues, greens and red keep their hue there, so only the orange is
// corrected: orange3D(k) works the curve backwards and gives the paint that, on a surface lit with strength k
// (1.1: the floor in full light), shows on screen as the logo orange.
const ORANGE = '#f69320';
function orange3D(k) {
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
  const srgb = v => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)); };
  const mul = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  // the inverses of the curve's output and input matrices (three.js ACESFilmicToneMapping)
  const OUTi = [[.643038, .311187, .045775], [.059269, .931436, .009295], [.005962, .063929, .930118]];
  const INi = [[1.764741, -.675778, -.088963], [-.147028, 1.160252, -.013224], [-.036337, -.162436, 1.198773]];
  // the curve's middle part, solved for its input
  const fit = y => { const a = 1 - .983729 * y, b = .0245786 - .432951 * y, c = -(.000090537 + .238081 * y); return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); };
  const t = [246, 147, 32].map(lin), x = mul(INi, mul(OUTi, t).map(fit)).map(v => v * .6 / k);
  return '#' + x.map(v => srgb(v).toString(16).padStart(2, '0')).join('');
}

// A seamless tile of pale terrazzo, S pixels square, for the 3D floors: a faint cloudiness in the binder and small
// irregular chips, mostly pale greys, white and soft blues, a few of the logo orange. Anything drawn near an edge is
// drawn again across it, so the tile repeats without seams. Null-safe where a canvas cannot draw (tests).
function terrazzoTile(S, base = '#eef0f3', chips = 3400) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  if (!c || !c.createRadialGradient) return cv;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wrap = (x, y, r, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) f(x + dx, y + dy); };
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 30; i++) { const x = rnd() * S, y = rnd() * S, r = S * (.06 + .18 * rnd()), al = .025 * (.5 + rnd());
    wrap(x, y, r, (X, Y) => { const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, rnd() < .5 ? `rgba(255,255,255,${al})` : `rgba(15,44,94,${al * .6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r); }); }
  const COL = [['#d3d9e2', 30], ['#c0c8d4', 22], ['#fbfcfd', 24], ['#bccbe4', 12], ['#9fb2d4', 6], ['#6f7f9c', 3], [orange3D(1.1), 3]];
  const tot = COL.reduce((a, x) => a + x[1], 0), pickC = () => { let u = rnd() * tot; for (const [h, w] of COL) if ((u -= w) < 0) return h; return COL[0][0]; };
  for (let i = 0; i < chips; i++) {
    const x = rnd() * S, y = rnd() * S, r = S * (.0025 + .008 * Math.pow(rnd(), 2)), n = 4 + Math.floor(rnd() * 3), col = pickC(), a0 = rnd() * 6.3;
    const pts = Array.from({ length: n }, (_, k) => { const a = a0 + k / n * 6.283 + (rnd() - .5) * .8, rr = r * (.6 + .5 * rnd()); return [Math.cos(a) * rr, Math.sin(a) * rr]; });
    wrap(x, y, r * 1.2, (X, Y) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], k) => k ? c.lineTo(X + px, Y + py) : c.moveTo(X + px, Y + py)); c.closePath(); c.fill(); });
  }
  return cv;
}

// What a polished 3D floor reflects: a soft, bright room with rows of long strip lights overhead and a pale window at
// the far end. It is drawn once, blurred to suit the gloss, and kept as the floor's surroundings; as the camera moves,
// the light streaks slide across the floor as reflections do.
function softRoomEnv(renderer) {
  const T = THREE, es = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(80, 24, 80), new T.MeshBasicMaterial({ color: '#7d8796', side: T.BackSide }));
  room.position.y = 10; es.add(room);
  const glow = new T.MeshBasicMaterial({ color: new T.Color(4, 4, 4.2) }), win = new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.4, 2.7) });
  for (let i = -4; i <= 4; i++) { const l = new T.Mesh(new T.PlaneGeometry(64, 2.4), glow); l.rotation.x = Math.PI / 2; l.position.set(0, 21.8, i * 8); es.add(l); }
  const w = new T.Mesh(new T.PlaneGeometry(60, 12), win); w.position.set(0, 9, -39.8); es.add(w);
  const pmg = new T.PMREMGenerator(renderer), env = pmg.fromScene(es, .03).texture; pmg.dispose();
  return env;
}

// Heavy work that can wait until the first page's opening has played, so a refresh animates smoothly.
// It runs after `ms` (when the browser is free), or straight away once anyone heads for another page:
// a wheel, a key, a scroll, a touch, or a press on the page links, arrows, dots or Present.
function afterOpening(fn, ms) {
  let done = false;
  const run = () => { if (done) return; done = true; fn(); };
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 800 }) : run()), ms);
  ['wheel', 'keydown', 'scroll', 'touchstart'].forEach(t => addEventListener(t, run, { once: true, passive: true, capture: true }));
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-go], .nav, .dots, .cv-present, .pv-bar')) run(); }, { passive: true, capture: true });
  return run;
}

// Confetti burst from a screen point
const CONF = ['#1f5bbd', '#13a0a8', '#f69320', '#0aac23', '#ff9db5', '#1f5bbd', '#ffd34d'];
function confetti(x, y, count = 30, power = 1) {
  if (RM) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div'); el.className = 'confetti';
    el.style.cssText = `left:${x}px;top:${y}px;background:${CONF[i % CONF.length]};${Math.random() < .3 ? 'border-radius:50%;' : ''}`;
    document.body.appendChild(el);
    const a = Math.random() * Math.PI * 2, v = (50 + Math.random() * 130) * power;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 110 * power;
    el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${dx * 1.3}px,${dy + 240 * power}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }
    ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => el.remove();
  }
}
