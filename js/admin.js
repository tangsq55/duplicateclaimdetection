/* The admin page: staff accounts and teams (js/directory.js). The list is on the left, the chosen person or team
   on the right as a sheet of settings. A save bar comes up once something changes. */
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
  const ini = n => n.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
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
  const first = n => n.split(' ')[0];

  // tasks and projects per person and team, from the current data
  const work = name => {
    const L = TASKS.filter(r => r[1] === name), open = L.filter(r => !r[7]);
    return { open: open.length, over: open.filter(r => r[5] < TODAY).length, pm: PIPELINE.filter(p => p.pm === name && p.done < 7).length };
  };
  const teamWork = k => ({ people: D.staff.filter(s => s.team === k), tasks: TASKS.filter(r => r[0] === k) });
  const admins = () => D.staff.filter(s => s.role === 'admin');
  // someone's photo (their profile) or initials; no c: the colour around it. extra: more inline style
  const face = (s, c, extra = '', attrs = '') => { const p = DIR.photo(s); return `<i class="av${p ? ' ph' : ''}" style="${c ? '--c:' + c + ';' : ''}${p ? '--img:' + p + ';' : ''}${extra}"${attrs}>${p ? '' : e(s.name ? ini(s.name) : '+')}</i>`; };
  // one row of the sheet: what it is on the left, the control on the right
  const row = (label, help, control) => `<div class="sv-row"><div><b>${label}</b>${help ? `<small>${help}</small>` : ''}</div><div>${control}</div></div>`;

  let tab = location.hash === '#teams' ? 'teams' : 'staff', q = '', qt = '', who = 'all';
  let selP = null, selT = null;   // the person (employee number) or team (name) on the right; 'new' while adding
  let dirty = false;              // the sheet on the right has changes that are not saved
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
  // the sheet's rows come in one after another
  const stagger = el => [...el.children].forEach((x, k) => x.style.setProperty('--k', k));
  const list = (label, extra = '') => `<div class="sv-list">
      <div class="sv-top"><label class="ad-search">${ICON.find}<input type="search" id="q" placeholder="Search" aria-label="Search ${label}"></label>
        <button type="button" class="sv-add" id="add" aria-label="Add ${tab === 'staff' ? 'user' : 'team'}" title="Add ${tab === 'staff' ? 'user' : 'team'}">${ICON.plus}</button></div>
      ${extra}<ul class="sv-ul" id="rows" aria-label="${label}"></ul></div>
    <div class="sv-pane" id="pane"></div>`;
  // the save bar, and keeping it up only while there is something to save
  const bar = (isNew, what) => `<div class="sv-bar" id="bar" role="region" aria-label="Save"><span>${isNew ? 'New ' + what : 'Changes not saved'}</span>
    <button type="button" class="btn ghost" id="undo">${isNew ? 'Cancel' : 'Discard'}</button><button type="button" class="btn" id="save">${isNew ? 'Add ' + what : 'Save'}</button></div>`;
  const track = (P, isNew, now) => {
    const start = now(), b = P.querySelector('#bar');
    const sync = () => { dirty = now() !== start; b.classList.toggle('on', dirty || isNew); };
    sync(); return sync;
  };

  /* ---------- staff accounts ---------- */
  const WHO = [['all', 'Everyone'], ['user', 'Users'], ['admin', 'Admins']];
  function staffTab() {
    const box = pg.querySelector('#body');
    box.innerHTML = list('staff', `<div class="sv-pills" role="group" aria-label="Show">${WHO.map(([k, l]) => `<button type="button" data-who="${k}" aria-pressed="${k === who}">${l}</button>`).join('')}</div>`);
    const qi = box.querySelector('#q'); qi.value = q;
    qi.oninput = () => { q = qi.value; rows(); };
    box.querySelectorAll('[data-who]').forEach(b => b.onclick = () => {
      who = b.dataset.who; box.querySelectorAll('[data-who]').forEach(x => x.setAttribute('aria-pressed', x === b)); rows();
    });
    box.querySelector('#add').onclick = () => { if (selP === 'new' || !leave()) return; selP = 'new'; mark('id', ''); person(null); reveal(); };
    const L = rows();
    if (selP !== 'new' && !D.staff.some(s => s.id === selP)) selP = (L[0] || D.staff[0] || {}).id;
    mark('id', selP);
    person(selP === 'new' ? null : D.staff.find(s => s.id === selP));
  }
  function rows() {
    const t = q.trim().toLowerCase();
    const L = D.staff.filter(s => (!t || [s.name, s.id, s.email || '', s.team].some(v => v.toLowerCase().includes(t)))
      && (who === 'all' || (who === 'admin' ? s.role === 'admin' : s.role !== 'admin')));
    const ul = pg.querySelector('#rows');
    ul.innerHTML = L.map(s => {
      const w = work(s.name), c = colour(s.team);
      return `<li><button type="button" class="sv-it" data-id="${e(s.id)}" aria-current="${s.id === selP}">${face(s, c)}
        <b><span>${e(s.name)}</span>${s.id === me.id ? '<span class="chip me">You</span>' : ''}</b>${w.over ? `<span class="r">${w.over} overdue</span>` : '<span></span>'}
        <small><i class="dot" style="--c:${c}"></i>${e(s.id)}, ${s.team ? e(s.team) : 'No team'}${s.role === 'admin' ? ', Admin' : ''}</small></button></li>`;
    }).join('') || `<li class="sv-none">${who === 'all' ? 'No one matches. Try another name.' : 'No one here. Try Everyone.'}</li>`;
    ul.querySelectorAll('.sv-it').forEach(b => b.onclick = () => {
      if (b.dataset.id === selP && !dirty) return;
      if (!leave()) return;
      selP = b.dataset.id; mark('id', selP); person(D.staff.find(x => x.id === selP)); reveal();
    });
    return L;
  }

  function person(s) {
    const P = pane();
    if (!s && selP !== 'new') { P.innerHTML = '<div class="sv-none">No staff accounts yet. Add one with +.</div>'; return; }
    const isNew = !s, self = s && s.id === me.id, w = s ? work(s.name) : { open: 0, over: 0, pm: 0 };
    s = s || { id: '', name: '', email: '', team: D.teams[0] ? D.teams[0].k : '', role: 'user', prev: [] };
    let team = s.team, role = s.role === 'admin' ? 'admin' : 'user';
    const teamBtn = (k, c, l) => `<button type="button" style="--c:${c}" data-team="${e(k)}" aria-pressed="${k === team}"><i class="dot"></i>${e(l)}</button>`;
    P.innerHTML = `<form class="sv-sc" id="f" novalidate style="--c:${colour(team)}">
        <div class="sv-hd">${face(s, '', '', ' id="pAv"')}
          <div><h2 id="pNm">${isNew ? 'New User' : e(s.name)}</h2>
            <p>${isNew ? 'They can sign in once you add them.' : `<span class="sv-tag">${e(s.id)}</span>`}<span class="sv-tag${role === 'admin' ? ' admin' : ''}" id="pRole">${role === 'admin' ? 'Admin' : 'User'}</span>${self ? '<span class="sv-tag me">You</span>' : ''}</p></div>
          ${isNew ? '' : `<div class="sv-wk"><b>${w.open}</b> open tasks, <b${w.over ? ' class="r"' : ''}>${w.over}</b> overdue<br><b>${w.pm}</b> ${w.pm === 1 ? 'project' : 'projects'} as PM</div>`}</div>
        ${row('Full name', 'How it shows on the dashboard and their tasks.', `<label class="fld"><input name="name" value="${e(s.name)}" autocomplete="off" placeholder="First and last name" aria-label="Full name"><em></em></label>`)}
        ${row('Employee number', 'What they type to sign in.', `<label class="fld short"><input name="id" value="${e(s.id || DIR.nextId())}" autocomplete="off" spellcheck="false" placeholder="e.g. E123" aria-label="Employee number"><em></em></label>`)}
        ${row('Work email', 'Optional. They can sign in with it too.', `<label class="fld"><input name="email" type="email" value="${e(s.email || '')}" autocomplete="off" spellcheck="false" placeholder="name@company.com" aria-label="Work email"><em></em></label>`)}
        ${row('Team', '', `<div class="sv-tp" role="group" aria-label="Team">${D.teams.map(t => teamBtn(t.k, t.c, t.k)).join('')}${teamBtn('', '#8b97aa', 'No team')}</div>`)}
        ${row('Role', 'Admins also change accounts and teams.', `<div class="sv-rs" role="group" aria-label="Role">${['user', 'admin'].map(r => `<button type="button" data-role="${r}" aria-pressed="${r === role}"${self ? ' disabled' : ''}>${r === 'admin' ? 'Admin' : 'User'}</button>`).join('')}</div>
          ${self ? '<small>Another admin has to change your role.</small>' : ''}<em class="bad" id="rErr"></em>`)}
        ${isNew ? '' : row('Password', 'Not checked in this test version.', '<button type="button" class="btn ghost" id="pw">Reset password</button>')}
        ${isNew || self ? '' : row('Remove', '', `<div class="sv-danger"><small id="rmWhy">${e(first(s.name))} can no longer sign in. Their finished tasks stay.</small><button type="button" class="btn danger" id="rm">Remove ${e(first(s.name))}</button></div>`)}
        <button hidden></button>
      </form>${bar(isNew, 'user')}`;
    const f = P.querySelector('#f'), av = P.querySelector('#pAv'), rErr = P.querySelector('#rErr');
    stagger(f);
    if (isNew) av.innerHTML = ICON.plus;
    const [fN, fI, fE] = ['name', 'id', 'email'].map(n => f.elements.namedItem(n));
    const sync = track(P, isNew, () => JSON.stringify([fN.value, fI.value, fE.value, team, role]));
    f.oninput = sync;
    fN.addEventListener('input', () => {
      const n = fN.value.trim();
      if (!av.classList.contains('ph')) { if (n) av.textContent = ini(n); else if (isNew) av.innerHTML = ICON.plus; else av.textContent = '?'; }
      P.querySelector('#pNm').textContent = n || (isNew ? 'New User' : s.name);
    });
    f.querySelectorAll('[data-team]').forEach(b => b.onclick = () => {
      team = b.dataset.team; f.querySelectorAll('[data-team]').forEach(x => x.setAttribute('aria-pressed', x === b));
      f.style.setProperty('--c', colour(team)); sync();
    });
    f.querySelectorAll('[data-role]').forEach(b => b.onclick = () => {
      role = b.dataset.role; f.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const t = P.querySelector('#pRole'); t.textContent = role === 'admin' ? 'Admin' : 'User'; t.classList.toggle('admin', role === 'admin');
      rErr.textContent = ''; sync();
    });
    const bad = (el, m) => { el.closest('.fld').classList.toggle('bad', !!m); el.closest('.fld').querySelector('em').textContent = m || ''; return !!m; };
    const others = D.staff.filter(x => x.id !== s.id);
    f.onsubmit = async ev => {
      ev.preventDefault(); rErr.textContent = '';
      const name = fN.value.trim().replace(/\s+/g, ' '), id = fI.value.trim().toUpperCase(), email = fE.value.trim();
      const n = name.toLowerCase();
      let no = bad(fN, !name ? 'Type their name.' : others.some(x => x.name.toLowerCase() === n) ? 'Someone already has this name.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === n)) ? 'This was someone else\'s name before; their old tasks use it.' : '');
      no = bad(fI, !id ? 'Type their employee number.' : !DIR.EMP.test(id) ? 'Use E and at least 3 digits, e.g. E123.' : others.some(x => x.id === id) ? `${others.find(x => x.id === id).name} has this number.` : '') || no;
      no = bad(fE, email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'This doesn\'t look like an email.' : email && others.some(x => (x.email || '').toLowerCase() === email.toLowerCase()) ? 'Someone already has this email.' : '') || no;
      if (no) { const b = f.querySelector('.bad input'); b.focus(); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
      if (!isNew && s.role === 'admin' && role !== 'admin' && admins().length < 2) { rErr.textContent = 'Keep at least one admin: make someone else an admin first.'; return; }
      const acc = { ...s, id, name, email, team, role, prev: [...(s.prev || [])] };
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
    P.querySelector('#undo').onclick = () => {
      dirty = false;
      if (isNew) { selP = null; staffTab(); } else person(s);
    };
    const rm = P.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      const why = w.open ? `${s.name} has ${s1(w.open, 'open task', 'open tasks')}. Give them to someone else on the dashboard (Edit) first.`
        : w.pm ? `${s.name} is PM of ${s1(w.pm, 'running project', 'running projects')}. Change the PM first.`
        : s.role === 'admin' && admins().length < 2 ? 'This is the last admin.' : '';
      const note = P.querySelector('#rmWhy');
      if (why) { note.textContent = why; note.classList.add('bad'); return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Yes, remove ' + first(s.name); note.textContent = 'Click again to remove them.'; return; }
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
    box.innerHTML = list('teams');
    const qi = box.querySelector('#q'); qi.value = qt;
    qi.oninput = () => { qt = qi.value; teamRows(); };
    box.querySelector('#add').onclick = () => { if (selT === 'new' || !leave()) return; selT = 'new'; mark('k', ''); team(null); reveal(); };
    teamRows();
    if (selT !== 'new' && !teamOf(selT)) selT = (D.teams[0] || {}).k;
    mark('k', selT);
    team(selT === 'new' ? null : teamOf(selT));
  }
  function teamRows() {
    const t = qt.trim().toLowerCase();
    const ul = pg.querySelector('#rows');
    ul.innerHTML = D.teams.filter(x => !t || [x.k, ...x.areas].some(v => v.toLowerCase().includes(t))).map(x => {
      const w = teamWork(x.k), open = w.tasks.filter(r => !r[7]).length;
      return `<li><button type="button" class="sv-it" data-k="${e(x.k)}" aria-current="${x.k === selT}"><i class="sv-tc" style="--c:${x.c}"></i>
        <b><span>${e(x.k)}</span></b><span></span><small>${s1(w.people.length, 'person', 'people')}, ${s1(open, 'open task', 'open tasks')}</small></button></li>`;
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
    P.innerHTML = `<form class="sv-sc" id="f" novalidate style="--c:${c}">
        <div class="sv-hd"><i class="sv-tc" id="tDot"></i>
          <div><h2 id="tNm">${isNew ? 'New team' : e(t.k)}</h2><p>${isNew ? 'It shows on the dashboard once it has tasks.' : s1(t.areas.length, 'work area', 'work areas')}</p></div>
          ${isNew ? '' : `<div class="sv-wk"><b>${w.people.length}</b> ${w.people.length === 1 ? 'person' : 'people'}<br><b>${open}</b> open of <b>${w.tasks.length}</b> tasks</div>`}</div>
        ${row('Team name', 'How it shows on the dashboard and its tasks.', `<label class="fld"><input name="k" value="${e(t.k)}" autocomplete="off" aria-label="Team name"><em></em></label>`)}
        ${row('Colour', 'Its colour in the charts and lists.', `<div class="sw" id="sw" role="group" aria-label="Colour">${sw.map(x => `<button type="button" style="--c:${x}" data-c="${x}" aria-label="Colour ${x}" aria-pressed="${x === c}"></button>`).join('')}</div>`)}
        ${row('Work areas', 'An area with tasks can\'t be removed.', `<div class="areas" id="areas"></div>
          <div class="addrow"><input id="newA" placeholder="Add a work area" autocomplete="off" aria-label="New work area"><button type="button" class="btn ghost" id="addA">Add</button></div><em class="bad" id="aErr"></em>`)}
        ${w.people.length ? row('People', 'Move people between teams on the Staff accounts tab.', `<div class="ad-ppl">${w.people.map(s => face(s, '', '', ` title="${e(s.name)}"`)).join('')}</div>`) : ''}
        ${isNew ? '' : row('Remove', '', `<div class="sv-danger"><small id="rmWhy">Only a team with no people and no tasks can be removed.</small><button type="button" class="btn danger" id="rm">Remove team</button></div>`)}
        <button hidden></button>
      </form>${bar(isNew, 'team')}`;
    const f = P.querySelector('#f'), fK = f.elements.namedItem('k'), aErr = P.querySelector('#aErr'), newA = P.querySelector('#newA');
    stagger(f);
    const sync = track(P, isNew, () => JSON.stringify([fK.value, c, areas, newA.value.trim()]));
    f.oninput = sync;
    fK.addEventListener('input', () => { P.querySelector('#tNm').textContent = fK.value.trim() || (isNew ? 'New team' : t.k); });
    const inUse = a => w.tasks.some(r => r[2] === a);
    const drawAreas = () => {
      P.querySelector('#areas').innerHTML = areas.map((a, i) => `<span>${e(a)}<button type="button" data-i="${i}" aria-label="Remove ${e(a)}"${inUse(a) ? ' disabled title="Has tasks"' : ''}>${ICON.x}</button></span>`).join('') || '<small style="color:var(--ink3)">None yet</small>';
    };
    drawAreas();
    P.querySelector('#areas').onclick = ev => { const b = ev.target.closest('button[data-i]'); if (b) { areas.splice(+b.dataset.i, 1); drawAreas(); sync(); newA.focus(); } };
    const addA = () => {
      const a = newA.value.trim().replace(/\s+/g, ' '); aErr.textContent = '';
      if (!a) return;
      if (areas.some(x => x.toLowerCase() === a.toLowerCase())) { aErr.textContent = 'Already there.'; return; }
      areas.push(a); newA.value = ''; drawAreas(); sync();
    };
    P.querySelector('#addA').onclick = addA;
    newA.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); addA(); } };
    P.querySelector('#sw').onclick = ev => {
      const b = ev.target.closest('[data-c]'); if (!b) return;
      c = b.dataset.c; P.querySelectorAll('#sw button').forEach(x => x.setAttribute('aria-pressed', x === b));
      f.style.setProperty('--c', c); sync();
    };
    const others = D.teams.filter(x => x.k !== t.k);
    f.onsubmit = async ev => {
      ev.preventDefault(); addA();
      const k = fK.value.trim().replace(/\s+/g, ' '), lk = k.toLowerCase();
      const m = !k ? 'Name the team.' : others.some(x => x.k.toLowerCase() === lk) ? 'There is a team with this name.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === lk)) ? 'This was another team\'s name before; its old tasks use it.' : '';
      fK.closest('.fld').classList.toggle('bad', !!m); fK.closest('.fld').querySelector('em').textContent = m;
      if (m) { fK.focus(); return; }
      if (!areas.length) { aErr.textContent = 'Add at least one work area.'; newA.focus(); return; }
      const nt = { ...t, k, c, areas, prev: [...(t.prev || [])] };
      if (!isNew && k !== t.k && !nt.prev.includes(t.k)) nt.prev.push(t.k);
      nt.prev = nt.prev.filter(p => p !== k);
      const next = copy();
      next.teams = isNew ? [...next.teams, nt] : next.teams.map(x => x.k === t.k ? nt : x);
      if (!isNew && k !== t.k) next.staff.forEach(s => { if (s.team === t.k) s.team = k; });
      if (await save(next, isNew ? `${k} added.` : 'Saved.')) { selT = k; body(); }
    };
    P.querySelector('#save').onclick = () => f.requestSubmit();
    P.querySelector('#undo').onclick = () => {
      dirty = false;
      if (isNew) { selT = null; teamsTab(); } else team(t);
    };
    const rm = P.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      const why = w.people.length ? `Move its ${s1(w.people.length, 'person', 'people')} to another team first.`
        : w.tasks.length ? `It still has ${s1(w.tasks.length, 'task', 'tasks')}.` : D.teams.length < 2 ? 'This is the last team.' : '';
      const note = P.querySelector('#rmWhy');
      if (why) { note.textContent = why; note.classList.add('bad'); return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Yes, remove ' + t.k; note.textContent = 'Click again to remove it.'; return; }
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
