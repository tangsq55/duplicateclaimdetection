/* The account button on the top bar (the dashboard, projects.html, admin.html and me.html). Signed out, it opens the sign-in page.
   Signed in (js/directory.js), it shows your initials and first name; a click opens a small card with your name,
   links to your page and, for admins, the admin page, and Sign out. */
(function () {
  const btn = document.getElementById('cvLoginBtn'); if (!btn || !window.DIR) return;
  const acts = btn.parentElement, page = document.body.dataset.page || 'dashboard';
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const teamC = s => (TEAMS.find(t => t.k === s.team) || {}).c || '#19499d';
  // their photo (set on My page) or their initials
  const face = (u, cls) => { const p = DIR.photo(u); return `<i class="${cls}${p ? ' ph' : ''}" style="--c:${teamC(u)}${p ? ';--img:' + p : ''}" aria-hidden="true">${p ? '' : e(ini(u.name))}</i>`; };
  let menu = null;

  function paint() {
    const u = DIR.me();
    btn.classList.toggle('in', !!u);
    if (!u) { btn.textContent = 'Login'; btn.removeAttribute('aria-haspopup'); btn.removeAttribute('aria-expanded'); btn.title = 'Sign in'; return; }
    btn.innerHTML = `${face(u, 'cv-me')}<span>${e(u.name.split(' ')[0])}</span>`;
    btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false'); btn.title = 'Signed in as ' + u.name;
  }
  function close() { if (!menu) return; menu.remove(); menu = null; btn.setAttribute('aria-expanded', 'false'); }
  function open() {
    const u = DIR.me(), link = (href, label, here) => here ? '' : `<a href="${href}">${label}</a>`;
    menu = document.createElement('div'); menu.className = 'cv-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Your account');
    menu.innerHTML = `<div class="cv-menu-me">${face(u, 'cv-me big')}
        <p><b>${e(u.name)}</b><small>${u.role === 'admin' ? 'Admin' : 'User'}${u.team ? ', ' + e(u.team) : ''}</small></p></div>
      <nav>${link('project-dashboard.html', 'Dashboard', page === 'dashboard')}${link('projects.html', 'Projects', page === 'projects')}${link('me.html', 'My page', page === 'me')}${link('profile.html', 'My profile', page === 'profile')}${u.role === 'admin' ? link('admin.html', 'Admin', page === 'admin') : ''}</nav>
      <button type="button" data-out>Sign out</button>`;
    acts.append(menu); btn.setAttribute('aria-expanded', 'true');
    menu.tabIndex = -1; menu.focus({ preventScroll: true });   // Tab then reaches the links and Sign out
  }
  btn.addEventListener('click', ev => {
    ev.stopPropagation();
    if (!DIR.me()) { location.href = 'login.html' + (page === 'dashboard' ? '' : '?next=' + page + '.html'); return; }
    menu ? close() : open();
  });
  acts.addEventListener('click', ev => {
    if (!ev.target.closest('[data-out]')) return;
    DIR.signOut(); close();
    // the admin and my pages need someone signed in: back to the dashboard
    if (page !== 'dashboard') { location.href = 'project-dashboard.html'; return; }
    paint(); btn.focus();
  });
  document.addEventListener('click', ev => { if (menu && !menu.contains(ev.target)) close(); });
  // Esc closes the card before anything else on the page reacts to it
  document.addEventListener('keydown', ev => { if (menu && ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); close(); btn.focus(); } }, true);
  // signing in or out in another tab shows here too
  addEventListener('storage', ev => { if (ev.key === 'ps-user') { close(); paint(); } });
  // your profile was changed on this page (me.html)
  addEventListener('ps-profile', () => { close(); paint(); });
  paint();
})();
