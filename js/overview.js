/* Page 1, Overview: the phase rose on the left; the total, health and overall progress, and every phase
   on the right, on frosted panels. Every figure is counted from PIPELINE in data.js (the projects on page 2
   not yet shipped), so the two pages always agree; OVERVIEW only holds the words. */

(function () {
  const cover = $('.cover'), rose = $('#ovRose'), side = $('#ovSide');
  // the active projects; in each phase a project is done, in its status (the phase it is on), or not started
  const A = PIPELINE.filter(p => p.done < PHASES.length);
  const O = {
    note: OVERVIEW.note,
    health: OVERVIEW.health.map(h => ({ ...h, n: A.filter(p => p.status === h.k).length })),
    phases: PHASES.map((ph, i) => {
      const r = { name: ph.name, done: 0, ontrack: 0, risk: 0, delayed: 0, todo: 0 };
      A.forEach(p => { if (p.done > i) r.done++; else if (p.done === i) r[p.status]++; else r.todo++; });
      return r;
    }),
  };
  const T = A.length, PH = O.phases, N = PH.length;
  const STILL = RM || /[?&]still\b/.test(location.search);   // no motion: reduced motion, or ?still for testing
  // one colour per phase; one per health state
  const PC = ['#5470c6', '#9fc63b', '#4c5175', '#fc8452', '#17a2d8', '#f2c230', '#ee6688'];
  const HC = { ontrack: '#2a9d5c', risk: '#e49a1b', delayed: '#d9413f' };
  const STATES = ['done', 'ontrack', 'risk', 'delayed', 'todo'];
  const SC = { done: '#b9c6d8', ontrack: HC.ontrack, risk: HC.risk, delayed: HC.delayed, todo: '#e3e9f2' };
  const WORD = { delayed: 'delayed', risk: 'at risk', ontrack: 'on track', done: 'done', todo: 'not started' };
  // "1 delayed, 3 on track, 9 done"
  const brief = ph => ['delayed', 'risk', 'ontrack', 'done', 'todo'].filter(s => ph[s]).map(s => `${ph[s]} ${WORD[s]}`).join(', ');

  // how much of all the phase work across the projects is complete
  const STEPS = T * N, DONE = PH.reduce((a, p) => a + p.done, 0), PCT = Math.round(DONE / STEPS * 100);

  /* ---- title line: today's date ---- */
  $('#ovDate').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  /* ---- top right: the total, the health counts, overall progress ---- */
  $('#ovSum').innerHTML = `<div class="ov-tot"><b data-n="${T}">${T}</b><span>active projects<small>${esc(O.note)}</small></span></div>
    <div class="ov-hl"><ul>${O.health.map(h => `<li style="--c:${HC[h.k]}"><b data-n="${h.n}">${h.n}</b><span>${esc(h.name)}</span><small>${esc(h.note)}</small></li>`).join('')}</ul></div>
    <div class="ov-prog"><div class="row"><b data-n="${PCT}" data-suf="%">${PCT}%</b><span>of all phase work<br>is complete</span></div>
      <div class="ov-bar"><i style="--w:${PCT}%"></i></div><small>${DONE} of ${STEPS} phase steps done across all projects</small></div>`;

  /* ---- bottom right: every phase, with its states as a split bar ---- */
  const stack = ph => `<span class="ov-stk">${STATES.map(s => ph[s] ? `<i style="--f:${ph[s]};--c:${SC[s]}"></i>` : '').join('')}</span>`;
  // one key for the colours of every bar, at the top
  const KEY = [['done', 'Done'], ['ontrack', 'On track'], ['risk', 'At risk'], ['delayed', 'Delayed'], ['todo', 'Not started']];
  side.innerHTML = `<header><h2>Phases</h2><ul class="ov-key">${KEY.map(([k, t]) => `<li style="--c:${SC[k]}">${t}</li>`).join('')}</ul></header>` + PH.map((ph, i) => `<button class="ov-it" data-i="${i}" style="--c:${PC[i]}" title="${esc(ph.name)}: ${brief(ph)}. Click to see the projects in it now."><i></i>
    <span><b>${esc(ph.name)}</b><small>${brief(ph)}</small>${stack(ph)}</span><em>${ph.done}<small>/${T}</small></em></button>`).join('');

  /* ---- numbers count up ---- */
  function countUp() {
    [...cover.querySelectorAll('[data-n]')].forEach((b, i) => {
      const to = +b.dataset.n, suf = b.dataset.suf || ''; if (STILL) { b.textContent = to + suf; return; }
      b.textContent = 0 + suf;
      setTimeout(() => {
        const t0 = performance.now();
        (function f(now) { const k = Math.min(1, (now - t0) / 900); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(f); })(t0);
      }, 200 + i * 90);
    });
  }

  /* ---- the rose: one petal per phase, its area grows with the projects that completed it ---- */
  const NS = 'http://www.w3.org/2000/svg';
  let g = null, petals = [], prog = 1, anim = 0, focused = null;
  const rad = v => v ? Math.sqrt(g.r0 * g.r0 + (g.R * g.R - g.r0 * g.r0) * v / T) : g.r0 + g.R * .04;
  const ang = i => i / N * 2 * Math.PI, mid = i => (ang(i) + ang(i + 1)) / 2;
  const pt = (r, a) => [g.cx + r * Math.sin(a), g.cy - r * Math.cos(a)];
  function sector(r, a0, a1) {
    const [x0, y0] = pt(g.r0, a0), [x1, y1] = pt(r, a0), [x2, y2] = pt(r, a1), [x3, y3] = pt(g.r0, a1);
    return `M${x0},${y0} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} L${x3},${y3} A${g.r0},${g.r0} 0 0 0 ${x0},${y0}Z`;
  }
  function build() {
    const W = rose.clientWidth, H = rose.clientHeight; if (!W || !H) return;
    const fs = parseFloat(getComputedStyle(rose).fontSize);
    const R = Math.max(50, Math.min(W / 2 - fs * 10, H / 2 - fs * 1.7));
    g = { cx: W / 2, cy: H / 2, R, r0: R * .27, fs };
    // centre the whole drawing (petals, guide rings and labels) top to bottom
    let lo = -R, hi = R;
    PH.forEach((ph, i) => {
      const r = rad(ph.done), yl = -(Math.max(r, R * .8) + fs * 1.5) * Math.cos(mid(i));
      lo = Math.min(lo, yl - fs * .9); hi = Math.max(hi, yl + fs * .6);
    });
    g.cy = H / 2 - (lo + hi) / 2;
    rose.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="rg"></g><g class="ov-rot"></g><g class="ov-lab"></g>
      <text class="ov-c1" x="${g.cx}" y="${g.cy + g.r0 * .14}" font-size="${g.r0 * .6}"></text><text class="ov-c2" x="${g.cx}" y="${g.cy + g.r0 * .5}" font-size="${Math.min(fs * .75, g.r0 * .19)}"></text></svg>`;
    // behind each petal, a pale track in its colour running out to all the projects: how far that phase has to go
    rose.querySelector('.rg').innerHTML = PH.map((ph, i) => `<path fill="${PC[i]}" d="${sector(g.R, ang(i) + .012, ang(i + 1) - .012)}"/>`).join('');
    const rot = rose.querySelector('.ov-rot');
    petals = PH.map((ph, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'ov-pet'); p.setAttribute('fill', PC[i]); p.dataset.i = i; rot.appendChild(p); return p; });
    // labels on short lines, on the side the petal points to
    rose.querySelector('.ov-lab').innerHTML = PH.map((ph, i) => {
      const a = mid(i), r = rad(ph.done), [x0, y0] = pt(r + 4, a), [x1, y1] = pt(Math.max(r, R * .8) + fs * 1.5, a);
      const right = Math.sin(a) >= 0, x2 = x1 + (right ? 1 : -1) * fs * 1.4;
      return `<polyline points="${x0},${y0} ${x1},${y1} ${x2},${y1}" stroke="${PC[i]}"/><text x="${x2 + (right ? 1 : -1) * fs * .4}" y="${y1 + fs * .32}" text-anchor="${right ? 'start' : 'end'}">${esc(ph.name)} <tspan>${ph.done}/${T}</tspan></text>`;
    }).join('');
    draw(prog); focus(focused);
    rose.classList.toggle('shown', prog >= 1);
  }
  // t from 0 to 1: the rose turns into place while each petal grows out, one after another
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function draw(t) {
    if (!g) return;
    rose.querySelector('.ov-rot').setAttribute('transform', `rotate(${(-100 * (1 - ease(t))).toFixed(2)} ${g.cx} ${g.cy})`);
    petals.forEach((p, i) => {
      const r = g.r0 + (rad(PH[i].done) - g.r0) * ease((t - i * .07) / .55);
      p.setAttribute('d', sector(Math.max(g.r0 + .5, r), ang(i) + .012, ang(i + 1) - .012));
    });
  }
  let playId = 0;
  function play() {
    const my = ++playId;
    cancelAnimationFrame(anim);
    // restart the panels' opening (their CSS animations run under .go)
    cover.classList.remove('go'); void cover.offsetWidth; if (!STILL) cover.classList.add('go');
    countUp();
    if (STILL) { prog = 1; draw(1); rose.classList.add('shown'); return; }
    prog = 0; rose.classList.remove('shown'); draw(0);
    // the petals grow once the page has landed (app.js), not while it is still sliding in
    (window.whenSettled || (f => f()))(() => {
      if (my !== playId || !cover.classList.contains('on')) return;
      const t0 = performance.now() + 200;
      (function f(now) { prog = Math.max(0, (now - t0) / 1500); draw(prog); if (prog < 1) anim = requestAnimationFrame(f); else { prog = 1; rose.classList.add('shown'); } })(t0);
    });
  }

  /* ---- pointing at a petal or a phase brings that phase forward in both ---- */
  function centre(i) {
    if (!g) return;
    rose.querySelector('.ov-c1').textContent = i == null ? T : PH[i].done;
    rose.querySelector('.ov-c2').textContent = i == null ? 'active projects' : `of ${T} complete`;
  }
  function focus(i, fromChart) {
    focused = i;
    rose.classList.toggle('f', i != null);
    side.classList.toggle('f', i != null && !!fromChart);   // pointing at the chart: that phase grows on the right, the rest blur
    if (g) petals.forEach((p, k) => {
      p.classList.toggle('on', k === i);
      p.style.transform = k === i ? `translate(${(.6 * g.fs * Math.sin(mid(k))).toFixed(1)}px, ${(-.6 * g.fs * Math.cos(mid(k))).toFixed(1)}px)` : '';
    });
    [...side.querySelectorAll('.ov-it')].forEach((b, k) => b.classList.toggle('on', k === i));
    centre(i);
  }
  rose.addEventListener('mouseover', e => { const p = e.target.closest('.ov-pet'); if (p && (+p.dataset.i !== focused || !side.classList.contains('f'))) focus(+p.dataset.i, true); });
  rose.addEventListener('mouseleave', () => focus(null));
  side.addEventListener('mouseover', e => { const b = e.target.closest('.ov-it'); if (b && (+b.dataset.i !== focused || side.classList.contains('f'))) focus(+b.dataset.i); });
  side.addEventListener('mouseleave', () => focus(null));
  side.addEventListener('focusin', e => { const b = e.target.closest('.ov-it'); if (b) focus(+b.dataset.i); });
  side.addEventListener('focusout', () => focus(null));
  // click a phase (a petal or its row): page 2 with the projects in that phase now
  const toPhase = i => { if (!window.phasesShowPhase) return; window.phasesShowPhase(i); go(1); };
  rose.addEventListener('click', e => { const p = e.target.closest('.ov-pet'); if (p) toPhase(+p.dataset.i); });
  side.addEventListener('click', e => { const b = e.target.closest('.ov-it'); if (b) toPhase(+b.dataset.i); });

  build();
  addEventListener('resize', () => build());
  if (document.fonts) document.fonts.ready.then(() => build());
  // the opening plays each time the page comes on screen
  let wasOn = false;
  const check = () => { const on = cover.classList.contains('on'); if (on && !wasOn) { if (!g) build(); play(); } wasOn = on; };
  new MutationObserver(check).observe(cover, { attributes: true, attributeFilter: ['class'] });
  check();

  // present mode has one step for this page: it replays the opening while the page is on screen
  window.coverPresent = { show() { if (cover.classList.contains('on')) play(); }, end() { } };
})();
