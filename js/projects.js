/* Projects (projects.html): the list of every project, and one project's page (projects.html?id=X2611) in three
   tabs: Details (customer, machine, PM, PO date, design progress), Schedule (the phase it is in, and the planned and
   forecast dates of the seven phases) and Tasks (who does what, by when).
   The delivery date and the days late come from the Shipping row, and the status from the days late (js/rules.js),
   so they are never typed. A task's team follows its person, and its work area is one of that team's.
   Admins change any project and add or remove projects; a project's PM changes that project; everyone else can look.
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
  const DISC = ['Mechanical (ME team)', 'Electrical (EE team)', 'Software (SW team)'];
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const X = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  const FIND = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';

  const canEdit = p => isAdmin || (!!p && p.pm === me.name);
  const openTasks = id => TASKS.filter(r => r[3] === id && !r[7]).length;

  /* ---------- the project being worked on: a copy, saved as a whole ---------- */
  let sel = null, W = null, start = '', isNew = false, tab = 'details', q = '', fs = 'all', seq = 0, rmArm = 0, warned = '';
  const snap = () => JSON.stringify(W);
  const dirty = () => !!W && (isNew || snap() !== start);
  function load(id) {
    const p = id && PIPELINE.find(x => x.id === id);
    isNew = !p; sel = p ? p.id : null; warned = '';
    const blank = () => PHASES.map(() => ['', '']);
    W = p ? { p: { ...clone(p), plan: clone(p.plan || blank()), fc: clone(p.fc || blank()), disc: clone(p.disc || DISC.map(n => [n, 0])) },
        t: TASKS.filter(r => r[3] === p.id).map(r => ({ k: ++seq, team: r[0], pic: r[1], area: r[2], phase: r[4], due: r[5], h: !!r[6], ok: !!r[7], t: r[8] })) }
      : { p: { id: 'X' + (Math.max(0, ...PIPELINE.map(x => +String(x.id).slice(1) || 0)) + 1), cust: '', pm: '', done: 0, status: 'ontrack', forecast: '', slip: 0,
          name: '', model: '', sector: '', po: '', plan: blank(), fc: blank(), disc: DISC.map(n => [n, 0]) }, t: [] };
    start = snap();
  }
  // the delivery date and days late from the Shipping row; the status from the days late, as page 1 explains it
  function derive(p) {
    const fe = p.fc[N - 1][1], pe = p.plan[N - 1][1];
    if (ok(fe)) { p.forecast = fe; if (ok(pe)) p.slip = between(pe, fe); }
    p.slip = +p.slip || 0; p.status = RULES.statusOf(p.slip);
  }

  /* ---------- the list ---------- */
  function list() {
    const L = PIPELINE.filter(p => (fs === 'all' || (fs === 'mine' ? p.pm === me.name : fs === 'late' ? p.slip > 0 && p.done < N : p.done >= N))
      && (!q || [p.id, p.cust, p.name, p.pm, p.model].join(' ').toLowerCase().includes(q)));
    const F = [['all', 'All'], ...(isAdmin ? [] : [['mine', 'I\'m PM']]), ['late', 'Running late'], ['shipped', 'Shipped']];
    pg.className = 'pg';
    pg.innerHTML = `<div class="pg-hd"><div><h1>Projects</h1><p>Every project, its phase dates and its tasks. ${isAdmin ? 'Open one to change it.' : 'Open one to see it, or to change it if you are its PM.'}</p></div></div>
      <section class="card pr-card"><div class="pr-top"><label class="ad-search">${FIND}<input type="search" id="q" placeholder="Search projects" value="${e(q)}" aria-label="Search projects"></label>
          <div class="sv-pills" role="group" aria-label="Show">${F.map(([k, l]) => `<button type="button" data-fs="${k}" aria-pressed="${fs === k}">${l}</button>`).join('')}</div>
          ${isAdmin ? `<button type="button" class="btn pr-new" id="new">${PLUS}New project</button>` : ''}</div>
        <div class="pr-scroll"><table class="pr-list"><thead><tr><th>Project</th><th>Customer</th><th>PM</th><th>Phases</th><th>Now</th><th>Status</th><th>Delivery</th><th>Open tasks</th></tr></thead><tbody>
        ${L.map((p, i) => { const [l, c] = stOf(p), n = openTasks(p.id); return `<tr data-id="${e(p.id)}" tabindex="0" style="--k:${i}" aria-label="${e(p.id)}, open">
          <td><b>${e(p.id)}</b><small>${e(p.name || p.model || '')}</small></td><td>${e(p.cust)}</td><td>${p.pm === me.name ? '<b>You</b>' : e(p.pm)}</td>
          <td><span class="pr-ph7" style="--c:${c}">${PHASES.map((x, j) => `<i class="${j < p.done ? 'd' : j === p.done ? 'c' : ''}"></i>`).join('')}</span></td>
          <td>${p.done < N ? e(PHASES[p.done].name) : 'Shipped'}</td><td><span class="pr-st" style="--c:${c}">${l}</span></td>
          <td>${fmt(p.forecast)}${p.slip > 0 && p.done < N ? `<small class="r">${plural(p.slip, 'day')} late</small>` : ''}</td><td>${n || '<span class="pr-muted">None</span>'}</td></tr>`; }).join('')}
        </tbody></table></div>${L.length ? '' : '<p class="sv-none">No projects match.</p>'}</section>`;
    const qi = $('#q');
    qi.oninput = () => { q = qi.value.trim().toLowerCase(); list(); const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    $$('[data-fs]').forEach(b => b.onclick = () => { fs = b.dataset.fs; list(); });
    $$('tr[data-id]').forEach(r => { r.onclick = () => go(r.dataset.id); r.onkeydown = ev => { if (ev.key === 'Enter') go(r.dataset.id); }; });
    if ($('#new')) $('#new').onclick = () => go('new');
    sync();
  }

  /* ---------- one project ---------- */
  const fld = (f, v, a = '') => `<input class="pr-in box" data-f="${f}" value="${e(v)}" ${a}>`;
  const row = (label, help, ctl) => `<div class="sv-row"><div><b>${label}</b>${help ? `<small>${help}</small>` : ''}</div><div>${ctl}</div></div>`;
  function details(p) {
    const people = staff(), pms = people.some(s => s.name === p.pm) || !p.pm ? people : [{ name: p.pm }, ...people];
    return row('Project number', 'Like X2611.', fld('p.id', p.id, 'style="max-width:10em" autocomplete="off"'))
      + row('Machine', 'Its name, model and the sector it is for.', `<div class="pr-two"><label class="wide">Machine name${fld('p.name', p.name, 'placeholder="For example, Inline Underfill Dispenser"')}</label><label>Model${fld('p.model', p.model)}</label><label>Sector${fld('p.sector', p.sector)}</label></div>`)
      + row('Customer', 'Pick one or type a new one.', fld('p.cust', p.cust, 'list="prCust" style="max-width:20em" autocomplete="off"') + `<datalist id="prCust">${[...new Set(PIPELINE.map(x => x.cust).filter(Boolean))].sort().map(c => `<option value="${e(c)}">`).join('')}</datalist>`)
      + row('Project manager', 'They can change this project and its tasks.', `<select class="pr-in box" data-f="p.pm" style="max-width:20em"><option value="">Choose a person</option>${pms.map(s => `<option${s.name === p.pm ? ' selected' : ''}>${e(s.name)}</option>`).join('')}</select>`)
      + row('PO date', '', `<input type="date" class="pr-in box" data-f="p.po" value="${e(p.po)}" style="width:12em">`)
      + row('Design progress', 'How far each design team is.', `<div class="pr-dp">${p.disc.map(([n, v], i) => `<span>${e(n)}</span><input type="range" min="0" max="100" step="5" value="${v}" data-f="disc.${i}" aria-label="${e(n)}"><input class="pr-in box" type="number" min="0" max="100" value="${v}" data-f="disc.${i}" aria-label="${e(n)}, percent">`).join('')}</div>`)
      + (isAdmin && !isNew ? row('Remove project', '', `<div class="sv-danger"><small id="rmWhy">Removes ${e(p.id)} and its ${plural(W.t.length, 'task')} from every page.</small><button type="button" class="btn danger" id="rm">Remove ${e(p.id)}</button></div>`) : '');
  }
  function schedule(p) {
    const c = stOf(p)[1];
    return `<div class="pr-now"><label>Now at <select class="pr-in box" data-f="p.done" data-re>${PHASES.map((x, i) => `<option value="${i}"${i === +p.done ? ' selected' : ''}>${e(x.name)}</option>`).join('')}<option value="${N}"${p.done >= N ? ' selected' : ''}>Shipped, all done</option></select></label>
        <span id="stNow"></span></div>
      <div class="pr-scroll"><table class="pr-sch" style="--c:${c}"><thead><tr><th></th><th colspan="2" class="grp">Planned</th><th colspan="2" class="grp">Forecast</th><th></th></tr>
        <tr><th>Phase</th><th>Start</th><th>End</th><th>Start</th><th>End</th><th class="late">Late</th></tr></thead><tbody>
        ${PHASES.map((x, i) => `<tr class="${i < p.done ? 'd' : i === +p.done ? 'c' : 'f'}"><td class="nm"><i></i>${e(x.name)}</td>
          ${[['plan', 0], ['plan', 1], ['fc', 0], ['fc', 1]].map(([k, j]) => `<td><input type="date" class="pr-in" data-f="${k}.${i}.${j}" value="${e(p[k][i][j])}" aria-label="${e(x.name)}, ${k === 'plan' ? 'planned' : 'forecast'} ${j ? 'end' : 'start'}"></td>`).join('')}
          <td class="late" data-late="${i}"></td></tr>`).join('')}</tbody></table></div>
      <p class="pr-dlv" id="dlv"></p>`;
  }
  function tasks() {
    const people = staff();
    return `<div class="pr-scroll"><table class="pr-tt"><colgroup><col style="width:2em"><col><col style="width:7em"><col style="width:9.5em"><col style="width:10em"><col style="width:9.2em"><col style="width:3.9em"><col style="width:2.3em"></colgroup>
      <thead><tr><th></th><th>Task</th><th>Phase</th><th>Person and team</th><th>Work area</th><th>Due</th><th></th><th></th></tr></thead><tbody>
      ${W.t.map(t => { const tm = team(t.team), A = tm.areas.includes(t.area) || !t.area ? tm.areas : [t.area, ...tm.areas], P = people.some(s => s.name === t.pic) || !t.pic ? people : [{ name: t.pic, team: t.team }, ...people];
        return `<tr class="${t.ok ? 'ok' : ''}" data-k="${t.k}">
        <td><button type="button" class="pr-cb" data-tf="ok" aria-pressed="${t.ok}" aria-label="Done" title="${t.ok ? 'Done. Click to mark as not done' : 'Mark as done'}">${TICK}</button></td>
        <td><input class="pr-in tx" data-f="t.${t.k}.t" value="${e(t.t)}" placeholder="What needs doing" aria-label="Task"></td>
        <td><select class="pr-in" data-f="t.${t.k}.phase" aria-label="Phase">${PHASES.map(x => `<option value="${e(x.name)}"${x.name === t.phase ? ' selected' : ''}>${e(x.short)}</option>`).join('')}</select></td>
        <td><div class="pw" title="${e(t.team || 'The team follows the person')}">${t.team ? `<i class="dot" style="--c:${tm.c}"></i>` : ''}<select class="pr-in" data-f="t.${t.k}.pic" data-re aria-label="Person"><option value="">Choose</option>
          ${TEAMS.map(g => { const S = P.filter(s => s.team === g.k); return S.length ? `<optgroup label="${e(g.k)}">${S.map(s => `<option${s.name === t.pic ? ' selected' : ''}>${e(s.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div></td>
        <td><select class="pr-in" data-f="t.${t.k}.area" aria-label="Work area">${A.map(a => `<option${a === t.area ? ' selected' : ''}>${e(a)}</option>`).join('') || '<option value="">Choose a person first</option>'}</select></td>
        <td><input type="date" class="pr-in" data-f="t.${t.k}.due" value="${e(t.due)}" aria-label="Due"></td>
        <td><button type="button" class="pr-hi" data-tf="h" aria-pressed="${t.h}" title="High priority">High</button></td>
        <td><button type="button" class="pr-rm" data-rmt="${t.k}" aria-label="Remove task" title="Remove task">${X}</button></td></tr>`; }).join('')}
      </tbody></table></div>${W.t.length ? '' : '<p class="pr-muted" style="font-size:.9em">No tasks on this project yet.</p>'}
      <p class="pr-warn" id="fit"></p>
      <button type="button" class="btn ghost pr-addt" id="addT">${PLUS}Add task</button>`;
  }
  function project() {
    const p = W.p, edit = canEdit(isNew ? null : PIPELINE.find(x => x.id === sel)) || isNew;
    pg.className = 'pg';
    pg.innerHTML = `<div class="pr-hd"><div><a class="lnk pr-back" href="projects.html" id="back">&larr; All projects</a>
        <h1><span id="hId">${e(p.id)}</span><small id="hNm">${e(p.name)}</small></h1>
        <p><span id="hCu"></span><span id="hSt"></span></p></div><div class="pr-dl" id="hDl"></div></div>
      <div class="pr-tabs" role="tablist">${[['details', 'Details'], ['sched', 'Schedule'], ['tasks', `Tasks<span class="pr-cnt">${W.t.length}</span>`]].map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
      ${edit ? '' : `<p class="pr-ro">Only ${e(p.pm || 'its project manager')} (the PM) or an admin can change ${e(p.id)}.</p>`}
      <section class="card pr-sec"><fieldset${edit ? '' : ' disabled'}>${tab === 'details' ? details(p) : tab === 'sched' ? schedule(p) : tasks()}</fieldset></section>`;
    $('#back').onclick = ev => { ev.preventDefault(); go(null); };
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; project(); });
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
      $$('[data-late]').forEach(td => { const i = +td.dataset.late, a = p.plan[i][1], b = p.fc[i][1], d = ok(a) && ok(b) ? between(a, b) : 0; td.innerHTML = d > 0 ? `<span class="r">+${d}d</span>` : d < 0 ? `<span class="pr-ok">${d}d</span>` : ''; });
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
    else if (f[0] === 'plan' || f[0] === 'fc') W.p[f[0]][+f[1]][+f[2]] = v;
    else if (f[0] === 'disc') { const n = Math.max(0, Math.min(100, Math.round(+v) || 0)); W.p.disc[+f[1]][1] = n; $$(`[data-f="disc.${f[1]}"]`).forEach(x => { if (x !== el) x.value = n; }); }
    else if (f[0] === 't') {
      const t = W.t.find(x => x.k === +f[1]); t[f[2]] = v;
      if (f[2] === 'pic') { const s = DIR.data.staff.find(x => x.name === v); if (s && s.team) t.team = s.team; const A = team(t.team).areas; if (!A.includes(t.area)) t.area = A[0] || ''; }
    }
    el.classList.remove('bad'); warned = '';
    if (el.hasAttribute('data-re')) { const y = scrollY; project(); scrollTo(0, y); } else live();
  }
  pg.addEventListener('input', ev => { const el = ev.target.closest('[data-f]'); if (el && el.tagName !== 'SELECT') setF(el); });
  pg.addEventListener('change', ev => { const el = ev.target.closest('[data-f]'); if (el && el.tagName === 'SELECT') setF(el); });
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

    derive(p);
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
  // the whole data set, saved like a dashboard edit (js/edit.js)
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
