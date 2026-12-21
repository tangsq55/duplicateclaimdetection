/* Overview previews: only the figures from the reference image, and small helpers. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TOTAL = 13, TOTAL_NOTE = 'Open POs not yet shipped';
const HEALTH = {
  ok: { name: 'On track', n: 6, note: 'Forecast delivery on plan', c: '#2a9d5c' },
  risk: { name: 'At risk', n: 3, note: 'Delivery slip 1–7 days', c: '#e49a1b' },
  late: { name: 'Delayed', n: 4, note: 'Delivery slip over 7 days', c: '#d9413f' },
};
const H_ORDER = ['ok', 'risk', 'late'];
// the five states a phase can be in for a project, in the order they are drawn
const STATE = {
  done: { name: 'Complete', c: '#c3cfde' }, ok: { name: 'On track', c: HEALTH.ok.c }, risk: { name: 'At risk', c: HEALTH.risk.c },
  late: { name: 'Delayed', c: HEALTH.late.c }, todo: { name: 'Not started', c: '#e9eef5' },
};
const S_ORDER = ['done', 'ok', 'risk', 'late', 'todo'];
const PHASES = [
  { name: 'Customer Requirements', done: 13, ok: 0, risk: 0, late: 0, todo: 0 },
  { name: 'Design', done: 9, ok: 3, risk: 0, late: 1, todo: 0 },
  { name: 'EBOM to MBOM', done: 9, ok: 1, risk: 0, late: 0, todo: 3 },
  { name: 'Purchasing', done: 6, ok: 1, risk: 1, late: 1, todo: 4 },
  { name: 'Assembly', done: 3, ok: 1, risk: 1, late: 1, todo: 7 },
  { name: 'Quality & FAT', done: 1, ok: 0, risk: 1, late: 1, todo: 10 },
  { name: 'Shipping', done: 0, ok: 1, risk: 0, late: 0, todo: 12 },
];
// one state per project slot, in drawing order (13 per phase)
const cells = ph => S_ORDER.flatMap(s => Array(ph[s]).fill(s));
// "1 delayed, 3 on track, 9 done"
const brief = ph => ['late', 'risk', 'ok', 'done', 'todo'].filter(s => ph[s]).map(s => `${ph[s]} ${{ late: 'delayed', risk: 'at risk', ok: 'on track', done: 'done', todo: 'not started' }[s]}`).join(', ');
const breakdown = ph => `<div class="bd">${S_ORDER.map(s => `<div class="${ph[s] ? '' : 'z'}" style="--c:${s === 'todo' ? '#9fb0c7' : STATE[s].c}"><b>${ph[s]}</b><span>${STATE[s].name}</span></div>`).join('')}</div>`;
const legend = () => S_ORDER.map(s => `<span class="lg"><i style="--c:${STATE[s].c}"${s === 'todo' ? ' class="o"' : ''}></i>${STATE[s].name}</span>`).join('');

// the shared top bar, same as the dashboard's
document.write(`<header class="top"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation">
  <nav><a class="on">Overview</a><a>Actions</a><a>Dates</a></nav><span class="sp"></span>
  <button class="btn ghost">Login</button><button class="btn main">Present</button></header>`);
// numbers count up from 0 once, when the page opens
function countUp(el, to, delay = 0, ms = 900) {
  if (RM) { el.textContent = to; return; }
  el.textContent = 0;
  setTimeout(() => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, delay);
}
// small coloured pills for the projects still working in a phase
const pills = ph => ['ok', 'risk', 'late'].filter(s => ph[s]).map(s => `<span class="pl" style="--c:${STATE[s].c}">${ph[s]} ${STATE[s].name.toLowerCase()}</span>`).join('');
// one colour per phase, for the chart designs
const PH_C = ['#5470c6', '#9fc63b', '#4c5175', '#fc8452', '#17a2d8', '#f2c230', '#ee6688'];
// the compact strip of the four headline numbers
const kpiStrip = () => `<section class="kst"><div class="kt"><b data-n="${TOTAL}">0</b><span>active projects<small>${TOTAL_NOTE}</small></span></div>` +
  H_ORDER.map(h => `<div class="kh" style="--c:${HEALTH[h].c}"><b data-n="${HEALTH[h].n}">0</b><span><strong>${HEALTH[h].name}</strong><small>${HEALTH[h].note}</small></span></div>`).join('') + '</section>';
const startKpis = () => $$('.kst b').forEach((b, i) => countUp(b, +b.dataset.n, 150 + i * 120));
