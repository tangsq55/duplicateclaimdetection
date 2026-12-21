/* Actions previews: sample team tasks on the projects of pages 1 and 2, and small helpers. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TODAY = '2026-12-19';   // Sat 19 Dec 2026; "this week" runs to Fri 25 Dec
const TEAMS = ['Sales', 'Product Development (ME/EE/SW)', 'PMO', 'Purchasing', 'Production', 'Quality', 'Logistics'];
const PD = 'Product Development (ME/EE/SW)';
// team, task, PIC, project, phase, due, priority (high/medium/low), critical, done
const TASKS = [
  [PD, 'Close design review open items', 'Wei Jie', 'X2611', 'Design', '2026-12-18', 'high', true],
  [PD, 'Fix cable routing drawing for assembly', 'Arun', 'X2605', 'Assembly', '2026-12-19', 'high'],
  [PD, 'Update vision software for alignment', 'Wei Jie', 'X2602', 'FAT', '2026-12-21', 'medium'],
  [PD, 'Release electrical schematic rev B', 'Priya', 'X2613', 'Design', '2026-12-22', 'high', true],
  [PD, 'Check pneumatic layout against BOM', 'Arun', 'X2608', 'BOM', '2026-12-23', 'low'],
  [PD, 'Release electrical schematic rev B', 'Priya', 'X2610', 'Design', '2026-12-24', 'high', true],
  [PD, 'Release mechanical frame drawing', 'Arun', 'X2611', 'Design', '2026-12-15', 'high', false, true],
  [PD, 'Motor sizing review', 'Priya', 'X2611', 'Design', '2027-01-04', 'medium'],
  ['Sales', 'Send revised delivery date to Customer A', 'Daniel', 'X2605', 'Assembly', '2026-12-18', 'high', true],
  ['Sales', 'Confirm machine spec with Customer C', 'Siti', 'X2611', 'Customer Requirements', '2026-12-22', 'high'],
  ['Sales', 'Quote for spare parts kit', 'Daniel', 'X2602', 'FAT', '2027-01-08', 'low'],
  ['PMO', 'Update revised delivery date', 'Aiman', 'X2605', 'Assembly', '2026-12-21', 'high', true],
  ['PMO', 'Plan FAT with the customer', 'Mei Ling', 'X2602', 'FAT', '2026-12-23', 'high'],
  ['PMO', 'Weekly status report', 'Hafiz', 'X2608', 'Purchasing', '2026-12-24', 'medium'],
  ['PMO', 'Design review kick-off', 'Ravi', 'X2611', 'Design', '2026-12-17', 'medium', false, true],
  ['Purchasing', 'Expedite gantry actuator', 'Nurul', 'X2608', 'Purchasing', '2026-12-17', 'high', true],
  ['Purchasing', 'Confirm lead time for linear guides', 'Kumar', 'X2608', 'Purchasing', '2026-12-22', 'high'],
  ['Purchasing', 'Issue PO for control cabinet', 'Kumar', 'X2605', 'Assembly', '2026-12-28', 'medium'],
  ['Purchasing', 'PO for spare motors', 'Nurul', 'X2602', 'FAT', '2026-12-16', 'medium', false, true],
  ['Production', 'Assemble dispensing module', 'Faizal', 'X2605', 'Assembly', '2026-12-23', 'high', true],
  ['Production', 'Wiring check on station 2', 'Faizal', 'X2602', 'FAT', '2026-12-20', 'medium'],
  ['Production', 'Prepare assembly area', 'Ah Seng', 'X2608', 'Purchasing', '2026-12-30', 'low'],
  ['Quality', 'Incoming inspection of granite base', 'Joanne', 'X2608', 'Purchasing', '2026-12-18', 'medium'],
  ['Quality', 'Run FAT checklist', 'Joanne', 'X2602', 'FAT', '2026-12-22', 'high', true],
  ['Logistics', 'Crate design', 'Farid', 'X2605', 'Shipping', '2026-12-24', 'low'],
  ['Logistics', 'Book shipment slot', 'Farid', 'X2602', 'Shipping', '2027-01-06', 'medium'],
  // finished and later work, so the totals have something to stand on
  [PD, 'Freeze machine layout', 'Arun', 'X2605', 'Design', '2026-11-20', 'high', true, true],
  [PD, 'Select servo motors', 'Priya', 'X2608', 'Design', '2026-11-27', 'medium', false, true],
  [PD, 'PLC I/O list', 'Priya', 'X2602', 'Design', '2026-12-04', 'high', false, true],
  [PD, 'Vision lighting test', 'Wei Jie', 'X2605', 'Design', '2026-12-10', 'medium', false, true],
  [PD, 'Release EBOM to PMO', 'Arun', 'X2602', 'BOM', '2026-12-12', 'high', true, true],
  [PD, 'Safety circuit review', 'Priya', 'X2605', 'Design', '2027-01-08', 'high', true],
  [PD, 'HMI screens first draft', 'Wei Jie', 'X2608', 'Design', '2027-01-12', 'low'],
  ['Sales', 'Kick-off meeting with Customer G', 'Siti', 'X2608', 'Customer Requirements', '2026-11-18', 'medium', false, true],
  ['PMO', 'Baseline schedule for X2611', 'Ravi', 'X2611', 'Customer Requirements', '2026-11-25', 'high', false, true],
  ['PMO', 'Convert EBOM to MBOM', 'Mei Ling', 'X2602', 'BOM', '2026-12-08', 'high', true, true],
  ['Purchasing', 'PO for frame material', 'Kumar', 'X2605', 'Purchasing', '2026-12-01', 'high', false, true],
  ['Production', 'Frame welding', 'Ah Seng', 'X2605', 'Assembly', '2026-12-11', 'medium', false, true],
  ['Quality', 'FAT procedure draft', 'Joanne', 'X2602', 'FAT', '2027-01-05', 'medium'],
].map(([team, title, pic, pid, ph, due, pri, crit = false, done = false], i) => ({ i, team, title, pic, pid, ph, due, pri, crit, done,
  type: crit ? 'Critical' : 'Independent',
  disc: team !== PD ? '' : /electric|schematic|wiring|plc|safety|servo/i.test(title) ? 'Electrical' : /software|vision|hmi/i.test(title) ? 'Software' : 'Mechanical' }));

const DAY = 864e5, dt = s => new Date(s + 'T00:00:00');
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const WEEK = Array.from({ length: 7 }, (_, k) => { const d = dt(TODAY); d.setDate(d.getDate() + k); return ymd(d); });
const WD = d => dt(d).toLocaleDateString('en-GB', { weekday: 'short' }), DM = d => dt(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const isOver = t => !t.done && t.due < TODAY, inWeek = t => !t.done && t.due >= TODAY && t.due <= WEEK[6];
const ofTeam = team => TASKS.filter(t => team === 'all' || t.team === team);
function kpis(team) {
  const L = ofTeam(team);
  return { over: L.filter(isOver).length, high: L.filter(t => inWeek(t) && t.pri === 'high').length, all: L.filter(inWeek).length,
    total: L.length, done: L.filter(t => t.done).length, later: L.filter(t => !t.done && t.due > WEEK[6]).length };
}
// where each PIC stands overall: done, open and on time, overdue
function pics(team) {
  const m = new Map();
  ofTeam(team).forEach(t => { const p = m.get(t.pic) || { pic: t.pic, team: t.team, done: 0, open: 0, over: 0 }; if (t.done) p.done++; else if (isOver(t)) p.over++; else p.open++; m.set(t.pic, p); });
  return [...m.values()].sort((a, b) => b.over - a.over || (b.open + b.over) - (a.open + a.over) || a.pic.localeCompare(b.pic));
}
const PRI = { high: { name: 'High', c: '#c2410c', bg: '#fdebd8' }, medium: { name: 'Medium', c: '#1d4ed8', bg: '#e3ebfb' }, low: { name: 'Low', c: '#55637d', bg: '#eef2f7' } };
const avatar = n => `<span class="av" style="--h:${[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360}">${esc(n[0])}</span>`;
function countUp(el, to, delay = 0) {
  if (RM) { el.textContent = to; return; }
  el.textContent = 0;
  setTimeout(() => { const t0 = performance.now(); (function f(now) { const k = Math.min(1, (now - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); }, delay);
}

// the shared top bar, as on the dashboard
document.write(`<header class="top"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation">
  <nav><a>Overview</a><a>Phases</a><a class="on">Actions</a><a>Dates</a></nav><span class="sp"></span><button class="btn main">Login</button></header>`);

// page head, team pills, section 1 head with the toggle, and the three KPI cards; draw(team, highOnly) paints the rest
const WEEK_TXT = `Due from today, ${WD(WEEK[0])} ${DM(WEEK[0])}, to ${WD(WEEK[6])} ${DM(WEEK[6])} 2026. Overdue tasks are shown first in red, whatever their priority.`;
function shell(root, draw, sec2) {
  root.innerHTML = `<div class="ph"><div><h1>Team actions</h1><p>Choose a team. Section 1 shows what must be finished this week; section 2 shows how every person in charge (PIC) stands overall.</p></div></div>
  <div class="teams" role="group" aria-label="Team">${['all', ...TEAMS].map(t => `<button data-t="${esc(t)}" aria-pressed="${t === PD}">${t === 'all' ? 'All teams' : esc(t)}</button>`).join('')}</div>
  <section class="tot" aria-label="All actions"><div class="tn"><b>0</b><div><strong>All actions</strong><span>Every task of the team, any date</span></div></div>
    <div class="tb"><div class="bar"></div><div class="tleg"></div></div></section>
  <section class="sec s1"><div class="sh"><span class="n">1</span><div><h2>Actions for this week</h2><p>${WEEK_TXT}</p></div><span class="sp"></span>
    <div class="tog" role="group" aria-label="Priority"><button data-h="1" aria-pressed="true">High priority</button><button data-h="0" aria-pressed="false">All priorities</button></div></div>
    <div class="kp"><div class="k-over"><b>0</b><div><strong>Overdue</strong><span>Open and past due: act first</span></div></div>
    <div class="k-high"><b>0</b><div><strong>High priority due this week</strong><span>Must be completed in the next 7 days</span></div></div>
    <div class="k-all"><b>0</b><div><strong>All tasks due this week</strong><span>Any priority, next 7 days</span></div></div></div>
    <div class="board"></div></section>
  <section class="sec s2"><div class="sh"><span class="n">2</span><div><h2>Where each PIC stands</h2><p>All tasks of the team, done and still open. Most overdue first.</p></div></div><div class="pics"></div></section>`;
  let team = PD, high = true;
  const paint = first => {
    const k = kpis(team), b = $$('.kp b', root);
    [k.over, k.high, k.all].forEach((v, i) => countUp(b[i], v, first ? 150 + i * 120 : 0));
    totals(k, first);
    draw($('.board', root), team, high);
    sec2($('.pics', root), team);
  };
  $$('.teams button', root).forEach(b => b.onclick = () => { team = b.dataset.t; $$('.teams button', root).forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
  $$('.tog button', root).forEach(b => b.onclick = () => { high = b.dataset.h === '1'; $$('.tog button', root).forEach(x => x.setAttribute('aria-pressed', x === b)); draw($('.board', root), team, high); });
  paint(true);
}
// section 2 previews: page head, team pills and section 2 only; sec2(el, team) paints it
function shell2(root, sec2) {
  root.innerHTML = `<div class="ph"><div><h1>Team actions</h1><p>Section 2 only: how every person in charge (PIC) stands overall. Section 1 (this week) sits above it on the real page.</p></div></div>
  <div class="teams" role="group" aria-label="Team">${['all', ...TEAMS].map(t => `<button data-t="${esc(t)}" aria-pressed="${t === PD}">${t === 'all' ? 'All teams' : esc(t)}</button>`).join('')}</div>
  <section class="sec s2"><div class="sh"><span class="n">2</span><div><h2>Where each PIC stands</h2><p>All tasks for each person in charge: completed, open, and overdue (open and past due). Click a person to see only their open tasks.</p></div></div><div class="pics"></div></section>`;
  const go = team => { SHOW_TEAM = team === 'all'; sec2($('.pics', root), team); };
  $$('.teams button', root).forEach(b => b.onclick = () => { $$('.teams button', root).forEach(x => x.setAttribute('aria-pressed', x === b)); go(b.dataset.t); });
  go(PD);
}
// open tasks of a team (or one PIC), overdue first, then by due date
const openTasks = (team, pic) => ofTeam(team).filter(t => !t.done && (!pic || t.pic === pic)).sort((a, b) => isOver(b) - isOver(a) || a.due.localeCompare(b.due));
const days = t => Math.round((dt(t.due) - dt(TODAY)) / DAY);
const flag = t => { const d = days(t); return d < 0 ? `<span class="fl late">Overdue ${-d}d</span>` : d <= 6 ? `<span class="fl soon">Due in ${d}d</span>` : `<span class="fl">Due in ${d}d</span>`; };
const typeTag = t => `<span class="ty${t.crit ? ' cr' : ''}">${t.type}</span>`;
const DMY = d => dt(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
// the band above section 1: all actions on any date, split into done, overdue, due this week and due later
const SPLIT = [['done', 'Done', '#b8c6d9'], ['over', 'Overdue', 'var(--late)'], ['all', 'Due this week', '#4a78c8'], ['later', 'Due later', '#a9c1ea']];
function totals(k, first) {
  countUp($('.tn b'), k.total, first ? 100 : 0);
  $('.tot .bar').innerHTML = SPLIT.map(([key, , c]) => k[key] ? `<i style="--c:${c}" data-w="${k[key] / k.total * 100}"></i>` : '').join('');
  $('.tot .tleg').innerHTML = SPLIT.map(([key, name, c]) => `<span><i style="background:${c}"></i><b>${k[key]}</b> ${name}</span>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.tot .bar i').forEach(i => i.style.width = i.dataset.w + '%')));
}
// tasks of the week the board shows: overdue first, then by day
function weekTasks(team, high) {
  SHOW_TEAM = team === 'all';
  const L = ofTeam(team);
  return { over: L.filter(isOver).sort((a, b) => a.due.localeCompare(b.due)), week: L.filter(t => inWeek(t) && (!high || t.pri === 'high')) };
}
function card(t, d = 0) {
  const od = isOver(t), late = od ? Math.round((dt(TODAY) - dt(t.due)) / DAY) : 0;
  return `<article class="tk anim${od ? ' over' : ''}" style="--d:${d}s"><div class="tags">${od ? `<span class="tag od">${late} day${late > 1 ? 's' : ''} overdue</span>` : ''}<span class="tag" style="--b:${PRI[t.pri].bg};--c:${PRI[t.pri].c}">${PRI[t.pri].name.toUpperCase()}</span>${t.crit ? '<span class="tag crit">Critical</span>' : ''}</div>
    <h3>${esc(t.title)}</h3><div class="who">${avatar(t.pic)}${esc(t.pic)}<span class="pid">${t.pid}</span></div><div class="ph-t">${esc(t.ph)}${team_lbl(t)}</div></article>`;
}
let SHOW_TEAM = false; const team_lbl = t => { const n = t.team.replace(' (ME/EE/SW)', ''); return SHOW_TEAM && n !== t.ph ? ` · ${esc(n)}` : ''; };
