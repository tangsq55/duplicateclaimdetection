/* Page 3, Team actions: this week's tasks for a team (overdue first), and how every team or person stands overall.
   The tasks are sample data (TASKS in data.js). */

// ticks saved by the earlier Actions board; the project drawer (app.js) still shows them
const KEY = 'nsw-actions-2026-12-07';
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { }

(function () {
  const sec = $('.slide.acts'), stage = $('#taStage'), teamsEl = $('#taTeams');
  const all = (s, r) => [...r.querySelectorAll(s)];
  const TC = Object.fromEntries(TEAMS.map(t => [t.k, t.c]));
  const T = TASKS.map(([team, pic, disc, pid, phase, d, h, c, ok, t], i) => ({ i, team, pic, disc, pid, phase, d, h: !!h, c: !!c, ok: !!ok, t }));

  /* ---- dates: d is days from today ---- */
  const DAY = 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date(), TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = d => new Date(TODAY.getTime() + d * DAY);
  const fmt = d => { const x = at(d); return `${WD[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`; };
  // the working days of the next seven; a task due at the weekend sits on the Friday before
  const DAYS = [0, 1, 2, 3, 4, 5, 6].filter(d => ![0, 6].includes(at(d).getDay()));
  const laneOf = t => DAYS.reduce((a, d) => d <= t.d ? d : a, DAYS[0]);

  /* ---- what is showing ---- */
  let team = 'all', prio = 'high', who = null;
  const over = t => !t.ok && t.d < 0, inWeek = t => !t.ok && t.d >= 0 && t.d <= 6;
  const pool = () => T.filter(t => team === 'all' || t.team === team);
  const ini = s => s.split(' ').map(w => w[0]).join('').slice(0, 2);
  // with every team showing, a row is a team; with one team, a row is a person
  function groups() {
    const L = pool(), key = team === 'all' ? 'team' : 'pic', names = [...new Set(L.map(t => t[key]))];
    return names.map(n => {
      const G = L.filter(t => t[key] === n), ppl = new Set(G.map(t => t.pic)).size;
      return { n, sub: team === 'all' ? `${ppl} ${ppl === 1 ? 'person' : 'people'}` : G[0].disc, c: TC[G[0].team], L: G,
        done: G.filter(t => t.ok).length, open: G.filter(t => !t.ok && !over(t)).length, over: G.filter(over).length };
    });
  }
  function weekList() {
    const L = pool();
    return { over: L.filter(over).sort((a, b) => a.d - b.d), week: L.filter(t => inWeek(t) && (prio === 'all' || t.h)), all: L.filter(inWeek), hi: L.filter(t => inWeek(t) && t.h) };
  }
  const openOf = g => (g ? g.L : pool()).filter(t => !t.ok).sort((a, b) => a.d - b.d);

  /* ---- pieces ---- */
  const av = (name, c, big) => `<i class="ta-av${big ? ' big' : ''}" style="--c:${c}" aria-hidden="true">${esc(ini(name))}</i>`;
  const task = (t, k = 0) => `<article class="ta-tk${over(t) ? ' over' : ''}" style="--k:${k}">
      <div class="ta-tags">${over(t) ? `<b class="ta-tg od">${-t.d}d overdue</b>` : ''}${t.h ? '<b class="ta-tg hi">High</b>' : ''}${t.c ? '<b class="ta-tg cr">Critical</b>' : ''}</div>
      <p>${esc(t.t)}</p><div class="ta-ft">${av(t.pic, TC[t.team])}<b>${esc(t.pic)}</b><span>${esc(t.pid)} · ${esc(t.phase)}</span></div></article>`;
  const flag = t => t.d < 0 ? `<span class="ta-fl o">${-t.d}d overdue</span>` : t.d === 0 ? '<span class="ta-fl s">Due today</span>'
    : t.d <= 6 ? `<span class="ta-fl s">Due in ${t.d}d</span>` : `<span class="ta-fl">${fmt(t.d)}</span>`;
  const openRow = (t, k) => `<div class="ta-or" style="--k:${k}">${flag(t)}<div><p>${esc(t.t)}</p>
      <small>${esc(t.pic)} · ${esc(t.pid)} · ${esc(t.phase)} · ${t.c ? 'Critical' : 'Independent'}${team === 'all' ? ' · ' + esc(t.team) : ''}</small></div></div>`;
  const stats = w => `<div class="ta-stat over"><b data-n="${w.over.length}">${w.over.length}</b><span><strong>Overdue</strong>Past due: act first</span></div>
      <div class="ta-stat hi"><b data-n="${w.hi.length}">${w.hi.length}</b><span><strong>High priority</strong>Due in the next 7 days</span></div>
      <div class="ta-stat"><b data-n="${w.all.length}">${w.all.length}</b><span><strong>All due this week</strong>Any priority</span></div>`;
  const seg = () => `<div class="ta-seg" role="group" aria-label="Priority"><i aria-hidden="true"></i>
      <button data-p="high" aria-pressed="${prio === 'high'}">High priority</button><button data-p="all" aria-pressed="${prio === 'all'}">All priorities</button></div>`;
  function lanes(w) {
    const ov = w.over.length ? `<section class="ta-lane over"><header><b>Overdue</b><span>${w.over.length}</span></header><div>${w.over.map(task).join('')}</div></section>` : '';
    return ov + DAYS.map(d => {
      const L = w.week.filter(t => laneOf(t) === d);
      return `<section class="ta-lane${d === 0 ? ' today' : ''}"><header><b>${WD[at(d).getDay()]}</b><span>${at(d).getDate()} ${MON[at(d).getMonth()]}</span></header>
        <div>${L.map((t, k) => task(t, k + 2)).join('') || `<p class="ta-empty">No ${prio === 'high' ? 'high-priority ' : ''}task</p>`}</div></section>`;
    }).join('');
  }
  // the ring of every task: completed, open (not yet due), overdue
  function ring(G) {
    const d = G.reduce((a, g) => a + g.done, 0), o = G.reduce((a, g) => a + g.open, 0), v = G.reduce((a, g) => a + g.over, 0), n = d + o + v || 1, pc = Math.round(d / n * 100);
    let s = 0;
    const arcs = [[d, 'var(--ta-done)'], [o, 'var(--ta-open)'], [v, 'var(--ta-over)']].map(([x, c], k) => {
      const len = x / n * 100, r = x ? `<circle class="v" r="16" cx="20" cy="20" pathLength="100" stroke="${c}" style="stroke-dasharray:${Math.max(0, len - 1.2).toFixed(2)} 100;stroke-dashoffset:${(-s).toFixed(2)};--k:${k}"/>` : '';
      s += len; return r;
    }).join('');
    return `<div class="ta-ring" role="img" aria-label="${pc}% of ${d + o + v} tasks completed"><svg viewBox="0 0 40 40" aria-hidden="true"><circle r="16" cx="20" cy="20" stroke="#eef2f7"/>${arcs}</svg>
        <div><b data-n="${pc}" data-suf="%">${pc}%</b><span>completed</span></div></div>
      <div class="ta-lg"><i style="--c:var(--ta-done)"></i>Completed<b>${d}</b><i style="--c:var(--ta-open)"></i>Open, not yet due<b>${o}</b>
        <i style="--c:var(--ta-over)"></i>Overdue<b>${v}</b><span class="tot">Total tasks</span><b>${d + o + v}</b></div>`;
  }
  const bar = (g, k) => `<div class="ta-sb"><i style="--n:${g.done};--c:var(--ta-done);--k:${k}"></i><i style="--n:${g.open};--c:var(--ta-open);--k:${k}"></i><i style="--n:${g.over};--c:var(--ta-over);--k:${k}"></i></div>
      <div class="ta-sbn"><b>${g.done}</b> completed · <b>${g.open}</b> open · <b class="${g.over ? 'r' : ''}">${g.over}</b> overdue</div>`;
  const person = (g, k) => `<button class="ta-pr" data-g="${esc(g.n)}" aria-pressed="${who === g.n}">${av(g.n, g.c, true)}<span class="ta-nm">${esc(g.n)}<small>${esc(g.sub)}</small></span><span>${bar(g, k)}</span></button>`;

  function render() {
    const w = weekList(), G = groups(), sel = G.find(g => g.n === who), open = openOf(sel);
    stage.innerHTML = `<section class="ta-card ta-wk"><header><div><h2>This week</h2><p class="ta-note">Due ${fmt(0)} to ${fmt(6)}. Overdue tasks come first, whatever their priority.</p></div>${seg()}</header>
        <div class="ta-stats">${stats(w)}</div><div class="ta-lanes">${lanes(w)}</div></section>
      <section class="ta-card ta-pp"><header><div><h2>Everyone, overall</h2><p class="ta-note">Every task: completed, open and overdue. Pick ${team === 'all' ? 'a team' : 'a person'} to list their open tasks.</p></div></header>
        <div class="ta-top">${ring(G)}</div>
        <div class="ta-people">${G.map(person).join('')}</div>
        <div class="ta-open"><header><h3>Open tasks${sel ? ': ' + esc(sel.n) : ''}</h3><span class="ta-note">${open.length}, overdue first</span>${sel ? '<button data-clear>Show all</button>' : ''}</header>
          <div class="ta-list">${open.map(openRow).join('')}</div></div></section>`;
    all('.ta-seg', stage).forEach(pill);
    countUp();
  }

  /* ---- motion ---- */
  // the sliding pill under the chosen team or priority
  function pill(el) {
    const b = el.querySelector('[aria-pressed="true"]'), p = el.querySelector(':scope > i');
    if (b && p && b.offsetWidth) { p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`; }
  }
  // the numbers count up, only while the page is on screen
  function countUp() {
    if (RM || !sec.classList.contains('on')) return;
    all('[data-n]', stage).forEach((b, i) => {
      const to = +b.dataset.n, suf = b.dataset.suf || '', t0 = performance.now() + i * 40;
      b.textContent = 0 + suf;
      (function f(n) { const k = Math.max(0, Math.min(1, (n - t0) / 700)); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(f); })(t0);
    });
  }
  // each time the page comes back on screen its cards rise in again (CSS); start the numbers with them
  let wasOn = false;
  new MutationObserver(() => {
    const on = sec.classList.contains('on');
    if (on && !wasOn) { pill(teamsEl); all('.ta-seg', stage).forEach(pill); countUp(); }
    wasOn = on;
  }).observe(sec, { attributes: true, attributeFilter: ['class'] });

  /* ---- wiring ---- */
  teamsEl.insertAdjacentHTML('beforeend', `<button data-t="all" aria-pressed="true">All teams</button>`
    + TEAMS.map(t => `<button data-t="${esc(t.k)}" aria-pressed="false">${esc(t.k)}${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</button>`).join(''));
  function setTeam(k) {
    team = k; who = null;
    all('[data-t]', teamsEl).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === k)));
    pill(teamsEl); render();
  }
  teamsEl.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && b.dataset.t !== team) setTeam(b.dataset.t); });
  stage.addEventListener('click', e => {
    const p = e.target.closest('[data-p]'), g = e.target.closest('[data-g]'), c = e.target.closest('[data-clear]');
    if (p) { if (p.dataset.p !== prio) { prio = p.dataset.p; render(); } }
    else if (g) { who = who === g.dataset.g ? null : g.dataset.g; render(); }
    else if (c) { who = null; render(); }
  });
  addEventListener('resize', () => { pill(teamsEl); all('.ta-seg', stage).forEach(pill); });
  if (document.fonts) document.fonts.ready.then(() => { pill(teamsEl); all('.ta-seg', stage).forEach(pill); });
  render(); pill(teamsEl);

  // Esc lets go of the picked person or team
  window.actsKey = e => {
    if (e.key !== 'Escape' || !who || !sec.classList.contains('on')) return false;
    who = null; render(); return true;
  };
  // present mode: one step per team
  window.actsPresent = { team(k) { const t = k || 'all'; if (t !== team) setTeam(t); } };
})();
