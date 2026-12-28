/* My page: the signed-in person's tasks (overdue, due in 7 days, later, done) and the projects they run or have
   tasks on. The tiles at the top filter the list. */
(function () {
  const me = DIR.me();
  if (!me) { location.replace('login.html?next=me.html'); return; }
  if (me.role !== 'admin') document.querySelector('.cv-links a[href="admin.html"]').remove();

  const pg = document.getElementById('pg');
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const n0 = new Date(), T0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  const dt = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const daysTo = s => Math.round((dt(s) - T0) / 864e5);
  const fmt = s => { const x = dt(s); return x.getDate() + ' ' + MON[x.getMonth()] + (x.getFullYear() !== T0.getFullYear() ? ' ' + x.getFullYear() : ''); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const teamC = (TEAMS.find(t => t.k === me.team) || {}).c || '#19499d';
  const proj = id => PIPELINE.find(p => p.id === id) || {};
  const ST = { ontrack: ['On track', '#2a9d5c'], risk: ['At risk', '#f29c4b'], delayed: ['Delayed', '#d9413f'], shipped: ['Shipped', '#8b97aa'] };

  // my tasks, each in one group
  const tasks = TASKS.filter(r => r[1] === me.name).map(([team, , area, pid, phase, due, high, ok, task]) => {
    const d = daysTo(due), g = ok ? 'done' : d < 0 ? 'over' : d <= 7 ? 'week' : 'later';
    return { team, area, pid, phase, due, d, g, high: !!high, crit: !ok && proj(pid).status === 'delayed', task };
  }).sort((a, b) => a.g === 'done' ? b.d - a.d : a.d - b.d || b.high - a.high);
  const G = [['over', 'Overdue'], ['week', 'Due in 7 days'], ['later', 'Later'], ['done', 'Done']];
  const by = k => tasks.filter(t => t.g === k);

  // my projects: the ones I'm PM of, then the ones I have open tasks on
  const mine = new Set(tasks.filter(t => t.g !== 'done').map(t => t.pid));
  const projects = PIPELINE.filter(p => p.pm === me.name || mine.has(p.id))
    .sort((a, b) => (b.pm === me.name) - (a.pm === me.name) || (a.done >= 7) - (b.done >= 7) || (b.slip || 0) - (a.slip || 0));

  let only = null, showDone = false;

  function summary() {
    const o = by('over').length, w = by('week').length;
    if (!tasks.length) return me.role === 'admin' ? 'You look after the staff accounts and teams.' : 'No tasks are assigned to you.';
    if (o) return `${plural(o, 'task')} ${o === 1 ? 'is' : 'are'} overdue${w ? `, and ${w} more ${w === 1 ? 'is' : 'are'} due in the next 7 days` : ''}.`;
    if (w) return `Nothing overdue. ${plural(w, 'task')} due in the next 7 days.`;
    return by('later').length ? 'Nothing overdue and nothing due this week.' : 'All your tasks are done.';
  }

  function page() {
    pg.innerHTML = `<section class="me-hero" style="--c:${teamC}">
        <i class="av">${e(ini(me.name))}</i>
        <div><h1>Hello, ${e(me.name.split(' ')[0])}.</h1><p>${summary()}</p></div>
        <div class="when">${DAY[T0.getDay()]}<br>${T0.getDate()} ${MON[T0.getMonth()]} ${T0.getFullYear()}${me.team ? `<br><span style="color:${teamC};font-weight:600">${e(me.team)}</span>` : ''}</div></section>
      ${tasks.length ? `<div class="me-stats">${G.map(([k, l], i) => `<button type="button" class="me-st ${k}" data-g="${k}" style="--k:${i}" aria-pressed="false"><b>${by(k).length}</b><span>${l}</span></button>`).join('')}</div>` : ''}
      <div class="me-cols">
        <section class="card"><header><h2>My tasks</h2><span id="cnt"></span>${tasks.length ? '<button type="button" class="lnk" id="all" hidden>Show all</button>' : ''}</header>
          <div class="me-list" id="list"></div></section>
        <section class="card" style="animation-delay:.14s"><header><h2>My projects</h2><span>${projects.length || ''}</span></header>
          <div id="pjs">${projects.map(pj).join('') || `<div class="me-empty"><b>No projects yet</b>Projects you run or have tasks on show here.</div>`}</div></section>
      </div>`;
    pg.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { only = only === b.dataset.g ? null : b.dataset.g; list(); });
    const all = pg.querySelector('#all'); if (all) all.onclick = () => { only = null; list(); };
    list();
  }

  function list() {
    pg.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === only));
    const all = pg.querySelector('#all'); if (all) all.hidden = !only;
    const box = pg.querySelector('#list');
    if (!tasks.length) {
      box.innerHTML = `<div class="me-empty"><b>Nothing on your list</b>${me.role === 'admin' ? 'Admins don\'t have tasks. <a class="lnk" href="admin.html">Go to Admin</a>' : 'Tasks given to you on the dashboard show here.'}</div>`;
      return;
    }
    const open = tasks.filter(t => t.g !== 'done').length;
    pg.querySelector('#cnt').textContent = only ? '' : `${open} open`;
    let k = 0;
    box.innerHTML = G.filter(([g]) => !only || only === g).map(([g, l]) => {
      const L = by(g);
      if (!L.length) return only ? `<div class="me-empty"><b>None</b>No task is ${l.toLowerCase()}.</div>` : '';
      const hide = g === 'done' && !only && !showDone;
      return `<div class="grp ${g}"><b>${L.length}</b>${l}${g === 'done' && !only ? `<button type="button" class="lnk" id="tgDone" style="margin-left:auto;font-size:1em">${hide ? 'Show' : 'Hide'}</button>` : ''}</div>`
        + (hide ? '' : L.map(t => task(t, k++)).join(''));
    }).join('');
    const tg = box.querySelector('#tgDone'); if (tg) tg.onclick = () => { showDone = !showDone; list(); };
  }

  function task(t, k) {
    const x = dt(t.due), p = proj(t.pid);
    const when = t.g === 'done' ? 'Done' : t.d < 0 ? `${plural(-t.d, 'day')} overdue` : t.d === 0 ? 'Due today' : t.d === 1 ? 'Due tomorrow' : `Due in ${t.d} days`;
    return `<div class="tk${t.g === 'done' ? ' ok' : ''}" style="--k:${Math.min(k, 20)}">
      <span class="tile ${t.g === 'later' ? '' : t.g}"><b>${x.getDate()}</b><small>${MON[x.getMonth()]}</small></span>
      <div><p>${e(t.task)}</p><div class="mt"><span class="when ${t.g}">${when}</span><span>${e(t.pid)}${p.cust ? ', ' + e(p.cust) : ''}</span><span>${e(t.area)}</span>
        ${t.high && t.g !== 'done' ? '<span class="tag hi">High</span>' : ''}${t.crit ? '<span class="tag cr" title="Its project is delayed">Critical</span>' : ''}</div></div></div>`;
  }

  function pj(p, k) {
    const st = p.done >= 7 ? 'shipped' : p.status, [label, c] = ST[st] || ST.ontrack, n = tasks.filter(t => t.pid === p.id && t.g !== 'done').length;
    return `<div class="pj" style="--c:${c};--k:${k}">
      <div class="pj-top"><b>${e(p.id)}</b><span>${e(p.name || p.cust)}</span><span class="st">${label}</span></div>
      <div class="pj-steps" aria-label="${p.done} of 7 phases done">${PHASES.map((ph, i) => `<i class="${i < p.done ? 'd' : i === p.done ? 'c' : ''}" title="${e(ph.name)}"></i>`).join('')}</div>
      <div class="pj-ft">${p.done < 7 ? `<span>Now <strong>${e(PHASES[p.done].name)}</strong></span>` : ''}
        ${p.forecast ? `<span>${p.done >= 7 ? 'Shipped' : 'Forecast'} <strong>${fmt(p.forecast)}</strong>${p.slip > 0 && p.done < 7 ? ` <span class="r">(${p.slip} days late)</span>` : ''}</span>` : ''}
        ${p.pm === me.name ? '<span><strong>You\'re the PM</strong></span>' : `<span>PM ${e(p.pm)}</span>`}
        ${n ? `<span>${plural(n, 'task')} of yours</span>` : ''}</div></div>`;
  }

  page();
})();
