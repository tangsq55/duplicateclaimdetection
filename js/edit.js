/* Edit mode: an Edit button in the top bar opens a side panel to change the Overview numbers, the projects
   (page 2) and the team tasks (page 3), to see how the pages look with other data.
   Saving keeps the edits in this browser (localStorage) and reloads; edit-load.js puts them in before the pages draw.
   "Undo all edits" goes back to data.js. Nothing is sent anywhere and data.js is not changed. */
(function () {
  const KEY = 'nsw-preview-edits-v1', STATE = 'nsw-preview-edit-state';
  const now = new Date(), TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const daysTo = s => Math.round((fromIso(s) - TODAY) / 864e5);
  const fmt = s => { const x = fromIso(s); return `${x.getDate()} ${MON[x.getMonth()]}`; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const N = PHASES.length;
  const ST = { ontrack: ['On track', '#16a34a'], risk: ['At risk', '#e0a010'], delayed: ['Delayed', '#d9413f'] };
  const TEAM = Object.fromEntries(TEAMS.map(t => [t.k, t]));
  let seq = 0; const uid = () => 'k' + (++seq);

  /* ---------------- the working copy ---------------- */
  let W, dirty = false, tab = 'projects', open = null, teamF = 'all';
  function load() {
    W = {
      pipeline: clone(PIPELINE).map(p => ({ ...p, _k: uid(), _id0: p.id })),
      tasks: TASKS.map(r => ({ _k: uid(), team: r[0], pic: r[1], disc: r[2], area: r[3], pid: r[4], phase: r[5], due: iso(addDays(TODAY, r[6])), h: !!r[7], c: !!r[8], ok: !!r[9], t: r[10] })),
      overview: clone(OVERVIEW),
    };
    dirty = false;
  }
  const hasSaved = () => !!localStorage.getItem(KEY);

  /* ---------------- the button and the panel ---------------- */
  const pencil = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const btn = document.createElement('button');
  btn.className = 'ed-btn' + (hasSaved() ? ' has' : ''); btn.type = 'button'; btn.id = 'edBtn';
  btn.innerHTML = pencil + '<span>Edit</span>'; btn.title = hasSaved() ? 'Edit (showing your edits)' : 'Edit';
  $('.cv-acts').prepend(btn);

  document.body.insertAdjacentHTML('beforeend', `<div class="ed-scrim" id="edScrim"></div>
    <section class="ed-sheet" id="edSheet" role="dialog" aria-modal="true" aria-labelledby="edTitle" aria-hidden="true" tabindex="-1">
      <header class="ed-hd"><div><h2 id="edTitle">Edit data</h2><p>Changes stay in this browser only, to try out the pages. data.js is not changed.</p></div>
        <button class="ed-x" id="edX" type="button" aria-label="Close">✕</button></header>
      <div class="ta-track ed-tabs" id="edTabs" role="tablist"><i class="ta-pill" aria-hidden="true"></i>
        <button type="button" data-tab="overview" style="--c:#f69320"><i class="d"></i>Overview</button>
        <button type="button" data-tab="projects" style="--c:#19499d"><i class="d"></i>Projects<span class="n" id="edNP"></span></button>
        <button type="button" data-tab="tasks" style="--c:#13a0a8"><i class="d"></i>Tasks<span class="n" id="edNT"></span></button></div>
      <div class="ed-body" id="edBody"></div>
      <footer class="ed-ft"><button type="button" class="ed-undo" id="edUndo">Undo all edits</button><span class="ed-msg" id="edMsg"></span>
        <button type="button" class="ed-ghost" id="edDiscard">Discard</button><button type="button" class="ed-save" id="edSave">Save and show</button></footer>
    </section>
    <div class="ed-toast" id="edToast" role="status"></div>`);
  const sheet = $('#edSheet'), body = $('#edBody'), tabsEl = $('#edTabs'), msg = $('#edMsg');

  /* ---------------- small form pieces ---------------- */
  const a = v => esc(v == null ? '' : v);
  const txt = (label, f, v, o = {}) => `<label class="ed-f${o.w ? ' w' : ''}"><span>${label}</span><input type="text" data-f="${f}" value="${a(v)}"${o.ph ? ` placeholder="${a(o.ph)}"` : ''}${o.list ? ` list="${o.list}"` : ''}></label>`;
  const date = (label, f, v) => `<label class="ed-f"><span>${label}</span><input type="date" data-f="${f}" value="${a(v)}"></label>`;
  const num = (label, f, v, hint) => `<label class="ed-f"><span>${label}${hint ? ` <em>${hint}</em>` : ''}</span><input type="number" data-f="${f}" value="${a(v)}" step="1"></label>`;
  const sel = (label, f, v, opts) => `<label class="ed-f"><span>${label}</span><select data-f="${f}">${opts.map(o => `<option${o === v ? ' selected' : ''}>${a(o)}</option>`).join('')}</select></label>`;
  const sw = (label, f, on) => `<label class="ed-sw"><input type="checkbox" data-f="${f}"${on ? ' checked' : ''}><i></i>${label}</label>`;
  const chev = '<svg class="ed-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const row = (k, head, form) => `<div class="ed-row${open === k ? ' open' : ''}" data-k="${k}"><button type="button" class="ed-rh" aria-expanded="${open === k}">${head}${chev}</button>
    <div class="ed-rb"><div>${open === k ? form() : ''}</div></div></div>`;

  /* ---------------- Projects ---------------- */
  const phaseTxt = p => p.done >= N ? 'Shipped' : `${PHASES[p.done].short} ${p.pct}%`;
  const projHead = p => `<i class="ed-dot" style="--c:${p.done >= N ? '#3f6f7d' : ST[p.status][1]}"></i><span class="ed-t"><b>${a(p.id || 'No project number')}</b><small>${a(p.cust || '–')} · ${a(p.pm || '–')}</small></span><span class="ed-side">${phaseTxt(p)}</span>`;
  function projForm(p) {
    const shipped = p.done >= N;
    return `<div class="ed-form">
      ${txt('Project no.', 'id', p.id)}${txt('Customer', 'cust', p.cust)}
      ${txt('Project manager', 'pm', p.pm, { list: 'edPeople' })}${txt('Machine', 'name', p.name, { ph: 'Optional' })}
      <div class="ed-f w"><span>Current phase</span><div class="ed-steps">${PHASES.map((ph, i) => `<button type="button" data-done="${i}" class="${i < p.done ? 'd' : i === p.done ? 'c' : ''}" style="--c:${shipped ? '#3f6f7d' : ST[p.status][1]}" title="${a(ph.name)}">${a(ph.short)}</button>`).join('')}<button type="button" data-done="${N}" class="ship${shipped ? ' c' : ''}">Shipped</button></div></div>
      <label class="ed-f w${shipped ? ' off' : ''}"><span>Progress in ${a(shipped ? 'the phase' : PHASES[p.done].name)} <output>${p.pct}%</output></span><input type="range" min="0" max="100" step="1" data-f="pct" value="${p.pct}"${shipped ? ' disabled' : ''}></label>
      <div class="ed-f w${shipped ? ' off' : ''}"><span>Status of the current phase</span><div class="ed-seg">${Object.entries(ST).map(([k, [t, c]]) => `<button type="button" data-status="${k}" style="--c:${c}" aria-pressed="${p.status === k}"${shipped ? ' disabled' : ''}><i></i>${t}</button>`).join('')}</div></div>
      ${date('Forecast delivery', 'forecast', p.forecast)}${num('Slip, days', 'slip', p.slip, 'forecast minus planned')}
      <div class="ed-f w ed-end"><button type="button" class="ed-del" data-act="del">Delete this project</button></div></div>`;
  }
  function projects() {
    return `<div class="ed-tools"><p>Pick a project to change it. Page 2 sorts them by itself.</p><button type="button" class="ed-add" data-act="add-p">+ Add a project</button></div>
      <div class="ed-list">${W.pipeline.map(p => row(p._k, projHead(p), () => projForm(p))).join('')}</div>`;
  }

  /* ---------------- Tasks ---------------- */
  const taskIcon = t => t.ok ? '<i class="ed-ic ok" title="Completed">✓</i>' : daysTo(t.due) < 0 ? '<i class="ed-ic ov" title="Overdue"></i>' : '<i class="ed-ic"></i>';
  const taskHead = t => `${taskIcon(t)}<span class="ed-t"><b>${a(t.t || 'No task text')}</b><small><i class="ed-tdot" style="--c:${TEAM[t.team] ? TEAM[t.team].c : '#8b97aa'}"></i>${a(t.pic || '–')} · ${a(t.pid)} · ${a(t.area)}</small></span><span class="ed-side${!t.ok && daysTo(t.due) < 0 ? ' late' : ''}">${t.ok ? 'Done' : fmt(t.due)}</span>`;
  const pids = () => [...new Set([...W.pipeline.map(p => p.id), ...W.tasks.map(t => t.pid)])].filter(Boolean).sort();
  function taskForm(t) {
    const tm = TEAM[t.team] || TEAMS[0];
    return `<div class="ed-form">
      ${txt('Task', 't', t.t, { w: 1 })}
      ${sel('Team', 'team', t.team, TEAMS.map(x => x.k))}${txt('Person in charge', 'pic', t.pic, { list: 'edPeople' })}
      ${sel('Work area', 'area', t.area, tm.areas.includes(t.area) ? tm.areas : [t.area, ...tm.areas])}${txt('Discipline', 'disc', t.disc, { list: 'edDisc' })}
      ${sel('Project', 'pid', t.pid, pids())}${sel('Phase', 'phase', t.phase, PHASES.map(p => p.name))}
      ${date('Due date', 'due', t.due)}<div class="ed-f ed-when"><span>&nbsp;</span><p>${whenTxt(t.due)}</p></div>
      <div class="ed-f w ed-sws">${sw('High priority', 'h', t.h)}${sw('Critical project', 'c', t.c)}${sw('Completed', 'ok', t.ok)}</div>
      <div class="ed-f w ed-end"><button type="button" class="ed-del" data-act="del">Delete this task</button></div></div>`;
  }
  const whenTxt = s => { const d = daysTo(s); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d > 0 ? `In ${d} days` : `${-d} days ago`; };
  const shownTasks = () => W.tasks.filter(t => teamF === 'all' || t.team === teamF);
  function tasks() {
    const L = shownTasks().slice().sort((x, y) => (x.ok - y.ok) || (x.due < y.due ? -1 : x.due > y.due ? 1 : 0));
    return `<div class="ed-tools"><div class="ed-teams">${[{ k: 'all', c: '#19499d' }, ...TEAMS].map(x => `<button type="button" data-team="${a(x.k)}" style="--c:${x.c}" aria-pressed="${teamF === x.k}"><i></i>${a(x.k === 'all' ? 'All teams' : x.k)}</button>`).join('')}</div>
        <button type="button" class="ed-add" data-act="add-t">+ Add a task</button></div>
      <div class="ed-list">${L.length ? L.map(t => row(t._k, taskHead(t), () => taskForm(t))).join('') : '<p class="ed-none">No tasks for this team yet.</p>'}</div>`;
  }

  /* ---------------- Overview ---------------- */
  const SK = [['done', 'Done'], ['ontrack', 'On track'], ['risk', 'At risk'], ['delayed', 'Delayed'], ['todo', 'Not started']];
  const sumOf = ph => SK.reduce((s, [k]) => s + (+ph[k] || 0), 0);
  function sums() {
    const o = W.overview, hs = o.health.reduce((s, h) => s + (+h.n || 0), 0);
    const hEl = body.querySelector('.ed-hsum');
    if (hEl) { hEl.classList.toggle('bad', hs !== +o.total); hEl.textContent = hs === +o.total ? `Adds up to the ${o.total} projects` : `Adds up to ${hs}, but the total is ${o.total}`; }
    body.querySelectorAll('[data-sum]').forEach(el => { const s = sumOf(o.phases[+el.dataset.sum]); el.classList.toggle('bad', s !== +o.total); el.textContent = s === +o.total ? '✓' : s; el.title = s === +o.total ? 'Adds up to the total' : `Adds up to ${s}, the total is ${o.total}`; });
  }
  function overview() {
    const o = W.overview;
    return `<div class="ed-tools"><p>The numbers on page 1. Each phase row should add up to the total.</p><button type="button" class="ed-add" data-act="derive" title="Count them from the projects on page 2 (shipped ones left out)">Work out from the projects</button></div>
      <div class="ed-form ed-ov">
        <label class="ed-f"><span>Open projects</span><input type="number" min="0" data-o="total" value="${a(o.total)}"></label>
        <label class="ed-f"><span>Said under the total</span><input type="text" data-o="note" value="${a(o.note)}"></label>
        <div class="ed-f w"><span>By health</span><div class="ed-health">${o.health.map((h, i) => `<label style="--c:${ST[h.k][1]}"><i></i>${a(h.name)}<input type="number" min="0" data-h="${i}" value="${a(h.n)}"></label>`).join('')}</div><small class="ed-hsum"></small></div>
        <div class="ed-f w"><span>Each phase: how many projects are in each state</span>
          <div class="ed-tbl"><b></b>${SK.map(([, t]) => `<b>${t}</b>`).join('')}<b></b>
          ${o.phases.map((ph, i) => `<span>${a(ph.name)}</span>${SK.map(([k]) => `<input type="number" min="0" data-ph="${i}" data-s="${k}" value="${a(ph[k])}" aria-label="${a(ph.name)}, ${k}">`).join('')}<i data-sum="${i}"></i>`).join('')}</div></div>
      </div>`;
  }
  // the Overview numbers counted from the projects: active ones only; a phase is done, in its status, or not started
  function derive() {
    const A = W.pipeline.filter(p => p.done < N), o = W.overview;
    o.total = A.length;
    o.health.forEach(h => { h.n = A.filter(p => p.status === h.k).length; });
    o.phases.forEach((ph, i) => {
      const r = { done: 0, ontrack: 0, risk: 0, delayed: 0, todo: 0 };
      A.forEach(p => { if (p.done > i) r.done++; else if (p.done === i) r[p.status]++; else r.todo++; });
      Object.assign(ph, r);
    });
  }

  /* ---------------- drawing ---------------- */
  function datalists() {
    const people = [...new Set([...W.tasks.map(t => t.pic), ...W.pipeline.map(p => p.pm)])].filter(Boolean).sort();
    const discs = [...new Set(W.tasks.map(t => t.disc))].filter(Boolean).sort();
    return `<datalist id="edPeople">${people.map(p => `<option value="${a(p)}">`).join('')}</datalist><datalist id="edDisc">${discs.map(p => `<option value="${a(p)}">`).join('')}</datalist>`;
  }
  function render(keepScroll) {
    const y = body.scrollTop;
    body.innerHTML = (tab === 'projects' ? projects() : tab === 'tasks' ? tasks() : overview()) + datalists();
    if (tab === 'overview') sums();
    if (keepScroll) body.scrollTop = y;
    tabsEl.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    $('#edNP').textContent = W.pipeline.length; $('#edNT').textContent = W.tasks.length;
    pill(); foot();
  }
  function pill() {
    const b = tabsEl.querySelector('[aria-pressed="true"]'), p = tabsEl.querySelector('.ta-pill');
    if (b && b.offsetWidth) { p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`; p.style.setProperty('--c', getComputedStyle(b).getPropertyValue('--c')); }
  }
  function foot() {
    $('#edUndo').hidden = !hasSaved();
    $('#edDiscard').disabled = !dirty;
    sheet.classList.toggle('dirty', dirty);
    if (!msg.classList.contains('err')) msg.textContent = dirty ? 'Unsaved changes' : '';
  }
  const rowEl = k => body.querySelector(`.ed-row[data-k="${k}"]`);
  const item = k => (tab === 'projects' ? W.pipeline : W.tasks).find(x => x._k === k);
  // redraw one row (its head, and its form if open) without touching the rest of the list
  function redrawRow(k, form) {
    const r = rowEl(k), x = item(k); if (!r || !x) return;
    const head = tab === 'projects' ? projHead(x) : taskHead(x);
    r.querySelector('.ed-rh').innerHTML = head + chev;
    if (form) {
      const f = document.activeElement && r.contains(document.activeElement) ? document.activeElement.dataset.f : null;
      r.querySelector('.ed-rb > div').innerHTML = tab === 'projects' ? projForm(x) : taskForm(x);
      if (f) { const el = r.querySelector(`[data-f="${f}"]`); if (el) el.focus(); }
    }
  }
  function toggleRow(k) {
    const was = open; open = open === k ? null : k;
    if (was) { const r = rowEl(was); if (r) { r.classList.remove('open'); r.querySelector('.ed-rh').setAttribute('aria-expanded', 'false'); const inner = r.querySelector('.ed-rb > div'); setTimeout(() => { if (open !== was) inner.innerHTML = ''; }, 420); } }
    if (open) {
      const r = rowEl(open), x = item(open);
      r.querySelector('.ed-rb > div').innerHTML = tab === 'projects' ? projForm(x) : taskForm(x);
      requestAnimationFrame(() => { r.classList.add('open'); r.querySelector('.ed-rh').setAttribute('aria-expanded', 'true'); });
      setTimeout(() => { const rb = r.getBoundingClientRect(), bb = body.getBoundingClientRect(); if (rb.bottom > bb.bottom) body.scrollBy({ top: Math.min(rb.bottom - bb.bottom + 16, rb.top - bb.top - 8), behavior: 'smooth' }); }, 430);
    }
  }
  const touch = () => { dirty = true; msg.classList.remove('err'); foot(); };

  /* ---------------- open and close ---------------- */
  let lastFocus = null;
  function openSheet() {
    if (!W) load();
    const st = JSON.parse(sessionStorage.getItem(STATE) || 'null');
    if (st && st.tab && !dirty) { tab = st.tab; teamF = st.teamF || 'all'; const L = tab === 'projects' ? W.pipeline : W.tasks; open = st.open != null && L[st.open] ? L[st.open]._k : null; sessionStorage.removeItem(STATE); }
    else if (!dirty && !open) { const pg = curPage(); tab = ['overview', 'projects', 'tasks'][pg] || 'projects'; }
    lastFocus = document.activeElement;
    render();
    document.body.classList.add('ed-open'); sheet.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(pill);
    setTimeout(() => sheet.focus({ preventScroll: true }), 60);
  }
  function closeSheet() {
    document.body.classList.remove('ed-open'); sheet.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  const curPage = () => { const b = document.querySelector('#cvLinks [aria-current="page"]'); return b ? +b.dataset.go : 0; };

  /* ---------------- save, discard, undo ---------------- */
  function problem() {
    const ids = W.pipeline.map(p => p.id.trim());
    let i = ids.findIndex((id, j) => !id || ids.indexOf(id) !== j);
    if (i >= 0) return { tab: 'projects', k: W.pipeline[i]._k, t: ids[i] ? `Two projects are called ${ids[i]}.` : 'A project has no project number.' };
    const pe = W.pipeline.find(p => !String(p.cust || '').trim() || !String(p.pm || '').trim());
    if (pe) return { tab: 'projects', k: pe._k, t: `${pe.id} needs a customer and a project manager.` };
    i = W.tasks.findIndex(t => !t.t.trim() || !t.pic.trim());
    if (i >= 0) return { tab: 'tasks', k: W.tasks[i]._k, t: W.tasks[i].t.trim() ? 'A task has no person in charge.' : 'A task has no text.' };
    const bad = W.pipeline.find(p => !/^\d{4}-\d{2}-\d{2}$/.test(p.forecast)); if (bad) return { tab: 'projects', k: bad._k, t: `${bad.id} has no forecast date.` };
    const badT = W.tasks.find(t => !/^\d{4}-\d{2}-\d{2}$/.test(t.due)); if (badT) return { tab: 'tasks', k: badT._k, t: 'A task has no due date.' };
    return null;
  }
  function save() {
    const pb = problem();
    if (pb) { tab = pb.tab; teamF = 'all'; open = pb.k; render(); msg.textContent = pb.t; msg.classList.add('err'); const r = rowEl(pb.k); if (r) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const ren = Object.fromEntries(W.pipeline.filter(p => p._id0 && p._id0 !== p.id.trim()).map(p => [p._id0, p.id.trim()]));
    W.tasks.forEach(t => { if (ren[t.pid]) t.pid = ren[t.pid]; });
    const out = {
      v: 1, sig: window.DATA_SIG,
      pipeline: W.pipeline.map(({ _k, _id0, _new, ...p }) => ({ ...p, id: p.id.trim(), cust: p.cust.trim(), pm: p.pm.trim(), pct: +p.pct || 0, slip: +p.slip || 0 })),
      tasks: W.tasks.map(t => [t.team, t.pic.trim(), t.disc, t.area, t.pid, t.phase, t.due, t.h ? 1 : 0, t.c ? 1 : 0, t.ok ? 1 : 0, t.t.trim()]),
      overview: { ...W.overview, total: +W.overview.total || 0, health: W.overview.health.map(h => ({ ...h, n: +h.n || 0 })), phases: W.overview.phases.map(ph => ({ ...ph, ...Object.fromEntries(SK.map(([k]) => [k, +ph[k] || 0])) })) },
    };
    localStorage.setItem(KEY, JSON.stringify(out));
    const L = tab === 'projects' ? W.pipeline : W.tasks, oi = L.findIndex(x => x._k === open);
    sessionStorage.setItem(STATE, JSON.stringify({ page: curPage(), tab, teamF, open: oi >= 0 ? oi : null, toast: 'Saved. The pages now show your edits.' }));
    leave();
  }
  function discard() { open = null; load(); render(); }
  let undoArm = 0;
  function undo() {
    const b = $('#edUndo');
    if (Date.now() - undoArm > 3000) { undoArm = Date.now(); b.textContent = 'Click again to undo all'; b.classList.add('arm'); setTimeout(() => { b.textContent = 'Undo all edits'; b.classList.remove('arm'); }, 3000); return; }
    localStorage.removeItem(KEY);
    sessionStorage.setItem(STATE, JSON.stringify({ page: curPage(), toast: 'All edits undone. The pages show data.js again.' }));
    leave();
  }
  // fade the page out, then reload it with the new data
  function leave() { document.body.classList.add('ed-leaving'); setTimeout(() => location.reload(), RM ? 0 : 260); }

  /* ---------------- events ---------------- */
  btn.addEventListener('click', openSheet);
  $('#edX').addEventListener('click', closeSheet);
  $('#edScrim').addEventListener('click', closeSheet);
  $('#edSave').addEventListener('click', save);
  $('#edDiscard').addEventListener('click', discard);
  $('#edUndo').addEventListener('click', undo);
  tabsEl.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === tab) return; tab = b.dataset.tab; open = null; render(); body.scrollTop = 0; });

  let delArm = 0;
  body.addEventListener('click', e => {
    const t = e.target;
    const rh = t.closest('.ed-rh'); if (rh) { toggleRow(rh.parentElement.dataset.k); return; }
    const tb = t.closest('[data-team]'); if (tb) { teamF = tb.dataset.team; open = null; render(); return; }
    const act = t.closest('[data-act]')?.dataset.act;
    if (act === 'add-p') {
      const ids = new Set(W.pipeline.map(p => p.id)); let n = 1; while (ids.has('NEW-' + n)) n++;
      const p = { _k: uid(), _new: true, id: 'NEW-' + n, cust: '', pm: '', done: 0, pct: 0, status: 'ontrack', forecast: iso(addDays(TODAY, 120)), slip: 0 };
      W.pipeline.unshift(p); open = p._k; touch(); render(); body.scrollTop = 0; setTimeout(() => body.querySelector('[data-f="id"]')?.select(), 80); return;
    }
    if (act === 'add-t') {
      const tm = TEAM[teamF] || TEAMS[0];
      const x = { _k: uid(), team: tm.k, pic: '', disc: '', area: tm.areas[0], pid: W.pipeline[0] ? W.pipeline[0].id : '', phase: PHASES[0].name, due: iso(addDays(TODAY, 2)), h: false, c: false, ok: false, t: '' };
      W.tasks.unshift(x); open = x._k; touch(); render(); body.scrollTop = 0; setTimeout(() => body.querySelector('[data-f="t"]')?.focus(), 80); return;
    }
    if (act === 'derive') { derive(); touch(); render(true); return; }
    if (act === 'del') {
      if (Date.now() - delArm > 3000) { delArm = Date.now(); t.textContent = 'Click again to delete'; t.classList.add('arm'); setTimeout(() => { if (t.isConnected) { t.textContent = tab === 'projects' ? 'Delete this project' : 'Delete this task'; t.classList.remove('arm'); } }, 3000); return; }
      delArm = 0; const k = t.closest('.ed-row').dataset.k, L = tab === 'projects' ? W.pipeline : W.tasks;
      L.splice(L.findIndex(x => x._k === k), 1); open = null; touch();
      const r = rowEl(k); r.classList.add('gone'); setTimeout(() => render(true), RM ? 0 : 320); return;
    }
    const row = t.closest('.ed-row'); if (!row) return;
    const x = item(row.dataset.k); if (!x) return;
    const st = t.closest('[data-done]'); if (st) { x.done = +st.dataset.done; if (x.done >= N) x.pct = 0; touch(); redrawRow(x._k, true); return; }
    const sb = t.closest('[data-status]'); if (sb && !sb.disabled) { x.status = sb.dataset.status; touch(); redrawRow(x._k, true); return; }
  });
  body.addEventListener('input', e => {
    const el = e.target;
    if (tab === 'overview') {
      const o = W.overview;
      if (el.dataset.o) o[el.dataset.o] = el.type === 'number' ? el.value : el.value;
      else if (el.dataset.h) o.health[+el.dataset.h].n = el.value;
      else if (el.dataset.ph) o.phases[+el.dataset.ph][el.dataset.s] = el.value;
      touch(); sums(); return;
    }
    const row = el.closest('.ed-row'); if (!row || !el.dataset.f) return;
    const x = item(row.dataset.k), f = el.dataset.f;
    if (el.type === 'checkbox') x[f] = el.checked;
    else if (f === 'pct' || f === 'slip') x[f] = el.value === '' ? '' : +el.value;
    else if (f === 'forecast' && el.value) {
      // a later or earlier forecast moves the phases not yet done by the same days, and the slip with them
      const dd = Math.round((fromIso(el.value) - fromIso(x.forecast)) / 864e5);
      if (dd && x.fc) x.fc = x.fc.map((w, i) => i < x.done ? w : w.map(s => iso(addDays(fromIso(s), dd))));
      if (dd && !x._new) { x.slip = (+x.slip || 0) + dd; const s = row.querySelector('[data-f="slip"]'); if (s) s.value = x.slip; }
      x.forecast = el.value;
    }
    else x[f] = el.value;
    if (f === 'pct') { const o = row.querySelector('output'); if (o) o.textContent = el.value + '%'; }
    if (f === 'due') { const w = row.querySelector('.ed-when p'); if (w && el.value) w.textContent = whenTxt(el.value); }
    touch();
    redrawRow(x._k, false);
  });
  body.addEventListener('change', e => {
    const el = e.target, row = el.closest('.ed-row'); if (!row || tab !== 'tasks') return;
    const x = item(row.dataset.k);
    if (el.dataset.f === 'team') { const tm = TEAM[x.team]; if (tm && !tm.areas.includes(x.area)) x.area = tm.areas[0]; redrawRow(x._k, true); }
  });
  // keys typed in the panel stay in it (no page turns); Esc closes it
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('ed-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
    if (e.key === 'Tab') {
      const F = [...sheet.querySelectorAll('button:not([disabled]):not([hidden]), input:not([disabled]), select, [tabindex="0"]')].filter(el => el.offsetParent && !el.closest('.ed-row:not(.open) .ed-rb'));
      const first = F[0], last = F[F.length - 1];
      if (!sheet.contains(document.activeElement) || (e.shiftKey && (document.activeElement === first || document.activeElement === sheet))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    e.stopImmediatePropagation();
  }, true);
  // the wheel scrolls the list, never the pages behind
  sheet.addEventListener('wheel', e => { e.stopPropagation(); if (!e.target.closest('.ed-body')) e.preventDefault(); }, { passive: false });
  $('#edScrim').addEventListener('wheel', e => { e.stopPropagation(); e.preventDefault(); }, { passive: false });
  addEventListener('resize', pill);

  if (window.EDITS_STALE) {
    localStorage.removeItem(KEY); btn.classList.remove('has');
    const t = $('#edToast'); t.textContent = 'data.js was updated, so your old edits were cleared.';
    setTimeout(() => t.classList.add('show'), 500); setTimeout(() => t.classList.remove('show'), 5000);
  }

  /* ---------------- after a save or undo: back on the same page, with a note ---------------- */
  const st = JSON.parse(sessionStorage.getItem(STATE) || 'null');
  if (st) {
    // the note shows once; the tab and open row are kept for the next time the panel opens
    const { toast, ...rest } = st;
    if (rest.tab) sessionStorage.setItem(STATE, JSON.stringify(rest)); else sessionStorage.removeItem(STATE);
    st.toast = toast;
    const go = () => { if (st.page > 0 && slides[st.page]) window.scrollTo({ top: slides[st.page].offsetTop, behavior: 'instant' }); };
    if (document.readyState === 'complete') go(); else addEventListener('load', () => requestAnimationFrame(go));
    if (st.toast) { const t = $('#edToast'); t.textContent = st.toast; setTimeout(() => t.classList.add('show'), 500); setTimeout(() => t.classList.remove('show'), 4200); }
  }
})();
