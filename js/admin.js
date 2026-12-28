/* The admin page: staff accounts and teams (js/directory.js). Each Save in the side panel is saved straight away. */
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

  const D = DIR.data, dr = document.getElementById('dr'), scrim = document.getElementById('drScrim'), toastEl = document.getElementById('toast');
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

  function page() {
    pg.innerHTML = `<div class="pg-hd"><div><h1>Admin</h1>
        <p>Staff accounts and teams. ${DIR.shared ? 'Changes are saved on this server, so everyone using it sees them.' : 'Changes are saved in this browser only.'}</p></div></div>
      <div class="seg ad-tabs" id="tabs"><i aria-hidden="true"></i>
        <button type="button" data-tab="staff">Staff accounts <span class="n">${D.staff.length}</span></button>
        <button type="button" data-tab="teams">Teams and work areas <span class="n">${D.teams.length}</span></button></div>
      <section class="card" id="body"></section>
      <footer class="ad-foot"><span>Renamed people and teams are renamed in their tasks and projects too.</span>
        <button type="button" class="lnk" id="reset">Start again from data.js</button></footer>`;
    pg.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; history.replaceState(null, '', tab === 'teams' ? '#teams' : location.pathname); body(); });
    pg.querySelector('#reset').onclick = async () => {
      if (!confirm('Put every staff account and team back the way data.js has them? Changes made here are lost.')) return;
      const st = await DIR.reset(); if (st === 200) location.reload(); else toast('Could not start again (' + st + ').', true);
    };
    body();
  }
  function pill() {
    const seg = pg.querySelector('#tabs'), on = seg.querySelector('[aria-pressed="true"]'), i = seg.firstElementChild;
    i.style.width = on.offsetWidth + 'px'; i.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  function body() {
    pg.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    pg.querySelector('[data-tab="staff"] .n').textContent = D.staff.length;
    pg.querySelector('[data-tab="teams"] .n').textContent = D.teams.length;
    pill();
    tab === 'staff' ? staffTab() : teamsTab();
  }

  /* ---------- staff accounts ---------- */
  function staffTab() {
    const box = pg.querySelector('#body');
    box.innerHTML = `<div class="ad-bar">
        <label class="ad-search">${ICON.find}<input type="search" id="q" placeholder="Search name, employee number or email" aria-label="Search staff" value="${e(q)}"></label>
        <select id="fTeam" aria-label="Team"><option value="">All teams</option>${D.teams.map(t => `<option${t.k === fTeam ? ' selected' : ''}>${e(t.k)}</option>`).join('')}<option value="-"${fTeam === '-' ? ' selected' : ''}>No team</option></select>
        <select id="fRole" aria-label="Role"><option value="">Admins and users</option><option value="admin"${fRole === 'admin' ? ' selected' : ''}>Admins</option><option value="user"${fRole === 'user' ? ' selected' : ''}>Users</option></select>
        <button type="button" class="btn" id="add">${ICON.plus}Add person</button></div>
      <table class="ad-tbl"><thead><tr><th>Person</th><th>Team</th><th>Role</th><th class="hide-s">Tasks</th></tr></thead><tbody id="rows"></tbody></table>`;
    box.querySelector('#q').oninput = ev => { q = ev.target.value; rows(); };
    box.querySelector('#fTeam').onchange = ev => { fTeam = ev.target.value; rows(); };
    box.querySelector('#fRole').onchange = ev => { fRole = ev.target.value; rows(); };
    box.querySelector('#add').onclick = ev => person(null, ev.currentTarget);
    rows();
  }
  function rows() {
    const t = q.trim().toLowerCase();
    const L = D.staff.filter(s => (!t || [s.name, s.id, s.email || '', s.team].some(v => v.toLowerCase().includes(t)))
      && (!fTeam || (fTeam === '-' ? !s.team : s.team === fTeam)) && (!fRole || s.role === fRole));
    const tb = pg.querySelector('#rows');
    tb.innerHTML = L.map((s, k) => {
      const w = work(s.name);
      return `<tr tabindex="0" data-id="${e(s.id)}" style="--k:${Math.min(k, 30)}">
        <td><div class="ad-who">${face(s, colour(s.team))}<div><b>${e(s.name)}${s.id === me.id ? '<span class="chip me">You</span>' : ''}</b><small>${e(s.id)}${s.email ? ', ' + e(s.email) : ''}</small></div></div></td>
        <td>${s.team ? `<span class="ad-team"><i class="dot" style="--c:${colour(s.team)}"></i>${e(s.team)}</span>` : '<span class="ad-team">No team</span>'}</td>
        <td><span class="chip${s.role === 'admin' ? ' admin' : ''}">${s.role === 'admin' ? 'Admin' : 'User'}</span></td>
        <td class="ad-n hide-s">${w.open ? w.open + ' open' : '<span style="color:var(--ink3)">None open</span>'}${w.over ? `<span class="r">${w.over} overdue</span>` : ''}</td></tr>`;
    }).join('') || `<tr><td colspan="4" class="ad-empty">No one matches. Try another name or clear the filters.</td></tr>`;
    tb.querySelectorAll('tr[data-id]').forEach(tr => {
      const go = () => person(D.staff.find(s => s.id === tr.dataset.id), tr);
      tr.onclick = go; tr.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
    });
  }

  function person(s, from) {
    const isNew = !s, self = s && s.id === me.id, w = s ? work(s.name) : { open: 0, over: 0, pm: 0 };
    s = s || { id: '', name: '', email: '', team: D.teams[0] ? D.teams[0].k : '', role: 'user', prev: [] };
    openDr(from, `<header>${face(s, colour(s.team), ';width:2.8em;height:2.8em', ' id="pAv"')}
        <div><h2 id="drTitle">${isNew ? 'Add a person' : e(s.name)}</h2><p>${isNew ? 'They can sign in once you save.' : `${w.open} open task${w.open === 1 ? '' : 's'}${w.pm ? `, PM of ${w.pm} project${w.pm === 1 ? '' : 's'}` : ''}`}</p></div>
        <button type="button" class="dr-x" data-close aria-label="Close">${ICON.x}</button></header>
      <form class="dr-b" id="f" novalidate>
        <label class="fld" style="--k:0"><span>Full name</span><input name="name" value="${e(s.name)}" autocomplete="off" required><em></em>
          ${isNew ? '' : '<small>Their tasks and projects follow a new name.</small>'}</label>
        <label class="fld" style="--k:1"><span>Employee number</span><input name="id" value="${e(s.id || DIR.nextId())}" autocomplete="off" spellcheck="false" placeholder="e.g. E123"><em></em><small>What they type to sign in.</small></label>
        <label class="fld" style="--k:2"><span>Work email</span><input name="email" type="email" value="${e(s.email || '')}" autocomplete="off" spellcheck="false" placeholder="Optional"><em></em></label>
        <label class="fld" style="--k:3"><span>Team</span><select name="team">${D.teams.map(t => `<option${t.k === s.team ? ' selected' : ''}>${e(t.k)}</option>`).join('')}<option value=""${s.team ? '' : ' selected'}>No team</option></select></label>
        <div class="fld" style="--k:4"><span>Role</span><div class="dr-role">
          <label><input type="radio" name="role" value="user"${s.role !== 'admin' ? ' checked' : ''}><b>User</b><small>Sees the dashboard and their own page</small></label>
          <label><input type="radio" name="role" value="admin"${s.role === 'admin' ? ' checked' : ''}><b>Admin</b><small>Also changes accounts and teams</small></label></div></div>
        ${isNew ? '' : '<div class="fld"><span>Password</span><div class="dr-pw"><small>Not checked in this test version.</small><button type="button" class="lnk" id="pw">Reset password</button></div></div>'}
        ${self ? '<p class="dr-note" style="--k:5">This is you. Another admin has to change your role or remove your account.</p>' : ''}
        <p class="dr-note bad" id="err" hidden></p>
        <button hidden></button>
      </form>
      <footer>${isNew ? '' : `<button type="button" class="btn danger" id="rm"${self ? ' disabled' : ''}>Remove</button>`}
        <span class="sp"></span><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn" id="save">${isNew ? 'Add person' : 'Save'}</button></footer>`);
    const f = dr.querySelector('#f'), err = dr.querySelector('#err'), av = dr.querySelector('#pAv');
    const [fN, fI, fE, fT] = ['name', 'id', 'email', 'team'].map(n => f.elements.namedItem(n));
    if (self) f.querySelectorAll('[name=role]').forEach(r => r.disabled = true);
    fN.oninput = () => { av.textContent = ini(fN.value.trim() || '?'); };
    fT.onchange = () => av.style.setProperty('--c', colour(fT.value));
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
        closeDr(); staffTab();
      }
    };
    dr.querySelector('#save').onclick = () => f.requestSubmit();
    const rm = dr.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      err.hidden = true;
      const why = w.open ? `${s.name} has ${w.open} open task${w.open === 1 ? '' : 's'}. Give them to someone else on the dashboard (Edit) first.`
        : w.pm ? `${s.name} is PM of ${w.pm} running project${w.pm === 1 ? '' : 's'}. Change the PM first.`
        : s.role === 'admin' && admins().length < 2 ? 'This is the last admin.' : '';
      if (why) { err.textContent = why; err.hidden = false; return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Remove ' + s.name.split(' ')[0] + '?'; return; }
      const next = copy(); next.staff = next.staff.filter(x => x.id !== s.id);
      if (await save(next, `${s.name} removed.`)) { closeDr(); staffTab(); }
    };
    const pw = dr.querySelector('#pw');
    if (pw) pw.onclick = () => toast('Passwords aren\'t checked in this test version, so there is nothing to reset yet.');
  }

  /* ---------- teams ---------- */
  function teamsTab() {
    const box = pg.querySelector('#body');
    box.innerHTML = `<div class="ad-teams">${D.teams.map((t, k) => {
      const w = teamWork(t.k), open = w.tasks.filter(r => !r[7]).length;
      return `<button type="button" class="ad-tm" data-k="${e(t.k)}" style="--c:${t.c};--k:${k}">
        <h3><i class="dot"></i>${e(t.k)}</h3>
        <span class="meta">${w.people.length} ${w.people.length === 1 ? 'person' : 'people'}, ${open} open task${open === 1 ? '' : 's'}</span>
        <span class="ad-ppl">${w.people.map(s => face(s, t.c, '', ` title="${e(s.name)}"`)).join('') || '<small class="meta">No one yet</small>'}</span>
        <span class="ad-areas">${t.areas.map(a => `<span>${e(a)}</span>`).join('')}</span></button>`;
    }).join('')}<button type="button" class="ad-add" id="addT">${ICON.plus.replace('<svg', '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"')}Add team</button></div>`;
    box.querySelectorAll('.ad-tm').forEach(b => b.onclick = () => team(teamOf(b.dataset.k), b));
    box.querySelector('#addT').onclick = ev => team(null, ev.currentTarget);
  }

  function team(t, from) {
    const isNew = !t, used = new Set(D.teams.map(x => x.c));
    t = t || { k: '', c: SWATCH.find(c => !used.has(c)) || SWATCH[0], areas: [], prev: [] };
    const w = isNew ? { people: [], tasks: [] } : teamWork(t.k);
    let c = t.c, areas = [...t.areas];
    const sw = SWATCH.includes(c) ? SWATCH : [c, ...SWATCH];
    openDr(from, `<header><i class="dot" id="tDot" style="--c:${c};width:1.1em;height:1.1em;margin-top:.55em"></i>
        <div><h2 id="drTitle">${isNew ? 'Add a team' : e(t.k)}</h2><p>${isNew ? 'It shows on page 3 once it has tasks.' : `${w.people.length} ${w.people.length === 1 ? 'person' : 'people'}, ${w.tasks.length} task${w.tasks.length === 1 ? '' : 's'}`}</p></div>
        <button type="button" class="dr-x" data-close aria-label="Close">${ICON.x}</button></header>
      <form class="dr-b" id="f" novalidate>
        <label class="fld" style="--k:0"><span>Team name</span><input name="k" value="${e(t.k)}" autocomplete="off"><em></em>${isNew ? '' : '<small>Its people and tasks follow a new name.</small>'}</label>
        <div class="fld" style="--k:1"><span>Colour</span><div class="sw" id="sw">${sw.map(x => `<button type="button" style="--c:${x}" data-c="${x}" aria-label="Colour ${x}" aria-pressed="${x === c}"></button>`).join('')}</div></div>
        <div class="fld" style="--k:2"><span>Work areas</span><div class="areas" id="areas"></div>
          <div class="addrow"><input id="newA" placeholder="Add a work area" autocomplete="off" style="height:2.5em;padding:0 .85em;border:1px solid #dfe5ee;border-radius:.7em"><button type="button" class="btn ghost" id="addA">Add</button></div>
          <em id="aErr"></em><small>An area with tasks can't be removed.</small></div>
        ${w.people.length ? `<div class="fld" style="--k:3"><span>People</span><div class="ad-ppl">${w.people.map(s => face(s, c, '', ` title="${e(s.name)}"`)).join('')}</div><small>Move people between teams on the Staff accounts tab.</small></div>` : ''}
        <p class="dr-note bad" id="err" hidden></p>
        <button hidden></button>
      </form>
      <footer>${isNew ? '' : '<button type="button" class="btn danger" id="rm">Remove team</button>'}
        <span class="sp"></span><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn" id="save">${isNew ? 'Add team' : 'Save'}</button></footer>`);
    const f = dr.querySelector('#f'), fK = f.elements.namedItem('k'), err = dr.querySelector('#err'), aErr = dr.querySelector('#aErr'), newA = dr.querySelector('#newA');
    const inUse = a => w.tasks.some(r => r[2] === a);
    const drawAreas = () => {
      dr.querySelector('#areas').innerHTML = areas.map((a, i) => `<span>${e(a)}<button type="button" data-i="${i}" aria-label="Remove ${e(a)}"${inUse(a) ? ' disabled title="Has tasks"' : ''}>${ICON.x}</button></span>`).join('') || '<small class="meta" style="color:var(--ink3)">None yet</small>';
    };
    drawAreas();
    dr.querySelector('#areas').onclick = ev => { const b = ev.target.closest('button[data-i]'); if (b) { areas.splice(+b.dataset.i, 1); drawAreas(); newA.focus(); } };
    const addA = () => {
      const a = newA.value.trim().replace(/\s+/g, ' '); aErr.textContent = '';
      if (!a) return;
      if (areas.some(x => x.toLowerCase() === a.toLowerCase())) { aErr.textContent = 'Already there.'; return; }
      areas.push(a); newA.value = ''; drawAreas();
    };
    dr.querySelector('#addA').onclick = addA;
    newA.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); addA(); } };
    dr.querySelector('#sw').onclick = ev => {
      const b = ev.target.closest('[data-c]'); if (!b) return;
      c = b.dataset.c; dr.querySelectorAll('#sw button').forEach(x => x.setAttribute('aria-pressed', x === b));
      dr.querySelector('#tDot').style.setProperty('--c', c); dr.querySelectorAll('.dr-b .av').forEach(x => x.style.setProperty('--c', c));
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
      if (await save(next, isNew ? `${k} added.` : 'Saved.')) { closeDr(); teamsTab(); body(); }
    };
    dr.querySelector('#save').onclick = () => f.requestSubmit();
    const rm = dr.querySelector('#rm');
    if (rm) rm.onclick = async () => {
      err.hidden = true;
      const why = w.people.length ? `Move its ${w.people.length} ${w.people.length === 1 ? 'person' : 'people'} to another team first.`
        : w.tasks.length ? `It still has ${w.tasks.length} task${w.tasks.length === 1 ? '' : 's'}.` : D.teams.length < 2 ? 'This is the last team.' : '';
      if (why) { err.textContent = why; err.hidden = false; return; }
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Remove ' + t.k + '?'; return; }
      const next = copy(); next.teams = next.teams.filter(x => x.k !== t.k);
      if (await save(next, `${t.k} removed.`)) { closeDr(); body(); }
    };
  }

  /* ---------- saving, the side panel, messages ---------- */
  function copy() { return JSON.parse(JSON.stringify({ v: 1, rev: D.rev || 0, staff: D.staff, teams: D.teams })); }
  async function save(next, msg) {
    let st;
    try { st = await DIR.save(next); } catch (x) { st = 0; }
    if (st === 200) { toast(msg); return true; }
    if (st === 409) { toast('Someone else saved a change just now. Loading theirs…', true); setTimeout(() => location.reload(), 1600); return false; }
    toast(st ? `Not saved (the server said ${st}).` : 'Not saved: the server can\'t be reached.', true); return false;
  }
  let back = null;
  function openDr(from, html) {
    back = from; dr.innerHTML = html; dr.querySelectorAll('.dr-b > *').forEach((x, k) => x.style.setProperty('--k', k));
    dr.classList.add('on'); scrim.classList.add('on'); document.body.style.overflow = 'hidden';
    dr.querySelectorAll('[data-close]').forEach(b => b.onclick = closeDr);
    setTimeout(() => (dr.querySelector('.dr-b input') || dr).focus({ preventScroll: true }), 60);
  }
  function closeDr() {
    if (!dr.classList.contains('on')) return;
    dr.classList.remove('on'); scrim.classList.remove('on'); document.body.style.overflow = '';
    const b = back && back.isConnected ? back : back && back.dataset && (pg.querySelector(`[data-id="${CSS.escape(back.dataset.id || '')}"]`) || pg.querySelector(`[data-k="${CSS.escape(back.dataset.k || '')}"]`));
    if (b) b.focus({ preventScroll: true });
  }
  scrim.onclick = closeDr;
  document.addEventListener('keydown', ev => {
    if (!dr.classList.contains('on')) return;
    if (ev.key === 'Escape') { ev.preventDefault(); closeDr(); return; }
    if (ev.key === 'Tab') {   // keep Tab inside the panel
      const L = [...dr.querySelectorAll('button:not([disabled]):not([hidden]), input:not([disabled]), select')].filter(x => x.offsetParent);
      if (!L.length) return;
      if (ev.shiftKey && document.activeElement === L[0]) { ev.preventDefault(); L[L.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === L[L.length - 1]) { ev.preventDefault(); L[0].focus(); }
    }
  });
  let tt;
  function toast(m, isBad) {
    toastEl.textContent = m; toastEl.classList.toggle('bad', !!isBad); toastEl.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }
  addEventListener('resize', () => pill());

  page();
  if (document.fonts) document.fonts.ready.then(pill);
})();
