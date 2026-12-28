/* My profile (profile.html): your photo, name and work email, saved to the staff list (js/directory.js). Your
   employee number, team and role are shown but only an admin changes them (admin.html). A new name reaches your
   tasks and projects too. */
(function () {
  let me = DIR.me();
  if (!me) { location.replace('login.html?next=profile.html'); return; }
  if (me.role !== 'admin') document.querySelector('.cv-links a[href="admin.html"]').remove();

  const pg = document.getElementById('pg'), toastEl = document.getElementById('toast');
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const teamC = k => (TEAMS.find(t => t.k === k) || {}).c || '#19499d';
  const face = s => { const p = DIR.photo(s); return `<i class="av${p ? ' ph' : ''}" style="--c:${teamC(s.team)}${p ? ';--img:' + p : ''}">${p ? '' : e(ini(s.name || '?'))}</i>`; };
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h3l1.6-2.2h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.3"/></svg>';

  // a photo made small and square (the middle of it), so it keeps well in the staff list
  async function shrink(file) {
    const img = await createImageBitmap(file), n = Math.min(img.width, img.height), S = 192, c = document.createElement('canvas');
    c.width = c.height = S;
    c.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, S, S);
    return c.toDataURL('image/jpeg', .85);
  }

  let photo, dirty = false;
  function page() {
    photo = me.photo || '';
    pg.classList.add('narrow');
    pg.innerHTML = `<div class="pg-hd"><div><h1>My profile</h1><p>Your staff pass, as everyone sees it. Change your photo, name and email.</p></div></div>
      <form class="pf" id="pf" novalidate>
        <div class="pf-side">
          <div class="pf-hang" style="--c:${teamC(me.team)}"><span class="pf-strap" aria-hidden="true"></span>
            <div class="pf-pass">
              <img src="images/nsw-logo-bar.png" alt="NSW Automation" width="969" height="200">
              <label class="pf-face" for="pfFile" title="Change photo"><span id="pfFace"></span><span class="cam">${CAM}<b>Change</b></span></label>
              <h2 id="pfName"></h2><p>${me.team ? e(me.team) : 'No team'}${me.role === 'admin' ? ', Admin' : ''}</p>
              <div class="pf-band"><span>Staff<b>${e(me.id)}</b></span><i class="pf-code" aria-hidden="true"></i></div>
            </div></div>
          <input type="file" id="pfFile" accept="image/*" hidden>
          <div class="pf-pbtn"><button type="button" class="btn ghost" id="pfPick"></button><button type="button" class="lnk" id="pfNo">Remove photo</button></div>
          <small class="pf-tip">A square photo works best. Point at the pass and it holds still.</small><em id="pfErr" role="alert"></em>
        </div>
        <div class="card pf-form">
          <h3>Details</h3>
          <label class="fld"><span>Full name</span><input name="name" value="${e(me.name)}" autocomplete="name"><em></em><small>Your tasks and projects follow a new name.</small></label>
          <label class="fld"><span>Work email</span><input name="email" type="email" value="${e(me.email || '')}" autocomplete="email" spellcheck="false" placeholder="Optional"><em></em><small>You can sign in with it as well as your employee number.</small></label>
          <div class="pf-admin"><div><small>Employee no.</small><b>${e(me.id)}</b></div><div><small>Team</small><b>${me.team ? e(me.team) : 'No team'}</b></div><div><small>Role</small><b>${me.role === 'admin' ? 'Admin' : 'User'}</b></div></div>
          <small class="pf-note">An admin sets these.</small>
          <div class="pf-foot"><button type="button" class="lnk" id="pfUndo" hidden>Discard changes</button><button type="submit" class="btn" id="pfSave" disabled>Save changes</button></div>
        </div>
      </form>`;
    sway(pg.querySelector('.pf-hang'));
    const f = pg.querySelector('#pf'), [fN, fE] = ['name', 'email'].map(n => f.elements.namedItem(n));
    const file = pg.querySelector('#pfFile'), err = pg.querySelector('#pfErr');
    // the left side follows what you type and choose; Save lights up once something changed
    const draw = () => {
      pg.querySelector('#pfFace').innerHTML = face({ ...me, name: fN.value.trim() || me.name, photo });
      pg.querySelector('#pfName').textContent = fN.value.trim() || me.name;
      pg.querySelector('#pfPick').textContent = photo ? 'Change photo' : 'Choose a photo';
      pg.querySelector('#pfNo').hidden = !photo;
      dirty = fN.value.trim() !== me.name || fE.value.trim() !== (me.email || '') || photo !== (me.photo || '');
      pg.querySelector('#pfSave').disabled = !dirty; pg.querySelector('#pfUndo').hidden = !dirty;
    };
    draw();
    fN.oninput = fE.oninput = draw;
    file.onchange = async () => {
      const fl = file.files[0]; file.value = ''; err.textContent = ''; if (!fl) return;
      if (!/^image\//.test(fl.type)) { err.textContent = 'Choose an image file.'; return; }
      try { photo = await shrink(fl); draw(); } catch (x) { err.textContent = 'This image can\'t be opened. Try a JPG or PNG.'; }
    };
    pg.querySelector('#pfPick').onclick = () => file.click();
    pg.querySelector('#pfNo').onclick = () => { photo = ''; draw(); };
    pg.querySelector('#pfUndo').onclick = () => { dirty = false; pg.classList.add('quiet'); page(); };
    const bad = (el, m) => { el.closest('.fld').classList.toggle('bad', !!m); el.closest('.fld').querySelector('em').textContent = m || ''; return !!m; };
    f.onsubmit = async ev => {
      ev.preventDefault(); if (!dirty) return;
      const D = DIR.data, others = D.staff.filter(x => x.id !== me.id);
      const name = fN.value.trim().replace(/\s+/g, ' '), email = fE.value.trim(), n = name.toLowerCase();
      let no = bad(fN, !name ? 'Type your name.' : others.some(x => x.name.toLowerCase() === n) ? 'Someone else has this name. Add your surname.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === n)) ? 'This was someone else\'s name before.' : '');
      no = bad(fE, email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'This doesn\'t look like an email.' : email && others.some(x => (x.email || '').toLowerCase() === email.toLowerCase()) ? 'Someone else has this email.' : '') || no;
      if (no) { f.querySelector('.bad input').focus(); return; }
      const acc = { ...me, name, prev: [...(me.prev || [])] };
      email ? acc.email = email : delete acc.email; delete acc.phone; photo ? acc.photo = photo : delete acc.photo;
      if (name !== me.name && !acc.prev.includes(me.name)) acc.prev.push(me.name);
      acc.prev = acc.prev.filter(p => p !== name);
      const next = JSON.parse(JSON.stringify({ v: 1, rev: D.rev || 0, staff: D.staff, teams: D.teams }));
      next.staff = next.staff.map(x => x.id === me.id ? acc : x);
      const sb = pg.querySelector('#pfSave'); sb.disabled = true;
      let st = 0; try { st = await DIR.save(next); } catch (x) { }
      if (st === 409) { toast('Someone else changed the staff list just now. Loading it…', true); setTimeout(() => location.reload(), 1600); return; }
      if (st !== 200) { sb.disabled = false; toast(st ? `Not saved (the server said ${st}).` : 'Not saved: the server can\'t be reached.', true); return; }
      me = DIR.me(); dirty = false; dispatchEvent(new Event('ps-profile'));
      pg.classList.add('quiet'); page(); toast('Profile saved.');
    };
  }
  // the pass sways from its lanyard: a slow sine swing. Pointing at it eases it to rest; leaving swings it out again
  function sway(el) {
    if (!el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const A = .9, P = 5200, now = () => { const r = getComputedStyle(el).rotate; return r === 'none' ? '0deg' : r; };
    let a = null;
    const swap = n => { if (a) a.cancel(); a = n; };
    const loop = () => {
      const l = el.animate([
        { offset: 0, rotate: '0deg', easing: 'cubic-bezier(.61, 1, .88, 1)' }, { offset: .25, rotate: A + 'deg', easing: 'cubic-bezier(.37, 0, .63, 1)' },
        { offset: .75, rotate: -A + 'deg', easing: 'cubic-bezier(.12, 0, .39, 0)' }, { offset: 1, rotate: '0deg' }], { duration: P, iterations: Infinity });
      l.currentTime = P * .25; return l;   // from the right-hand end, where the swing out arrives
    };
    const out = delay => {
      const o = el.animate([{ rotate: now() }, { rotate: A + 'deg' }], { duration: P / 2, delay, easing: 'cubic-bezier(.37, 0, .63, 1)', fill: 'forwards' });
      o.onfinish = () => { if (a === o) swap(loop()); };
      swap(o);
    };
    el.addEventListener('mouseenter', () => swap(el.animate([{ rotate: now() }, { rotate: '0deg' }], { duration: 900, easing: 'cubic-bezier(.25, .8, .35, 1)', fill: 'forwards' })));
    el.addEventListener('mouseleave', () => out(0));
    out(pg.classList.contains('quiet') ? 0 : 500);
  }

  // leaving with unsaved changes asks first
  addEventListener('beforeunload', ev => { if (dirty) { ev.preventDefault(); ev.returnValue = ''; } });

  let tt;
  function toast(m, isBad) {
    toastEl.textContent = m; toastEl.classList.toggle('bad', !!isBad); toastEl.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }

  page();
})();
