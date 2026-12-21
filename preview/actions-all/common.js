/* Actions previews: every action across the weeks, not only this week's.
   This week = the 07 Dec 2026 meeting (the real ACTIONS from js/data.js).
   Previous and upcoming actions are SAMPLES: some built from real dated items in AGENDA, the rest made up. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
const DEPT = Object.fromEntries(DEPTS.map(d => [d.name, d]));
const PRJ = Object.fromEntries(P.map(p => [p.id, p]));
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d.ico}</svg>`;
const THIS = '2026-12-07';

// st: done | open | late (a deadline that passed without it being done, carried into the next week)
const PREV = [
  { wk: '2026-11-23', pid: 'X2294 / X2295', owners: ['Engineering'], st: 'late', due: '24 Nov', text: 'Close all open items (2-week EUV delay)' },
  { wk: '2026-11-23', pid: 'X2317', owners: ['Purchasing'], st: 'done', text: 'Get the gantry actuator lead time from the supplier' },
  { wk: '2026-11-23', pid: 'X2303', owners: ['PMO'], st: 'done', text: 'Confirm the delivery date with the customer' },
  { wk: '2026-11-23', pid: 'X2330', owners: ['Production'], st: 'done', text: 'Start assembly with the parts on hand' },
  { wk: '2026-11-30', pid: 'X2325', owners: ['Purchasing'], st: 'done', text: 'Chase the granite delivery' },
  { wk: '2026-11-30', pid: 'X2326', owners: ['Engineering'], st: 'late', text: 'Release the structure drawings' },
  { wk: '2026-11-30', pid: 'X2341', owners: ['Purchasing'], st: 'done', text: 'Raise the PR for the LUL BOM master list' },
  { wk: '2026-11-30', pid: 'AP-LINE', owners: ['Production'], st: 'done', text: 'Set the QC priority list: R2343, R2339, R2357, R2358' },
  { wk: '2026-11-30', pid: 'X2332', owners: ['PMO'], st: 'done', text: 'Agree the split shipment with the customer' },
];
const NEXT = [
  { wk: '2026-12-14', pid: 'X2326', owners: ['Purchasing'], st: 'open', due: '18 Dec', text: 'All parts must be received' },
  { wk: '2026-12-14', pid: 'X2339', owners: ['Purchasing'], st: 'open', text: 'Give the ETA for parts already purchased' },
  { wk: '2026-12-14', pid: 'X2342', owners: ['Engineering'], st: 'open', text: 'Finish the AOI mounting design' },
  { wk: '2026-12-21', pid: 'X2294 / X2295', owners: ['Production', 'PMO'], st: 'open', due: 'Late Dec', text: 'Pack and ship (two weeks late)' },
  { wk: '2026-12-21', pid: 'X2335', owners: ['PMO'], st: 'open', due: 'End Dec', text: 'Confirm the end-December delivery with the customer' },
  { wk: '2026-12-28', pid: 'X2332', owners: ['Purchasing'], st: 'open', due: '30 Dec', text: 'Receive the first machine' },
  { wk: '2027-01-04', pid: 'X2327 / X2328 / X2329', owners: ['PMO'], st: 'open', due: '04 Jan', text: 'Revised ETD for all three machines' },
  { wk: '2027-01-04', pid: 'X2337', owners: ['Engineering'], st: 'open', due: '08 Jan', text: 'Finish the motor design improvement' },
  { wk: '2027-01-11', pid: 'X2332', owners: ['Production'], st: 'open', due: '15 Jan', text: 'Receive the other five machines' },
  { wk: '2027-01-25', pid: 'X2317', owners: ['Purchasing'], st: 'open', due: 'End Jan', text: 'X-Gantry actuator arrives' },
];
const ALL = [...PREV, ...ACTIONS.map(a => ({ ...a, wk: THIS, st: 'open', real: true })), ...NEXT];
ALL.forEach((a, i) => { a.i = i; a.when = a.wk < THIS ? 'prev' : a.wk === THIS ? 'now' : 'next'; });
const WEEKS = [...new Set(ALL.map(a => a.wk))].sort();
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const wkLabel = k => { const a = dt(k), b = new Date(a.getTime() + 4 * 864e5); return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${b.getUTCDate()} ${MON[a.getUTCMonth()]}` : `${a.getUTCDate()} ${MON[a.getUTCMonth()]} – ${b.getUTCDate()} ${MON[b.getUTCMonth()]}`; };
const wkShort = k => { const a = dt(k); return `${a.getUTCDate()} ${MON[a.getUTCMonth()]}`; };

document.write(`<header class="tb"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation">
  <nav><a>Overview</a><a>Phases</a><a class="on">Actions</a><a>Dates</a></nav><button class="login">Login</button></header>`);

const deptChips = a => a.owners.map(o => `<i class="dp" style="--c:${DEPT[o].ic}" title="${esc(o)}">${icon(DEPT[o])}</i>`).join('');

const stTag = a => a.when === 'prev' ? `<span class="tag ${a.st}">${a.st === 'done' ? '✓ Done' : '↻ Carried over'}</span>`
  : a.due ? `<span class="tag due">Due ${esc(a.due)}</span>` : `<span class="tag open">To do</span>`;
function actCard(a, k) {
  const p = PRJ[a.pid], d = DEPT[a.owners[0]];
  return `<article class="ac ${a.when === 'prev' ? a.st : a.when}" style="--c:${d.ic};--k:${k}"><div class="ac-top"><span class="dps">${deptChips(a)}</span><span class="who">${esc(a.owners.join(' + '))}</span>${stTag(a)}</div>
    <p>${esc(a.text)}</p><div class="ac-ft"><b>${esc(a.pid)}</b>${p ? `<span>${esc(p.cust)}</span>` : ''}${p && p.crit ? '<span class="crit">● Critical</span>' : ''}</div></article>`;
}
const weekOf = w => ALL.filter(a => a.wk === w);
const whenOf = w => w < THIS ? 'prev' : w === THIS ? 'now' : 'next';
function weekLine(w) {
  const L = weekOf(w), dn = L.filter(a => a.st === 'done').length, lt = L.filter(a => a.st === 'late').length, s = L.length > 1 ? 's' : '';
  return whenOf(w) === 'prev' ? `${L.length} action${s} · ${dn} done${lt ? `, <span class="lt">${lt} carried over</span>` : ''}` : `${L.length} action${s} to do`;
}
