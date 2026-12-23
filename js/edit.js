/* Edit mode: an Edit button in the top bar opens a side panel to change the projects (page 2; page 1 is counted
   from them) and the team tasks (page 3), to see how the pages look with other data.
   Saving keeps the edits in this browser (localStorage) and reloads; edit-load.js puts them in before the pages draw.
   "Undo all edits" goes back to data.js. "Copy as data.js" puts the projects and tasks on the clipboard,
   written as data.js writes them, to paste in and keep. Nothing is sent anywhere and data.js is not changed. */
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
  let W, dirty = false, tab = 'projects', open = null, teamF = 'all', warnAck = false;
  function load() {
    W = {
      pipeline: clone(PIPELINE).map(p => ({ ...p, _k: uid(), _id0: p.id })),
      tasks: TASKS.map(r => ({ _k: uid(), team: r[0], pic: r[1], area: r[2], pid: r[3], phase: r[4], due: r[5], h: !!r[6], ok: !!r[7], t: r[8] })),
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
        <button type="button" data-tab="projects" style="--c:#19499d"><i class="d"></i>Projects<span class="n" id="edNP"></span></button>
        <button type="button" data-tab="tasks" style="--c:#13a0a8"><i class="d"></i>Tasks<span class="n" id="edNT"></span></button></div>
      <div class="ed-body" id="edBody"></div>
      <footer class="ed-ft"><button type="button" class="ed-undo" id="edUndo">Undo all edits</button><button type="button" class="ed-undo" id="edCopy" title="Copy the projects and tasks, to paste over PIPELINE and TASKS in js/data.js">Copy as data.js</button><span class="ed-msg" id="edMsg"></span>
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
  // the status follows the slip (rules.js)
  const statusOf = RULES.statusOf;
  // this project's tasks that no longer fit its phase, with a way to fix them all
  function leftHTML(p) {
    const L = W.tasks.filter(t => projOf(t.pid) === p && misfit(t)); if (!L.length) return '';
    const cur = p.done < N ? PHASES[p.done].name : null, nOpen = L.filter(t => !t.ok).length;
    return `<div class="ed-f w ed-warn"><p>${L.length} of its task${L.length === 1 ? ' does' : 's do'} not fit ${cur ? 'its phase now' : 'a shipped project'}: ${L.slice(0, 3).map(t => '“' + a(t.t) + '”').join(', ')}${L.length > 3 ? ' and ' + (L.length - 3) + ' more' : ''}.</p>
      <div>${cur ? `<button type="button" data-act="fit-move">Move ${L.length === 1 ? 'it' : 'them'} to ${a(cur)}</button>` : ''}${nOpen ? `<button type="button" data-act="fit-done">Mark ${nOpen === 1 ? 'it' : 'them'} completed</button>` : ''}</div></div>`;
  }
  // the phases as a stepper: done ones blue with a tick, the current one ringed in the status colour, the rest hollow.
  // After a click the blue line runs from the phase it was on to the new one.
  const stepFrom = new Map();
  function stepsHTML(p) {
    const p0 = stepFrom.has(p._k) ? stepFrom.get(p._k) : p.done; stepFrom.delete(p._k);
    const c = p.done >= N ? '#3f6f7d' : ST[p.status][1];
    const step = (i, short, name) => `<button type="button" data-done="${i}" class="${i < p.done ? 'd' : i === p.done ? 'c' : ''}"${i === p.done ? ' aria-current="step"' : ''} title="${a(name)}"><i></i><span>${a(short)}</span></button>`;
    return `<div class="ed-steps${p0 !== p.done ? ' run' : ''}" style="--c:${c};--p:${p.done / N};--p0:${p0 / N}">${PHASES.map((ph, i) => step(i, ph.short, ph.name)).join('')}${step(N, 'Shipped', 'Shipped')}</div>`;
  }
  function projForm(p) {
    const shipped = p.done >= N;
    return `<div class="ed-form">
      ${txt('Project no.', 'id', p.id)}${txt('Customer', 'cust', p.cust)}
      ${txt('Project manager', 'pm', p.pm, { list: 'edPeople', w: 1 })}
      <div class="ed-f w"><span>Current phase</span>${stepsHTML(p)}</div>
      ${leftHTML(p)}
      <label class="ed-f w${shipped ? ' off' : ''}"><span>Progress in ${a(shipped ? 'the phase' : PHASES[p.done].name)} <output>${p.pct}%</output></span><input type="range" min="0" max="100" step="1" data-f="pct" value="${p.pct}"${shipped ? ' disabled' : ''}></label>
      <div class="ed-f w${shipped ? ' off' : ''}"><span>Status <em>follows the slip: 1–7 days late is At risk, over 7 is Delayed</em></span><div class="ed-seg ed-ro">${Object.entries(ST).map(([k, [t, c]]) => `<button type="button" data-status="${k}" style="--c:${c}" aria-pressed="${p.status === k}" disabled><i></i>${t}</button>`).join('')}</div></div>
      ${date('Forecast delivery', 'forecast', p.forecast)}${num('Slip, days', 'slip', p.slip, 'forecast minus planned')}
      <div class="ed-f w ed-end"><button type="button" class="ed-del" data-act="del">Delete this project</button></div></div>`;
  }
  function projects() {
    return `<div class="ed-tools"><p>Pick a project to change it. Page 2 sorts them by itself; page 1 counts from them.</p><button type="button" class="ed-add" data-act="add-p">+ Add a project</button></div>
      <div class="ed-list">${W.pipeline.map(p => row(p._k, projHead(p), () => projForm(p))).join('')}</div>`;
  }

  /* ---------------- Tasks ---------------- */
  const taskIcon = t => t.ok ? '<i class="ed-ic ok" title="Completed">✓</i>' : daysTo(t.due) < 0 ? '<i class="ed-ic ov" title="Overdue"></i>' : '<i class="ed-ic"></i>';
  const taskHead = t => `${taskIcon(t)}<span class="ed-t"><b>${a(t.t || 'No task text')}</b><small><i class="ed-tdot" style="--c:${TEAM[t.team] ? TEAM[t.team].c : '#8b97aa'}"></i>${a(t.pic || '–')} · ${a(pidNow(t))} · ${a(t.area)}</small></span><span class="ed-side${!t.ok && daysTo(t.due) < 0 ? ' late' : ''}">${misfit(t) ? '<b class="ed-chk" title="Does not fit its project\'s phase">Check</b>' : ''}${t.ok ? 'Done' : fmt(t.due)}</span>`;
  // a project renamed here keeps its tasks: they still hold the old number until saved
  const projOf = id => W.pipeline.find(p => p.id === id) || W.pipeline.find(p => p._id0 === id);
  const pidNow = t => { const p = projOf(t.pid); return p ? p.id : t.pid; };
  const pids = t => [...new Set([...W.pipeline.map(p => p.id), pidNow(t)])].filter(Boolean).sort();
  // a task on a project that is Delayed shows as critical on page 3
  const critTxt = t => { const p = projOf(t.pid); return !p ? 'This project is not in the list.' : p.done >= N ? `${a(p.id)} is shipped.` : p.status === 'delayed' ? `Critical: ${a(p.id)} is Delayed.` : `Not critical: ${a(p.id)} is ${ST[p.status][0]}.`; };
  // a task that does not fit its project's phase (rules.js): the reason, or '' when it fits
  const misfit = t => RULES.misfit(t, projOf(t.pid));
  const misfits = () => W.tasks.filter(misfit);
  // a task goes with its project's current phase
  const phaseOf = id => { const p = projOf(id); return p && p.done < N ? PHASES[p.done].name : null; };
  function taskForm(t) {
    const tm = TEAM[t.team] || TEAMS[0];
    return `<div class="ed-form">
      ${txt('Task', 't', t.t, { w: 1 })}
      ${sel('Team', 'team', t.team, TEAMS.map(x => x.k))}${sel('Work area', 'area', t.area, tm.areas.includes(t.area) ? tm.areas : [t.area, ...tm.areas])}
      ${txt('Person in charge', 'pic', t.pic, { list: 'edPeople', w: 1 })}
      ${sel('Project', 'pid', pidNow(t), pids(t))}${sel('Phase', 'phase', t.phase, PHASES.map(p => p.name))}
      ${date('Due date', 'due', t.due)}<div class="ed-f ed-when"><span>&nbsp;</span><p>${whenTxt(t.due)}</p></div>
      <div class="ed-f w ed-sws">${sw('High priority', 'h', t.h)}${sw('Completed', 'ok', t.ok)}<p class="ed-crit">${critTxt(t)}</p></div>
      ${taskWarn(t)}
      <div class="ed-f w ed-end"><button type="button" class="ed-del" data-act="del">Delete this task</button></div></div>`;
  }
  function taskWarn(t) {
    const m = misfit(t); if (!m) return '';
    const cur = phaseOf(t.pid);
    return `<div class="ed-f w ed-warn"><p>${a(m)}</p><div>${cur && cur !== t.phase ? `<button type="button" data-act="t-move">Move to ${a(cur)}</button>` : ''}${!t.ok ? '<button type="button" data-act="t-done">Mark completed</button>' : ''}</div></div>`;
  }
  const whenTxt = s => { const d = daysTo(s); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d > 0 ? `In ${d} days` : `${-d} days ago`; };
  const shownTasks = () => teamF === 'check' ? misfits() : W.tasks.filter(t => teamF === 'all' || t.team === teamF);
  function tasks() {
    const L = shownTasks().slice().sort((x, y) => (x.ok - y.ok) || (x.due < y.due ? -1 : x.due > y.due ? 1 : 0));
    const nChk = misfits().length;
    return `<div class="ed-tools"><div class="ed-teams">${[{ k: 'all', c: '#19499d' }, ...TEAMS].map(x => `<button type="button" data-team="${a(x.k)}" style="--c:${x.c}" aria-pressed="${teamF === x.k}"><i></i>${a(x.k === 'all' ? 'All teams' : x.k)}</button>`).join('')}${nChk || teamF === 'check' ? `<button type="button" class="chk" data-team="check" style="--c:#e0a010" aria-pressed="${teamF === 'check'}"><i></i>Needs a look<span>${nChk}</span></button>` : ''}</div>
        <button type="button" class="ed-add" data-act="add-t">+ Add a task</button></div>
      <div class="ed-list">${L.length ? L.map(t => row(t._k, taskHead(t), () => taskForm(t))).join('') : `<p class="ed-none">${teamF === 'check' ? 'Every task fits its project’s phase.' : 'No tasks for this team yet.'}</p>`}</div>`;
  }

  /* ---------------- drawing ---------------- */
  function datalists() {
    const people = [...new Set([...W.tasks.map(t => t.pic), ...W.pipeline.map(p => p.pm)])].filter(Boolean).sort();
    return `<datalist id="edPeople">${people.map(p => `<option value="${a(p)}">`).join('')}</datalist>`;
  }
  function render(keepScroll) {
    const y = body.scrollTop;
    body.innerHTML = (tab === 'projects' ? projects() : tasks()) + datalists();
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
    $('#edSave').textContent = warnAck ? 'Save anyway' : 'Save and show';
    if (!msg.classList.contains('err') && !msg.classList.contains('warn')) msg.textContent = dirty ? 'Unsaved changes' : '';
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
  const touch = () => { dirty = true; warnAck = false; msg.classList.remove('err', 'warn'); foot(); };

  /* ---------------- open and close ---------------- */
  let lastFocus = null;
  function openSheet() {
    if (!W) load();
    const st = JSON.parse(sessionStorage.getItem(STATE) || 'null');
    if (st && st.tab && !dirty) { tab = st.tab; teamF = st.teamF || 'all'; const L = tab === 'projects' ? W.pipeline : W.tasks; open = st.open != null && L[st.open] ? L[st.open]._k : null; sessionStorage.removeItem(STATE); }
    else if (!dirty && !open) { const pg = curPage(); tab = pg === 2 ? 'tasks' : 'projects'; }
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
  // the projects and tasks as data.js holds them; a renamed project takes its tasks with it
  function snapshot() {
    const ren = Object.fromEntries(W.pipeline.filter(p => p._id0 && p._id0 !== p.id.trim()).map(p => [p._id0, p.id.trim()]));
    return {
      pipeline: W.pipeline.map(({ _k, _id0, _new, ...p }) => ({ ...p, id: p.id.trim(), cust: p.cust.trim(), pm: p.pm.trim(), pct: +p.pct || 0, slip: +p.slip || 0 })),
      tasks: W.tasks.map(t => [t.team, t.pic.trim(), t.area, ren[t.pid] || t.pid, t.phase, t.due, t.h ? 1 : 0, t.ok ? 1 : 0, t.t.trim()]),
    };
  }
  // written the way data.js is: one line per project (its phase dates below it) and one per task
  const lit = v => typeof v === 'string' ? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : Array.isArray(v) ? `[${v.map(lit).join(', ')}]`
    : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${/^[a-z_$][\w$]*$/i.test(k) ? k : lit(k)}: ${lit(x)}`).join(', ')} }` : String(v);
  function asDataJs({ pipeline, tasks }) {
    const proj = p => {
      const { plan, fc, disc, ...head } = p, more = Object.entries({ plan, fc, disc }).filter(([, v]) => v != null);
      return '  ' + lit(head).slice(0, -2) + (more.length ? ',\n' + more.map(([k, v]) => `    ${k}: ${lit(v)}`).join(',\n') : '') + ' },';
    };
    return `// From edit mode, ${iso(new Date())}: paste over PIPELINE and TASKS in js/data.js (the comments there stay as they are).
const PIPELINE = [
${pipeline.map(proj).join('\n')}
];
const TASKS = [
${tasks.map(r => '  ' + lit(r) + ',').join('\n')}
];
`;
  }
  async function copyOut() {
    const pb = problem();
    if (pb) { tab = pb.tab; teamF = 'all'; open = pb.k; render(); msg.textContent = pb.t; msg.classList.add('err'); return; }
    const text = asDataJs(snapshot());
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; sheet.append(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) { } ta.remove();
    }
    if (!ok) {   // no clipboard here: save it as a file instead
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); a2.download = 'data-from-edit-mode.js'; a2.click();
      setTimeout(() => URL.revokeObjectURL(a2.href), 1000);
    }
    const t = $('#edToast'); t.textContent = (ok ? 'Copied. ' : 'Saved as data-from-edit-mode.js. ') + 'Paste it over PIPELINE and TASKS in js/data.js.';
    t.classList.add('show'); clearTimeout(copyOut.t); copyOut.t = setTimeout(() => t.classList.remove('show'), 4500);
  }
  function save() {
    const pb = problem();
    if (pb) { tab = pb.tab; teamF = 'all'; open = pb.k; render(); msg.textContent = pb.t; msg.classList.add('err'); const r = rowEl(pb.k); if (r) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    // tasks that do not fit their project's phase: shown once to fix; a second Save keeps them as they are
    const nW = misfits().length;
    if (nW && !warnAck) {
      warnAck = true; tab = 'tasks'; teamF = 'check'; open = null; render(); body.scrollTop = 0;
      msg.textContent = `${nW} task${nW === 1 ? ' does' : 's do'} not fit ${nW === 1 ? 'its' : 'their'} project’s phase.`; msg.classList.add('warn'); return;
    }
    localStorage.setItem(KEY, JSON.stringify({ v: 2, sig: window.DATA_SIG, ...snapshot() }));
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
  $('#edCopy').addEventListener('click', copyOut);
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
      const pid = (W.pipeline.find(p => p.done < N) || W.pipeline[0] || {}).id || '';
      const x = { _k: uid(), team: tm.k, pic: '', area: tm.areas[0], pid, phase: phaseOf(pid) || PHASES[0].name, due: iso(addDays(TODAY, 2)), h: false, ok: false, t: '' };
      W.tasks.unshift(x); open = x._k; touch(); render(); body.scrollTop = 0; setTimeout(() => body.querySelector('[data-f="t"]')?.focus(), 80); return;
    }
    if (act === 'del') {
      const nT = tab === 'projects' ? W.tasks.filter(x => projOf(x.pid) === item(t.closest('.ed-row').dataset.k)).length : 0;
      if (Date.now() - delArm > 3000) { delArm = Date.now(); t.textContent = nT ? `Click again to delete it and its ${nT} task${nT === 1 ? '' : 's'}` : 'Click again to delete'; t.classList.add('arm'); setTimeout(() => { if (t.isConnected) { t.textContent = tab === 'projects' ? 'Delete this project' : 'Delete this task'; t.classList.remove('arm'); } }, 3000); return; }
      delArm = 0; const k = t.closest('.ed-row').dataset.k, L = tab === 'projects' ? W.pipeline : W.tasks;
      const gone = L[L.findIndex(x => x._k === k)];
      if (tab === 'projects') W.tasks = W.tasks.filter(x => projOf(x.pid) !== gone);
      L.splice(L.indexOf(gone), 1); open = null; touch();
      const r = rowEl(k); r.classList.add('gone'); setTimeout(() => render(true), RM ? 0 : 320); return;
    }
    const row = t.closest('.ed-row'); if (!row) return;
    const x = item(row.dataset.k); if (!x) return;
    if (act === 'fit-move' || act === 'fit-done') {
      W.tasks.forEach(k => { if (projOf(k.pid) === x && misfit(k)) { if (act === 'fit-move') k.phase = PHASES[x.done].name; else k.ok = true; } });
      touch(); redrawRow(x._k, true); return;
    }
    if (act === 't-move' || act === 't-done') {
      if (act === 't-move') x.phase = phaseOf(x.pid); else x.ok = true;
      touch();
      if (teamF === 'check' && !misfit(x)) { open = null; row.classList.add('gone'); setTimeout(() => render(true), RM ? 0 : 320); }
      else redrawRow(x._k, true);
      return;
    }
    const st = t.closest('[data-done]'); if (st) { stepFrom.set(x._k, x.done); x.done = +st.dataset.done; if (x.done >= N) x.pct = 0; touch(); redrawRow(x._k, true); return; }
    const sb = t.closest('[data-status]'); if (sb && !sb.disabled) { x.status = sb.dataset.status; touch(); redrawRow(x._k, true); return; }
  });
  body.addEventListener('input', e => {
    const el = e.target;
    const row = el.closest('.ed-row'); if (!row || !el.dataset.f) return;
    const x = item(row.dataset.k), f = el.dataset.f;
    if (el.type === 'checkbox') x[f] = el.checked;
    else if (f === 'pct' || f === 'slip') x[f] = el.value === '' ? '' : +el.value;
    else if (f === 'pm') {
      // the project's PMO tasks are the PM's: they move to the new PM
      W.tasks.forEach(k => { if (k.team === 'PMO' && projOf(k.pid) === x && k.pic === x.pm) k.pic = el.value; });
      x.pm = el.value;
    }
    else if (f === 'forecast' && el.value) {
      // a later or earlier forecast moves the phases not yet done by the same days, and the slip with them
      const dd = Math.round((fromIso(el.value) - fromIso(x.forecast)) / 864e5);
      if (dd && x.fc) x.fc = x.fc.map((w, i) => i < x.done ? w : w.map(s => iso(addDays(fromIso(s), dd))));
      if (dd && !x._new) { x.slip = (+x.slip || 0) + dd; const s = row.querySelector('[data-f="slip"]'); if (s) s.value = x.slip; }
      x.forecast = el.value;
    }
    else x[f] = el.value;
    if (f === 'pct') { const o = row.querySelector('output'); if (o) o.textContent = el.value + '%'; }
    if (tab === 'projects' && (f === 'slip' || f === 'forecast')) syncStatus(row, x);
    if (f === 'due') { const w = row.querySelector('.ed-when p'); if (w && el.value) w.textContent = whenTxt(el.value); }
    touch();
    redrawRow(x._k, false);
  });
  // the slip changed: the status follows, shown in place so the field being typed in keeps its focus
  function syncStatus(row, x) {
    if (x.slip === '') return;
    x.status = statusOf(x.slip);
    row.querySelectorAll('[data-status]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.status === x.status)));
    const sp = row.querySelector('.ed-steps'); if (sp && x.done < N) sp.style.setProperty('--c', ST[x.status][1]);
  }
  body.addEventListener('change', e => {
    const el = e.target, row = el.closest('.ed-row'); if (!row || tab !== 'tasks') return;
    const x = item(row.dataset.k);
    if (el.dataset.f === 'team') { const tm = TEAM[x.team]; if (tm && !tm.areas.includes(x.area)) x.area = tm.areas[0]; redrawRow(x._k, true); }
    if (el.dataset.f === 'pid') { const ph = phaseOf(x.pid); if (ph) x.phase = ph; redrawRow(x._k, true); }
    if (el.dataset.f === 'phase' || el.dataset.f === 'ok') redrawRow(x._k, true);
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
