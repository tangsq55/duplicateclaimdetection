/* The admin page: staff accounts and teams (js/directory.js). The list is on the left, the chosen person or team
   on the right. Each Save is saved straight away. */
(function () {
  const me = DIR.me();
  if (!me) { location.replace('login.html?next=admin.html'); return; }
  const pg = document.getElementById('pg');
  if (me.role !== 'admin') {
    document.querySelector('.cv-links a[href="admin.html"]').remove();
    pg.innerHTML = `<div class="card gate"><h2>Admins only</h2><p>This page changes staff accounts and teams. Ask an admin if something about your account needs changing.</p>
      <a class="btn" href="me.html">Go to my page</a></div>`;
    return;
  }

  const D = DIR.data, toastEl = document.getElementById('toast');
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const teamOf = k => D.teams.find(t => t.k === k);
  const colour = k => (teamOf(k) || {}).c || '#8b97aa';
  const n0 = new Date(), TODAY = [n0.getFullYear(), String(n0.getMonth() + 1).padStart(2, '0'), String(n0.getDate()).padStart(2, '0')].join('-');
  const SWATCH = ['#7a5cc7', '#13a0a8', '#f69320', '#1f5bbd', '#008a17', '#c2417a', '#5a6b85', '#d9413f', '#b8860b', '#2f8fd8', '#8a5a44', '#4c5175'];
  const ICON = {
    plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>',
    x: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    find: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg>',
  };
  const s1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // tasks and projects per person and team, from the current data
  const work = name => {
    const L = TASKS.filter(r => r[1] === name), open = L.filter(r => !r[7]);
    return { open: open.length, over: open.filter(r => r[5] < TODAY).length, pm: PIPELINE.filter(p => p.pm === name && p.done < 7).length };
  };
  const teamWork = k => ({ people: D.staff.filter(s => s.team === k), tasks: TASKS.filter(r => r[0] === k) });
  const admins = () => D.staff.filter(s => s.role === 'admin');
  // someone's photo (their profile) or initials; extra: more inline style
  const face = (s, c, extra = '', attrs = '') => { const p = DIR.photo(s); return `<i class="av${p ? ' ph' : ''}" style="--c:${c}${p ? ';--img:' + p : ''}${extra}"${attrs}>${p ? '' : e(ini(s.name || '?'))}</i>`; };

  let tab = location.hash === '#teams' ? 'teams' : 'staff', q = '', fTeam = '', fRole = '';
  let selP = null, selT = null;   // the person (employee number) or team (name) on the right; 'new' while adding
  let dirty = false;              // the form on the right has changes that are not saved
  const leave = () => {
    if (!dirty || confirm('Your changes on the right are not saved. Leave them?')) { dirty = false; return true; }
    return false;
  };

  function page() {
    pg.classList.add('fit');
    pg.innerHTML = `<div class="pg-hd"><div><h1>Admin</h1>
        <p>Staff accounts and teams. ${DIR.shared ? 'Changes are saved on this server, so everyone using it sees them.' : 'Changes are saved in this browser only.'}</p></div></div>
      <div class="seg ad-tabs" id="tabs"><i aria-hidden="true"></i>
        <button type="button" data-tab="staff">Staff accounts <span class="n">${D.staff.length}</span></button>
        <button type="button" data-tab="teams">Teams and work areas <span class="n">${D.teams.length}</span></button></div>
      <section class="card sv" id="body"></section>`;
    pg.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      if (b.dataset.tab === tab || !leave()) return;
      tab = b.dataset.tab; history.replaceState(null, '', tab === 'teams' ? '#teams' : location.pathname); body();
    });
    body();
  }
  function pill() {
    const seg = pg.querySelector('#tabs'); if (!seg) return;
    const on = seg.querySelector('[aria-pressed="true"]'), i = seg.firstElementChild;
    i.style.width = on.offsetWidth + 'px'; i.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  function body() {
    dirty = false;
    pg.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    pg.querySelector('[data-tab="staff"] .n').textContent = D.staff.length;
    pg.querySelector('[data-tab="teams"] .n').textContent = D.teams.length;
    pill();
    tab === 'staff' ? staffTab() : teamsTab();
  }
  const pane = () => pg.querySelector('#pane');
  // on a narrow screen the right side sits under the list: bring it into view
  const reveal = () => { if (innerWidth <= 800) pane().scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const mark = (attr, v) => pg.querySelectorAll('.sv-it').forEach(b => b.setAttribute('aria-current', b.dataset[attr] === v));
  // the form's parts come in one after another
  const stagger = f => [...f.children].forEach((x, k) => x.style.setProperty('--k', k));

  /* ---------- staff accounts ---------- */
  function staffTab() {
    const box = pg.querySelector('#body');
    box.innerHTML = `<div class="sv-list">
        <div class="sv-top"><label class="ad-search">${ICON.find}<input type="search" id="q" placeholder="Search" aria-label="Search staff" value="${e(q)}"></label>
          <button type="button" class="btn sv-add" id="add" aria-label="Add user" title="Add user">${ICON.plus}</button></div>
        <div class="sv-filt">
          <select id="fTeam" aria-label="Team"><option value="">All teams</option>${D.teams.map(t => `<option${t.k === fTeam ? ' selected' : ''}>${e(t.k)}</option>`).join('')}<option value="-"${fTeam === '-' ? ' selected' : ''}>No team</option></select>
          <select id="fRole" aria-label="Role"><option value="">All roles</option><option value="admin"${fRole === 'admin' ? ' selected' : ''}>Admins</option><option value="user"${fRole === 'user' ? ' selected' : ''}>Users</option></select></div>
        <ul class="sv-ul" id="rows" aria-label="Staff"></ul></div>
      <div class="sv-pane" id="pane"></div>`;
    box.querySelector('#q').oninput = ev => { q = ev.target.value; rows(); };
    box.querySelector('#fTeam').onchange = ev => { fTeam = ev.target.value; rows(); };
    box.querySelector('#fRole').onchange = ev => { fRole = ev.target.value; rows(); };
    box.querySelector('#add').onclick = () => { if (selP === 'new' || !leave()) return; selP = 'new'; mark('id', ''); person(null); reveal(); };
    const L = rows();
    if (selP !== 'new' && !D.staff.some(s => s.id === selP)) selP = (L[0] || D.staff[0] || {}).id;
    mark('id', selP);
    person(selP === 'new' ? null : D.staff.find(s => s.id === selP));
  }
  function rows() {
    const t = q.trim().toLowerCase();
    const L = D.staff.filter(s => (!t || [s.name, s.id, s.email || '', s.team].some(v => v.toLowerCase().includes(t)))
      && (!fTeam || (fTeam === '-' ? !s.team : s.team === fTeam)) && (!fRole || s.role === fRole));
    const ul = pg.querySelector('#rows');
    ul.innerHTML = L.map(s => {
      const w = work(s.name);
      return `<li><button type="button" class="sv-it" data-id="${e(s.id)}" style="--c:${colour(s.team)}" aria-current="${s.id === selP}">${face(s, colour(s.team))}
        <span><b>${e(s.name)}${s.role === 'admin' ? '<span class="chip admin">Admin</span>' : ''}${s.id === me.id ? '<span class="chip me">You</span>' : ''}</b>
        <small>${e(s.id)}, ${s.team ? e(s.team) : 'No team'}</small></span>${w.over ? `<span class="r">${w.over} overdue</span>` : ''}</button></li>`;
    }).join('') || '<li class="sv-none">No one matches. Try another name or clear the filters.</li>';
    ul.querySelectorAll('.sv-it').forEach(b => b.onclick = () => {
      if (b.dataset.id === selP && !dirty) return;
      if (!leave()) return;
      selP = b.dataset.id; mark('id', selP); person(D.staff.find(s => s.id === selP)); reveal();
    });
    return L;
  }

  function person(s) {
    const P = pane();
    if (!s && selP !== 'new') { P.innerHTML = '<div class="sv-none">No staff accounts yet. Add one with +.</div>'; return; }
    const isNew = !s, self = s && s.id === me.id, w = s ? work(s.name) : { open: 0, over: 0, pm: 0 };
    s = s || { id: '', name: '', email: '', team: D.teams[0] ? D.teams[0].k : '', role: 'user', prev: [] };
    P.innerHTML = `<div class="sv-in">
      <div class="sv-hd">${face(s, isNew ? '#8b97aa' : colour(s.team), '', ' id="pAv"')}
        <div><h2>${isNew ? 'New User' : e(s.name)}${self ? '<span class="chip me">You</span>' : ''}</h2>
          <p>${isNew ? 'They can sign in once you add them.' : `${e(s.id)}, ${s.team ? e(s.team) : 'No team'}`}</p></div>
        ${isNew ? '' : `<div class="sv-m"><span><b>${w.open}</b>open tasks</span><span><b${w.over ? ' class="r"' : ''}>${w.over}</b>overdue</span><span><b>${w.pm}</b>projects as PM</span></div>`}</div>
      <form class="sv-f" id="f" novalidate>
        <label class="fld"><span>Full name</span><input name="name" value="${e(s.name)}" autocomplete="off" placeholder="First and last name" required><em></em></label>
        <label class="fld"><span>Employee number</span><input name="id" value="${e(s.id || DIR.nextId())}" autocomplete="off" spellcheck="false" placeholder="e.g. E123"><em></em></label>
        <label class="fld"><span>Work email</span><input name="email" type="email" value="${e(s.email || '')}" autocomplete="off" spellcheck="false" placeholder="Optional"><em></em></label>
        <label class="fld"><span>Team</span><select name="team">${D.teams.map(t => `<option${t.k === s.team ? ' selected' : ''}>${e(t.k)}</option>`).join('')}<option value=""${s.team ? '' : ' selected'}>No team</option></select></label>
        <div class="fld wide"><span>Role</span><div class="dr-role">
          <label><input type="radio" name="role" value="user"${s.role !== 'admin' ? ' checked' : ''}><b>User</b><small>Sees the dashboard and their own page</small></label>
          <label><input type="radio" name="role" value="admin"${s.role === 'admin' ? ' checked' : ''}><b>Admin</b><small>Also changes accounts and teams</small></label></div></div>
        ${self ? '<p class="dr-note wide">This is you. Another admin has to change your role or remove your account.</p>' : ''}
        <p class="dr-note bad wide" id="err" hidden></p>
        <button hidden></button>
      </form>
      <footer class="sv-ft">${isNew ? '' : `<button type="button" class="btn danger" id="rm"${self ? ' disabled' : ''}>Remove</button><button type="button" class="lnk" id="pw">Reset password</button>`}
        <span class="sp"></span>${isNew ? '<button type="button" class="btn ghost" id="cancel">Cancel</button>' : ''}<button type="button" class="btn" id="save">${isNew ? 'Add user' : 'Save'}</button></footer></div>`;
    const f = P.querySelector('#f'), err = P.querySelector('#err'), av = P.querySelector('#pAv');
    stagger(f);
    const [fN, fI, fE, fT] = ['name', 'id', 'email', 'team'].map(n => f.elements.namedItem(n));
    if (self) f.querySelectorAll('[name=role]').forEach(r => r.disabled = true);
    f.oninput = f.onchange = () => { dirty = true; };
    const blank = isNew ? '+' : '?';
    if (isNew) av.textContent = blank;
    fN.addEventListener('input', () => { if (!av.classList.contains('ph')) av.textContent = fN.value.trim() ? ini(fN.value.trim()) : blank; });
    fT.addEventListener('change', () => av.style.setProperty('--c', colour(fT.value)));
    const bad = (el, m) => { el.closest('.fld').classList.toggle('bad', !!m); el.closest('.fld').querySelector('em').textContent = m || ''; return !!m; };
    const others = D.staff.filter(x => x.id !== s.id);
    f.onsubmit = async ev => {
      ev.preventDefault(); err.hidden = true;
      const name = fN.value.trim().replace(/\s+/g, ' '), id = fI.value.trim().toUpperCase(), email = fE.value.trim(), role = f.querySelector('[name=role]:checked').value;
      const n = name.toLowerCase();
      let no = bad(fN, !name ? 'Type their name.' : others.some(x => x.name.toLowerCase() === n) ? 'Someone already has this name.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === n)) ? 'This was someone else\'s name before; their old tasks use it.' : '');
      no = bad(fI, !id ? 'Type their employee number.' : !DIR.EMP.test(id) ? 'Use E and at least 3 digits, e.g. E123.' : others.some(x => x.id === id) ? `${others.find(x => x.id === id).name} has this number.` : '') || no;
      no = bad(fE, email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'This doesn\'t look like an email.' : email && others.some(x => (x.email || '').toLowerCase() === email.toLowerCase()) ? 'Someone already has this email.' : '') || no;
      if (no) { f.querySelector('.bad input').focus(); return; }
      if (!isNew && s.role === 'admin' && role !== 'admin' && admins().length < 2) { err.textContent = 'Keep at least one admin: make someone else an admin first.'; err.hidden = false; return; }
      const acc = { ...s, id, name, email, team: fT.value, role, prev: [...(s.prev || [])] };
      if (!email) delete acc.email;
      if (!isNew && name !== s.name && !acc.prev.includes(s.name)) acc.prev.push(s.name);
      acc.prev = acc.prev.filter(p => p !== name);
      const next = copy(); next.staff = isNew ? [...next.staff, acc] : next.staff.map(x => x.id === s.id ? acc : x);
      if (await save(next, isNew ? `${name} added.` : 'Saved.')) {
        if (self && id !== s.id) DIR.signIn(acc, !!localStorage.getItem('ps-user'));   // still signed in under the new ID
        selP = id; body();
        const it = pg.querySelector(`.sv-it[data-id="${CSS.escape(id)}"]`); if (it) it.scrollIntoView({ block: 'nearest' });
      }
    };
    P.querySelector('#save').onclick = () => f.requestSubmit();
    const cancel = P.querySelector('#cancel');
    if (cancel) cancel.onclick = () => { if (!leave()) return; selP = null; staffTab(); };
    const rm = P.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      err.hidden = true;
      const why = w.open ? `${s.name} has ${s1(w.open, 'open task', 'open tasks')}. Give them to someone else on the dashboard (Edit) first.`
        : w.pm ? `${s.name} is PM of ${s1(w.pm, 'running project', 'running projects')}. Change the PM first.`
        : s.role === 'admin' && admins().length < 2 ? 'This is the last admin.' : '';
      if (why) { err.textContent = why; err.hidden = false; return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Remove ' + s.name.split(' ')[0] + '?'; return; }
      const next = copy(), i = D.staff.findIndex(x => x.id === s.id); next.staff = next.staff.filter(x => x.id !== s.id);
      if (await save(next, `${s.name} removed.`)) { selP = (D.staff[i] || D.staff[i - 1] || {}).id; body(); }
    };
    const pw = P.querySelector('#pw');
    if (pw) pw.onclick = () => toast('Passwords aren\'t checked in this test version, so there is nothing to reset yet.');
    if (isNew) fN.focus({ preventScroll: true });
  }

  /* ---------- teams ---------- */
  function teamsTab() {
    const box = pg.querySelector('#body');
    box.innerHTML = `<div class="sv-list">
        <div class="sv-top"><label class="ad-search">${ICON.find}<input type="search" id="qt" placeholder="Search" aria-label="Search teams"></label>
          <button type="button" class="btn sv-add" id="addT" aria-label="Add team" title="Add team">${ICON.plus}</button></div>
        <ul class="sv-ul" id="trows" aria-label="Teams"></ul></div>
      <div class="sv-pane" id="pane"></div>`;
    const qt = box.querySelector('#qt');
    qt.oninput = () => teamRows(qt.value);
    box.querySelector('#addT').onclick = () => { if (selT === 'new' || !leave()) return; selT = 'new'; mark('k', ''); team(null); reveal(); };
    teamRows('');
    if (selT !== 'new' && !teamOf(selT)) selT = (D.teams[0] || {}).k;
    mark('k', selT);
    team(selT === 'new' ? null : teamOf(selT));
  }
  function teamRows(t) {
    t = t.trim().toLowerCase();
    const ul = pg.querySelector('#trows');
    ul.innerHTML = D.teams.filter(x => !t || [x.k, ...x.areas].some(v => v.toLowerCase().includes(t))).map(x => {
      const w = teamWork(x.k), open = w.tasks.filter(r => !r[7]).length;
      return `<li><button type="button" class="sv-it" data-k="${e(x.k)}" style="--c:${x.c}" aria-current="${x.k === selT}"><i class="dot"></i>
        <span><b>${e(x.k)}</b><small>${s1(w.people.length, 'person', 'people')}, ${s1(open, 'open task', 'open tasks')}</small></span></button></li>`;
    }).join('') || '<li class="sv-none">No team matches.</li>';
    ul.querySelectorAll('.sv-it').forEach(b => b.onclick = () => {
      if (b.dataset.k === selT && !dirty) return;
      if (!leave()) return;
      selT = b.dataset.k; mark('k', selT); team(teamOf(selT)); reveal();
    });
  }

  function team(t) {
    const P = pane();
    if (!t && selT !== 'new') { P.innerHTML = '<div class="sv-none">No teams yet. Add one with +.</div>'; return; }
    const isNew = !t, used = new Set(D.teams.map(x => x.c));
    t = t || { k: '', c: SWATCH.find(c => !used.has(c)) || SWATCH[0], areas: [], prev: [] };
    const w = isNew ? { people: [], tasks: [] } : teamWork(t.k), open = w.tasks.filter(r => !r[7]).length;
    let c = t.c, areas = [...t.areas];
    const sw = SWATCH.includes(c) ? SWATCH : [c, ...SWATCH];
    P.innerHTML = `<div class="sv-in">
      <div class="sv-hd"><i class="sv-tc" id="tDot" style="--c:${c}"></i>
        <div><h2>${isNew ? 'New team' : e(t.k)}</h2><p>${isNew ? 'It shows on page 3 once it has tasks.' : s1(t.areas.length, 'work area', 'work areas')}</p></div>
        ${isNew ? '' : `<div class="sv-m"><span><b>${w.people.length}</b>${w.people.length === 1 ? 'person' : 'people'}</span><span><b>${open}</b>open tasks</span><span><b>${w.tasks.length}</b>tasks in all</span></div>`}</div>
      <form class="sv-f" id="f" novalidate>
        <label class="fld"><span>Team name</span><input name="k" value="${e(t.k)}" autocomplete="off"><em></em></label>
        <div class="fld"><span>Colour</span><div class="sw" id="sw">${sw.map(x => `<button type="button" style="--c:${x}" data-c="${x}" aria-label="Colour ${x}" aria-pressed="${x === c}"></button>`).join('')}</div></div>
        <div class="fld wide"><span>Work areas</span><div class="areas" id="areas"></div>
          <div class="addrow" style="max-width:26em"><input id="newA" placeholder="Add a work area" autocomplete="off" style="height:2.5em;padding:0 .85em;border:1px solid #dfe5ee;border-radius:.7em"><button type="button" class="btn ghost" id="addA">Add</button></div>
          <em id="aErr"></em><small>An area with tasks can't be removed.</small></div>
        ${w.people.length ? `<div class="fld wide"><span>People</span><div class="ad-ppl">${w.people.map(s => face(s, c, '', ` title="${e(s.name)}"`)).join('')}</div><small>Move people between teams on the Staff accounts tab.</small></div>` : ''}
        <p class="dr-note bad wide" id="err" hidden></p>
        <button hidden></button>
      </form>
      <footer class="sv-ft">${isNew ? '' : '<button type="button" class="btn danger" id="rm">Remove team</button>'}
        <span class="sp"></span>${isNew ? '<button type="button" class="btn ghost" id="cancel">Cancel</button>' : ''}<button type="button" class="btn" id="save">${isNew ? 'Add team' : 'Save'}</button></footer></div>`;
    const f = P.querySelector('#f'), fK = f.elements.namedItem('k'), err = P.querySelector('#err'), aErr = P.querySelector('#aErr'), newA = P.querySelector('#newA');
    stagger(f);
    fK.oninput = () => { dirty = true; };
    const inUse = a => w.tasks.some(r => r[2] === a);
    const drawAreas = () => {
      P.querySelector('#areas').innerHTML = areas.map((a, i) => `<span>${e(a)}<button type="button" data-i="${i}" aria-label="Remove ${e(a)}"${inUse(a) ? ' disabled title="Has tasks"' : ''}>${ICON.x}</button></span>`).join('') || '<small class="meta" style="color:var(--ink3)">None yet</small>';
    };
    drawAreas();
    P.querySelector('#areas').onclick = ev => { const b = ev.target.closest('button[data-i]'); if (b) { areas.splice(+b.dataset.i, 1); dirty = true; drawAreas(); newA.focus(); } };
    const addA = () => {
      const a = newA.value.trim().replace(/\s+/g, ' '); aErr.textContent = '';
      if (!a) return;
      if (areas.some(x => x.toLowerCase() === a.toLowerCase())) { aErr.textContent = 'Already there.'; return; }
      areas.push(a); newA.value = ''; dirty = true; drawAreas();
    };
    P.querySelector('#addA').onclick = addA;
    newA.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); addA(); } };
    newA.oninput = () => { if (newA.value.trim()) dirty = true; };
    P.querySelector('#sw').onclick = ev => {
      const b = ev.target.closest('[data-c]'); if (!b) return;
      c = b.dataset.c; dirty = true; P.querySelectorAll('#sw button').forEach(x => x.setAttribute('aria-pressed', x === b));
      P.querySelector('#tDot').style.setProperty('--c', c); P.querySelectorAll('.ad-ppl .av').forEach(x => x.style.setProperty('--c', c));
    };
    const others = D.teams.filter(x => x.k !== t.k);
    f.onsubmit = async ev => {
      ev.preventDefault(); err.hidden = true; addA();
      const k = fK.value.trim().replace(/\s+/g, ' '), lk = k.toLowerCase();
      const m = !k ? 'Name the team.' : others.some(x => x.k.toLowerCase() === lk) ? 'There is a team with this name.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === lk)) ? 'This was another team\'s name before; its old tasks use it.' : '';
      fK.closest('.fld').classList.toggle('bad', !!m); fK.closest('.fld').querySelector('em').textContent = m;
      if (m) { fK.focus(); return; }
      if (!areas.length) { err.textContent = 'Add at least one work area.'; err.hidden = false; newA.focus(); return; }
      const nt = { ...t, k, c, areas, prev: [...(t.prev || [])] };
      if (!isNew && k !== t.k && !nt.prev.includes(t.k)) nt.prev.push(t.k);
      nt.prev = nt.prev.filter(p => p !== k);
      const next = copy();
      next.teams = isNew ? [...next.teams, nt] : next.teams.map(x => x.k === t.k ? nt : x);
      if (!isNew && k !== t.k) next.staff.forEach(s => { if (s.team === t.k) s.team = k; });
      if (await save(next, isNew ? `${k} added.` : 'Saved.')) { selT = k; body(); }
    };
    P.querySelector('#save').onclick = () => f.requestSubmit();
    const cancel = P.querySelector('#cancel');
    if (cancel) cancel.onclick = () => { if (!leave()) return; selT = null; teamsTab(); };
    const rm = P.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      err.hidden = true;
      const why = w.people.length ? `Move its ${s1(w.people.length, 'person', 'people')} to another team first.`
        : w.tasks.length ? `It still has ${s1(w.tasks.length, 'task', 'tasks')}.` : D.teams.length < 2 ? 'This is the last team.' : '';
      if (why) { err.textContent = why; err.hidden = false; return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Remove ' + t.k + '?'; return; }
      const next = copy(), i = D.teams.findIndex(x => x.k === t.k); next.teams = next.teams.filter(x => x.k !== t.k);
      if (await save(next, `${t.k} removed.`)) { selT = (D.teams[i] || D.teams[i - 1] || {}).k; body(); }
    };
    if (isNew) fK.focus({ preventScroll: true });
  }

  /* ---------- saving, messages ---------- */
  function copy() { return JSON.parse(JSON.stringify({ v: 1, rev: D.rev || 0, staff: D.staff, teams: D.teams })); }
  async function save(next, msg) {
    let st;
    try { st = await DIR.save(next); } catch (x) { st = 0; }
    if (st === 200) { dirty = false; toast(msg); return true; }
    if (st === 409) { dirty = false; toast('Someone else saved a change just now. Loading theirs…', true); setTimeout(() => location.reload(), 1600); return false; }
    toast(st ? `Not saved (the server said ${st}).` : 'Not saved: the server can\'t be reached.', true); return false;
  }
  addEventListener('beforeunload', ev => { if (dirty) { ev.preventDefault(); ev.returnValue = ''; } });
  let tt;
  function toast(m, isBad) {
    toastEl.textContent = m; toastEl.classList.toggle('bad', !!isBad); toastEl.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }
  addEventListener('resize', () => pill());

  page();
  if (document.fonts) document.fonts.ready.then(pill);
})();
