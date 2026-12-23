/* Page 3, Team actions: this week's tasks for a team (overdue first), and how every team or person stands overall.
   A team picked shows its work areas, the next level down; picking one narrows both sections to it.
   The tasks are sample data (TASKS in data.js). Page 2 opens a task here through actsOpenTask; a task's
   details open its project on page 2 through phasesOpen. */


(function () {
  const sec = $('.slide.acts'), stage = $('#taStage'), teamsEl = $('#taTeams'), areasEl = $('#taAreas');
  const all = (s, r) => [...r.querySelectorAll(s)];
  const TC = Object.fromEntries(TEAMS.map(t => [t.k, t.c]));
  // a task is on a critical project when its project is Delayed on page 2
  const PJ = Object.fromEntries(PIPELINE.map(p => [p.id, p]));
  const crit = pid => { const p = PJ[pid]; return !!p && p.done < PHASES.length && p.status === 'delayed'; };
  // a task's due date as days from today (negative: in the past)
  const n0 = new Date(), T0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  const daysTo = s => { const [y, m, d] = String(s).split('-').map(Number); return Math.round((new Date(y, m - 1, d) - T0) / 864e5); };
  const T = TASKS.map(([team, pic, area, pid, phase, due, h, ok, t], i) => ({ i, team, pic, area, pid, phase, due, d: daysTo(due), h: !!h, c: crit(pid), ok: !!ok, t }));

  /* ---- dates: d is days from today ---- */
  const DAY = 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date(), TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = d => new Date(TODAY.getTime() + d * DAY);
  const fmt = d => { const x = at(d); return `${WD[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`; };
  // the working days of the next seven; a task due at the weekend sits on the Friday before
  const DAYS = [0, 1, 2, 3, 4, 5, 6].filter(d => ![0, 6].includes(at(d).getDay()));
  const laneOf = t => DAYS.reduce((a, d) => d <= t.d ? d : a, DAYS[0]);

  /* ---- what is showing ---- */
  let team = 'all', area = null, prio = 'high', who = null;
  const over = t => !t.ok && t.d < 0, inWeek = t => !t.ok && t.d >= 0 && t.d <= 6;
  const pool = () => T.filter(t => (team === 'all' || t.team === team) && (!area || t.area === area));
  const ini = s => s.split(' ').map(w => w[0]).join('').slice(0, 2);
  // under a person's name: their work area, or how many when they have more than one
  const areaTxt = G => { const a = [...new Set(G.map(t => t.area))]; return a.length === 1 ? a[0] : a.length + ' work areas'; };
  // with every team showing, a row is a team; with one team, a row is a person
  function groups() {
    const L = pool(), key = team === 'all' ? 'team' : 'pic', names = [...new Set(L.map(t => t[key]))];
    return names.map(n => {
      const G = L.filter(t => t[key] === n), ppl = new Set(G.map(t => t.pic)).size;
      return { n, sub: team === 'all' ? `${ppl} ${ppl === 1 ? 'person' : 'people'}` : areaTxt(G), c: TC[G[0].team], L: G,
        done: G.filter(t => t.ok).length, open: G.filter(t => !t.ok && !over(t)).length, over: G.filter(over).length };
    });
  }
  function weekList() {
    const L = pool();
    return { over: L.filter(over).sort((a, b) => a.d - b.d), later: L.filter(t => !t.ok && t.d > 6).sort((a, b) => a.d - b.d), week: L.filter(t => inWeek(t) && (prio === 'all' || t.h)), all: L.filter(inWeek), hi: L.filter(t => inWeek(t) && t.h) };
  }
  const openOf = g => (g ? g.L : pool()).filter(t => !t.ok).sort((a, b) => a.d - b.d);

  /* ---- pieces ---- */
  const av = (name, c, big) => `<i class="ta-av${big ? ' big' : ''}" style="--c:${c}" aria-hidden="true">${esc(ini(name))}</i>`;
  const task = (t, k = 0) => `<article class="ta-tk${over(t) ? ' over' : ''}" style="--k:${k}" data-i="${t.i}" tabindex="0" role="button" aria-label="${esc(t.t)}: details">
      <div class="ta-tags">${over(t) ? `<b class="ta-tg od">${-t.d}d overdue</b>` : ''}${t.d > 6 && !t.ok ? `<b class="ta-tg dt">${fmt(t.d)}</b>` : ''}${t.h ? '<b class="ta-tg hi">High</b>' : ''}${t.c ? '<b class="ta-tg cr">Critical</b>' : ''}</div>
      <p>${esc(t.t)}</p><div class="ta-ft">${av(t.pic, TC[t.team])}<b>${esc(t.pic)}</b><span>${esc(t.pid)}</span></div></article>`;
  const flag = t => t.d < 0 ? `<span class="ta-fl o">${-t.d}d overdue</span>` : t.d === 0 ? '<span class="ta-fl s">Due today</span>'
    : t.d <= 6 ? `<span class="ta-fl s">Due in ${t.d}d</span>` : `<span class="ta-fl">${fmt(t.d)}</span>`;
  const openRow = (t, k) => `<div class="ta-or" style="--k:${k}" data-i="${t.i}" tabindex="0" role="button" aria-label="${esc(t.t)}: details">${flag(t)}<div><p>${esc(t.t)}</p>
      <small>${esc(t.pic)} · ${esc(t.pid)} · ${esc(t.area)} · ${t.c ? 'Critical' : 'Independent'}${team === 'all' ? ' · ' + esc(t.team) : ''}</small></div></div>`;
  const stats = w => `<div class="ta-stat over"><b data-n="${w.over.length}">${w.over.length}</b><span><strong>Overdue</strong>Past due: act first</span></div>
      <div class="ta-stat hi"><b data-n="${w.hi.length}">${w.hi.length}</b><span><strong>High priority</strong>Due in the next 7 days</span></div>
      <div class="ta-stat"><b data-n="${w.all.length}">${w.all.length}</b><span><strong>All due this week</strong>Any priority</span></div>`;
  const seg = w => `<div class="ta-seg ta-track" role="group" aria-label="Priority"><i class="ta-pill" aria-hidden="true"></i>
      <button data-p="high" aria-pressed="${prio === 'high'}">High priority</button><button data-p="all" aria-pressed="${prio === 'all'}">All priorities</button></div>`;
  function lanes(w) {
    const ov = w.over.length ? `<section class="ta-lane over"><header><b>Overdue</b><span>${w.over.length}</span></header><div>${w.over.map(task).join('')}</div></section>` : '';
    return ov + DAYS.map(d => {
      const L = w.week.filter(t => laneOf(t) === d);
      return `<section class="ta-lane${d === 0 ? ' today' : ''}"><header><b>${d === 0 ? 'Today' : WD[at(d).getDay()]}</b><span>${at(d).getDate()} ${MON[at(d).getMonth()]}</span></header>
        <div>${L.map((t, k) => task(t, k + 2)).join('') || `<p class="ta-empty">No ${prio === 'high' ? 'high-priority ' : ''}task</p>`}</div></section>`;
    }).join('') + `<section class="ta-lane later"><header><b>Later</b><span>${w.later.length}</span></header>
      <div>${w.later.map((t, k) => task(t, k + 4)).join('') || '<p class="ta-empty">Nothing later</p>'}</div></section>`;
  }
  const bar = (g, k) => `<div class="ta-sb"><i style="--n:${g.done};--c:var(--ta-done);--k:${k}"></i><i style="--n:${g.open};--c:var(--ta-open);--k:${k}"></i><i style="--n:${g.over};--c:var(--ta-over);--k:${k}"></i></div>`;
  // a card for everyone (or the whole team picked), then one per team (or person); the arrows and dots slide between them, and the open tasks follow
  const ARR = d => `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${d}"/></svg>`;
  function slides(G) {
    const sum = k => G.reduce((a, g) => a + g[k], 0);
    const S = { n: area || (team === 'all' ? 'Everyone' : team), c: team === 'all' ? '#0f2c5e' : TC[team], done: sum('done'), open: sum('open'), over: sum('over'),
      sub: team === 'all' ? G.length + ' teams' : G.length + (G.length === 1 ? ' person' : ' people') };
    const L = [S, ...G], i = Math.max(0, G.findIndex(g => g.n === who) + 1);
    const card = (g, k) => { const n = g.done + g.open + g.over, pc = Math.round(g.done / (n || 1) * 100);
      return `<div class="ta-sl" style="--c:${g.c}" aria-hidden="${k !== i}"><span class="ta-sl-n"><i></i>${esc(g.n)}<small>${esc(g.sub)}</small></span>
        <span class="ta-sl-big"><b data-n="${g.done}">${g.done}</b>of ${n} tasks done</span>${bar(g, 0)}
        <span class="ta-sl-k"><span><b>${g.open}</b>open</span><span class="${g.over ? 'r' : ''}"><b>${g.over}</b>overdue</span><span><b>${pc}%</b>done</span></span></div>`; };
    return `<div class="ta-cr"><button class="ta-cr-ar" data-step="-1" aria-label="Previous">${ARR('M6.5 2 3.5 5 6.5 8')}</button>
        <div class="ta-cr-vp"><div class="ta-cr-tr" style="transform:translateX(${-i * 100}%)">${L.map(card).join('')}</div></div>
        <button class="ta-cr-ar" data-step="1" aria-label="Next">${ARR('M3.5 2 6.5 5 3.5 8')}</button></div>
      <div class="ta-dots">${L.map((g, k) => `<button data-slide="${k}" aria-label="${esc(g.n)}" aria-pressed="${k === i}" style="--c:${g.c}"></button>`).join('')}</div>`;
  }
  const openPart = sel => { const open = openOf(sel);
    return `<header><h3>Open tasks${sel ? ': ' + esc(sel.n) : ''}</h3><span class="ta-note">${open.length}, overdue first</span>${sel ? '<button data-clear>Show all</button>' : ''}</header>
          <div class="ta-list">${open.map(openRow).join('')}</div>`; };
  // slide to card i (0: everyone) and list its open tasks, without redrawing the rest
  function slideTo(i) {
    const G = groups(), n = G.length + 1; i = (i + n) % n;
    who = i ? G[i - 1].n : null;
    const tr = $('.ta-cr-tr', stage); if (!tr) return render();
    tr.style.transform = `translateX(${-i * 100}%)`;
    all('.ta-sl', tr).forEach((x, k) => x.setAttribute('aria-hidden', String(k !== i)));
    all('[data-slide]', stage).forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
    $('.ta-open', stage).innerHTML = openPart(G[i - 1]);
    // the card coming in: its number counts up and its bar grows again
    const sl = all('.ta-sl', tr)[i];
    all('.ta-sb i', sl).forEach(x => { x.style.animation = 'none'; x.offsetWidth; x.style.animation = ''; });
    countTo($('[data-n]', sl), 120);
  }
  // drag or swipe the cards: they follow the finger, resist past the ends, and a flick is enough
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    const vp = e.target.closest('.ta-cr-vp'); if (!vp || e.button) return;
    drag = { vp, x: e.clientX, y: e.clientY, dx: 0, w: vp.offsetWidth, i: slideAt(), n: groups().length + 1, tr: $('.ta-cr-tr', vp), id: e.pointerId, on: false, pts: [] };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = true; try { drag.vp.setPointerCapture(e.pointerId); } catch (_) {} drag.vp.classList.add('drag'); drag.tr.style.transition = 'none';
    }
    const end = (drag.i === 0 && dx > 0) || (drag.i === drag.n - 1 && dx < 0);
    drag.dx = end ? dx / 3 : dx;
    drag.pts.push([performance.now(), e.clientX]); if (drag.pts.length > 5) drag.pts.shift();
    drag.tr.style.transform = `translateX(calc(${-drag.i * 100}% + ${drag.dx}px))`;
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if (!d.on) return;
    d.vp.classList.remove('drag'); d.tr.style.transition = '';
    const [a, b] = [d.pts[0], d.pts[d.pts.length - 1]], v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;   // px per ms over the last moves
    const dir = Math.abs(d.dx) > d.w * .25 || Math.abs(v) > .35 ? -Math.sign(d.dx || v) : 0, j = Math.max(0, Math.min(d.n - 1, d.i + dir));
    if (j !== d.i) slideTo(j); else d.tr.style.transform = `translateX(${-d.i * 100}%)`;
  }
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  // a sideways swipe on a trackpad: one swipe, one card
  let hx = 0, hAt = 0, hLock = false;
  stage.addEventListener('wheel', e => {
    if (!e.target.closest('.ta-cr') || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); e.stopPropagation();
    const now = performance.now(); if (now - hAt > 250) { hx = 0; hLock = false; } hAt = now;
    if (hLock) return; hx += e.deltaX;
    if (Math.abs(hx) > 40) { hLock = true; const j = slideAt() + Math.sign(hx); if (j >= 0 && j <= groups().length) slideTo(j); }
  }, { passive: false });
  const slideAt = () => { const G = groups(); return Math.max(0, G.findIndex(g => g.n === who) + 1); };

  // the work areas of the team picked: open tasks in each, overdue in red, and a thin bar of completed / open / overdue
  function renderAreas() {
    const tm = TEAMS.find(x => x.k === team);
    areasEl.hidden = !tm;
    if (!tm) { areasEl.innerHTML = ''; return; }
    const chip = (a, label, L, k) => {
      const d = L.filter(t => t.ok).length, v = L.filter(over).length, o = L.length - d - v;
      return `<button data-a="${esc(a)}" aria-pressed="${(area || '') === a}" style="--k:${k}"><span>${esc(label)}</span><b>${o + v}</b>${v ? `<em>${v} overdue</em>` : ''}
        <i aria-hidden="true"><span style="--n:${d};--b:var(--ta-done)"></span><span style="--n:${o};--b:var(--ta-open)"></span><span style="--n:${v};--b:var(--ta-over)"></span></i></button>`;
    };
    const L = T.filter(t => t.team === team);
    areasEl.style.setProperty('--c', tm.c);
    areasEl.innerHTML = `<p>${esc(tm.note || 'Work areas')}</p>` + chip('', 'All ' + tm.k, L, 0) + tm.areas.map((a, k) => chip(a, a, L.filter(t => t.area === a), k + 1)).join('');
  }

  function render() {
    const w = weekList(), G = groups(), sel = G.find(g => g.n === who);
    stage.innerHTML = `<section class="ta-card ta-wk"><header><div><h2>This week</h2><p class="ta-note">Due ${fmt(0)} to ${fmt(6)}. Overdue tasks first and later ones at the end, whatever their priority.</p></div>${seg(w)}</header>
        <div class="ta-stats">${stats(w)}</div><div class="ta-lanes">${lanes(w)}</div></section>
      <section class="ta-card ta-pp"><header><div><h2>Everyone, overall</h2><p class="ta-note">Every task: completed, open and overdue. Slide to ${team === 'all' ? 'a team' : 'a person'} to list their open tasks.${area ? ' Showing ' + esc(area) + ' only.' : ''}</p></div></header>
        ${slides(G)}
        <div class="ta-open">${openPart(sel)}</div></section>`;
    all('.ta-seg', stage).forEach(pill);
    countUp();
  }

  /* ---- a task's details: the card lifts out of its column and grows into the middle ---- */
  const dtEl = $('#taDt'), dtCard = $('#taDtCard');
  const ST = { ontrack: 'On track', risk: 'At risk', delayed: 'Delayed', shipped: 'Shipped' };
  const fmtY = iso => { const x = new Date(iso + 'T00:00'); return x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); };
  const days = n => n + (n === 1 ? ' day' : ' days');
  const EASE = 'cubic-bezier(.2, .9, .25, 1)';
  let dt = null;   // { list: task numbers in the column it came from, k: which one, ctx: the column's name, cont: the column, src: the hidden card }
  const srcOf = i => (dt.cont && dt.cont.isConnected && dt.cont.querySelector('[data-i="' + i + '"]')) || stage.querySelector('[data-i="' + i + '"]');
  function hideSrc(el) { if (dt.src) dt.src.classList.remove('ta-lift'); dt.src = el; if (el) el.classList.add('ta-lift'); }

  function fillDetail(dir) {
    const t = T[dt.list[dt.k]], p = PJ[t.pid], ph = PHASES.findIndex(x => x.name === t.phase), n = dt.list.length;
    const col = over(t) ? 'var(--ta-over)' : t.d <= 6 ? 'var(--ta-hi)' : 'var(--ta-open)';
    const X = d => (Math.max(-14, Math.min(14, d)) + 14) / 28 * 100, a = X(0), b = X(t.d), side = v => v < 12 ? ' l' : v > 88 ? ' r' : '';
    const when = t.d < 0 ? 'Was due <b>' + fmt(t.d) + '</b>, ' + days(-t.d) + ' ago.' : t.d === 0 ? 'Due <b>today</b>, ' + fmt(0) + '.' : 'Due <b>' + fmt(t.d) + '</b>, in ' + days(t.d) + '.';
    const tag = t.d < 0 ? '<b class="ta-tg od">' + days(-t.d) + ' overdue</b>' : t.d === 0 ? '<b class="ta-tg hi">Due today</b>' : '';
    const st = p ? (p.done >= PHASES.length ? 'shipped' : p.status) : null;
    // the card takes its project's status colour, as its Project section shows it: red Delayed, orange At risk, green On track
    const pc = st === 'delayed' ? '#d9413f' : st === 'risk' ? '#f29c4b' : st ? '#2a9d5c' : TC[t.team];
    const plan = p ? (p.slip > 0 ? days(p.slip) + ' late' : p.slip < 0 ? days(-p.slip) + ' early' : 'on plan') : '';
    const more = T.filter(x => x.pic === t.pic && x !== t && !x.ok).sort((x, y) => x.d - y.d).slice(0, 3);
    dtCard.style.setProperty('--c', pc);
    dtCard.style.setProperty('--dx', dir ? dir * 2 + 'em' : '0px');
    dtCard.style.setProperty('--dy', dir ? '0px' : '.7em');
    dtCard.innerHTML = '<div class="ta-dt-in">'
      + '<header class="ta-dt-who" style="--k:0">' + av(t.pic, pc, true) + '<div><b>' + esc(t.pic) + '</b><span>' + esc(t.team) + ' · ' + esc(t.area) + '</span></div><button class="ta-dt-x" data-close aria-label="Close">✕</button></header>'
      + '<div class="ta-dt-head" style="--k:1"><div class="ta-dt-tags">' + tag + (t.h ? '<b class="ta-tg hi">High priority</b>' : '') + (t.c ? '<b class="ta-tg cr">Critical project</b>' : '<b class="ta-tg ind">Independent</b>') + '</div>'
      + '<h3 class="ta-dt-t" id="taDtTitle">' + esc(t.t) + '</h3><span class="ta-dt-no" aria-hidden="true">' + esc(t.pid) + '<i></i></span></div>'
      + '<section class="ta-dt-sec ta-cut" style="--k:2"><h4>When</h4><div class="ta-trk' + (over(t) ? ' late' : '') + '" style="--col:' + col + '"><i class="ln"></i>'
      + (t.d ? '<i class="gap" style="left:' + Math.min(a, b) + '%;width:' + Math.abs(b - a) + '%;transform-origin:' + (t.d < 0 ? 'right' : 'left') + '"></i>' : '')
      + '<span class="tdy' + side(a) + '" style="left:' + a + '%"><i></i><em>Today</em></span>'
      + '<span class="due' + side(b) + '" style="left:' + b + '%"><i></i><em>' + (t.d === 0 ? 'Due today' : 'Due ' + fmt(t.d)) + '</em></span></div>'
      + '<p class="ta-dt-sum">' + when + '</p></section>'
      + '<section class="ta-dt-sec" style="--k:3"><h4>Project</h4><div class="ta-dt-pj"><b>' + esc(t.pid) + '</b>' + (p ? '<span>' + esc(p.cust) + '</span><em class="ta-st s-' + st + '">' + ST[st] + '</em><button class="ta-dt-go" data-pj="' + esc(t.pid) + '">Open project<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' : '') + '</div>'
      + '<p class="ta-dt-sum">' + (p ? 'Forecast delivery <b>' + fmtY(p.forecast) + '</b>, ' + plan + '.' : 'No delivery forecast for this project yet.') + ' This task is in <b>' + esc(t.phase) + '</b>.</p>'
      + '<div class="ta-phs" style="--sc:' + pc + '">'
      + PHASES.map((x, k) => '<div class="' + (p && k < p.done ? 'd' : p && k === p.done ? 'c' : '') + (k === ph ? ' me' : '') + '" style="--k:' + k + '" title="' + esc(x.name) + '"><i></i><span>' + esc(x.short) + '</span></div>').join('') + '</div></section>'
      + (more.length ? '<section class="ta-dt-sec" style="--k:4"><h4>Also open for ' + esc(t.pic) + '</h4><div class="ta-dt-more">'
        + more.map(m => '<button data-j="' + m.i + '">' + flag(m) + '<span>' + esc(m.t) + '</span><small>' + esc(m.pid) + '</small></button>').join('') + '</div></section>' : '')
      + (n > 1 ? '<footer class="ta-dt-nav" style="--k:5"><button data-step="-1" aria-label="Previous task">‹</button><span>' + (dt.k + 1) + ' of ' + n + '<small>' + esc(dt.ctx) + '</small></span><button data-step="1" aria-label="Next task">›</button></footer>' : '')
      + '</div>';
    cutLine();
  }
  // where the ticket's stub ends: the perforation, at the top of the first section
  function cutLine() {
    const s = dtEl.hidden ? null : dtCard.querySelector('.ta-cut');
    if (s) dtCard.firstElementChild.style.setProperty('--cut', s.offsetTop + 'px');
  }
  new ResizeObserver(cutLine).observe(dtCard);
  // stepping to another task: a copy of the stub (what shows of it above the perforation) is torn off and falls away
  function tear() {
    const s = dtCard.querySelector('.ta-cut'); if (RM || !s) return;
    const r = dtCard.getBoundingClientRect(), h = s.getBoundingClientRect().top - r.top, o = dtEl.getBoundingClientRect();
    if (h < 24) return;
    const c = document.createElement('div'), inn = dtCard.firstElementChild.cloneNode(true);
    c.className = 'ta-dt-torn'; c.style.cssText = 'left:' + (r.left - o.left) + 'px;top:' + (r.top - o.top) + 'px;width:' + r.width + 'px;height:' + h + 'px;--c:' + dtCard.style.getPropertyValue('--c');
    c.append(inn); inn.scrollTop = 0; dtEl.append(c);
    inn.scrollTop = dtCard.firstElementChild.scrollTop;
    setTimeout(() => c.remove(), 800);
  }

  // el: the card it lifts out of (none: it rises in the middle). list, ctx: the tasks to step through and their name,
  // when it comes from somewhere else than the column it sits in (page 2: a project's tasks)
  function openDetail(i, el, list0, ctx0) {
    if (dt) closeDetail(true);
    const lane = el && el.closest('.ta-lane'), cont = el && el.closest('.ta-lane > div, .ta-list');
    const list = list0 || (cont ? all('[data-i]', cont).map(x => +x.dataset.i) : [i]);
    const ctx = ctx0 || (lane ? lane.querySelector('header b').textContent + (lane.matches('.over, .later') ? '' : ' ' + lane.querySelector('header span').textContent) : 'Open tasks' + (who ? ': ' + who : ''));
    dt = { list, k: Math.max(0, list.indexOf(i)), ctx, cont: list0 ? null : cont, src: null };
    fillDetail(0);
    dtEl.hidden = false; cutLine();
    if (!RM && !el) dtCard.animate([{ transform: 'translateY(1.5em) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: EASE });
    if (!RM && el) {
      const r0 = el.getBoundingClientRect(), r1 = dtCard.getBoundingClientRect();
      dtCard.animate([{ transform: 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + r0.width / r1.width + ',' + r0.height / r1.height + ')', borderRadius: '.8em', boxShadow: '0 0 0 1px #e5eaf1' },
        { transform: 'none', borderRadius: '1.4em' }], { duration: 560, easing: EASE });
    }
    if (!RM) dtEl.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
    hideSrc(el || null);
    dtCard.focus({ preventScroll: true });
  }

  function closeDetail(now) {
    if (!dt) return;
    const back = srcOf(dt.list[dt.k]), d = dt;
    const end = () => { if (d.src) d.src.classList.remove('ta-lift'); dtEl.hidden = true; dtCard.innerHTML = ''; };
    dt = null;
    if (now || RM) { end(); return; }
    if (d.src !== back) { if (d.src) d.src.classList.remove('ta-lift'); d.src = back; if (back) back.classList.add('ta-lift'); }
    const r1 = dtCard.getBoundingClientRect(), r0 = back && back.getBoundingClientRect();
    const to = r0 && r0.width ? 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + r0.width / r1.width + ',' + r0.height / r1.height + ')' : 'translateY(1.5em) scale(.94)';
    dtCard.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    dtEl.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
    const a = dtCard.animate([{ transform: 'none', opacity: 1 }, { transform: to, borderRadius: '.8em', opacity: r0 && r0.width ? 1 : 0 }], { duration: 420, easing: EASE, fill: 'forwards' });
    a.onfinish = () => { end(); a.cancel(); dtEl.firstElementChild.getAnimations().forEach(x => x.cancel()); if (back && back.isConnected) back.focus({ preventScroll: true }); };
  }

  function stepDetail(dir) {
    if (!dt || dt.list.length < 2) return;
    dt.k = (dt.k + dir + dt.list.length) % dt.list.length;
    hideSrc(srcOf(dt.list[dt.k]));
    tear(); fillDetail(dir);
    dtCard.querySelector('[data-step="' + dir + '"]')?.focus({ preventScroll: true });
  }
  // a task from "Also open for": its person's open tasks become the list to step through
  function jumpTo(i) {
    const t = T[i], L = T.filter(x => x.pic === t.pic && !x.ok).sort((x, y) => x.d - y.d).map(x => x.i);
    dt.list = L; dt.k = L.indexOf(i); dt.ctx = 'Open for ' + t.pic; dt.cont = null;
    hideSrc(srcOf(i));
    tear(); fillDetail(1);
  }
  dtEl.addEventListener('click', e => {
    const s = e.target.closest('[data-step]'), j = e.target.closest('[data-j]');
    if (s) stepDetail(+s.dataset.step);
    else if (j) jumpTo(+j.dataset.j);
    else if (e.target.closest('[data-pj]') && window.phasesOpen) { window.phasesOpen(e.target.closest('[data-pj]').dataset.pj); go(1); }
    else if (e.target.closest('[data-close]')) closeDetail();
  });
  // the page doesn't turn under an open card
  dtEl.addEventListener('wheel', e => { e.stopPropagation(); if (!e.target.closest('.ta-dt-in')) e.preventDefault(); }, { passive: false });

  /* ---- motion ---- */
  // the sliding pill under the chosen team or priority
  function pill(el) {
    const b = el.querySelector('[aria-pressed="true"]'), p = el.querySelector(':scope > i');
    if (b && p && b.offsetWidth) { p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`; p.style.setProperty('--c', getComputedStyle(b).getPropertyValue('--c')); }
  }
  // the numbers count up, only while the page is on screen
  function countUp() {
    if (RM || !sec.classList.contains('on')) return;
    all('[data-n]', stage).forEach((b, i) => countTo(b, i * 40));
  }
  // one number counting up; a newer count on the same number takes over
  function countTo(b, delay = 0) {
    if (RM || !b) return;
    const to = +b.dataset.n, suf = b.dataset.suf || '', t0 = performance.now() + delay;
    b.textContent = 0 + suf; b._t0 = t0;
    (function f(n) { if (b._t0 !== t0) return; const k = Math.max(0, Math.min(1, (n - t0) / 700)); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(f); })(t0);
  }
  // each time the page comes back on screen its cards rise in again (CSS); start the numbers with them
  let wasOn = false;
  new MutationObserver(() => {
    const on = sec.classList.contains('on');
    if (!on && wasOn) closeDetail(true);
    if (on && !wasOn) { pill(teamsEl); all('.ta-seg', stage).forEach(pill); countUp(); (window.whenSettled || (f => f()))(openPending); }
    if (!on && wasOn) pending = null;
    wasOn = on;
  }).observe(sec, { attributes: true, attributeFilter: ['class'] });

  /* ---- wiring ---- */
  const openN = k => T.filter(t => !t.ok && (k === 'all' || t.team === k)).length;   // open actions, for the counts on the team buttons
  teamsEl.insertAdjacentHTML('beforeend', `<button data-t="all" aria-pressed="true"><i class="d"></i>All teams<span class="n">${openN('all')}</span></button>`
    + TEAMS.map(t => `<button data-t="${esc(t.k)}" aria-pressed="false" style="--c:${t.c}"><i class="d"></i>${esc(t.label || t.k)}<span class="n">${openN(t.k)}</span></button>`).join(''));
  function setTeam(k) {
    closeDetail(true);
    team = k; area = null; who = null;
    renderAreas();
    all('[data-t]', teamsEl).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === k)));
    pill(teamsEl); render();
  }
  teamsEl.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && b.dataset.t !== team) setTeam(b.dataset.t); });
  stage.addEventListener('click', e => {
    const it = e.target.closest('[data-i]');
    if (it) { openDetail(+it.dataset.i, it); return; }
    const p = e.target.closest('[data-p]'), st = e.target.closest('[data-step]'), d = e.target.closest('[data-slide]'), c = e.target.closest('[data-clear]');
    if (p) { if (p.dataset.p !== prio) { prio = p.dataset.p; render(); } }
    else if (st) slideTo(slideAt() + +st.dataset.step);
    else if (d) slideTo(+d.dataset.slide);
    else if (c) slideTo(0);
  });
  areasEl.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a || null; if (a === area) return;
    closeDetail(true); area = a; who = null;
    all('[data-a]', areasEl).forEach(x => x.setAttribute('aria-pressed', String((x.dataset.a || null) === area)));
    render();
  });
  stage.addEventListener('keydown', e => {
    const it = e.target.closest && e.target.matches('[data-i]') ? e.target : null;
    if (it && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openDetail(+it.dataset.i, it); }
    // ← → on the arrows or dots slide the cards
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.closest && e.target.closest('.ta-cr, .ta-dots')) {
      e.preventDefault(); e.stopPropagation(); slideTo(slideAt() + (e.key === 'ArrowLeft' ? -1 : 1));
      const f = e.target.closest('.ta-dots') ? $('.ta-dots [aria-pressed="true"]', stage) : null; if (f) f.focus();
    }
  });
  addEventListener('resize', () => { pill(teamsEl); all('.ta-seg', stage).forEach(pill); });
  if (document.fonts) document.fonts.ready.then(() => { pill(teamsEl); all('.ta-seg', stage).forEach(pill); });
  render(); pill(teamsEl);

  // with a task open: Esc closes it, ← → step, and the page stays put; otherwise Esc lets go of the picked person or team
  window.actsKey = e => {
    if (dt) {
      if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button')) return false;
      if (e.key === 'Escape') closeDetail();
      else if (e.key === 'ArrowLeft') stepDetail(-1);
      else if (e.key === 'ArrowRight') stepDetail(1);
      else if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End'].includes(e.key)) return false;
      return true;
    }
    if (e.key !== 'Escape' || !who || !sec.classList.contains('on')) return false;
    slideTo(0); return true;
  };
  // from page 2: a project's task opens once this page has landed, lifting out of its card if one is showing
  let pending = null;
  function openPending() {
    const q = pending; pending = null;
    if (!q || !sec.classList.contains('on')) return;
    const el = stage.querySelector('[data-i="' + q.i + '"]');
    openDetail(q.i, el && el.offsetParent ? el : null, q.list, q.ctx);
  }
  window.actsOpenTask = (i, list, ctx) => { pending = { i, list, ctx }; if (sec.classList.contains('on')) openPending(); };
  // present mode: one step per team
  window.actsPresent = { team(k) { const t = k || 'all'; if (t !== team) setTeam(t); } };
})();
