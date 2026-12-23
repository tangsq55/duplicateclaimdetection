/* Page 2, Projects by phase: a dial per project; click one and it steps aside and grows while its details build up beside it.
   Data: PHASES, PIPELINE and (for the Tasks tab) TASKS in data.js. Uses $, esc and RM from shared.js.
   Other pages come here through phasesShowPhase (page 1: the projects in a phase) and phasesOpen (page 3: one project). */
(function () {
  const sec = $('.slide.phases'); if (!sec) return;
  const stage = $('#phStage'), filters = $('#phFilters'), pill = $('#phPill'), empty = $('#phEmpty');
  const N = PHASES.length, DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const fmt = t => `${String(t.getUTCDate()).padStart(2, '0')} ${MON[t.getUTCMonth()]} ${String(t.getUTCFullYear()).slice(2)}`;
  const fmtL = t => `${String(t.getUTCDate()).padStart(2, '0')} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
  const shipped = p => p.done >= N;
  const statusOf = p => shipped(p) ? 'shipped' : p.status;
  const kindOf = (p, i) => i < p.done ? 'done' : i === p.done ? 'act' : 'todo';
  const planned = p => new Date(day(p.forecast).getTime() - p.slip * DAY);   // slip = forecast minus planned
  const slipTxt = s => (s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s) + 'd';
  const ST = { ontrack: 'On track', risk: 'At risk', delayed: 'Delayed', shipped: 'Shipped' };
  const EMPTY = { active: 'No active projects.', ontrack: 'No projects on track right now.', risk: 'No projects at risk right now.', delayed: 'No delayed projects right now.', shipped: 'No shipped projects yet.' };
  const byId = Object.fromEntries(PIPELINE.map(p => [p.id, p]));
  // a project's tasks (page 3), open ones first by due date, then the completed ones
  const n0 = new Date(), T0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  const dueIn = s => { const [y, m, d] = String(s).split('-').map(Number); return Math.round((new Date(y, m - 1, d) - T0) / DAY); };
  const TEAMC = Object.fromEntries(TEAMS.map(t => [t.k, t.c]));
  const ini = s => s.split(' ').map(w => w[0]).join('').slice(0, 2);
  const tasksOf = p => TASKS.map((r, i) => ({ i, team: r[0], pic: r[1], area: r[2], pid: r[3], phase: r[4], due: r[5], d: dueIn(r[5]), h: !!r[6], ok: !!r[7], t: r[8] }))
    .filter(t => t.pid === p.id).sort((a, b) => a.ok - b.ok || a.d - b.d);
  const ease = u => 1 - Math.pow(1 - u, 3);
  const now0 = new Date(), TODAY = new Date(Date.UTC(now0.getFullYear(), now0.getMonth(), now0.getDate()));

  stage.insertAdjacentHTML('beforeend', '<div class="ph-dials" id="phDials"></div><div class="ph-tt" id="phTt"></div>');
  sec.insertAdjacentHTML('beforeend', '<div class="pd" id="phPd" role="region" aria-label="Project details"></div><div class="ph-tt" id="phPdTip"></div>' +   // the details tip sits above the card
    '<button class="ph-back" id="phBack" tabindex="-1"><span aria-hidden="true">‹</span>Back</button>');   // Back sits on top of the open dial
  const wrap = $('#phDials'), tt = $('#phTt'), pd = $('#phPd'), pdTip = $('#phPdTip'), back = $('#phBack');

  /* ---------------- the dials ---------------- */
  // angles in degrees clockwise from the top
  const SEG = 360 / N, GAP = 1.9, R0 = 83, R1 = 109, RMID = (R0 + R1) / 2, RO = 119, RL = 141;
  const pt = (r, a) => { const t = a * Math.PI / 180; return [r * Math.sin(t), -r * Math.cos(t)]; };
  const f2 = n => n.toFixed(2);
  function sector(a0, a1, r0 = R0, r1 = R1) {
    if (a1 - a0 < .05) return '';
    const L = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${f2(x0)} ${f2(y0)}A${r1} ${r1} 0 ${L} 1 ${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}A${r0} ${r0} 0 ${L} 0 ${f2(x3)} ${f2(y3)}Z`;
  }
  function arc(r, a0, a1) {
    if (a1 - a0 < .05) return '';
    const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
    return `M${f2(x0)} ${f2(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f2(x1)} ${f2(y1)}`;
  }
  const maxSlip = Math.max(10, ...PIPELINE.map(p => Math.abs(p.slip)));
  const overDeg = p => Math.max(0, p.slip) / maxSlip * 46;   // the red overrun past the top: 46° for the biggest slip

  function dialSVG(p) {
    let segs = '', lbls = '';
    PHASES.forEach((ph, i) => {
      const a0 = i * SEG + GAP, a1 = (i + 1) * SEG - GAP, mid = (a0 + a1) / 2, kind = kindOf(p, i), [px, py] = pt(7, mid);
      let inner;
      if (kind === 'done') { const [cx, cy] = pt(RMID, mid); inner = `<path d="${sector(a0, a1)}"/><path class="ck" d="M${f2(cx - 5)} ${f2(cy + .3)}l3.4 3.4 6.4-6.6"/>`; }
      else if (kind === 'todo') inner = `<path d="${sector(a0, a1)}"/>`;
      else inner = `<path class="bg" d="${sector(a0, a1)}"/><path class="fill" d=""/>`;
      segs += `<g class="seg ${kind}" data-i="${i}" style="--px:${f2(px)}px;--py:${f2(py)}px"><g class="pop">${inner}</g></g>`;
      const [lx, ly] = pt(RL, mid);
      lbls += `<text class="lbl${kind === 'act' ? ' act' : ''}" x="${f2(lx)}" y="${f2(ly)}">${esc(ph.short)}</text>`;
    });
    const [m0x, m0y] = pt(RO - 7, 0), [m1x, m1y] = pt(RO + 7, 0);
    return `<svg class="dial" viewBox="-168 -154 336 308" aria-hidden="true">
      <circle class="ctr-ring" r="${R0 - 9}"/>${segs}
      <circle class="tip-dot" r="5.2" cx="0" cy="${-RMID}" style="opacity:0"/>
      <g class="ov" style="opacity:0"><line class="pmark" x1="${f2(m0x)}" y1="${f2(m0y)}" x2="${f2(m1x)}" y2="${f2(m1y)}"/>
        <path class="over" d=""/><circle class="fdot" r="4.6" cx="0" cy="${-RO}"/><path class="over-hit" d="${arc(RO, 0, Math.max(4, overDeg(p)))}"/></g>
      ${lbls}
      <g class="ctr"><text class="ctr-ph${(shipped(p) ? 8 : PHASES[p.done].name.length) > 14 ? ' long' : ''}" y="-30">${esc(shipped(p) ? 'Shipped' : PHASES[p.done].name)}</text>
        <text class="ctr-pc" y="16">${shipped(p) ? '✓' : '0%'}</text>
        <text class="ctr-dt" y="44">${fmt(day(p.forecast))}</text><text class="ctr-sl" y="64">${slipTxt(0)}</text></g>
    </svg>`;
  }

  // the latest first: delayed, then at risk, on track and shipped, the biggest slip first within each
  const RANK = { delayed: 0, risk: 1, ontrack: 2, shipped: 3 };
  const ORDERED = PIPELINE.slice().sort((a, b) => RANK[statusOf(a)] - RANK[statusOf(b)] || b.slip - a.slip);
  wrap.innerHTML = ORDERED.map(p => `<div class="dc s-${statusOf(p)}" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.id)}, open detail">
    <div class="flip"><div class="face">${dialSVG(p)}
      <div class="cap"><b>${esc(p.id)}</b><span class="chip">${ST[statusOf(p)]}</span><span class="who">${esc(p.cust)} · ${esc(p.pm)}</span></div></div></div></div>`).join('');
  const cards = [...wrap.children], shown = () => cards.filter(c => !c.hidden);

  // the fill, the travelling tip, the % and slip counting up, the overrun growing
  const anims = new Map();
  function draw(card, u, v) {   // u: fill progress 0..1, v: overrun progress 0..1
    const p = byId[card.dataset.id], svg = card.querySelector('.dial');
    if (!shipped(p)) {
      const i = p.done, a0 = i * SEG + GAP, a1 = (i + 1) * SEG - GAP, a = a0 + (a1 - a0) * p.pct / 100 * u;
      svg.querySelector('.seg.act .fill').setAttribute('d', sector(a0, a));
      const [tx, ty] = pt(RMID, a), dot = svg.querySelector('.tip-dot');
      dot.setAttribute('cx', f2(tx)); dot.setAttribute('cy', f2(ty)); dot.style.opacity = u > 0 ? 1 : 0;
      svg.querySelector('.ctr-pc').textContent = Math.round(p.pct * u) + '%';
    }
    const od = overDeg(p) * v, g = svg.querySelector('.ov');
    g.style.opacity = v > 0 ? 1 : 0;
    g.querySelector('.over').setAttribute('d', arc(RO, 0, od));
    const [fx, fy] = pt(RO, od), fd = g.querySelector('.fdot'); fd.setAttribute('cx', f2(fx)); fd.setAttribute('cy', f2(fy));
    svg.querySelector('.ctr-sl').textContent = slipTxt(Math.round(p.slip * v));
  }
  // sweep in: segments one by one, dial after dial (k: its place in the row)
  function intro(card, k) {
    card.classList.remove('go', 'ready'); void card.offsetWidth;
    if (anims.has(card)) cancelAnimationFrame(anims.get(card));
    if (RM) { draw(card, 1, 1); card.classList.add('ready'); return; }
    const base = 150 + k * 260;
    card.querySelectorAll('.seg').forEach((s, i) => s.style.setProperty('--d', base + i * 75 + 'ms'));
    card.querySelectorAll('.lbl').forEach((s, i) => s.style.setProperty('--d', base + i * 75 + 120 + 'ms'));
    const cd = base + N * 75 + 80;
    card.querySelectorAll('.ctr > *').forEach((s, i) => s.style.setProperty('--d', cd + i * 60 + 'ms'));
    card.querySelectorAll('.cap > :not(br)').forEach((s, i) => s.style.setProperty('--d', base + 600 + i * 80 + 'ms'));
    draw(card, 0, 0);
    card.classList.add('go');
    const t0 = performance.now(), fStart = cd + 150, fDur = 1150, oStart = fStart + fDur - 250, oDur = 800;
    const step = now => {
      const t = now - t0, u = ease(Math.max(0, Math.min(1, (t - fStart) / fDur))), v = ease(Math.max(0, Math.min(1, (t - oStart) / oDur)));
      draw(card, u, v);
      if (t < oStart + oDur) anims.set(card, requestAnimationFrame(step)); else { anims.delete(card); card.classList.add('ready'); }
    };
    anims.set(card, requestAnimationFrame(step));
  }
  function hush(card) {   // back to the empty dial, ready for the next visit
    if (anims.has(card)) { cancelAnimationFrame(anims.get(card)); anims.delete(card); }
    card.classList.remove('go', 'ready'); draw(card, 0, 0);
  }

  // tilt toward the pointer
  cards.forEach(c => {
    c.addEventListener('pointermove', e => {
      if (RM || cur) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateZ(0)`;
    });
    c.addEventListener('pointerleave', () => { if (c.dataset.id !== cur) c.style.transform = ''; hideTip(); });
  });

  // hover a segment or the overrun: what it is
  function tipAt(el, html) {
    tt.innerHTML = html;
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    tt.style.left = (r.left + r.width / 2 - s.left) + 'px'; tt.style.top = (r.top - s.top) + 'px';
    tt.classList.add('show');
  }
  function hideTip() { tt.classList.remove('show'); }
  wrap.addEventListener('pointerover', e => {
    const c = e.target.closest('.dc'); if (!c || cur) return;
    const p = byId[c.dataset.id], seg = e.target.closest('.seg'), ov = e.target.closest('.over-hit, .over, .fdot');
    if (seg) {
      const i = +seg.dataset.i, kind = kindOf(p, i);
      const st = kind === 'done' ? 'Complete' : kind === 'todo' ? 'Not started' : ST[p.status];
      const w = p.fc && p.fc[i] ? `<span class="sub">${fmt(day(p.fc[i][0]))} → ${fmt(day(p.fc[i][1]))}</span>` : '';
      tipAt(seg, `<b>${esc(PHASES[i].name)}</b><span class="ts">${st}</span>${kind === 'act' ? `<span class="sub">${p.pct}% complete</span>` : ''}${w}`);
    } else if (ov) {
      tipAt(c.querySelector('.over-hit'), `<b>Delivery</b><span class="ts">${slipTxt(p.slip)}</span><span class="sub">Planned ${fmt(planned(p))} → forecast ${fmt(day(p.forecast))}</span>`);
    } else hideTip();
  });

  /* ---------------- the details: the chosen dial steps aside and grows, the details build up beside it ---------------- */
  // only transform and opacity move; the details arrive once the dial has nearly settled
  let cur = null, selT = 0, swapT = 0;
  const cardOf = id => cards.find(c => c.dataset.id === id);
  const na = '<b class="na">Not set</b>';

  function infoHTML(p) {
    return [
      ['Customer', `<b>${esc(p.cust)}${p.sector ? `<small>${esc(p.sector)}</small>` : ''}</b>`],
      ['Machine Model', p.model ? `<b>${esc(p.model)}</b>` : na],
      ['PO date', p.po ? `<b>${fmtL(day(p.po))}</b>` : na],
      ['Required Delivery', `<b>${fmtL(planned(p))}</b>`],
      ['Estimated Delivery', `<b>${fmtL(day(p.forecast))}</b>`],
      ['Slip (days)', `<b class="${p.slip > 0 ? 'late' : ''}" data-slip>0</b>`],
      ['Current phase', `<b>${shipped(p) ? 'Shipped' : esc(PHASES[p.done].name)}</b>`],
      ['Delivery status', `<b class="pd-pill"><i></i>${ST[statusOf(p)]}</b>`]
    ].map(([l, v], i) => `<div style="--i:${i}"><small>${l}</small>${v}</div>`).join('');
  }

  // phase timeline: each bar first shows at its planned dates and slides to its forecast; the part later than planned is hatched
  function phasesHTML(p) {
    if (!p.plan || !p.fc) {   // no dates yet: the phases as a list
      return `<ol class="pr">${PHASES.map((ph, i) => {
        const k = kindOf(p, i), st = k === 'done' ? 'Complete' : k === 'todo' ? 'Not started' : `${p.pct}%`;
        return `<li class="${k}" style="--i:${i}"><i class="pr-dot"></i><span class="pr-nm">${esc(ph.name)}</span><em>${st}</em></li>`;
      }).join('')}</ol><p class="pd-na">Phase dates are not in the data yet.</p>`;
    }
    const PL = p.plan.map(w => w.map(s => day(s).getTime())), FC = p.fc.map(w => w.map(s => day(s).getTime())), all = [...PL, ...FC].flat();
    const t0 = Math.min(...all, +TODAY) - 6 * DAY, t1 = Math.max(...all, +TODAY) + 14 * DAY;   // room on the right for the last "+16d"
    const X = t => (t - t0) / (t1 - t0) * 100;
    const months = [];
    for (let d = new Date(t0), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); m <= t1; d = new Date(m), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)) months.push(m);
    const bands = [t0, ...months].map((t, k, a) => {
      const e = a[k + 1] || t1, d = new Date(t), lab = MON[d.getUTCMonth()] + (d.getUTCMonth() === 0 || k === 1 ? ' ' + d.getUTCFullYear() : '');
      return `<div class="ga-band${k % 2 ? ' alt' : ''}" style="left:${f2(X(t))}%;width:${f2(X(e) - X(t))}%">${k && X(t) < 88 ? `<span>${lab}</span>` : ''}</div>`;   // no label for a month that starts too near the right edge
    }).join('');
    const rows = PHASES.map((ph, i) => {
      const k = kindOf(p, i), [ps, pe] = PL[i], [fs, fe] = FC[i], s = Math.round((fe - pe) / DAY), late = (Math.max(pe, fs) - fs) / Math.max(DAY, fe - fs) * 100;
      return `<div class="ga-row ${k}" data-i="${i}" style="--i:${i}"><span class="ga-nm">${esc(ph.name)}</span><div class="ga-trk">
        <i class="ga-pl" style="left:${f2(X(ps))}%;width:${f2(X(pe) - X(ps))}%"></i>
        <i class="ga-bar ${k}" style="left:${f2(X(fs))}%;width:${f2(X(fe) - X(fs))}%;--dx:${f2(X(ps) - X(fs))}">${k === 'act' ? `<i class="f" style="--f:${p.pct / 100}"></i>` : ''}${s > 0 ? `<i class="ga-late" style="left:${f2(late)}%"></i>` : ''}</i>
        ${s > 0 ? `<span class="ga-sl" style="left:${f2(X(fe))}%">+${s}d</span>` : ''}</div></div>`;
    }).join('');
    return `<p class="ga-key"><i class="k-pl"></i>planned<i class="k-fc"></i>forecast<i class="k-late"></i>later than planned</p>
      <div class="ga"><div class="ga-bands">${bands}<div class="ga-today" style="left:${f2(X(+TODAY))}%"><span>Today</span></div></div><div class="ga-rows">${rows}</div></div>`;
  }

  // a ring per discipline: the four design disciplines, an empty ring for any not in the data yet
  function discHTML(p) {
    return `<div class="dr">${['Mechanical', 'Electrical', 'Software', 'Manufacturing'].map((name, i) => {
      const hit = (p.disc || []).find(([n]) => n.replace(/\s*\(.*\)/, '') === name);
      if (!hit) return `<div class="dr-i none" style="--i:${i}"><span class="dr-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle r="16" cx="20" cy="20" class="t"/></svg><b>–</b></span><span class="dr-n">${name}<small>Not in the data yet</small></span></div>`;
      const [n, v] = hit, short = name, team = (n.match(/\((.*)\)/) || [, ''])[1];
      return `<div class="dr-i" style="--i:${i}"><span class="dr-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle r="16" cx="20" cy="20" class="t"/>` +
        `<circle r="16" cx="20" cy="20" class="v" pathLength="100" style="--p:${v}"/></svg><b>${v}%</b></span>` +
        `<span class="dr-n">${esc(short)}<small>${team ? esc(team) + ' · ' : ''}${v >= 100 ? 'Complete' : 'In progress'}</small></span></div>`;
    }).join('')}</div>`;
  }

  // RACI tab: who does what for each part of each phase (RACI_CHART in data.js), with the people on this project
  const ROLE = { R: 'Responsible, does the work', A: 'Accountable, signs it off', AR: 'Accountable and responsible', C: 'Consulted', I: 'Informed' };
  function peopleOf(p, t) {
    if (t.k === 'PMO') return [p.pm];
    const s = new Set(TASKS.filter(r => r[3] === p.id && r[0] === t.k).map(r => r[1]));
    if (!s.size) { const f = TASKS.find(r => r[0] === t.k); if (f) s.add(f[1]); }
    return [...s];
  }
  function raciHTML(p) {
    const ppl = TEAMS.map(t => peopleOf(p, t)), short = t => t.k === 'Product Development' ? 'Product Dev.' : t.k;
    const tag = k => kindOf(p, k) === 'done' ? 'done' : kindOf(p, k) === 'act' ? 'now' : '';
    const mark = r => r === '.' ? '<b class="m Z"></b>' : `<b class="m ${r}">${r === 'AR' ? 'A/R' : r}</b>`;
    let n = 0;
    const rows = PHASES.map((ph, k) => `<tr class="rc-g ${kindOf(p, k)}" style="--pc:${PHC[k]};--n:${n++}"><td colspan="8"><span>${esc(ph.name)}</span><em>${tag(k)}</em></td></tr>` +
      (RACI_CHART[k] || []).map(([a, roles]) => `<tr class="rc-r${kindOf(p, k) === 'act' ? ' now' : ''}" style="--n:${n++}"><td>${esc(a)}</td>${roles.split(' ').map((r, i) => r === '.' ? `<td data-c="${i}">${mark(r)}</td>`
        : `<td data-c="${i}" data-r="${r}" data-a="${esc(a)}">${mark(r)}</td>`).join('')}</tr>`).join('')).join('');
    return `<div class="rc-key"><span><b class="m R">R</b>Responsible: does the work</span><span><b class="m A">A</b>Accountable: signs it off</span><span><b class="m C">C</b>Consulted: asked before</span><span><b class="m I">I</b>Informed: told after</span></div>
      <div class="rc-scr"><table class="rc"><colgroup><col class="rc-act">${TEAMS.map(() => '<col>').join('')}</colgroup>
        <thead><tr><th>Activity</th>${TEAMS.map((t, i) => `<th style="--tc:${t.c}" title="${esc(t.label || t.k)}"><i></i>${esc(short(t))}<small>${esc(ppl[i].join(', '))}</small></th>`).join('')}</tr></thead>
        <tbody>${rows}</tbody></table></div>`;
  }
  // Tasks tab: how the project's tasks stand, and each one; picking one opens it on Team actions (page 3)
  function tasksHTML(p) {
    const L = tasksOf(p); if (!L.length) return '<p class="pd-na">No tasks for this project yet.</p>';
    const over = L.filter(t => !t.ok && t.d < 0).length, done = L.filter(t => t.ok).length, open = L.length - done - over;
    const flag = t => t.ok ? '<span class="tk-fl ok">Done</span>' : t.d < 0 ? `<span class="tk-fl od">${-t.d}d overdue</span>`
      : t.d === 0 ? '<span class="tk-fl now">Today</span>' : t.d <= 6 ? `<span class="tk-fl now">In ${t.d}d</span>` : `<span class="tk-fl">${fmt(day(t.due)).slice(0, 6)}</span>`;
    return `<div class="tk-top"><div class="tk-bar" aria-hidden="true"><i style="--n:${done};--c:#2a9d5c"></i><i style="--n:${open};--c:#3b6fd0"></i><i style="--n:${over};--c:#d9413f"></i></div>
        <p><b>${done}</b> completed · <b>${open}</b> open · <b class="${over ? 'r' : ''}">${over}</b> overdue<span>Pick a task to open it in Team actions.</span></p></div>
      <div class="tk-list">${L.map((t, k) => `<button class="tk${t.ok ? ' ok' : t.d < 0 ? ' od' : ''}" data-ti="${t.i}" style="--k:${k};--tc:${TEAMC[t.team] || '#8b97aa'}">${flag(t)}
        <span class="tk-t"><b>${esc(t.t)}</b><small>${esc(t.phase)} · ${esc(t.area)}${t.h && !t.ok ? ' · <em>High</em>' : ''}</small></span>
        <span class="tk-who"><i aria-hidden="true">${esc(ini(t.pic))}</i><span>${esc(t.pic)}<small>${esc(t.team)}</small></span></span></button>`).join('')}</div>`;
  }
  const PHC = ['#5470c6', '#9fc63b', '#4c5175', '#fc8452', '#17a2d8', '#f2c230', '#ee6688'];   // the Overview's phase colours
  let tab = 'phases';   // the tab stays as it is from project to project
  function bodyHTML(p) {
    if (tab === 'tasks') return `<section class="pd-card pd-tasks">${tasksHTML(p)}</section>`;
    return tab === 'raci' ? `<section class="pd-card pd-raci">${raciHTML(p)}</section>`
      : `<div class="pd-row2"><section class="pd-card"><h3>Phase timeline</h3>${phasesHTML(p)}</section>
        <section class="pd-card"><h3>Design progress</h3>${discHTML(p)}</section></div>`;
  }

  const nOpen = p => tasksOf(p).filter(t => !t.ok).length;
  function pdHTML(p) {
    const L = shown().map(c => c.dataset.id), k = L.indexOf(p.id);
    return `<div class="pd-top" style="--k:0"><h2 class="pd-title">${esc(p.id)}${p.name ? ` · ${esc(p.name)}` : ''}</h2>
        <div class="pd-tabs" role="group" aria-label="Show"><button data-tab="phases" aria-pressed="${tab === 'phases'}">Phases &amp; design</button><button data-tab="tasks" aria-pressed="${tab === 'tasks'}">Tasks${nOpen(p) ? `<span class="pd-n">${nOpen(p)}</span>` : ''}</button><button data-tab="raci" aria-pressed="${tab === 'raci'}">RACI</button></div>
        <div class="pd-nav">${L.length > 1 ? `<button data-act="prev" aria-label="Previous project">‹</button><span>${k + 1} / ${L.length}</span><button data-act="next" aria-label="Next project">›</button>` : ''}</div></div>
      <section class="pd-card pd-info" style="--k:1" aria-label="Customer and machine">${infoHTML(p)}</section>
      <div class="pd-body" style="--k:2">${bodyHTML(p)}</div>`;
  }
  function setTab(t) {
    const p = cur && byId[cur]; if (!p || t === tab) return;
    tab = t; pdTip.classList.remove('show');
    pd.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === t)));
    const body = pd.querySelector('.pd-body'); body.innerHTML = bodyHTML(p);
    if (!RM) body.firstElementChild.animate([{ opacity: 0, transform: 'translateY(.8em)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  // the slip counts up once the details are in
  function fillSheet(p) {
    const sl = pd.querySelector('[data-slip]'); if (!sl) return;
    if (RM) { sl.textContent = p.slip; return; }
    setTimeout(() => {
      const s0 = performance.now(), st = t => { const u = Math.min(1, (t - s0) / 900); sl.textContent = Math.round(ease(u) * p.slip); if (u < 1 && pd.contains(sl)) requestAnimationFrame(st); };
      requestAnimationFrame(st);
    }, 450);
  }

  // where the chosen dial goes: the left of the page (the title and filters make way), as tall as fits
  function region() {
    const s = sec.getBoundingClientRect(), cs = getComputedStyle(sec), pl = parseFloat(cs.paddingLeft), pt0 = parseFloat(cs.paddingTop);
    return { sec: s, left: s.left + pl, top: s.top + pt0, width: s.width - pl - parseFloat(cs.paddingRight), height: s.height - pt0 - parseFloat(cs.paddingBottom) };
  }
  // the open dial is laid out at its real, bigger size from the start and shown shrunk to where it was, then
  // grows to scale 1: smooth all the way and sharp when it lands (nothing is swapped at the end).
  // Closing runs the same the other way, and only goes back to the small layout once it is home.
  const GROW = { duration: 600, easing: 'cubic-bezier(.2, .8, .2, 1)' };
  const home = card => { const w0 = wrap.getBoundingClientRect(); return { left: w0.left + card.offsetLeft, top: w0.top + card.offsetTop, width: card.offsetWidth, height: card.offsetHeight }; };
  // how the dial looks right now: its top-left from its place in the row, and its size as times the small dial
  function seen(card, r, b = card.getBoundingClientRect()) {
    return { x: b.left - r.left, y: b.top - r.top, v: b.width / r.width * (card.classList.contains('big') ? +card.dataset.k : 1) };
  }
  function setBig(card, on, r, k) {
    const f = card.querySelector('.flip');
    card.classList.toggle('big', on); card.dataset.k = on ? k : '';
    card.style.height = on ? r.height + 'px' : ''; f.style.width = on ? r.width * k + 'px' : ''; f.style.fontSize = on ? k + 'em' : '';
  }
  function jump(card, t) { card.style.transition = 'none'; card.style.transform = t; void card.offsetWidth; card.style.transition = ''; }
  const stop = card => card.getAnimations().forEach(a => { if (a.id === 'grow') a.cancel(); });
  function glide(card, from, to) {
    const a = card.animate({ transform: [from, to] }, GROW); a.id = 'grow'; return a;
  }
  // back to its place in the row (now = no motion; b: where it was seen, if the list has moved since)
  function small(card, now, b) {
    if (!card) return;
    if (!card.classList.contains('big')) { stop(card); card.style.transform = ''; return; }
    const r = home(card), s = seen(card, r, b), k = +card.dataset.k, to = `translate(0px, 0px) scale(${1 / k})`;
    stop(card);
    const done = () => { setBig(card, false); jump(card, ''); };
    if (now || RM) { done(); return; }
    jump(card, to);
    glide(card, `translate(${s.x}px, ${s.y}px) scale(${s.v / k})`, to).onfinish = done;
  }
  function place(card, now) {
    const g = region(), r = home(card);
    // as big as a full-size dial grown by 1.3, whatever size it has in the grid
    const em = parseFloat(getComputedStyle(wrap).fontSize), k = Math.min(21 * em * 1.3 / r.width, g.height * .92 / r.height, g.width * .3 / r.width), w = r.width * k;
    // its top-left once open (whole pixels, so it lands sharp)
    const X = Math.round(g.left - r.left), Y = Math.round(g.top + g.height / 2 - r.height * k / 2 - r.top);
    const s = seen(card, r), to = `translate(${X}px, ${Y}px) scale(1)`;
    stop(card); setBig(card, true, r, k); jump(card, to);
    if (!now && !RM && (Math.abs(s.x - X) > .5 || Math.abs(s.y - Y) > .5 || Math.abs(s.v - k) > .002))
      glide(card, `translate(${s.x}px, ${s.y}px) scale(${s.v / k})`, to);
    pd.style.left = (g.left - g.sec.left + w + g.width * .035).toFixed(1) + 'px';
    // Back: just above the dial's top-left corner (never above the top of the page area)
    const top = g.top + g.height / 2 - r.height * k / 2, bh = back.offsetHeight || 0;
    back.style.left = (g.left - g.sec.left).toFixed(1) + 'px';
    back.style.top = (Math.max(g.top, top - bh - bh * .35) - g.sec.top).toFixed(1) + 'px';
  }

  /* ---- more than two rows: the list scrolls; while a project is open it stands still (frozen) ---- */
  // frozen: the list no longer scrolls but is moved up by S, so the chosen dial can grow out of it unclipped;
  // the other dials are cut to the part that was in view, as the scrolling list showed them
  let S = 0, sbw = 0;
  const frozen = () => wrap.classList.contains('frozen');
  // the soft top and bottom edges, where more dials are out of view
  function edges() {
    const on = wrap.classList.contains('scroll') && !frozen();
    wrap.classList.toggle('fade-t', on && wrap.scrollTop > 2);
    wrap.classList.toggle('fade-b', on && wrap.scrollTop + wrap.clientHeight < wrap.scrollHeight - 2);
  }
  wrap.addEventListener('scroll', () => { hideTip(); edges(); }, { passive: true });
  // the scroll that shows the whole card (a row's start, as the rows snap), or s if it is already in view
  function showS(card, s) {
    const cs = getComputedStyle(wrap), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
    const H = stage.clientHeight, top = card.offsetTop, h = card.offsetHeight, max = Math.max(0, wrap.scrollHeight - H);
    if (top - pt >= s && top + h <= s + H - pb) return s;
    const starts = [...new Set(shown().map(c => c.offsetTop - pt))].map(x => Math.min(max, Math.max(0, x))).sort((a, b) => a - b);
    const fits = starts.filter(x => x <= top - pt && x + H - pb >= top + h);
    return fits.length ? fits.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a) : Math.min(max, Math.max(0, top - pt));
  }
  // cut the other dials to what is in view at scroll S
  function cutOthers(sel) {
    const H = stage.clientHeight;
    shown().forEach(c => {
      if (c === sel) { c.classList.remove('off'); c.style.clipPath = ''; return; }
      const t = c.offsetTop - S, h = c.offsetHeight, a = Math.max(0, -t), b = Math.max(0, t + h - H);
      c.classList.toggle('off', a + b >= h);
      c.style.clipPath = a + b > 0 && a + b < h ? `inset(${a}px -4em ${b}px -4em)` : '';
    });
  }
  function freeze(card) {
    if (!wrap.classList.contains('scroll') || frozen()) return;
    wrap.scrollTop = showS(card, wrap.scrollTop); S = wrap.scrollTop;   // the chosen dial in full view first
    sbw = wrap.offsetWidth - wrap.clientWidth; wrap.style.setProperty('--sb', sbw + 'px');
    cutOthers(card);
    wrap.classList.add('frozen'); wrap.style.top = -S + 'px'; edges();
  }
  // closing: the list moves (at once, behind the fade) so the dial going home lands in view
  function reframe(card) {
    if (!frozen()) return;
    S = showS(card, S); wrap.style.top = -S + 'px'; cutOthers(null);
    card.classList.remove('off'); card.style.clipPath = '';
  }
  function thaw() {
    if (!frozen()) return;
    wrap.classList.remove('frozen'); wrap.style.top = '';
    cards.forEach(c => { c.classList.remove('off'); c.style.clipPath = ''; });
    wrap.scrollTop = S; edges();
  }

  function openDetail(card) {
    if (!card || card.dataset.id === cur) return;
    hideTip(); pdTip.classList.remove('show'); clearTimeout(selT); clearTimeout(swapT);
    const p = byId[card.dataset.id], prev = cur && cardOf(cur), stepping = !!prev;
    cur = p.id;
    cards.forEach(c => { if (c !== card) { small(c); c.classList.remove('sel'); } });
    freeze(card); if (frozen()) cutOthers(card);
    card.classList.add('sel'); sec.classList.add('ph-focus'); back.tabIndex = 0;
    place(card);
    const fill = () => {
      if (cur !== p.id) return;
      pd.className = 'pd show s-' + statusOf(p); pd.innerHTML = pdHTML(p);
      void pd.offsetWidth; pd.classList.add('in'); fillSheet(p);
      if (!stepping) back.focus({ preventScroll: true });
    };
    // stepping: the old details fade first, then the new ones build. Opening: the details are built once the
    // dial is on its way (building them in the same moment froze the first frames, so the dial seemed to jump)
    if (stepping && !RM) { pd.classList.remove('in'); swapT = setTimeout(fill, 220); }
    else if (!RM) swapT = setTimeout(fill, 260);
    else fill();
  }
  function closeDetail(instant) {
    if (!cur) return;
    const card = cardOf(cur); cur = null;
    clearTimeout(selT); clearTimeout(swapT); pdTip.classList.remove('show');
    const b = card.getBoundingClientRect(); reframe(card);
    pd.classList.remove('in'); sec.classList.remove('ph-focus'); back.tabIndex = -1; small(card, instant, b);
    const end = () => { card.classList.remove('sel'); pd.classList.remove('show'); pd.innerHTML = ''; thaw(); };
    if (instant || RM) { end(); return; }
    selT = setTimeout(end, 650);
    card.focus({ preventScroll: true });
  }
  function stepDetail(dir) {
    if (!cur) return;
    const L = shown(), k = L.findIndex(c => c.dataset.id === cur), next = L[(k + dir + L.length) % L.length];
    if (next) openDetail(next);
  }
  back.addEventListener('click', () => closeDetail());
  pd.addEventListener('click', e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { setTab(tb.dataset.tab); return; }
    const tk = e.target.closest('[data-ti]');
    if (tk && window.actsOpenTask) { window.actsOpenTask(+tk.dataset.ti, [...pd.querySelectorAll('[data-ti]')].map(x => +x.dataset.ti), cur + ' tasks'); go(2); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') closeDetail(); else stepDetail(b.dataset.act === 'next' ? 1 : -1);
  });
  // click a dial to open it; click the open one to go back
  wrap.addEventListener('click', e => { const c = e.target.closest('.dc'); if (c) c.dataset.id === cur ? closeDetail() : openDetail(c); });
  wrap.addEventListener('keydown', e => {
    const c = e.target.closest('.dc');
    if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); c.dataset.id === cur ? closeDetail() : openDetail(c); }
  });
  // hover a phase: its planned and forecast windows. Hover a RACI box: the team, its role and its people, and its column lights up
  pd.addEventListener('pointerover', e => {
    const cell = e.target.closest('.rc td[data-c]');
    if (cell || e.target.closest('.rc')) {
      pd.querySelectorAll('.rc .xc').forEach(x => x.classList.remove('xc')); pdTip.classList.remove('show');
      if (!cell) return;
      pd.querySelectorAll(`.rc td[data-c="${cell.dataset.c}"]`).forEach(x => x.classList.add('xc'));
      if (!cell.dataset.r) return;
      const t = TEAMS[+cell.dataset.c], pp = peopleOf(byId[cur], t);
      pdTip.innerHTML = `<b>${esc(t.k)}</b><span class="ts">${ROLE[cell.dataset.r]}</span><span class="sub">${cell.dataset.a}</span><span class="sub">${esc(pp.join(', '))}</span>`;
      const r = cell.getBoundingClientRect(), s = sec.getBoundingClientRect();
      pdTip.style.left = (r.left + r.width / 2 - s.left) + 'px'; pdTip.style.top = (r.top - s.top) + 'px'; pdTip.classList.add('show');
      return;
    }
    const row = e.target.closest('.ga-row'), p = cur && byId[cur];
    if (!row || !p || !p.plan || !p.fc) return;
    const i = +row.dataset.i, k = kindOf(p, i), bar = row.querySelector('.ga-bar');
    const [ps, pe] = p.plan[i].map(day), [fs, fe] = p.fc[i].map(day);
    pdTip.innerHTML = `<b>${esc(PHASES[i].name)}</b><span class="ts">${k === 'done' ? 'Complete' : k === 'todo' ? 'Not started' : `${ST[p.status]}, ${p.pct}% complete`}</span>
      <span class="sub">Planned ${fmt(ps)} → ${fmt(pe)}</span><span class="sub">Forecast ${fmt(fs)} → ${fmt(fe)}</span>`;
    const r = bar.getBoundingClientRect(), s = sec.getBoundingClientRect();
    pdTip.style.left = (r.left + r.width / 2 - s.left) + 'px'; pdTip.style.top = (r.top - s.top) + 'px'; pdTip.classList.add('show');
  });
  pd.addEventListener('pointerout', e => { const row = e.target.closest('.ga-row'); if (row && !row.contains(e.relatedTarget)) pdTip.classList.remove('show'); });
  pd.addEventListener('pointerleave', () => { pdTip.classList.remove('show'); pd.querySelectorAll('.rc .xc').forEach(x => x.classList.remove('xc')); });
  pd.addEventListener('scroll', () => pdTip.classList.remove('show'), true);


  /* ---------------- filters: dials not in the list spin away, the rest glide to the centre ---------------- */
  let filter = 'active', fT = 0;
  // f: active, a status, shipped, or ph:i (the active projects in phase i, from page 1)
  const match = (p, f) => f.startsWith('ph:') ? !shipped(p) && p.done === +f.slice(3) : f === 'active' ? !shipped(p) : statusOf(p) === f;
  const fBtns = () => [...filters.querySelectorAll('button')];
  const emptyTxt = f => f.startsWith('ph:') ? `No active projects in ${PHASES[+f.slice(3)].name} right now.` : EMPTY[f];
  function movePill() {
    const b = fBtns().find(x => x.dataset.f === filter); if (!b || !b.offsetWidth) return;
    pill.style.transform = `translateX(${b.offsetLeft}px)`; pill.style.width = b.offsetWidth + 'px';
    pill.style.setProperty('--t', getComputedStyle(b).getPropertyValue('--t'));   // the pill takes the chosen filter's tint
  }
  fBtns().forEach(b => { b.querySelector('.n').textContent = PIPELINE.filter(p => match(p, b.dataset.f)).length; });
  function showEmpty(L) { empty.hidden = L.length > 0; empty.innerHTML = L.length ? '' : `<div><b>${emptyTxt(filter)}</b>Choose another filter to see the rest.</div>`; }
  // the phase picked on page 1, as one more filter at the end of the track until another is chosen
  function dropChip() { filters.querySelectorAll('.ph-tmp, .ph-tmp-sep').forEach(x => x.remove()); }
  function setChip(i) {
    dropChip();
    const n = PIPELINE.filter(p => match(p, 'ph:' + i)).length;
    filters.insertAdjacentHTML('beforeend', `<i class="ph-sep ph-tmp-sep" aria-hidden="true"></i><button data-f="ph:${i}" class="ph-tmp" aria-pressed="false" style="--pc:${PHC[i]}" title="Projects in ${esc(PHASES[i].name)} now; click again to show all"><i class="d"></i>In ${esc(PHASES[i].name)}<span class="n">${n}</span><span class="x" aria-hidden="true">✕</span></button>`);
  }
  function setFilter(f) {
    if (!(EMPTY[f] || f.startsWith('ph:')) || f === filter) return;
    if (!f.startsWith('ph:')) setTimeout(dropChip, RM ? 0 : 200);
    filter = f; fBtns().forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f))); movePill();
    closeDetail(true); hideTip(); clearTimeout(fT);
    const L = PIPELINE.filter(p => match(p, f)), want = new Set(L.map(p => p.id)); showEmpty(L);
    const leaving = cards.filter(c => !c.hidden && !want.has(c.dataset.id)), coming = cards.filter(c => c.hidden && want.has(c.dataset.id));
    const stay = cards.filter(c => !c.hidden && want.has(c.dataset.id)), out = RM ? 0 : 380;
    leaving.forEach((c, k) => RM || c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'rotate(-120deg) scale(.4)' }], { duration: out, delay: k * 50, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
    fT = setTimeout(() => {
      const before = new Map(stay.map(c => [c, c.getBoundingClientRect()]));
      leaving.forEach(c => { c.hidden = true; c.getAnimations().forEach(a => a.cancel()); });
      coming.forEach(c => { c.hidden = false; });
      fit(); wrap.scrollTop = 0; edges();
      // the dials that stay glide (and grow or shrink) to their new places
      stay.forEach(c => {
        const a = before.get(c), b = c.getBoundingClientRect(), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2, s = a.width / b.width;
        if (!RM && (Math.abs(dx) > .5 || Math.abs(dy) > .5 || Math.abs(s - 1) > .01)) c.animate([{ translate: `${dx}px ${dy}px`, scale: s }, { translate: '0 0', scale: 1 }], { duration: 600, easing: 'cubic-bezier(.3,1.2,.5,1)' });
      });
      // the dials that come in grow into their places one after another (not all at once), then sweep as usual
      let n = 0;
      shown().forEach((c, k) => {
        if (!coming.includes(c)) return;
        if (!RM) c.animate([{ opacity: 0, scale: .55, translate: '0 1.5em' }, { opacity: 1, scale: 1, translate: '0 0' }], { duration: 620, delay: n++ * 70, easing: 'cubic-bezier(.3,1.35,.5,1)', fill: 'backwards' });
        intro(c, k * .5);
      });
    }, out + leaving.length * 50);
    if (!leaving.length && !coming.length) shown().forEach((c, k) => intro(c, k * .5));   // same list: replay as feedback
  }
  filters.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) setFilter(b.classList.contains('ph-tmp') && b.dataset.f === filter ? 'active' : b.dataset.f); });

  /* ---------------- every visit: the dials sweep in; leaving resets the page ---------------- */
  // size the dials to the space: always sized for five to a row and two rows to a screen, whatever the filter
  // shows (a short list stays the same size, in the middle); a third row and more scroll (.scroll)
  function fit() {
    const n = shown().length; if (!n || !wrap.clientWidth) return;
    const cols = 5, rows = 2;
    wrap.classList.toggle('scroll', n > cols * rows);
    const cs = getComputedStyle(wrap), fs = parseFloat(cs.fontSize), gx = 3 * fs, gy = 2 * fs;   // gx, gy: the gaps between columns and rows, as in .ph-dials
    // the space inside the stage (not the open list, which is taller), less the scrollbar and the padding;
    // the width in whole pixels, rounded down, so five always fit when the page width is not a whole number
    const sb = frozen() ? sbw : wrap.offsetWidth - wrap.clientWidth;
    const W = Math.floor(stage.getBoundingClientRect().width) - 1 - sb, H = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // the card takes its share of the row (cw) and the dial inside it (w) is as big as the row's height allows:
    // a dial is 308/336 as tall as it is wide, plus the caption, and its text scales with it (never under .72): .917w + 4.3em at that scale
    const rowH = (H - gy * (rows - 1)) / rows;
    let hw = rowH / (308 / 336 + 4.3 / 21); if (hw / (21 * fs) < .72) hw = (rowH - 4.3 * .72 * fs) * 336 / 308;
    const cw = Math.floor(Math.min((W - gx * (cols - 1)) / cols, 26 * fs)), w = Math.floor(Math.min(cw, hw, 21 * fs));
    // on a very wide page the spare width goes into the gaps (up to 6em)
    const g = Math.max(gx, Math.min((W - cols * cw) / (cols - 1), 6 * fs));
    const fc = Math.min(fs, Math.max(.72 * fs, w / 21));   // the card's text size, as .dc works it out
    wrap.style.setProperty('--dw', w + 'px'); wrap.style.setProperty('--cw', cw + 'px'); wrap.style.setProperty('--gx', g + 'px');
    wrap.style.setProperty('--pi', ((cw - w) / 2 / fc + .8).toFixed(3) + 'em');   // the dial in the middle of a wider card
    const rw = Math.ceil(cols * cw + (cols - 1) * g + 2);   // a row holds five cards
    wrap.style.setProperty('--px', Math.max(0, (W - rw) / 2) + 'px');
    // the card's height: it fills its row (up to 1.4 times what it needs), the dial in the middle;
    // in em of the card, so an open dial keeps the same shape
    const c0 = shown().find(c => !c.classList.contains('big'));
    if (c0) {
      wrap.style.removeProperty('--dh');
      const f0 = c0.querySelector('.face'), h0 = f0.offsetHeight;
      wrap.style.setProperty('--dh', (Math.max(h0, Math.min(rowH, h0 * 1.4)) / fc).toFixed(3) + 'em');
    }
    edges();
  }
  // a list at once, no motion: on leaving the page, and before arriving from another page
  function showNow(f) {
    clearTimeout(fT); closeDetail(true); hideTip();
    if (!f.startsWith('ph:')) dropChip();
    filter = f; fBtns().forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f))); movePill();
    cards.forEach(c => { c.hidden = !match(byId[c.dataset.id], f); c.getAnimations().forEach(a => a.cancel()); small(c, true); hush(c); });
    showEmpty(PIPELINE.filter(p => match(p, f)));
    fit(); wrap.scrollTop = 0; edges();
  }
  const reset = () => showNow('active');
  // from another page: the list is set while this page is still on its way, and a project opens once it has landed
  let pendingOpen = null;
  window.phasesShowPhase = i => { setChip(i); showNow('ph:' + i); };
  window.phasesOpen = id => {
    const p = byId[id]; if (!p) return;
    showNow(shipped(p) ? 'shipped' : 'active'); pendingOpen = id;
  };
  let wasOn = false;
  new MutationObserver(() => {
    const on = sec.classList.contains('on');
    if (on && !wasOn) (window.whenSettled || (f => f()))(() => {   // once the page has landed
      if (!sec.classList.contains('on')) return;
      shown().forEach((c, k) => intro(c, k));
      if (pendingOpen) { const c = cardOf(pendingOpen); pendingOpen = null; if (c) openDetail(c); }
    });
    if (!on && wasOn) { reset(); pendingOpen = null; }
    wasOn = on;
  }).observe(sec, { attributes: true, attributeFilter: ['class'] });
  reset();
  if (sec.classList.contains('on')) { wasOn = true; shown().forEach((c, k) => intro(c, k)); }
  addEventListener('resize', () => { movePill(); hideTip(); pdTip.classList.remove('show'); fit(); if (cur) place(cardOf(cur), true); });
  if (document.fonts) document.fonts.ready.then(movePill);

  // keys while a project is open: ← → step, Esc goes back (app.js asks this first)
  window.phasesKey = e => {
    if (!cur || !sec.classList.contains('on')) return false;
    if (e.key === 'Escape') closeDetail(); else if (e.key === 'ArrowRight') stepDetail(1); else if (e.key === 'ArrowLeft') stepDetail(-1); else return false;
    return true;
  };
  window.phasesPresent = { show() { if (cur) closeDetail(true); if (filter !== 'active') setFilter('active'); } };
})();
