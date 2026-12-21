/* Phases page previews: the real PHASES and PIPELINE from js/data.js, the dial, and the pieces of a project's details. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
const N = PHASES.length, DAY = 864e5;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fmt = t => `${String(t.getUTCDate()).padStart(2, '0')} ${MON[t.getUTCMonth()]} ${String(t.getUTCFullYear()).slice(2)}`;
const fmtL = t => `${t.getUTCDate()} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
const shipped = p => p.done >= N;
const statusOf = p => shipped(p) ? 'shipped' : p.status;
const kindOf = (p, i) => i < p.done ? 'done' : i === p.done ? 'act' : 'todo';
const planned = p => new Date(day(p.forecast).getTime() - p.slip * DAY);
const slipTxt = s => (s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s) + 'd';
const ST = { ontrack: 'On track', risk: 'At risk', delayed: 'Delayed', shipped: 'Shipped' };
const now0 = new Date(), TODAY = new Date(Date.UTC(now0.getFullYear(), now0.getMonth(), now0.getDate()));
const byId = Object.fromEntries(PIPELINE.map(p => [p.id, p]));
const ease = u => 1 - Math.pow(1 - u, 3);

// the dashboard's top bar and the page head
document.write(`<header class="tb"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation">
  <nav><a>Overview</a><a class="on">Phases</a><a>Actions</a><a>Dates</a></nav><button class="login">Login</button></header>`);
const pageHead = () => `<div class="hd"><h1>Projects by phase</h1><p>Every project with the status of each phase. Slip is forecast minus planned delivery, in days.</p>
  <div class="fl"><button class="on">All active</button><button>On track</button><button>At risk</button><button>Delayed</button><button>Shipped</button></div></div>`;

/* ---- the dial (as on the dashboard, drawn complete) ---- */
const SEG = 360 / N, GAP = 1.9, R0 = 83, R1 = 109, RMID = (R0 + R1) / 2, RO = 119, RL = 141;
const pt = (r, a) => { const t = a * Math.PI / 180; return [r * Math.sin(t), -r * Math.cos(t)]; };
const f2 = n => n.toFixed(2);
function sector(a0, a1, r0 = R0, r1 = R1) {
  if (a1 - a0 < .05) return '';
  const L = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
  return `M${f2(x0)} ${f2(y0)}A${r1} ${r1} 0 ${L} 1 ${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}A${r0} ${r0} 0 ${L} 0 ${f2(x3)} ${f2(y3)}Z`;
}
const arc = (r, a0, a1) => { if (a1 - a0 < .05) return ''; const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${f2(x0)} ${f2(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f2(x1)} ${f2(y1)}`; };
const maxSlip = Math.max(10, ...PIPELINE.map(p => Math.abs(p.slip)));
function dialSVG(p, { labels = true, centre = true } = {}) {
  let segs = '', lbls = '';
  PHASES.forEach((ph, i) => {
    const a0 = i * SEG + GAP, a1 = (i + 1) * SEG - GAP, mid = (a0 + a1) / 2, k = kindOf(p, i);
    if (k === 'done') { const [cx, cy] = pt(RMID, mid); segs += `<g class="seg done"><path d="${sector(a0, a1)}"/><path class="ck" d="M${f2(cx - 5)} ${f2(cy + .3)}l3.4 3.4 6.4-6.6"/></g>`; }
    else if (k === 'todo') segs += `<g class="seg todo"><path d="${sector(a0, a1)}"/></g>`;
    else segs += `<g class="seg act"><path class="bg" d="${sector(a0, a1)}"/><path class="fill" d="${sector(a0, a0 + (a1 - a0) * p.pct / 100)}"/></g>`;
    if (labels) { const [lx, ly] = pt(RL, mid); lbls += `<text class="lbl${k === 'act' ? ' act' : ''}" x="${f2(lx)}" y="${f2(ly)}">${esc(ph.short)}</text>`; }
  });
  const od = Math.max(0, p.slip) / maxSlip * 46, [m0x, m0y] = pt(RO - 7, 0), [m1x, m1y] = pt(RO + 7, 0), [fx, fy] = pt(RO, od);
  return `<svg class="dial" viewBox="${labels ? '-168 -168 336 336' : '-128 -128 256 256'}" aria-hidden="true"><circle class="ctr-ring" r="${R0 - 9}"/>${segs}
    <line class="pmark" x1="${f2(m0x)}" y1="${f2(m0y)}" x2="${f2(m1x)}" y2="${f2(m1y)}"/><path class="over" d="${arc(RO, 0, od)}"/><circle class="fdot" r="4.6" cx="${f2(fx)}" cy="${f2(fy)}"/>
    ${lbls}${centre ? `<g class="ctr"><text class="ctr-ph" y="-30">${esc(shipped(p) ? 'Shipped' : PHASES[p.done].name)}</text>
      <text class="ctr-pc" y="16">${shipped(p) ? '✓' : p.pct + '%'}</text><text class="ctr-dt" y="44">${fmt(day(p.forecast))}</text><text class="ctr-sl" y="64">${slipTxt(p.slip)}</text></g>` : ''}</svg>`;
}
const dialCard = p => `<div class="dc s-${statusOf(p)}" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.id)}, open details"><div class="face">${dialSVG(p)}
  <div class="cap"><b>${esc(p.id)}</b><span>${esc(p.cust)} · ${esc(p.pm)}</span><br><span class="chip">${ST[statusOf(p)]}</span></div></div></div>`;

/* ---- pieces of the details ---- */
const pillHTML = p => `<span class="pill s-${statusOf(p)}"><i></i>${ST[statusOf(p)]}</span>`;
// required vs estimated delivery on one line, the gap between them in the status colour, today marked
function deliveryLine(p) {
  const req = planned(p), est = day(p.forecast), t0 = Math.min(req, est, TODAY) - 10 * DAY, t1 = Math.max(req, est, TODAY) + 10 * DAY;
  const X = t => ((t - t0) / (t1 - t0) * 100).toFixed(2) + '%';
  const a = Math.min(req, est), b = Math.max(req, est);
  return `<div class="dl s-${statusOf(p)}"><div class="dl-track"><i class="dl-gap" style="left:${X(a)};width:calc(${X(b)} - ${X(a)})"></i>
    <span class="dl-today" style="left:${X(TODAY)}"><em>Today</em></span>
    <span class="dl-pt req" style="left:${X(req)}"><b>${fmtL(req)}</b><small>Required</small></span>
    <span class="dl-pt est" style="left:${X(est)}"><b>${fmtL(est)}</b><small>Estimated</small></span></div>
    <div class="dl-slip">${p.slip > 0 ? `${p.slip} days late` : p.slip < 0 ? `${-p.slip} days early` : 'On the day'}</div></div>`;
}
// one row per phase: a tick, a dot or an empty ring, the name, and (when there are dates) a small plan vs forecast bar
function phaseRows(p, { bars = true } = {}) {
  const have = bars && p.plan && p.fc;
  let X = null;
  if (have) { const all = [...p.plan, ...p.fc].flat().map(day), t0 = Math.min(...all) - 4 * DAY, t1 = Math.max(...all) + 4 * DAY; X = t => ((t - t0) / (t1 - t0) * 100).toFixed(2); }
  return `<ol class="pr s-${statusOf(p)}">${PHASES.map((ph, i) => {
    const k = kindOf(p, i), st = k === 'done' ? 'Complete' : k === 'todo' ? 'Not started' : `${p.pct}%`;
    let bar = '';
    if (have) { const [ps, pe] = p.plan[i].map(day), [fs, fe] = p.fc[i].map(day);
      bar = `<span class="pr-bar"><i class="pl" style="left:${X(ps)}%;width:${X(pe) - X(ps)}%"></i><i class="fc ${k}" style="left:${X(fs)}%;width:${X(fe) - X(fs)}%"></i></span>`; }
    return `<li class="${k}" style="--i:${i}"><i class="pr-dot"></i><span class="pr-nm">${esc(ph.name)}</span>${bar}<em>${st}</em></li>`;
  }).join('')}</ol>`;
}
// discipline rings
function discRings(p) {
  if (!p.disc) return '<p class="na">Design progress is not in the data yet.</p>';
  return `<div class="dr">${p.disc.map(([n, v], i) => { const short = n.replace(/\s*\(.*\)/, ''), team = (n.match(/\((.*)\)/) || [, ''])[1];
    return `<div class="dr-i" style="--i:${i}"><svg viewBox="0 0 40 40"><circle r="16" cx="20" cy="20" class="t"/><circle r="16" cx="20" cy="20" class="v" pathLength="100" style="--p:${v}"/></svg>
      <b>${v}%</b><span>${esc(short)}<small>${esc(team)}</small></span></div>`; }).join('')}</div>`;
}
const facts = p => [['Customer', `${esc(p.cust)}${p.sector ? ` <small>${esc(p.sector)}</small>` : ''}`], ['Project manager', esc(p.pm)], ['Machine model', p.model ? esc(p.model) : '—'], ['PO date', p.po ? fmtL(day(p.po)) : '—']];
