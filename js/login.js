/* The sign-in page (login.html). You sign in with a staff account (js/directory.js): your employee number (e.g.
   E123) or work email. Passwords aren't checked yet. Who signed in is kept in this browser ('ps-user': in localStorage
   with "Keep me signed in", otherwise until the browser closes). Afterwards it goes to ?next= (a page of this site)
   or the dashboard. */
(function () {
  const $ = s => document.querySelector(s);
  const f = $('#lgForm'), u = f.u, p = f.p, eye = $('.eye', f), caps = $('.caps'), fg = $('.fg'), fgn = $('#lgForgot');
  const ph = $('#lgPh'), nm = $('#lgName'), sub = $('#lgSub'), blank = ph.innerHTML, sub0 = sub.textContent;
  const want = new URLSearchParams(location.search).get('next') || '', NEXT = /^[\w-]+\.html$/.test(want) ? want : 'project-dashboard.html';

  // a name from what was typed: "siti.aminah@x" -> "Siti Aminah"; its initials for the pass
  const nameOf = s => s.split('@')[0].split(/[._\-\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  // the pass fills in as you type: the account's own name and team once it matches one
  function fill() {
    const acc = DIR.find(u.value), n = acc ? acc.name : u.value.includes('@') ? nameOf(u.value.trim()) : '';
    nm.textContent = n || 'Your name';
    sub.textContent = acc ? (acc.role === 'admin' ? 'Admin' : '') + (acc.role === 'admin' && acc.team ? ', ' : '') + (acc.team || (acc.role === 'admin' ? '' : 'No team yet')) : sub0;
    ph.style.setProperty('--c', acc && acc.team ? (TEAMS.find(t => t.k === acc.team) || {}).c || '' : '');
    // their photo (set on My page) when the number matches an account that has one
    const photo = DIR.photo(acc);
    ph.classList.toggle('ph', !!photo); ph.style.setProperty('--img', photo || 'none');
    if (photo) { ph.classList.add('has'); ph.innerHTML = ''; return; }
    if (!n) { ph.classList.remove('has'); ph.innerHTML = blank; return; }
    if (ph.textContent !== ini(n)) { ph.classList.add('has'); ph.innerHTML = '<b>' + ini(n) + '</b>'; }
  }
  u.addEventListener('input', fill);

  const setErr = (inp, m) => { const fd = inp.closest('.fd'); fd.classList.toggle('bad', !!m); fd.querySelector('.msg').textContent = m; inp.setAttribute('aria-invalid', String(!!m)); };
  [u, p].forEach(i => i.addEventListener('input', () => setErr(i, '')));

  eye.addEventListener('click', () => {
    const show = p.type === 'password'; p.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show)); eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); p.focus();
  });
  const capsCheck = e => { if (e.getModifierState) caps.hidden = !e.getModifierState('CapsLock'); };
  p.addEventListener('keydown', capsCheck); p.addEventListener('keyup', capsCheck); p.addEventListener('blur', () => { caps.hidden = true; });
  fg.addEventListener('click', () => { const open = fgn.hidden; fgn.hidden = !open; fg.setAttribute('aria-expanded', String(open)); });

  f.addEventListener('submit', e => {
    e.preventDefault();
    const typed = u.value.trim(), acc = DIR.find(typed);
    const eu = !typed ? 'Enter your employee number.' : !acc ? 'No staff account for "' + typed + '". Ask an admin to add you.' : '';
    const ep = p.value ? '' : 'Enter your password.';
    setErr(u, eu); setErr(p, ep);
    if (eu || ep) { (eu ? u : p).focus(); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); return; }
    f.classList.add('busy');
    setTimeout(() => {
      DIR.signIn(acc, f.keep.checked);
      f.classList.remove('busy'); f.classList.add('ok');
      const w = document.createElement('p'); w.className = 'welcome'; w.setAttribute('role', 'status');
      w.textContent = 'Welcome, ' + acc.name.split(' ')[0] + '. Opening ' + (NEXT === 'admin.html' ? 'Admin' : NEXT === 'me.html' ? 'your page' : 'the dashboard') + '…'; f.append(w);
      setTimeout(() => { location.href = NEXT; }, 1100);
    }, 900);
  });
  // start the animations (css/login.css) once the fonts are in and a frame has been drawn; at most half a second late
  const ready = () => document.documentElement.classList.add('ready');
  Promise.race([document.fonts ? document.fonts.ready : null, new Promise(r => setTimeout(r, 500))])
    .then(() => requestAnimationFrame(() => requestAnimationFrame(ready)));
  // already typed by the browser (autofill): fill the pass straight away
  if (u.value) fill();

  // pointing at the pass stops its swing (css/login.css): it eases to rest, the lanyard with it. When the pointer
  // leaves it swings out again from rest and runs into the usual sway. Nothing to do where it doesn't swing
  // (reduced motion, short screens).
  const pass = $('.lg-pass'), hung = [$('.lg-strap'), pass], mine = new Map();
  const swings = el => el.getAnimations().filter(a => a.animationName === 'lgSettle' || a.animationName === 'lgSwing');
  const angle = el => { const r = getComputedStyle(el).rotate; return r === 'none' ? '0deg' : r; };
  const drop = el => { const a = mine.get(el); if (a) { a.cancel(); mine.delete(el); } };
  pass.addEventListener('mouseenter', () => hung.forEach(el => {
    const L = swings(el); if (!L.some(a => a.animationName === 'lgSwing')) return;
    const from = angle(el); drop(el);
    L.forEach(a => { if (a.playState !== 'finished') a.pause(); });
    mine.set(el, el.animate([{ rotate: from }, { rotate: '0deg' }], { duration: 900, easing: 'cubic-bezier(.25, .8, .35, 1)', fill: 'forwards' }));
  }));
  pass.addEventListener('mouseleave', () => hung.forEach(el => {
    const L = swings(el), sw = L.find(a => a.animationName === 'lgSwing'); if (!sw) return;
    const from = angle(el); drop(el);
    L.forEach(a => { if (a.animationName === 'lgSettle' && a.playState !== 'finished') a.finish(); });
    // wait at the right-hand end of a swing (three quarters through), which the swing out below arrives at
    const t = sw.effect.getTiming(); sw.pause(); sw.currentTime = t.delay + t.duration * .75;
    const out = el.animate([{ rotate: from }, { rotate: '1.3deg' }], { duration: t.duration / 2, easing: 'cubic-bezier(.37, 0, .63, 1)', fill: 'forwards' });
    mine.set(el, out);
    out.onfinish = () => { if (mine.get(el) !== out) return; sw.play(); drop(el); };
  }));
})();
