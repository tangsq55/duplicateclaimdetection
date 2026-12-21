/* Shared helpers for the redesign mock-ups. Reads the real data from ../../js/data.js (P, ACTIONS, AGENDA, STAGES, DEPTS, KIND). */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STAGE_ORDER = ['design', 'wait', 'build', 'ship', 'hold'];
const STAGE_SHORT = { design: 'Design & quote', wait: 'Waiting for parts', build: 'Build & QC', ship: 'Ready to ship', hold: 'Parked' };
const STAGE_C = { design: '#13a0a8', wait: '#f69320', build: '#1f5bbd', ship: '#008a17', hold: '#9ea8b8' };
const KIND_C = { ship: '#008a17', arrive: '#f69320', due: '#1f5bbd', slip: '#13a0a8', missed: '#dc3c3d', hold: '#9ea8b8' };
const DEPT_C = Object.fromEntries(DEPTS.map(d => [d.name, d.ic]));
const ids = pid => pid.split(' / ');
// every date, flattened, in the deck's order (Overdue first, On hold last)
const DATES = AGENDA.flatMap((g, gi) => g.items.map(e => ({ ...e, g: g.g, gi, k: g.g === 'On hold' ? 'hold' : e.k })));
// a project's dates and actions (a shared entry like "X2294 / X2295" counts for both)
const datesOf = id => DATES.filter(e => ids(e.pid).includes(id));
const actsOf = id => ACTIONS.filter(a => ids(a.pid).includes(id));
const nextDate = id => datesOf(id).find(e => e.k !== 'hold') || null;
const byStage = s => P.filter(p => p.stage === s).sort((a, b) => (b.crit | 0) - (a.crit | 0));
const deptIcon = (name, size = 18) => { const d = DEPTS.find(x => x.name === name); return d ? `<svg class="dic" viewBox="0 0 24 24" width="${size}" height="${size}" style="--ic:${d.ic}">${d.ico}</svg>` : ''; };
const groupName = g => g.split(' · ')[0];
