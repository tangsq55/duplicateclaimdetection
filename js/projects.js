/* Projects (projects.html): every project as a route card (its phases 010 to 070, each one done stamped with the day
   it ended), and one project's page (projects.html?id=X2611): its phases as a line of stations, then three tabs:
   Details (customer, machine, PM, PO date, design progress), Schedule (the phase it is in, and the planned and
   forecast dates of the seven phases) and Tasks (who does what, by when).
   The delivery date and the days late come from the Shipping row, and the status from the days late (js/rules.js),
   so they are never typed. A task's team follows its person, and its work area is one of that team's.
   Everyone signed in can change a project's details, schedule and tasks; only admins add or remove projects.
   Saved like a dashboard edit: on the server for everyone when served by preview-server.js, otherwise in this browser. */
(function () {
  const me = DIR.me();
  if (!me) { location.replace('login.html?next=projects.html'); return; }
  const isAdmin = me.role === 'admin';
  if (!isAdmin) document.querySelector('.cv-links a[href="admin.html"]').remove();

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pg = $('#pg'), bar = $('#bar'), toastEl = $('#toast');
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const n0 = new Date(), T0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  const ISO = /^\d{4}-\d{2}-\d{2}$/, ok = s => ISO.test(s || '');
  const dt = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmt = s => { if (!ok(s)) return 'not set'; const x = dt(s); return x.getDate() + ' ' + MON[x.getMonth()] + (x.getFullYear() !== T0.getFullYear() ? ' ' + x.getFullYear() : ''); };
  const between = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const clone = o => JSON.parse(JSON.stringify(o));
  const N = PHASES.length;
  const ST = { ontrack: ['On track', '#2a9d5c'], risk: ['At risk', '#f29c4b'], delayed: ['Delayed', '#d9413f'], shipped: ['Shipped', '#8b97aa'] };
  const stOf = p => ST[p.done >= N ? 'shipped' : p.status] || ST.ontrack;
  const team = k => TEAMS.find(t => t.k === k) || { k, c: '#8b97aa', areas: [] };
  const staff = () => DIR.data.staff.filter(s => s.team);
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const X = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  const FIND = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';

  // everyone signed in can change a project; adding and removing projects stay with admins
  const canEdit = p => !!me;
  const openTasks = id => TASKS.filter(r => r[3] === id && !r[7]).length;

  /* ---------- the project being worked on: a copy, saved as a whole ---------- */
  // pick: the phase picked on the line (its row is marked on Schedule); fresh: a project just opened, so the line draws in
  let sel = null, W = null, start = '', isNew = false, tab = 'details', q = '', fs = 'all', seq = 0, rmArm = 0, warned = '', pick = -1, fresh = true;
  const snap = () => JSON.stringify(W);
  const dirty = () => !!W && (isNew || snap() !== start);
  function load(id) {
    const p = id && PIPELINE.find(x => x.id === id);
    isNew = !p; sel = p ? p.id : null; warned = ''; pick = -1; fresh = true;
    const blank = () => PHASES.map(() => ['', '']);
    W = p ? { p: { ...clone(p), plan: clone(p.plan || blank()), fc: clone(p.fc || blank()) },
        t: TASKS.filter(r => r[3] === p.id).map(r => ({ k: ++seq, team: r[0], pic: r[1], area: r[2], phase: r[4], due: r[5], h: !!r[6], ok: !!r[7], t: r[8] })) }
      : { p: { id: 'X' + (Math.max(0, ...PIPELINE.map(x => +String(x.id).slice(1) || 0)) + 1), cust: '', pm: '', done: 0, status: 'ontrack', forecast: '', slip: 0,
          name: '', model: '', sector: '', po: '', plan: blank(), fc: blank() }, t: [] };
    start = snap();
  }
  // the delivery date and days late from the Shipping row; the status from the days late, as page 1 explains it
  function derive(p) {
    const fe = p.fc[N - 1][1], pe = p.plan[N - 1][1];
    if (ok(fe)) { p.forecast = fe; if (ok(pe)) p.slip = between(pe, fe); }
    p.slip = +p.slip || 0; p.status = RULES.statusOf(p.slip);
  }

  /* ---------- the list: a route card for each project ---------- */
  // phase numbers like a routing's operations (010 to 070), and a finished phase's stamp: its end date, turned a
  // little as a hand would (the same turn each time for the same project and phase)
  const opNo = i => String((i + 1) * 10).padStart(3, '0');
  const tilt = (id, i) => (Math.abs([...(id + ':' + i)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 15) - 7;
  const stamp = (s, r, j, k = 0) => { const x = dt(s); return `<em class="pr-stamp" style="--r:${r}deg;--j:${j};--k:${k}" title="Done ${fmt(s)}"><b>${x.getDate()}</b><i>${MON[x.getMonth()]}</i></em>`; };
  const short = s => { if (!ok(s)) return 'not set'; const x = dt(s); return x.getDate() + ' ' + MON[x.getMonth()]; };
  const fcOf = (p, i, j) => ((p.fc || [])[i] || [])[j];
  const ini = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const pmC = name => team((DIR.data.staff.find(s => s.name === name) || {}).team).c;
  function card(p, k) {
    const [l, c] = stOf(p), n = openTasks(p.id), sh = p.done >= N, now = fcOf(p, p.done, 1), late = !sh && ok(now) && dt(now) < T0;
    return `<article class="pr-rc${sh ? ' shipped' : ''}" data-id="${e(p.id)}" tabindex="0" style="--c:${c};--k:${k}" aria-label="${e(p.id)}, ${e(p.cust)}, ${l}. Open">
      <header><b class="pr-rc-id">${e(p.id)}</b><span class="pr-rc-cu">${e(p.cust)}${p.name ? ', ' + e(p.name) : ''}</span><span class="pr-rc-st">${l}</span></header>
      <ol class="pr-route">${PHASES.map((x, i) => `<li class="${i < p.done ? 'd' : i === p.done ? 'c' : ''}"><small>${opNo(i)}</small><span>${e(x.short)}</span>${
        i < p.done && ok(fcOf(p, i, 1)) ? stamp(fcOf(p, i, 1), tilt(p.id, i), i, k) : i === p.done && ok(now) ? `<em class="due${late ? ' r' : ''}">by ${short(now)}</em>` : ''}</li>`).join('')}</ol>
      <footer><i class="pr-pm" style="--pc:${pmC(p.pm)}">${e(ini(p.pm))}</i><span>${p.pm === me.name ? 'You' : e(p.pm || 'No PM')}${n ? `, ${plural(n, 'open task')}` : ''}</span>
        <span class="pr-rc-dl">${sh ? 'Shipped' : 'Delivery'} <b>${fmt(p.forecast)}</b>${p.slip > 0 && !sh ? ` <em>+${p.slip}d</em>` : ''}</span></footer></article>`;
  }
  function list(anim = true) {
    const op = $('.pr-flp'), was = op && [op.style.getPropertyValue('--x'), op.style.getPropertyValue('--w')];   // where the filter pill was
    // the filters follow the status: on track, at risk, delayed, shipped
    const stK = p => p.done >= N ? 'shipped' : ST[p.status] ? p.status : 'ontrack';
    const L = PIPELINE.filter(p => (fs === 'all' || (fs === 'mine' ? p.pm === me.name : stK(p) === fs))
      && (!q || [p.id, p.cust, p.name, p.pm, p.model].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => ((a.done >= N) - (b.done >= N)) || (b.slip - a.slip) || String(a.id).localeCompare(b.id));
    const F = [['all', 'All'], ...(isAdmin ? [] : [['mine', 'I\'m PM']]), ['ontrack', 'On Track'], ['risk', 'At Risk'], ['delayed', 'Delayed'], ['shipped', 'Shipped']];
    const act = PIPELINE.filter(p => p.done < N), lateN = act.filter(p => p.slip > 0).length;
    pg.className = 'pg pr-wide';
    pg.innerHTML = `<div class="pg-hd"><div><h1>Projects</h1><p><b>${act.length}</b> being built, <b class="${lateN ? 'r' : ''}">${lateN}</b> running late, ${PIPELINE.length - act.length} shipped. ${isAdmin ? 'Open one to change it.' : 'Open one to see it, or to change it if you are its PM.'}</p></div></div>
      <div class="pr-top"><label class="ad-search">${FIND}<input type="search" id="q" placeholder="Search projects" value="${e(q)}" aria-label="Search projects"></label>
        <div class="sv-pills pr-fl" role="group" aria-label="Show">${F.map(([k, l]) => `<button type="button" data-fs="${k}" aria-pressed="${fs === k}" style="--c:${ST[k] ? ST[k][1] : '#19499d'}">${ST[k] ? '<i class="d"></i>' : ''}${l}<small>${k === 'all' ? PIPELINE.length : k === 'mine' ? PIPELINE.filter(p => p.pm === me.name).length : PIPELINE.filter(p => stK(p) === k).length}</small></button>`).join('')}<i class="pr-flp" aria-hidden="true"></i></div>
        ${isAdmin ? `<button type="button" class="btn pr-new" id="new">${PLUS}New project</button>` : ''}</div>
      <div class="pr-cards${anim === 'swap' ? ' swap' : anim ? ' anim' : ''}">${L.map(card).join('')}</div>${L.length ? '' : '<p class="sv-none">No projects match.</p>'}`;
    const qi = $('#q');
    qi.oninput = () => { q = qi.value.trim().toLowerCase(); list(false); const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    $$('[data-fs]').forEach(b => b.onclick = () => { if (fs === b.dataset.fs) return; fs = b.dataset.fs; list('swap'); });
    flPill(was);
    $$('.pr-rc[data-id]').forEach(r => { r.onclick = () => go(r.dataset.id); r.onkeydown = ev => { if (ev.key === 'Enter') go(r.dataset.id); }; });
    if ($('#new')) $('#new').onclick = () => go('new');
    sync();
  }

  /* ---------- one project ---------- */
  // Details: boxes like a printed form, a label in the corner of each
  const cell = (label, ctl, span = 1) => `<label class="pr-c" style="grid-column:span ${span}"><small>${label}</small>${ctl}</label>`;
  const fld = (f, v, a = '') => `<input class="pr-in" data-f="${f}" value="${e(v)}" ${a}>`;
  function details(p) {
    const people = staff(), pms = people.some(s => s.name === p.pm) || !p.pm ? people : [{ name: p.pm }, ...people];
    return `<div class="pr-form">${cell('Project number', fld('p.id', p.id, 'placeholder="Like X2611" autocomplete="off"'))}
        ${cell('Customer', fld('p.cust', p.cust, 'list="prCust" placeholder="Pick or type one" autocomplete="off"') + `<datalist id="prCust">${[...new Set(PIPELINE.map(x => x.cust).filter(Boolean))].sort().map(c => `<option value="${e(c)}">`).join('')}</datalist>`)}
        ${cell('Project manager', `<select class="pr-in" data-f="p.pm"><option value="">Choose a person</option>${pms.map(s => `<option${s.name === p.pm ? ' selected' : ''}>${e(s.name)}</option>`).join('')}</select>`)}
        ${cell('PO date', `<input type="date" class="pr-in" data-f="p.po" value="${e(p.po)}">`)}
        ${cell('Machine name', fld('p.name', p.name, 'placeholder="For example, Inline Underfill Dispenser"'), 2)}${cell('Model', fld('p.model', p.model))}${cell('Sector', fld('p.sector', p.sector))}
        <div class="pr-c" style="grid-column:1 / -1"><small>Design progress, worked out from the Design tasks</small><div class="pr-dp" id="dp">${dpHTML()}</div></div></div>
      ${isAdmin && !isNew ? `<div class="sv-danger"><small id="rmWhy">Removes ${e(p.id)} and its ${plural(W.t.length, 'task')} from every page.</small><button type="button" class="btn danger" id="rm">Remove ${e(p.id)}</button></div>` : ''}`;
  }
  // design progress is not typed: each design team's share of its Design tasks completed (RULES.designOf), from the tasks as edited here
  function dpHTML() {
    const p = { ...W.p, done: +W.p.done }, rows = W.t.map(t => [t.team, t.pic, t.area, p.id, t.phase, t.due, 0, t.ok ? 1 : 0, t.t]);
    return RULES.designOf(p, rows).map(d => `<span>${d.name} (${d.team})</span><i><b style="width:${d.pct}%"></b></i><small><b>${d.pct}%</b> ${
      p.done > 1 ? 'Design done' : p.done < 1 ? 'Not started' : d.of ? `${d.done} of ${plural(d.of, 'task')} done` : 'No Design tasks yet'}</small>`).join('');
  }
  // Schedule: the route, one row for each phase; a phase gets its stamp once it is done
  function schedule(p) {
    const c = stOf(p)[1];
    // a done phase's dates are history: text, until "Now at" is set back to it
    const date = (k, i, j) => i < p.done ? `<span class="pr-dt ro"><span${ok(p[k][i][j]) ? '' : ' class="no"'}>${dueTx(p[k][i][j])}</span></span>` : `<label class="pr-dt"><input type="date" class="pr-in" data-f="${k}.${i}.${j}" value="${e(p[k][i][j])}" aria-label="${e(PHASES[i].name)}, ${k === 'plan' ? 'planned' : 'forecast'} ${j ? 'end' : 'start'}"><span${ok(p[k][i][j]) ? '' : ' class="no"'}>${dueTx(p[k][i][j])}</span></label>`;
    return `<div class="pr-now"><label>Now at <select class="pr-in box" data-f="p.done" data-re>${PHASES.map((x, i) => `<option value="${i}"${i === +p.done ? ' selected' : ''}>${e(x.name)}</option>`).join('')}<option value="${N}"${p.done >= N ? ' selected' : ''}>Shipped, all done</option></select></label>
        <span id="stNow"></span></div>
      <div class="pr-scroll"><table class="pr-rt" style="--c:${c}"><thead><tr><th>Op</th><th>Phase</th><th>Planned</th><th>Forecast</th><th class="late">Late</th><th>Done</th></tr></thead><tbody>
        ${PHASES.map((x, i) => `<tr class="${i < p.done ? 'd' : i === +p.done ? 'c' : 'f'}${i === pick ? ' pick' : ''}"><td class="op">${opNo(i)}</td><td class="nm">${e(x.name)}</td>
          <td><span class="two">${date('plan', i, 0)}<span>to</span>${date('plan', i, 1)}</span></td><td><span class="two">${date('fc', i, 0)}<span>to</span>${date('fc', i, 1)}</span></td>
          <td class="late" data-late="${i}"></td><td class="sg" data-sg="${i}"></td></tr>`).join('')}</tbody></table></div>
      <p class="pr-dlv" id="dlv"></p>`;
  }
  // the phases as a line of stations above the tabs: done, the one it is in, still to come; a click opens its dates
  function line(p) {
    const c = stOf(p)[1], f = p.done >= N ? 1 : +p.done / (N - 1);
    return `<section class="pr-line${fresh ? ' anim' : ''}" id="line" style="--c:${c};--f:${f}" aria-label="Phases">${PHASES.map((x, i) =>
      `<button type="button" class="pr-sn ${i < p.done ? 'd' : i === +p.done ? 'c' : 'f'}" data-sn="${i}" aria-pressed="${tab === 'sched' && i === pick}" title="Open ${e(x.name)}'s dates"><i></i><b>${e(x.name)}</b>
        <small data-lp="${i}"></small><small data-lf="${i}"></small><em data-ld="${i}"></em></button>`).join('')}</section>`;
  }
  // a due date reads like "24 Dec" until it is clicked; red once it has passed and the task is still open
  const dueTx = d => { if (!ok(d)) return 'Set a date'; const x = dt(d); return x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); };
  const dueCls = t => !ok(t.due) ? ' class="no"' : !t.ok && dt(t.due) < T0 ? ' class="r"' : '';
  function tasks() {
    const people = staff();
    return `<div class="pr-scroll"><table class="pr-tt"><colgroup><col style="width:2em"><col><col style="width:5.6em"><col style="width:9.4em"><col style="width:11.4em"><col style="width:8.4em"><col style="width:3.9em"><col style="width:2.3em"></colgroup>
      <thead><tr><th></th><th>Task</th><th>Phase</th><th>Person and team</th><th>Work area</th><th>Due</th><th></th><th></th></tr></thead><tbody>
      ${W.t.map(t => { const tm = team(t.team), A = tm.areas.includes(t.area) || !t.area ? tm.areas : [t.area, ...tm.areas], P = people.some(s => s.name === t.pic) || !t.pic ? people : [{ name: t.pic, team: t.team }, ...people];
        const cb = `<td><button type="button" class="pr-cb" data-tf="ok" aria-pressed="${t.ok}" aria-label="Done" title="${t.ok ? 'Done. Click to mark as not done' : 'Mark as done'}">${TICK}</button></td>`,
          rm = `<td><button type="button" class="pr-rm" data-rmt="${t.k}" aria-label="Remove task" title="Remove task">${X}</button></td>`;
        // a done task is history: text, until it is unticked
        if (t.ok) return `<tr class="ok" data-k="${t.k}">${cb}<td><span class="pr-tx tx">${e(t.t)}</span></td>
          <td><span class="pr-tx">${e((PHASES.find(x => x.name === t.phase) || { short: t.phase }).short)}</span></td>
          <td><div class="pw">${t.team ? `<i class="dot" style="--c:${tm.c}"></i>` : ''}<span class="pr-tx">${e(t.pic)}</span></div></td>
          <td><span class="pr-tx">${e(t.area)}</span></td><td><span class="pr-dt ro"><span>${dueTx(t.due)}</span></span></td>
          <td>${t.h ? '<span class="pr-hi ro">High</span>' : ''}</td>${rm}</tr>`;
        return `<tr data-k="${t.k}">
        <td><button type="button" class="pr-cb" data-tf="ok" aria-pressed="${t.ok}" aria-label="Done" title="${t.ok ? 'Done. Click to mark as not done' : 'Mark as done'}">${TICK}</button></td>
        <td><input class="pr-in tx" data-f="t.${t.k}.t" value="${e(t.t)}" placeholder="What needs doing" aria-label="Task"></td>
        <td><select class="pr-in" data-f="t.${t.k}.phase" aria-label="Phase">${PHASES.map(x => `<option value="${e(x.name)}"${x.name === t.phase ? ' selected' : ''}>${e(x.short)}</option>`).join('')}</select></td>
        <td><div class="pw" title="${e(t.team || 'The team follows the person')}">${t.team ? `<i class="dot" style="--c:${tm.c}"></i>` : ''}<select class="pr-in" data-f="t.${t.k}.pic" data-re aria-label="Person"><option value="">Choose</option>
          ${TEAMS.map(g => { const S = P.filter(s => s.team === g.k); return S.length ? `<optgroup label="${e(g.k)}">${S.map(s => `<option${s.name === t.pic ? ' selected' : ''}>${e(s.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div></td>
        <td><select class="pr-in" data-f="t.${t.k}.area" aria-label="Work area">${A.map(a => `<option${a === t.area ? ' selected' : ''}>${e(a)}</option>`).join('') || '<option value="">Choose a person first</option>'}</select></td>
        <td><label class="pr-dt"><input type="date" class="pr-in" data-f="t.${t.k}.due" value="${e(t.due)}" aria-label="Due"><span data-dt="${t.k}"${dueCls(t)}>${dueTx(t.due)}</span></label></td>
        <td><button type="button" class="pr-hi" data-tf="h" aria-pressed="${t.h}" title="High priority">High</button></td>
        <td><button type="button" class="pr-rm" data-rmt="${t.k}" aria-label="Remove task" title="Remove task">${X}</button></td></tr>`; }).join('')}
      </tbody></table></div>${W.t.length ? '' : '<p class="pr-muted" style="font-size:.9em">No tasks on this project yet.</p>'}
      <p class="pr-warn" id="fit"></p>
      <button type="button" class="btn ghost pr-addt" id="addT">${PLUS}Add task</button>`;
  }
  // the filters' pill: under the chosen one, sliding there from where it was
  function flPill(was) {
    const g = $('.pr-fl'), b = g && $('[aria-pressed="true"]', g), p = g && $('.pr-flp', g); if (!b) return;
    const put = (x, w) => { p.style.setProperty('--x', x); p.style.setProperty('--w', w); p.style.setProperty('--c', b.style.getPropertyValue('--c')); };
    p.style.transition = 'none';
    if (was && was[0]) put(...was); else put(b.offsetLeft + 'px', b.offsetWidth + 'px');
    p.offsetWidth; p.style.transition = '';
    put(b.offsetLeft + 'px', b.offsetWidth + 'px');
    if (!was || !was[0]) document.fonts.ready.then(() => p.isConnected && (p.style.transition = 'none', put(b.offsetLeft + 'px', b.offsetWidth + 'px'), p.offsetWidth, p.style.transition = ''));
  }
  // the tabs' carriage: under the chosen tab, sliding there from where it was (was: [x, w], or nothing on a project just opened)
  function rail(was) {
    const t = $('.pr-tabs'), b = $('[aria-selected="true"]', t), c = $('.pr-car', t);
    const put = ([x, w]) => { c.style.setProperty('--x', x); c.style.setProperty('--w', w); };
    if (was && was[0]) { c.style.transition = 'none'; put(was); c.offsetWidth; c.style.transition = ''; }
    else { const at = () => { c.style.transition = 'none'; put([b.offsetLeft + 'px', b.offsetWidth + 'px']); c.offsetWidth; c.style.transition = ''; }; at(); document.fonts.ready.then(() => c.isConnected && at()); return; }
    put([b.offsetLeft + 'px', b.offsetWidth + 'px']);
  }
  // the way back: rolls over to say what is waiting in the list
  function backNote() {
    const n = PIPELINE.length, late = PIPELINE.filter(x => stOf(x) === ST.delayed).length;
    return `${n} project${n === 1 ? '' : 's'}, ${late ? `<b>${late} late</b>` : 'none late'}`;
  }
  function project() {
    const p = W.p, edit = canEdit(isNew ? null : PIPELINE.find(x => x.id === sel)) || isNew;
    pg.className = 'pg';
    derive(p);
    const car = $('.pr-car'), was = car && [car.style.getPropertyValue('--x'), car.style.getPropertyValue('--w')];   // where the carriage was, so it slides from there
    pg.innerHTML = `<div class="pr-hd"><div><a class="pr-back" href="projects.html" id="back"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg><span class="pr-roll"><span><em>All projects</em><em aria-hidden="true">${backNote()}</em></span></span></a>
        <h1><span id="hId">${e(p.id)}</span><small id="hNm">${e(p.name)}</small></h1>
        <p><span id="hCu"></span><span id="hSt"></span></p></div><div class="pr-dl" id="hDl"></div></div>
      ${edit ? '' : `<p class="pr-ro">Only ${e(p.pm || 'its project manager')} (the PM) or an admin can change ${e(p.id)}.</p>`}
      ${line(p)}
      <div class="pr-tabs" role="tablist" style="--c:${stOf(p)[1]}">${[['details', 'Details'], ['sched', 'Schedule'], ['tasks', `Tasks<span class="pr-cnt">${W.t.length}</span>`]].map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}<i class="pr-car" aria-hidden="true"></i></div>
      <section class="pr-sec"><fieldset${edit ? '' : ' disabled'}>${tab === 'details' ? details(p) : tab === 'sched' ? schedule(p) : tasks()}</fieldset></section>`;
    fresh = false; rail(was);
    $('#back').onclick = ev => { ev.preventDefault(); go(null); };
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; pick = -1; project(); });
    // a station on the line: its row on the Schedule tab, ready to type in
    $$('[data-sn]').forEach(b => b.onclick = () => {
      pick = +b.dataset.sn; tab = 'sched'; const y = scrollY; project(); scrollTo(0, y);
      const r = $('.pr-rt tr.pick'), f = r && r.querySelector('input:not(:disabled)');
      if (f) f.focus({ preventScroll: true }); if (r) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    if ($('#rm')) $('#rm').onclick = remove;
    if ($('#addT')) $('#addT').onclick = () => {
      W.t.push({ k: ++seq, team: '', pic: '', area: '', phase: PHASES[Math.min(+W.p.done, N - 1)].name, due: '', h: false, ok: false, t: '' });
      project(); const L = $$('.pr-tt .pr-in.tx'); L[L.length - 1].focus();
    };
    live();
  }
  // what follows from the typing: the header, delivery, days late per phase, tasks that don't fit the phase
  function live() {
    if (W && $('#hId')) {
      const p = W.p; derive(p);
      const [l, c] = stOf(p);
      $('#hId').textContent = p.id || 'New project'; $('#hNm').textContent = p.name;
      $('#hCu').textContent = `${p.cust || 'No customer yet'}, PM ${p.pm || 'not set'}. `;
      $('#hSt').innerHTML = `<span class="pr-st" style="--c:${c}">${l}</span>`;
      const late = p.slip > 0 ? `<span class="r">${plural(p.slip, 'day')} later than planned</span>` : p.slip < 0 ? `<span class="pr-ok">${plural(-p.slip, 'day')} early</span>` : '<span class="pr-ok">On plan</span>';
      $('#hDl').innerHTML = ok(p.forecast) ? `${p.done >= N ? 'Shipped' : 'Delivery'} <b>${fmt(p.forecast)}</b><br>${late}` : '<span class="pr-muted">No delivery date yet</span>';
      if ($('#dlv')) $('#dlv').innerHTML = ok(p.fc[N - 1][1]) ? `Delivery <b>${fmt(p.forecast)}</b>, ${late.toLowerCase()}. Both come from the Shipping row.` : 'The delivery date is the Shipping row’s forecast end.';
      if ($('#stNow')) $('#stNow').innerHTML = p.done < N ? `<span class="pr-st" style="--c:${c}">${l}</span> <small class="pr-muted">from the days late</small>` : '';
      const lateOf = i => { const a = p.plan[i][1], b = p.fc[i][1]; return ok(a) && ok(b) ? between(a, b) : 0; };
      $$('[data-late]').forEach(td => { const d = lateOf(+td.dataset.late); td.innerHTML = d > 0 ? `<span class="r">+${d}d</span>` : d < 0 ? `<span class="pr-ok">${d}d</span>` : ''; });
      // the stamps on the route (set again only when they change, so they press in once)
      $$('[data-sg]').forEach(td => { const i = +td.dataset.sg, s = p.fc[i][1], v = i < +p.done ? (ok(s) ? 's' + s : '') : i === +p.done ? 'now' : '';
        if (td.dataset.v !== v) { td.dataset.v = v; td.innerHTML = v === 'now' ? '<span class="now">Now</span>' : v ? stamp(s, tilt(p.id, i), i) : ''; } });
      // the line of stations
      const ln = $('#line');
      if (ln) {
        ln.style.setProperty('--c', c); const tb = $('.pr-tabs'); if (tb) tb.style.setProperty('--c', c);
        $$('[data-lp]', ln).forEach(x => x.textContent = 'Plan ' + short(p.plan[+x.dataset.lp][1]));
        $$('[data-lf]', ln).forEach(x => x.textContent = 'Forecast ' + short(p.fc[+x.dataset.lf][1]));
        $$('[data-ld]', ln).forEach(x => { const d = lateOf(+x.dataset.ld); x.className = d > 0 ? 'r' : 'pr-ok'; x.textContent = d > 0 ? `+${plural(d, 'day')}` : d < 0 ? `${plural(-d, 'day')} early` : 'On plan'; });
      }
      const dp = $('#dp'); if (dp) dp.innerHTML = dpHTML();
      const fit = $('#fit');
      if (fit) { const M = misfits(); fit.textContent = M.length ? `${plural(M.length, 'task')} ${M.length === 1 ? 'does' : 'do'} not fit the phase ${p.id} is in: ${M[0]}` : ''; }
    }
    sync();
  }
  const misfits = () => W.t.filter(t => t.t.trim()).map(t => RULES.misfit({ phase: t.phase, ok: t.ok }, { ...W.p, done: +W.p.done })).filter(Boolean);
  function sync() {
    const on = dirty();
    bar.classList.toggle('on', on);
    $('#barT').textContent = isNew ? 'New project' : 'Changes not saved';
    $('#undo').textContent = isNew ? 'Cancel' : 'Discard'; $('#save').textContent = isNew ? 'Add project' : 'Save';
  }

  /* ---------- typing ---------- */
  function setF(el) {
    const f = el.dataset.f.split('.'), v = el.value;
    if (f[0] === 'p') W.p[f[1]] = f[1] === 'done' ? +v : v;
    else if (f[0] === 'plan' || f[0] === 'fc') { W.p[f[0]][+f[1]][+f[2]] = v; const sp = el.nextElementSibling; if (sp) { sp.textContent = dueTx(v); sp.className = ok(v) ? '' : 'no'; } }
    else if (f[0] === 't') {
      const t = W.t.find(x => x.k === +f[1]); t[f[2]] = v;
      if (f[2] === 'due') { const sp = $(`[data-dt="${t.k}"]`); if (sp) { sp.textContent = dueTx(v); sp.className = (dueCls(t).match(/"(.*)"/) || [, ''])[1]; } }
      if (f[2] === 'pic') { const s = DIR.data.staff.find(x => x.name === v); if (s && s.team) t.team = s.team; const A = team(t.team).areas; if (!A.includes(t.area)) t.area = A[0] || ''; }
    }
    el.classList.remove('bad'); warned = '';
    if (el.hasAttribute('data-re')) { const y = scrollY; project(); scrollTo(0, y); } else live();
  }
  pg.addEventListener('input', ev => { const el = ev.target.closest('[data-f]'); if (el && el.tagName !== 'SELECT') setF(el); });
  pg.addEventListener('change', ev => { const el = ev.target.closest('[data-f]'); if (el && el.tagName === 'SELECT') setF(el); });
  // a click on a date opens its calendar straight away
  pg.addEventListener('click', ev => { const d = ev.target.closest('.pr-dt .pr-in'); if (d && d.showPicker) try { d.showPicker(); } catch (x) {} });
  pg.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tf], [data-rmt]'); if (!b) return;
    if (b.dataset.rmt) W.t = W.t.filter(x => x.k !== +b.dataset.rmt);
    else { const t = W.t.find(x => x.k === +b.closest('tr').dataset.k); t[b.dataset.tf] = !t[b.dataset.tf]; }
    const y = scrollY; project(); scrollTo(0, y);
  });

  /* ---------- moving between the list and a project ---------- */
  function nudge() { toast('Save or discard your changes first.', true); bar.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '0 0' }], 300); }
  function go(id, fromHistory) {
    if (dirty()) { nudge(); if (fromHistory) history.pushState(null, '', sel ? '?id=' + encodeURIComponent(sel) : isNew ? '?new' : 'projects.html'); return; }
    if (!id) { W = null; sel = null; isNew = false; if (!fromHistory) history.pushState(null, '', 'projects.html'); list(); scrollTo(0, 0); return; }
    if (id === 'new' && !isAdmin) id = null;
    if (id && id !== 'new' && !PIPELINE.some(p => p.id === id)) { toast(`There is no project ${id}.`, true); go(null, true); return; }
    load(id === 'new' ? null : id); tab = 'details';
    if (!fromHistory) history.pushState(null, '', id === 'new' ? '?new' : '?id=' + encodeURIComponent(id));
    project(); scrollTo(0, 0);
  }
  addEventListener('popstate', () => { const u = new URLSearchParams(location.search); go(u.has('new') ? 'new' : u.get('id'), true); });
  addEventListener('beforeunload', ev => { if (dirty()) { ev.preventDefault(); ev.returnValue = ''; } });

  /* ---------- saving ---------- */
  $('#undo').onclick = () => { if (isNew) { W = null; go(null); } else { load(sel); project(); } };
  $('#save').onclick = async () => {
    const p = W.p, others = PIPELINE.filter(x => x.id !== sel);
    p.id = p.id.trim().toUpperCase(); p.cust = p.cust.trim();
    // a problem: its tab, its field marked, and what to do
    const fail = (msg, t, f, k) => { tab = t; project(); if (f) $$(`[data-f="${f}"]`).forEach(x => x.classList.add('bad')); const el = k ? $(`tr[data-k="${k}"] .pr-in.tx`) : f && $(`[data-f="${f}"]`); if (el) el.focus(); toast(msg, true); };
    if (!/^X\d{4}$/.test(p.id)) return fail('The project number looks like X2611.', 'details', 'p.id');
    if (others.some(x => x.id === p.id)) return fail(`${p.id} is taken by another project.`, 'details', 'p.id');
    if (!p.cust) return fail('Type the customer.', 'details', 'p.cust');
    if (!p.pm) return fail('Choose the project manager.', 'details', 'p.pm');
    if (!ok(p.fc[N - 1][1])) return fail('Set the Shipping forecast end: it is the delivery date.', 'sched', `fc.${N - 1}.1`);
    for (const k of ['plan', 'fc']) for (let i = 0; i < N; i++) for (const j of [0, 1])
      if (!ok(p[k][i][j])) return fail('Fill in every phase’s planned and forecast dates.', 'sched', `${k}.${i}.${j}`);
    const empty = W.t.find(t => !t.t.trim() || !t.pic || !t.area || !ok(t.due));
    if (empty) return fail(!empty.t.trim() ? 'A task has no description.' : !empty.pic ? 'Choose who does each task.' : !empty.area ? 'Choose each task’s work area.' : 'Give each task a due date.', 'tasks', '', empty.k);
    // tasks that don't fit the phase: said once, a second Save keeps them
    const M = misfits();
    if (M.length && warned !== snap()) { warned = snap(); tab = 'tasks'; project(); toast(`Check the tasks: ${M[0]} Save again to keep them as they are.`, true); return; }

    derive(p); delete p.disc;   // design progress is worked out from the tasks, not stored
    // placeholder phase dates (sample) become real ones once someone changes them
    const was = JSON.parse(start).p; if (JSON.stringify([was.plan, was.fc]) !== JSON.stringify([p.plan, p.fc])) delete p.sample;
    const old = sel, P2 = clone(PIPELINE), i = P2.findIndex(x => x.id === old);
    if (i < 0) P2.push(p); else P2[i] = p;
    const rows = TASKS.map(r => [...r]), first = rows.findIndex(r => r[3] === old), keep = rows.filter(r => r[3] !== old);
    const mine = W.t.map(t => [t.team, t.pic, t.area, p.id, t.phase, t.due, t.h ? 1 : 0, t.ok ? 1 : 0, t.t.trim()]);
    const at = first < 0 ? keep.length : rows.slice(0, first).filter(r => r[3] !== old).length;
    keep.splice(at, 0, ...mine);
    if (!await store(P2, keep)) return;
    toast(isNew ? `${p.id} added. The dashboard and My page show it now.` : 'Saved. The dashboard and My page show it now.');
    history.replaceState(null, '', '?id=' + encodeURIComponent(p.id));
    load(p.id); project();
  };
  async function remove() {
    const b = $('#rm');
    if (Date.now() - rmArm > 4000) { rmArm = Date.now(); b.textContent = `Yes, remove ${sel}`; $('#rmWhy').classList.add('bad'); $('#rmWhy').textContent = `Click again to remove ${sel} and its ${plural(W.t.length, 'task')}. This can't be undone here.`; return; }
    const id = sel;
    if (!await store(PIPELINE.filter(x => x.id !== id), TASKS.filter(r => r[3] !== id).map(r => [...r]))) return;
    W = null; toast(`${id} removed.`); go(null);
  }
  // the whole data set, saved for every page (js/edit-load.js puts it in before they draw)
  async function store(pipeline, tasks) {
    const data = { v: 2, sig: window.DATA_SIG, pipeline, tasks };
    let st = 200;
    if (window.EDIT_STORE !== 'shared') { try { localStorage.setItem('nsw-preview-edits-v1', JSON.stringify(data)); } catch (x) { st = 0; } }
    else {
      try {
        const r = await fetch('__shared', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base: window.EDIT_REV || 0, data }) });
        st = r.status; if (r.ok) { window.EDIT_REV = (await r.json()).rev; window.EDITED = true; }
      } catch (x) { st = 0; }
    }
    if (st === 409) { toast('Someone else saved changes just now. Loading theirs…', true); W = null; setTimeout(() => location.reload(), 1600); return false; }
    if (st !== 200) { toast(st ? `Not saved (the server said ${st}).` : 'Not saved: the server can\'t be reached.', true); return false; }
    PIPELINE.splice(0, PIPELINE.length, ...pipeline); TASKS.splice(0, TASKS.length, ...tasks);
    return true;
  }

  let tt;
  function toast(m, isBad) {
    toastEl.textContent = m; toastEl.classList.toggle('bad', !!isBad); toastEl.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), isBad ? 4200 : 3200);
  }

  const u = new URLSearchParams(location.search);
  if (u.has('new') && isAdmin) { load(null); project(); }
  else if (u.get('id') && PIPELINE.some(p => p.id === u.get('id'))) { load(u.get('id')); project(); }
  else { if (u.get('id')) history.replaceState(null, '', 'projects.html'); list(); }
})();
