/* My profile (profile.html): your photo, name and work email, changed right on your staff pass and saved to the staff list (js/directory.js). Your
   employee number, team and role are shown but only an admin changes them (admin.html). A new name reaches your
   tasks and projects too. */
(function () {
  let me = DIR.me();
  history.scrollRestoration = 'manual';   // a reload opens at the top, title and all, not where you had scrolled to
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
    // you change your name, email and photo right on the pass; notes either side point at each part, and say when it's changed or wrong
    const note = (k, at, t) => `<p class="pf-nt" data-k="${k}" data-at="${at}"${k ? ' tabindex="-1"' : ''}><b>${t}</b><span></span></p>`;
    pg.innerHTML = `<div class="pg-hd"><div><h1 class="pf-ttl"><b id="pfWho"></b> <span>profile</span></h1></div></div>
      <form class="pf" id="pf" novalidate>
        <div class="pf-notes l">${note('photo', '.pf-face', 'Your photo')}${note('name', '.pf-nm', 'Your name')}</div>
        <div class="pf-side">
          <div class="pf-hang" style="--c:${teamC(me.team)}"><span class="pf-strap" aria-hidden="true"></span>
            <div class="pf-pass">
              <img src="images/nsw-logo-bar.png" alt="NSW Automation" width="969" height="200">
              <label class="pf-face" for="pfFile" title="Change photo" tabindex="0" role="button" aria-label="Change photo"><span id="pfFace"></span><span class="cam">${CAM}<b>Change</b></span></label>
              <input class="pf-nm" name="name" value="${e(me.name)}" autocomplete="name" spellcheck="false" aria-label="Full name">
              <p class="pf-tm">${me.team ? e(me.team) : 'No team'}${me.role === 'admin' ? ', Admin' : ''}</p>
              <input class="pf-em" name="email" type="email" value="${e(me.email || '')}" autocomplete="email" spellcheck="false" placeholder="Add your work email" aria-label="Work email (optional)">
              <div class="pf-band"><span>Staff<b>${e(me.id)}</b></span><i class="pf-code" aria-hidden="true"></i></div>
            </div></div>
          <input type="file" id="pfFile" accept="image/*" hidden>
          <div class="pf-foot"><button type="button" class="lnk" id="pfUndo" hidden>Discard changes</button><button type="submit" class="btn" id="pfSave" disabled>Save changes</button></div>
        </div>
        <div class="pf-notes r">${note('email', '.pf-em', 'Your work email')}${note('', '.pf-band', 'Number, team and role')}</div>
      </form>`;
    sway(pg.querySelector('.pf-hang'));
    const f = pg.querySelector('#pf'), [fN, fE] = ['name', 'email'].map(n => f.elements.namedItem(n));
    const file = pg.querySelector('#pfFile'), nt = k => pg.querySelector(`.pf-nt[data-k="${k}"]`);
    const wrong = { photo: '', name: '', email: '' };
    const tip = {
      photo: () => photo ? 'Click the circle to change it.' : 'Click the circle to add one.',
      name: () => 'Click it on the pass to change it.',
      email: () => fE.value.trim() ? 'Click it on the pass to change it.' : 'Optional. Add it under your team.',
      '': () => 'An admin sets these.',
    };
    // the pass follows what you type and choose; Save lights up once something changed
    const draw = () => {
      pg.querySelector('#pfFace').innerHTML = face({ ...me, name: fN.value.trim() || me.name, photo });
      // the title is your name, as you type it on the pass: Daniel’s profile, James’ profile
      const who = fN.value.trim() || me.name; pg.querySelector('#pfWho').textContent = who + (/s$/i.test(who) ? '’' : '’s');
      const ch = { photo: photo !== (me.photo || ''), name: fN.value.trim() !== me.name, email: fE.value.trim() !== (me.email || '') };
      dirty = ch.photo || ch.name || ch.email;
      $$('.pf-nt').forEach(p => { const k = p.dataset.k;
        p.classList.toggle('ch', !!ch[k] && !wrong[k]); p.classList.toggle('bad', !!wrong[k]);
        p.querySelector('span').textContent = wrong[k] || tip[k](); });
      fN.classList.toggle('bad', !!wrong.name); fE.classList.toggle('bad', !!wrong.email);
      pg.querySelector('#pfSave').disabled = !dirty; pg.querySelector('#pfUndo').hidden = !dirty;
      place();
    };
    const $$ = s => pg.querySelectorAll(s);
    draw();
    fN.oninput = () => { wrong.name = ''; draw(); };
    fE.oninput = () => { wrong.email = ''; draw(); };
    file.onchange = async () => {
      const fl = file.files[0]; file.value = ''; wrong.photo = ''; if (!fl) return draw();
      if (!/^image\//.test(fl.type)) wrong.photo = 'Choose an image file.';
      else try { photo = await shrink(fl); } catch (x) { wrong.photo = 'This image can\'t be opened. Try a JPG or PNG.'; }
      draw();
    };
    // the photo on the pass opens the file picker, by click or Enter / Space
    pg.querySelector('.pf-face').onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); file.click(); } };
    // a note takes you to its part of the pass
    $$('.pf-nt[data-k]').forEach(p => p.onclick = () => p.dataset.k === 'photo' ? file.click() : (p.dataset.k === 'name' ? fN : fE).focus());
    // each note sits level with its part of the pass
    function place() {
      // measured by layout, not on screen, so the pass's slide-in and sway don't throw it off
      const mid = el => { let y = el.offsetHeight / 2; for (; el && el !== f; el = el.offsetParent) y += el.offsetTop; return y; };
      $$('.pf-notes').forEach(col => { let low = -1e9;   // and never on top of the note above it
        col.querySelectorAll('.pf-nt').forEach(p => { const t = pg.querySelector(p.dataset.at), y = Math.max(mid(t), low);
          p.style.top = y + 'px'; low = y + p.offsetHeight + 14; }); });
    };
    place(); document.fonts.ready.then(() => f.isConnected && place());
    onresize = () => f.isConnected && place();
    pg.querySelector('#pfUndo').onclick = () => { dirty = false; pg.classList.add('quiet'); page(); };
    const bad = (el, m) => { wrong[el === fN ? 'name' : 'email'] = m || ''; draw(); return !!m; };
    f.onsubmit = async ev => {
      ev.preventDefault(); if (!dirty) return;
      const D = DIR.data, others = D.staff.filter(x => x.id !== me.id);
      const name = fN.value.trim().replace(/\s+/g, ' '), email = fE.value.trim(), n = name.toLowerCase();
      let no = bad(fN, !name ? 'Type your name.' : others.some(x => x.name.toLowerCase() === n) ? 'Someone else has this name. Add your surname.'
        : others.some(x => (x.prev || []).some(p => p.toLowerCase() === n)) ? 'This was someone else\'s name before.' : '');
      no = bad(fE, email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'This doesn\'t look like an email.' : email && others.some(x => (x.email || '').toLowerCase() === email.toLowerCase()) ? 'Someone else has this email.' : '') || no;
      if (no) { (wrong.name ? fN : fE).focus(); return; }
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
    // it also keeps still while you type on it
    const rest = () => swap(el.animate([{ rotate: now() }, { rotate: '0deg' }], { duration: 900, easing: 'cubic-bezier(.25, .8, .35, 1)', fill: 'forwards' }));
    const free = () => setTimeout(() => { if (!el.matches(':hover') && !el.contains(document.activeElement)) out(0); });
    el.addEventListener('mouseenter', () => el.contains(document.activeElement) || rest());
    el.addEventListener('focusin', () => el.matches(':hover') || rest());
    el.addEventListener('mouseleave', free); el.addEventListener('focusout', free);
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
