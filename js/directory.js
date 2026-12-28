/* Staff accounts and teams: who can sign in, their team and role (Admin or User), and the teams with their colours
   and work areas. Runs after data.js (and edit-load.js), before the pages draw.
   It starts from data.js: every person in charge of a task or a project, in the team they work for most, plus one
   "admin" account. The admin page (admin.html) changes it. Served by preview-server.js the changes are shared test data
   on the server (window.DIR_SAVED, from /__dir.js); opened as a plain file or from GitHub Pages they stay in this browser.
   Renamed teams and people are renamed in the tasks and projects too, so page 3 and the My page follow. */
(function () {
  const LKEY = 'ps-directory', UKEY = 'ps-user';
  const shared = window.DIR_SAVED !== undefined;
  // staff sign in with their employee number: E and digits, e.g. E123
  const EMP = /^E\d{3,}$/;
  const nextId = staff => 'E' + String(Math.max(100, ...staff.map(s => EMP.test(s.id) ? +s.id.slice(1) : 0)) + 1).padStart(3, '0');

  function seed() {
    const cnt = {};
    TASKS.forEach(r => { const c = cnt[r[1]] = cnt[r[1]] || {}; c[r[0]] = (c[r[0]] || 0) + 1; });
    PIPELINE.forEach(p => { if (p.pm && !cnt[p.pm]) cnt[p.pm] = { PMO: 1 }; });
    const staff = Object.keys(cnt).sort().map((n, i) => ({ id: 'E' + (101 + i), name: n, team: Object.entries(cnt[n]).sort((a, b) => b[1] - a[1])[0][0], role: 'user', prev: [] }));
    staff.unshift({ id: 'E001', name: 'Admin', team: '', role: 'admin', prev: [] });
    return { v: 1, rev: 0, staff, teams: TEAMS.map(t => ({ ...t, areas: [...t.areas], prev: [] })) };
  }
  let saved = null;
  if (shared) saved = window.DIR_SAVED;
  else try { saved = JSON.parse(localStorage.getItem(LKEY)); } catch (e) { }
  const D = saved && saved.v === 1 && Array.isArray(saved.staff) && Array.isArray(saved.teams) ? saved : seed();
  // accounts saved before employee numbers (IDs like "siti") get the next free number
  D.staff.forEach(s => { if (!EMP.test(s.id)) s.id = s.id === 'admin' && !D.staff.some(x => x.id === 'E001') ? 'E001' : nextId(D.staff); });

  // renames reach the tasks and projects: each team or person lists the names it had before in "prev"
  function apply() {
    const tRen = {}, pRen = {};
    D.teams.forEach(t => (t.prev || []).forEach(o => { tRen[o] = t.k; }));
    D.staff.forEach(s => (s.prev || []).forEach(o => { pRen[o] = s.name; }));
    TASKS.forEach(r => { if (tRen[r[0]]) r[0] = tRen[r[0]]; if (pRen[r[1]]) r[1] = pRen[r[1]]; });
    PIPELINE.forEach(p => { if (pRen[p.pm]) p.pm = pRen[p.pm]; });
    TEAMS.splice(0, TEAMS.length, ...D.teams.map(({ prev, ...t }) => t));
  }
  apply();

  const readUser = () => { try { return JSON.parse(sessionStorage.getItem(UKEY) || localStorage.getItem(UKEY)); } catch (e) { return null; } };
  window.DIR = {
    data: D, shared, EMP,
    nextId: () => nextId(D.staff),
    // someone's photo (their profile, me.html) as a CSS url(), or '' when they have none; only a small image kept
    // as data is used, so nothing saved can reach outside the page
    photo: s => s && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.photo || '') ? 'url(' + s.photo + ')' : '',
    // an account from what someone typed: employee number (any case) or work email
    find(q) {
      q = String(q || '').trim().toLowerCase(); if (!q) return null;
      return D.staff.find(s => s.id.toLowerCase() === q || (s.email || '').toLowerCase() === q) || null;
    },
    // who is signed in, as their account is now (an admin may have changed it); null when signed out or removed
    me() { const u = readUser(); return u && D.staff.find(s => s.id === u.id) || null; },
    signIn(s, keep) {
      const u = JSON.stringify({ id: s.id, name: s.name, at: new Date().toISOString() });
      try { localStorage.removeItem(UKEY); sessionStorage.removeItem(UKEY); (keep ? localStorage : sessionStorage).setItem(UKEY, u); } catch (e) { }
    },
    signOut() { try { localStorage.removeItem(UKEY); sessionStorage.removeItem(UKEY); } catch (e) { } },
    // save a changed copy: to the server (409 when someone else saved first) or to this browser; once saved it is
    // the one in use, its renames already made in the tasks and teams
    async save(next) {
      next = { ...next, v: 1 };
      let status = 200;
      if (!shared) localStorage.setItem(LKEY, JSON.stringify(next));
      else {
        const r = await fetch('__dir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base: D.rev || 0, data: next }) });
        status = r.status; if (r.ok) next.rev = (await r.json()).rev;
      }
      if (status === 200) { D.staff = next.staff; D.teams = next.teams; D.rev = next.rev || 0; apply(); }
      return status;
    },
    async reset() {
      if (!shared) { localStorage.removeItem(LKEY); return 200; }
      return (await fetch('__dir', { method: 'DELETE' })).status;
    },
  };
})();
