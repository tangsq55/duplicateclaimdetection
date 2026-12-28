/* My page: the signed-in person's tasks (overdue, due in 7 days, later, done) and the projects they run or have
   tasks on. The tiles at the top filter the list. A task opens its details; the round button (or the details'
   Mark as done) marks it done. That is saved like a dashboard edit (js/edit.js): on the server for everyone when
   served by preview-server.js, otherwise in this browser. So the dashboard counts it as done too.
   The photo in the greeting goes to My profile (profile.html). */
(function () {
  let me = DIR.me();
  if (!me) { location.replace('login.html?next=me.html'); return; }
  if (me.role !== 'admin') document.querySelector('.cv-links a[href="admin.html"]').remove();

  const pg = document.getElementById('pg'), dr = document.getElementById('dr'), scrim = document.getElementById('drScrim'), toastEl = document.getElementById('toast');
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const n0 = new Date(), T0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  const dt = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const daysTo = s => Math.round((dt(s) - T0) / 864e5);
  const fmt = s => { const x = dt(s); return x.getDate() + ' ' + MON[x.getMonth()] + (x.getFullYear() !== T0.getFullYear() ? ' ' + x.getFullYear() : ''); };
  const fmtLong = s => { const x = dt(s); return DAY[x.getDay()] + ', ' + x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const teamC = k => (TEAMS.find(t => t.k === k) || {}).c || '#19499d';
  const proj = id => PIPELINE.find(p => p.id === id) || {};
  const ST = { ontrack: ['On track', '#2a9d5c'], risk: ['At risk', '#f29c4b'], delayed: ['Delayed', '#d9413f'], shipped: ['Shipped', '#8b97aa'] };
  const G = [['over', 'Overdue'], ['week', 'Due in 7 days'], ['later', 'Later'], ['done', 'Done']];
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const X = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  // my tasks, each in one group; r is the row in TASKS, so marking it done changes the dashboard's data
  let tasks = [];
  function build() {
    tasks = TASKS.filter(r => r[1] === me.name).map(r => {
      const [team, , area, pid, phase, due, high, ok, task] = r, d = daysTo(due), g = ok ? 'done' : d < 0 ? 'over' : d <= 7 ? 'week' : 'later';
      return { r, team, area, pid, phase, due, d, g, high: !!high, crit: !ok && proj(pid).status === 'delayed', task };
    }).sort((a, b) => a.g === 'done' ? b.d - a.d : a.d - b.d || b.high - a.high);
  }
  const by = k => tasks.filter(t => t.g === k);
  const statusOf = t => t.g === 'done' ? 'Done' : t.d < 0 ? `${plural(-t.d, 'day')} overdue` : t.d === 0 ? 'Due today' : t.d === 1 ? 'Due tomorrow' : `Due in ${t.d} days`;

  // my projects: the ones I'm PM of, then the ones I have tasks on
  function projects() {
    const mine = new Set(tasks.map(t => t.pid));
    return PIPELINE.filter(p => p.pm === me.name || mine.has(p.id))
      .sort((a, b) => (b.pm === me.name) - (a.pm === me.name) || (a.done >= 7) - (b.done >= 7) || (b.slip || 0) - (a.slip || 0));
  }

  let only = null, showDone = false;

  function summary() {
    const o = by('over').length, w = by('week').length;
    if (!tasks.length) return me.role === 'admin' ? 'You look after the staff accounts and teams.' : 'No tasks are assigned to you.';
    if (o) return `${plural(o, 'task')} ${o === 1 ? 'is' : 'are'} overdue${w ? `, and ${w} more ${w === 1 ? 'is' : 'are'} due in the next 7 days` : ''}.`;
    if (w) return `Nothing overdue. ${plural(w, 'task')} due in the next 7 days.`;
    return by('later').length ? 'Nothing overdue and nothing due this week.' : 'All your tasks are done.';
  }

  function page() {
    build();
    const P = projects();
    pg.innerHTML = `<section class="me-hero" style="--c:${teamC(me.team)}">
        <a class="me-face" href="profile.html" aria-label="My profile" title="My profile">${face(me)}<span class="pen"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.8 2.7l2.5 2.5L6 12.5l-3.2.7.7-3.2z"/></svg></span></a>
        <div><h1>Hello, ${e(me.name.split(' ')[0])}.</h1><p id="sum">${summary()}</p></div>
        <div class="when"><span>${DAY[T0.getDay()]}, ${T0.getDate()} ${MON[T0.getMonth()]} ${T0.getFullYear()}</span>${me.team ? `<span class="team" style="--c:${teamC(me.team)}"><i class="dot"></i>${e(me.team)}</span>` : ''}</div></section>
      ${tasks.length ? `<div class="me-stats">${G.map(([k, l], i) => `<button type="button" class="me-st ${k}" data-g="${k}" style="--k:${i}" aria-pressed="false"><b>${by(k).length}</b><span>${l}</span></button>`).join('')}</div>` : ''}
      <div class="me-cols">
        <section class="card"><header><h2>My tasks</h2><span id="cnt"></span>${tasks.length ? '<button type="button" class="lnk" id="all" hidden>Show all</button>' : ''}</header>
          <div class="me-list" id="list"></div></section>
        <section class="card" style="animation-delay:.14s"><header><h2>My projects</h2><span>${P.length || ''}</span></header>
          <div id="pjs">${P.map(pj).join('') || `<div class="me-empty"><b>No projects yet</b>Projects you run or have tasks on show here.</div>`}</div></section>
      </div>`;
    pg.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { only = only === b.dataset.g ? null : b.dataset.g; list(); });
    const all = pg.querySelector('#all'); if (all) all.onclick = () => { only = null; list(); };
    pg.querySelectorAll('#pjs .pj').forEach(el => openOn(el, () => pjDetail(proj(el.dataset.id), el)));
    list();
  }
  // a card that opens a panel: by click, Enter or Space
  function openOn(el, go) {
    el.onclick = ev => { if (!ev.target.closest('.ck')) go(); };
    el.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === el) { ev.preventDefault(); go(); } };
  }
  // after a task is marked done or not done: the counts, the summary, the list and the projects, without redrawing the page
  function refresh() {
    build();
    pg.querySelector('#sum').textContent = summary();
    pg.querySelectorAll('[data-g]').forEach(b => { b.querySelector('b').textContent = by(b.dataset.g).length; });
    pg.querySelectorAll('.pj').forEach(el => {
      const n = tasks.filter(t => t.pid === el.dataset.id && t.g !== 'done').length, s = el.querySelector('.mine');
      if (s) s.textContent = n ? plural(n, 'task') + ' of yours' : 'All your tasks done';
    });
    list(true);
  }

  function list(quiet) {
    pg.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === only));
    const all = pg.querySelector('#all'); if (all) all.hidden = !only;
    const box = pg.querySelector('#list');
    if (!tasks.length) {
      box.innerHTML = `<div class="me-empty"><b>Nothing on your list</b>${me.role === 'admin' ? 'Admins don\'t have tasks. <a class="lnk" href="admin.html">Go to Admin</a>' : 'Tasks given to you on the dashboard show here.'}</div>`;
      return;
    }
    const open = tasks.filter(t => t.g !== 'done').length;
    pg.querySelector('#cnt').textContent = only ? '' : open ? `${open} open` : 'all done';
    let k = 0;
    box.classList.toggle('quiet', !!quiet);
    box.innerHTML = G.filter(([g]) => !only || only === g).map(([g, l]) => {
      const L = by(g);
      if (!L.length) return only ? `<div class="me-empty"><b>None</b>No task is ${g === 'done' ? 'done yet' : l.toLowerCase()}.</div>` : '';
      const hide = g === 'done' && !only && !showDone;
      return `<div class="grp ${g}"><b>${L.length}</b>${l}${g === 'done' && !only ? `<button type="button" class="lnk" id="tgDone" style="margin-left:auto;font-size:1em" aria-expanded="${!hide}">${hide ? 'Show' : 'Hide'}</button>` : ''}</div>`
        + (hide ? '' : L.map(t => task(t, k++)).join(''));
    }).join('');
    const tg = box.querySelector('#tgDone'); if (tg) tg.onclick = () => { showDone = !showDone; list(true); };
    box.querySelectorAll('.tk').forEach(el => {
      const t = tasks[+el.dataset.i];
      el.onclick = ev => { if (!ev.target.closest('.ck')) detail(t, el); };
      el.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === el) { ev.preventDefault(); detail(t, el); } };
      el.querySelector('.ck').onclick = () => mark(t, t.g !== 'done', el);
    });
  }

  function task(t, k) {
    const x = dt(t.due), p = proj(t.pid), done = t.g === 'done';
    return `<div class="tk${done ? ' ok' : ''}" data-i="${tasks.indexOf(t)}" tabindex="0" role="button" aria-label="${e(t.task)}, ${statusOf(t)}. Open details" style="--k:${Math.min(k, 20)}">
      <span class="tile ${t.g === 'later' ? '' : t.g}"><b>${x.getDate()}</b><small>${MON[x.getMonth()]}</small></span>
      <div><p>${e(t.task)}</p><div class="mt"><span class="when ${t.g}">${statusOf(t)}</span><span>${e(t.pid)}${p.cust ? ', ' + e(p.cust) : ''}</span><span>${e(t.area)}</span>
        ${t.high && !done ? '<span class="tag hi">High</span>' : ''}${t.crit ? '<span class="tag cr" title="Its project is delayed">Critical</span>' : ''}</div></div>
      <button type="button" class="ck" aria-pressed="${done}" aria-label="${done ? 'Done. Mark as not done' : 'Mark as done'}" title="${done ? 'Mark as not done' : 'Mark as done'}">${TICK}</button></div>`;
  }

  function steps(p) { return PHASES.map((ph, i) => `<i class="${i < p.done ? 'd' : i === p.done ? 'c' : ''}" title="${e(ph.name)}"></i>`).join(''); }
  function stOf(p) { return ST[p.done >= 7 ? 'shipped' : p.status] || ST.ontrack; }
  function pj(p, k) {
    const [label, c] = stOf(p), n = tasks.filter(t => t.pid === p.id && t.g !== 'done').length, has = tasks.some(t => t.pid === p.id);
    return `<div class="pj go" data-id="${e(p.id)}" style="--c:${c};--k:${k}" tabindex="0" role="button" aria-label="${e(p.id)}, ${label}. Open details">
      <div class="pj-top"><b>${e(p.id)}</b><span>${e(p.name || p.cust)}</span><span class="st">${label}</span><svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 2 6.5 5 3.5 8"/></svg></div>
      <div class="pj-steps" aria-label="${p.done} of 7 phases done">${steps(p)}</div>
      <div class="pj-ft">${p.done < 7 ? `<span>Now <strong>${e(PHASES[p.done].name)}</strong></span>` : ''}
        ${p.forecast ? `<span>${p.done >= 7 ? 'Shipped' : 'Forecast'} <strong>${fmt(p.forecast)}</strong>${p.slip > 0 && p.done < 7 ? ` <span class="r">(${p.slip} days late)</span>` : ''}</span>` : ''}
        ${p.pm === me.name ? '<span><strong>You\'re the PM</strong></span>' : `<span>PM ${e(p.pm)}</span>`}
        ${has ? `<span class="mine">${n ? plural(n, 'task') + ' of yours' : 'All your tasks done'}</span>` : ''}</div></div>`;
  }

  /* ---------- a task's details ---------- */
  let cur = null, back = null;
  function detail(t, from) {
    cur = t; back = from;
    const p = proj(t.pid), [label, c] = stOf(p), x = dt(t.due), done = t.g === 'done';
    const others = tasks.filter(o => o !== t && o.pid === t.pid && o.g !== 'done');
    dr.innerHTML = `<header><span class="tile ${t.g === 'later' ? '' : t.g}" style="width:3.2em;font-size:1.05em"><b>${x.getDate()}</b><small>${MON[x.getMonth()]}</small></span>
        <div><h2 id="drTitle">${e(t.task)}</h2><p class="when ${t.g}" id="tdWhen">${statusOf(t)}</p></div>
        <button type="button" class="dr-x" data-close aria-label="Close">${X}</button></header>
      <div class="dr-b">
        <dl class="td">
          <dt>Due</dt><dd>${fmtLong(t.due)}</dd>
          <dt>Priority</dt><dd>${t.high ? '<span class="tag hi">High</span>' : 'Normal'}${t.crit ? ' <span class="tag cr">Critical</span>' : ''}</dd>
          <dt>Team</dt><dd><span class="ad-team"><i class="dot" style="--c:${teamC(t.team)}"></i>${e(t.team)}</span></dd>
          <dt>Work area</dt><dd>${e(t.area)}</dd>
          <dt>For phase</dt><dd>${e(t.phase)}</dd>
        </dl>
        ${t.crit ? '<p class="dr-note bad">Critical: its project is delayed, so this task holds up the delivery.</p>' : ''}
        <div class="pj go" id="tdPj" style="--c:${c};margin:0" tabindex="0" role="button" aria-label="${e(t.pid)}, ${label}. Open project details">
          <div class="pj-top"><b>${e(t.pid)}</b><span>${e(p.name || p.cust || '')}</span><span class="st">${label}</span><svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 2 6.5 5 3.5 8"/></svg></div>
          <div class="pj-steps">${steps(p)}</div>
          <div class="pj-ft">${p.done < 7 ? `<span>Now <strong>${e(PHASES[p.done].name)}</strong></span>` : ''}${p.cust ? `<span>${e(p.cust)}</span>` : ''}
            ${p.forecast ? `<span>Forecast <strong>${fmt(p.forecast)}</strong></span>` : ''}<span>PM ${p.pm === me.name ? '<strong>you</strong>' : e(p.pm || 'not set')}</span></div></div>
        ${others.length ? `<div class="fld"><span>Your other open tasks on ${e(t.pid)}</span><ul class="td-more">${others.map(o => `<li><b class="when ${o.g}">${fmt(o.due)}</b>${e(o.task)}</li>`).join('')}</ul></div>` : ''}
      </div>
      <footer><span class="sp"></span><button type="button" class="btn ghost" data-close>Close</button>
        <button type="button" class="btn ${done ? 'ghost' : 'ok'}" id="tdMark">${done ? 'Mark as not done' : TICK + 'Mark as done'}</button></footer>`;
    dr.querySelector('#tdMark').onclick = async () => { const ok = await mark(t, !done); if (ok) closeDr(); };
    if (p.id) openOn(dr.querySelector('#tdPj'), () => pjDetail(p, back));
    showDr();
  }
  function showDr() {
    dr.querySelectorAll('.dr-b > *').forEach((el, k) => el.style.setProperty('--k', k));
    dr.querySelectorAll('[data-close]').forEach(b => b.onclick = closeDr);
    dr.scrollTop = 0; const b = dr.querySelector('.dr-b'); if (b) b.scrollTop = 0;
    dr.classList.add('on'); scrim.classList.add('on'); document.body.style.overflow = 'hidden';
    dr.tabIndex = -1; setTimeout(() => dr.focus({ preventScroll: true }), 60);   // Tab then reaches the panel's buttons
  }

  /* ---------- a project's details ---------- */
  const between = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
  const range = w => w ? `${fmt(w[0])} to ${fmt(w[1])}` : '';
  function pjDetail(p, from) {
    back = from; cur = null;
    const [label, c] = stOf(p), shipped = p.done >= 7;
    const all = TASKS.map(r => ({ r, team: r[0], pic: r[1], due: r[5], ok: !!r[7], task: r[8], d: daysTo(r[5]), pid: r[3] })).filter(t => t.pid === p.id);
    const open = all.filter(t => !t.ok).sort((a, b) => a.d - b.d), nDone = all.length - open.length;
    const when = t => t.d < 0 ? ['over', `${-t.d}d overdue`] : t.d <= 7 ? ['week', fmt(t.due)] : ['', fmt(t.due)];
    const slip = p.slip > 0 ? `<span class="r">${plural(p.slip, 'day')} later than planned</span>` : p.slip < 0 ? `<span style="color:var(--done)">${plural(-p.slip, 'day')} early</span>` : '<span style="color:var(--done)">On plan</span>';
    dr.innerHTML = `<header><span class="tile pj-n" style="--c:${c}"><b>${Math.min(p.done, 7)}/7</b><small>done</small></span>
        <div><h2 id="drTitle">${e(p.id)}</h2><p>${e([p.name, p.cust].filter(Boolean).join(', '))}</p></div>
        <span class="st pj-st" style="--c:${c}">${label}</span>
        <button type="button" class="dr-x" data-close aria-label="Close">${X}</button></header>
      <div class="dr-b">
        <dl class="td">
          <dt>Customer</dt><dd>${e(p.cust || 'Not set')}</dd>
          ${p.model || p.sector ? `<dt>Machine</dt><dd>${e([p.model, p.sector].filter(Boolean).join(', '))}</dd>` : ''}
          <dt>PM</dt><dd>${p.pm === me.name ? '<strong>You</strong>' : e(p.pm || 'Not set')}</dd>
          ${p.po ? `<dt>PO date</dt><dd>${fmtLong(p.po)}</dd>` : ''}
          ${p.forecast ? `<dt>${shipped ? 'Shipped' : 'Delivery'}</dt><dd>${fmtLong(p.forecast)}${shipped ? '' : '<br>' + slip}</dd>` : ''}
          <dt>Now</dt><dd>${shipped ? 'Shipped' : `<strong>${e(PHASES[p.done].name)}</strong>, phase ${p.done + 1} of 7`}</dd>
        </dl>
        <div class="fld"><span>Phases${p.fc ? ', forecast dates' : ''}</span>
          <ol class="phs" style="--c:${c}">${PHASES.map((ph, i) => {
            const s = i < p.done ? 'd' : i === p.done ? 'c' : 'f', late = p.plan && p.fc ? between(p.plan[i][1], p.fc[i][1]) : 0;
            return `<li class="${s}"><i></i><span>${e(ph.name)}</span><small>${p.fc ? range(p.fc[i]) : s === 'd' ? 'Done' : ''}</small>${late > 0 ? `<b class="late">+${late}d</b>` : '<b></b>'}</li>`;
          }).join('')}</ol>
          ${p.sample ? '<small>These phase dates are placeholders for now.</small>' : ''}${p.fc ? '<small>+d: days later than planned.</small>' : ''}</div>
        ${p.disc && p.disc.length ? `<div class="fld"><span>Design progress</span><div class="disc">${p.disc.map(([n, v]) => `<span>${e(n)}</span><i><b style="width:${v}%"></b></i><small>${v}%</small>`).join('')}</div></div>` : ''}
        <div class="fld"><span>Open tasks on this project: ${open.length}${nDone ? `, ${nDone} done` : ''}</span>
          ${open.length ? `<ul class="pj-tasks">${open.map(t => {
            const [g, w] = when(t), mine = t.pic === me.name, k = tasks.findIndex(x => x.r === t.r);
            return `<li class="${mine ? 'mine' : ''}"${mine ? ` data-i="${k}" tabindex="0" role="button"` : ''}><b class="when ${g}">${w}</b><span>${e(t.task)}<small><i class="dot" style="--c:${teamC(t.team)}"></i><span>${mine ? '<strong>You</strong>' : e(t.pic)}, ${e(t.team)}</span></small></span></li>`;
          }).join('')}</ul>` : '<small>Nothing open.</small>'}</div>
      </div>
      <footer><span class="sp"></span><button type="button" class="btn ghost" data-close>Close</button></footer>`;
    dr.querySelectorAll('.pj-tasks li.mine').forEach(li => openOn(li, () => detail(tasks[+li.dataset.i], from)));
    showDr();
  }
  function closeDr() {
    if (!dr.classList.contains('on')) return;
    dr.classList.remove('on'); scrim.classList.remove('on'); document.body.style.overflow = '';
    const el = back && back.isConnected ? back : cur && pg.querySelector(`.tk[data-i="${tasks.indexOf(tasks.find(t => t.r === cur.r))}"]`);
    if (el) el.focus({ preventScroll: true });
  }
  scrim.onclick = closeDr;
  document.addEventListener('keydown', ev => {
    if (!dr.classList.contains('on')) return;
    if (ev.key === 'Escape') { ev.preventDefault(); closeDr(); return; }
    if (ev.key === 'Tab') {   // keep Tab inside the panel
      const L = [...dr.querySelectorAll('button, [tabindex="0"]')].filter(x => x.offsetParent);
      if (ev.shiftKey && document.activeElement === L[0]) { ev.preventDefault(); L[L.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === L[L.length - 1]) { ev.preventDefault(); L[0].focus(); }
    }
  });

  /* ---------- done / not done, saved like a dashboard edit ---------- */
  let busy = false;
  async function mark(t, done, el) {
    if (busy) return false; busy = true;
    const was = t.r[7];
    t.r[7] = done ? 1 : 0;
    if (el) { el.classList.toggle('ok', done); const b = el.querySelector('.ck'); b.setAttribute('aria-pressed', done); b.classList.add('pop'); }
    const st = await save();
    busy = false;
    if (st !== 200) {
      t.r[7] = was; if (el) { el.classList.toggle('ok', !!was); el.querySelector('.ck').setAttribute('aria-pressed', !!was); }
      if (st === 409) { toast('Someone else changed the tasks just now. Loading theirs…', true); setTimeout(() => location.reload(), 1600); }
      else toast(st ? `Not saved (the server said ${st}).` : 'Not saved: the server can\'t be reached.', true);
      return false;
    }
    // let the tick land before the task moves to its new group
    setTimeout(refresh, el ? 450 : 0);
    toast(done ? 'Marked as done.' : 'Marked as not done.', false, () => mark(tasks.find(x => x.r === t.r) || t, !done));
    return true;
  }
  async function save() {
    const data = { v: 2, sig: window.DATA_SIG, pipeline: PIPELINE, tasks: TASKS };
    if (window.EDIT_STORE !== 'shared') {
      try { localStorage.setItem('nsw-preview-edits-v1', JSON.stringify(data)); return 200; } catch (x) { return 0; }
    }
    try {
      const r = await fetch('__shared', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base: window.EDIT_REV || 0, data }) });
      if (r.ok) { window.EDIT_REV = (await r.json()).rev; window.EDITED = true; }
      return r.status;
    } catch (x) { return 0; }
  }

  // someone's photo (My profile) or initials
  function face(s, size) {
    const p = DIR.photo(s);
    return `<i class="av${p ? ' ph' : ''}" style="--c:${teamC(s.team)}${p ? ';--img:' + p : ''}${size ? ';width:' + size + ';height:' + size : ''}">${p ? '' : e(ini(s.name || '?'))}</i>`;
  }

  let tt;
  function toast(m, isBad, undo) {
    toastEl.innerHTML = e(m) + (undo ? '<button type="button">Undo</button>' : '');
    toastEl.classList.toggle('bad', !!isBad); toastEl.classList.add('on');
    if (undo) toastEl.querySelector('button').onclick = () => { toastEl.classList.remove('on'); undo(); };
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), undo ? 5000 : 3200);
  }

  page();
})();
