/* Overview, round 2 previews: the dashboard's figures, the top bar, small visual helpers and the rose chart. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);

const TOTAL = 13, TOTAL_NOTE = 'Open POs not yet shipped';
const HEALTH = [
  { k: 'ok', name: 'On track', n: 6, note: 'Forecast delivery on plan', c: '#2a9d5c' },
  { k: 'risk', name: 'At risk', n: 3, note: 'Delivery slip 1–7 days', c: '#e49a1b' },
  { k: 'late', name: 'Delayed', n: 4, note: 'Delivery slip over 7 days', c: '#d9413f' },
];
const PHASES = [
  { name: 'Customer Requirements', short: 'Requirements', done: 13, ok: 0, risk: 0, late: 0, todo: 0 },
  { name: 'Design', short: 'Design', done: 9, ok: 3, risk: 0, late: 1, todo: 0 },
  { name: 'EBOM to MBOM', short: 'EBOM to MBOM', done: 9, ok: 1, risk: 0, late: 0, todo: 3 },
  { name: 'Purchasing', short: 'Purchasing', done: 6, ok: 1, risk: 1, late: 1, todo: 4 },
  { name: 'Assembly', short: 'Assembly', done: 3, ok: 1, risk: 1, late: 1, todo: 7 },
  { name: 'Quality & FAT', short: 'Quality & FAT', done: 1, ok: 0, risk: 1, late: 1, todo: 10 },
  { name: 'Shipping', short: 'Shipping', done: 0, ok: 1, risk: 0, late: 0, todo: 12 },
];
// one colour per phase (the rose)
const PH_C = ['#5470c6', '#9fc63b', '#4c5175', '#fc8452', '#17a2d8', '#f2c230', '#ee6688'];
// the five states of a phase for a project
const S_ORDER = ['done', 'ok', 'risk', 'late', 'todo'];
const SC = { done: '#b9c6d8', ok: '#2a9d5c', risk: '#e49a1b', late: '#d9413f', todo: '#e6ecf4' };
const WORD = { done: 'done', ok: 'on track', risk: 'at risk', late: 'delayed', todo: 'not started' };
const brief = ph => ['late', 'risk', 'ok', 'done', 'todo'].filter(s => ph[s]).map(s => `${ph[s]} ${WORD[s]}`).join(', ');
const busy = ph => ph.ok + ph.risk + ph.late;

// derived: how much of all the phase work across the 13 projects is complete
const STEPS = TOTAL * PHASES.length, DONE = PHASES.reduce((a, p) => a + p.done, 0), PCT = Math.round(DONE / STEPS * 100);
// phases holding a project that is late or at risk
const ATTN = PHASES.map((p, i) => ({ ...p, i })).filter(p => p.late || p.risk);

const TODAY = new Date();
const DATE_LONG = TODAY.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const WEEK = (() => { const d = new Date(Date.UTC(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); })();

// the dashboard's floating top bar
document.write(`<header class="tb"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation">
  <nav><a class="on">Overview</a><a>Phases</a><a>Actions</a><a>Dates</a></nav><button class="login">Login</button></header>`);

// numbers count up from 0 once, when the page opens
function countUp(el, to, delay = 0, ms = 900, suffix = '') {
  if (RM) { el.textContent = to + suffix; return; }
  el.textContent = 0 + suffix;
  setTimeout(() => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, delay);
}
const startCounts = (root = document) => $$('[data-n]', root).forEach((b, i) => countUp(b, +b.dataset.n, 200 + i * 90, 900, b.dataset.suf || ''));

// a thin bar split into a phase's five states
const stack = ph => `<span class="stk">${S_ORDER.map(s => ph[s] ? `<i style="--f:${ph[s]};--c:${SC[s]}" title="${ph[s]} ${WORD[s]}"></i>` : '').join('')}</span>`;
// a ring that draws to n of `of`
const ring = (n, of, c, w = 6) => `<svg class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${17 - w / 2 + 3}" stroke-width="${w}" class="rt"/>
  <circle cx="20" cy="20" r="${17 - w / 2 + 3}" stroke-width="${w}" stroke="${c}" pathLength="100" style="--p:${(n / of * 100).toFixed(1)}" class="rv"/></svg>`;
// the health split as one donut: on track, at risk, delayed
function donut(w = 7, gap = 1.6) {
  let at = 0;
  return `<svg class="donut" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${20 - w / 2}" stroke-width="${w}" class="rt"/>` +
    HEALTH.map((h, k) => { const len = h.n / TOTAL * 100 - gap, s = `<circle cx="20" cy="20" r="${20 - w / 2}" stroke-width="${w}" stroke="${h.c}" pathLength="100"
      style="--p:${len.toFixed(2)};--o:${(-at).toFixed(2)};--d:${k * .18}s" class="dv"/>`; at += h.n / TOTAL * 100; return s; }).join('') + '</svg>';
}
// the phase list: name, states in words, a split bar and the complete count
const phaseList = (cls = '') => PHASES.map((ph, i) => `<button class="it ${cls}" data-i="${i}" style="--c:${PH_C[i]}"><i class="sw"></i>
  <span class="nm"><b>${ph.name}</b><small>${brief(ph)}</small>${stack(ph)}</span><em>${ph.done}<small>/${TOTAL}</small></em></button>`).join('');

/* ---- the rose: one petal per phase; its area grows with the projects that completed that phase ---- */
function Rose(el, { labels = true, centre = () => [TOTAL, 'active projects'], onFocus = () => { } } = {}) {
  const NS = 'http://www.w3.org/2000/svg', N = PHASES.length;
  let g = null, petals = [], prog = RM ? 1 : 0, anim = 0, focused = null;
  const rad = v => v ? Math.sqrt(g.r0 * g.r0 + (g.R * g.R - g.r0 * g.r0) * v / TOTAL) : g.r0 + g.R * .04;
  const ang = i => i / N * 2 * Math.PI, mid = i => (ang(i) + ang(i + 1)) / 2;
  const pt = (r, a) => [g.cx + r * Math.sin(a), g.cy - r * Math.cos(a)];
  const sector = (r, a0, a1) => { const [x0, y0] = pt(g.r0, a0), [x1, y1] = pt(r, a0), [x2, y2] = pt(r, a1), [x3, y3] = pt(g.r0, a1);
    return `M${x0},${y0} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} L${x3},${y3} A${g.r0},${g.r0} 0 0 0 ${x0},${y0}Z`; };
  function build() {
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const R = Math.max(40, Math.min(W / 2 - (labels ? fs * 10.5 : 4), H / 2 - (labels ? fs * 1.7 : 4)));
    g = { cx: W / 2, cy: H / 2, R, r0: R * .27, fs };
    if (labels) { // centre the drawing with its labels top to bottom
      let lo = Infinity, hi = -Infinity;
      PHASES.forEach((ph, i) => { const r = rad(ph.done);
        for (let k = 0; k <= 12; k++) { const a = ang(i) + (ang(i + 1) - ang(i)) * k / 12; [r, g.r0].forEach(rr => { const y = -rr * Math.cos(a); lo = Math.min(lo, y); hi = Math.max(hi, y); }); }
        const yl = -(Math.max(r, R * .8) + fs * 1.5) * Math.cos(mid(i)); lo = Math.min(lo, yl - fs * .9); hi = Math.max(hi, yl + fs * .6); });
      lo = Math.min(lo, -R); hi = Math.max(hi, R);
      g.cy = H / 2 - (lo + hi) / 2;
    }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="rg"></g><g class="rp"></g><g class="rl"></g>
      <text class="c1" x="${g.cx}" y="${g.cy + g.r0 * .14}" font-size="${g.r0 * .6}"></text><text class="c2" x="${g.cx}" y="${g.cy + g.r0 * .5}" font-size="${Math.max(10, Math.min(fs * .75, g.r0 * .2))}"></text></svg>`;
    // faint guide rings at a quarter, half, three quarters and all 13
    $('.rg', el).innerHTML = [1, 2, 3, 4].map(k => `<circle cx="${g.cx}" cy="${g.cy}" r="${rad(TOTAL * k / 4)}"/>`).join('');
    petals = PHASES.map((ph, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'pet'); p.setAttribute('fill', PH_C[i]); p.dataset.i = i; $('.rp', el).appendChild(p); return p; });
    if (labels) $('.rl', el).innerHTML = PHASES.map((ph, i) => {
      const a = mid(i), r = rad(ph.done), [x0, y0] = pt(r + 4, a), [x1, y1] = pt(Math.max(r, R * .8) + fs * 1.5, a), right = Math.sin(a) >= 0, x2 = x1 + (right ? 1 : -1) * fs * 1.4;
      return `<polyline points="${x0},${y0} ${x1},${y1} ${x2},${y1}" stroke="${PH_C[i]}"/><text x="${x2 + (right ? 1 : -1) * fs * .4}" y="${y1 + fs * .32}" text-anchor="${right ? 'start' : 'end'}">${ph.name} <tspan>${ph.done}/${TOTAL}</tspan></text>`;
    }).join('');
    draw(prog); setCentre(); el.classList.toggle('shown', prog >= 1);
  }
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function draw(t) {
    if (!g) return;
    $('.rp', el).setAttribute('transform', `rotate(${(-100 * (1 - ease(t))).toFixed(2)} ${g.cx} ${g.cy})`);
    petals.forEach((p, i) => { const r = g.r0 + (rad(PHASES[i].done) - g.r0) * ease((t - i * .07) / .55); p.setAttribute('d', sector(Math.max(g.r0 + .5, r), ang(i) + .012, ang(i + 1) - .012)); });
  }
  function setCentre() {
    if (!g) return;
    const [a, b] = focused == null ? centre() : [PHASES[focused].done, `of ${TOTAL} complete`];
    $('.c1', el).textContent = a; $('.c2', el).textContent = b;
  }
  function play(delay = 250) {
    cancelAnimationFrame(anim);
    if (RM) { prog = 1; draw(1); el.classList.add('shown'); return; }
    prog = 0; el.classList.remove('shown'); draw(0);
    const t0 = performance.now() + delay;
    (function f(now) { prog = Math.max(0, (now - t0) / 1500); draw(prog); if (prog < 1) anim = requestAnimationFrame(f); else { prog = 1; el.classList.add('shown'); } })(t0);
  }
  function focus(i, quiet) {
    focused = i; el.classList.toggle('f', i != null);
    petals.forEach((p, k) => { p.classList.toggle('on', k === i);
      p.style.transform = k === i ? `translate(${(.6 * g.fs * Math.sin(mid(k))).toFixed(1)}px, ${(-.6 * g.fs * Math.cos(mid(k))).toFixed(1)}px)` : ''; });
    setCentre(); if (!quiet) onFocus(i);
  }
  el.addEventListener('mouseover', e => { const p = e.target.closest('.pet'); if (p) focus(+p.dataset.i); });
  el.addEventListener('mouseleave', () => focus(null));
  build();
  addEventListener('resize', () => build());
  if (document.fonts) document.fonts.ready.then(() => build());
  return { build, play, focus };
}
// link a list of .it buttons to a rose, both ways
function linkList(list, rose) {
  const mark = i => $$('.it', list).forEach((b, k) => b.classList.toggle('on', k === i));
  list.addEventListener('mouseover', e => { const b = e.target.closest('.it'); if (b) { rose.focus(+b.dataset.i, true); mark(+b.dataset.i); } });
  list.addEventListener('mouseleave', () => { rose.focus(null, true); mark(null); });
  list.addEventListener('focusin', e => { const b = e.target.closest('.it'); if (b) { rose.focus(+b.dataset.i, true); mark(+b.dataset.i); } });
  list.addEventListener('focusout', () => { rose.focus(null, true); mark(null); });
  return mark;
}
