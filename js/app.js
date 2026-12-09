/* Page turns, keys, Present mode and the project drawer. Load last. */

/* ============ slide navigation ============ */
let cur = 0;
$('#dots').innerHTML = slides.map((s, i) => `<button aria-label="Slide ${i + 1}: ${s.dataset.title}" title="${s.dataset.title}" data-go="${i}"></button>`).join('');
function go(i) { i = Math.max(0, Math.min(slides.length - 1, i)); turnTo(offs[i] ?? slides[i].offsetTop); }
slides.forEach((s, i) => s.style.zIndex = i + 1);   // later sections sit on top of earlier ones

// Runs on every scroll frame. Uses layout positions (offsetTop), not the
// transformed boxes, so the effect never confuses which section is current.
let ticking = false;
// Positions are measured once (and on resize), never inside the scroll frame.
let offs = [], hts = [], lastFx = [];
function measure() {
  offs = slides.map(s => s.offsetTop); hts = slides.map(s => s.offsetHeight);
  // with a mouse and pages that fit the window, page turns below replace the browser's snapping
  document.documentElement.style.scrollSnapType = paged() ? 'none' : '';
  links = linkBtns.map(b => [b.offsetLeft, b.offsetLeft + b.offsetWidth]);
}
// the top bar's pill: follows the scroll between the page links. The edge in front moves first and the
// one behind catches up, so the pill stretches on the way and settles back to one link's size
let links = [], lastInd = '';
function moveInd(y) {
  if (!links.length || !links[0][1]) {   // measured while the bar was hidden: measure it again once it shows
    links = linkBtns.map(b => [b.offsetLeft, b.offsetLeft + b.offsetWidth]);
    if (!links[0][1]) return;
  }
  const f = pageAt(y);
  const i = Math.min(links.length - 2, Math.floor(f)), t = Math.max(0, Math.min(1, f - i)), [a, b] = [links[i], links[i + 1]];
  const lead = RM ? t : 1 - (1 - t) * (1 - t), lag = RM ? t : t * t;
  const L = a[0] + (b[0] - a[0]) * lag, R = a[1] + (b[1] - a[1]) * lead;
  // the stroke glides from the middle of one name to the next, shrinking a little on the way
  const e = RM ? t : t * t * (3 - 2 * t), cx = (a[0] + a[1]) / 2 + ((b[0] + b[1]) / 2 - (a[0] + a[1]) / 2) * e;
  const sk = 1 - .45 * Math.sin(Math.PI * t);
  const k = L.toFixed(1) + ',' + (R - L).toFixed(1) + ',' + cx.toFixed(1);
  if (k === lastInd) return;
  lastInd = k; indEl.style.transform = `translateX(${L.toFixed(1)}px)`; indEl.style.width = (R - L).toFixed(1) + 'px';
  indEl.style.setProperty('--sx', (cx - L).toFixed(1) + 'px'); indEl.style.setProperty('--sk', sk.toFixed(3));
  indEl.classList.add('ready');
}

/* ---- page turns: one wheel gesture or key press turns exactly one page, smoothly ----
   (with the browser's own snapping, a wheel notch moved the page a little and then pulled it back) */
const finePointer = matchMedia('(pointer: fine)').matches;
const paged = () => finePointer && hts.length > 0 && hts.every(h => h <= innerHeight + 2);
let turn = null, lastWheel = 0, wheelSum = 0, needQuiet = false;
const easeTurn = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
function turnTo(y) {
  y = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(y)));
  if (turn) { cancelAnimationFrame(turn.raf); turn = null; }
  if (RM || !paged()) { window.scrollTo({ top: y, behavior: RM ? 'instant' : 'smooth' }); return; }
  const from = scrollY, t0 = performance.now(), dur = Math.min(1100, 760 + Math.abs(y - from) / innerHeight * 120);
  if (Math.abs(y - from) < 1) return;
  turn = { to: y };
  const step = now => {
    const u = Math.min(1, (now - t0) / dur);
    window.scrollTo({ top: from + (y - from) * easeTurn(u), behavior: 'instant' });
    if (u < 1) turn.raf = requestAnimationFrame(step); else { turn = null; restI = nearest(); }
  };
  turn.raf = requestAnimationFrame(step);
}
const nearest = () => { let b = 0; offs.forEach((o, i) => { if (Math.abs(o - scrollY) < Math.abs(offs[b] - scrollY)) b = i; }); return b; };
// a wheel over something that scrolls by itself (a long card, the drawer) scrolls that instead
function scrollsItself(el, dy) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
    }
  }
  return false;
}
addEventListener('wheel', e => {
  if (!paged() || e.ctrlKey || $('#drawer').classList.contains('open') || scrollsItself(e.target, e.deltaY)) return;
  // over the scrollbar the browser scrolls by itself and won't let the page stop it; starting a turn
  // as well made the two fight, so the browser's scroll is left alone and finished by 'scrollend' below
  if (!e.cancelable) return;
  e.preventDefault();
  const now = performance.now(), quiet = now - lastWheel > 200; lastWheel = now;
  if (turn) return;                                   // wheel events during a turn are absorbed
  if (needQuiet) { if (!quiet) return; needQuiet = false; }   // trackpad momentum after a turn can't start another
  if (quiet) wheelSum = 0;
  wheelSum += e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1);
  if (Math.abs(wheelSum) < 25) return;
  const dir = Math.sign(wheelSum); wheelSum = 0; needQuiet = true;
  go(nearest() + dir);
}, { passive: false });
// where the page stands as a number of pages: 1.3 = a third of the way from the second page to the third
function pageAt(y) {
  let f = 0;
  for (let i = 0; i < offs.length - 1; i++) if (y >= offs[i]) f = i + Math.min(1, (y - offs[i]) / Math.max(1, offs[i + 1] - offs[i]));
  return f;
}
// the scrollbar (dragged, clicked, or the wheel over it): when the browser's own scroll stops between two pages,
// the turn goes on to the next page in the direction it went (a page is only a third of the bar,
// so "the nearer page" pulled small moves back to where they started)
let restI = 0;
addEventListener('scrollend', () => {
  if (turn || !paged()) return;
  const near = nearest();
  if (Math.abs(scrollY - offs[near]) <= 2) { restI = near; return; }
  const f = pageAt(scrollY), i = Math.max(0, Math.min(offs.length - 1, f > restI ? Math.ceil(f) : Math.floor(f)));
  restI = i; turnTo(offs[i]);
});
// the parts of a 3D page that move on their own while it slides in
const arrive = slides.map(s => ({ cv: s.querySelector(':scope > .w3d'), hero: s.querySelector(':scope > .ac-hero, :scope > .cv-hero, :scope > .dt-top'), last: '' }));
const countEl = $('#count'), ptop = $('#ptop'), dotBtns = [...document.querySelectorAll('#dots button')], linkBtns = [...document.querySelectorAll('#cvLinks button')], indEl = $('#cvInd');
function onScroll() {
  ticking = false;
  const y = scrollY, vh = innerHeight, last = slides.length - 1;
  let now = 0;
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i], top = offs[i] - y, bottom = top + hts[i];
    if (top <= vh * .45) now = i;
    // the section being left sinks back a little; only write when it changes
    let fx = '';
    if (!RM && i < last) {
      const leaving = -top / vh;
      if (leaving > 0 && leaving < 1) fx = `translate3d(0,${(leaving * vh * .3).toFixed(1)}px,0) scale(${(1 - .05 * leaving).toFixed(4)})|${(1 - .5 * leaving).toFixed(3)}`;
    }
    if (fx !== lastFx[i]) {
      lastFx[i] = fx;
      const [t, o] = fx ? fx.split('|') : ['', ''];
      s.style.transform = t; s.style.opacity = o;
    }
    // the section coming up from below: its 3D view settles from a slight zoom, its title glides up into place
    const A = arrive[i];
    if (A.cv || A.hero) {
      const e = !RM && top > 0 && top < vh ? top / vh : 0, k = e ? e.toFixed(4) : '';
      if (k !== A.last) {
        A.last = k;
        const u = e * e * (3 - 2 * e);   // eased: moves most while far, settles gently at the end
        if (A.cv) A.cv.style.scale = e ? (1 + .1 * u).toFixed(4) : '';
        if (A.hero) A.hero.style.translate = e ? `0 ${(u * vh * .22).toFixed(1)}px` : '';
      }
    }
    // replay a section's entrance each time it comes back on screen
    if (top < vh * .55 && bottom > vh * .45) {
      if (!s.classList.contains('on')) { s.classList.add('on'); }
    } else if (top >= vh || bottom <= 0) s.classList.remove('on');
  }
  if (now !== cur || !countEl.dataset.init) {
    cur = now; countEl.dataset.init = 1;
    countEl.textContent = `${cur + 1} / ${slides.length}`;
    dotBtns.forEach((b, i) => b.setAttribute('aria-current', String(i === cur)));
    linkBtns.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  const max = document.documentElement.scrollHeight - vh;
  ptop.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
  moveInd(y);
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
// a new window height (entering or leaving full screen) moves every page; stay on the page that was showing
addEventListener('resize', () => {
  const i = cur; measure();
  if (paged() && !turn && Math.abs(scrollY - offs[i]) > 2) { window.scrollTo({ top: offs[i], behavior: 'instant' }); restI = i; }
  onScroll();
});
addEventListener('load', () => { measure(); onScroll(); });
measure(); onScroll();
if (document.fonts) document.fonts.ready.then(() => { measure(); lastInd = ''; onScroll(); });

function toggleFS() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
$('#prev').onclick = () => go(cur - 1); $('#next').onclick = () => go(cur + 1); $('#fs').onclick = toggleFS;
$('#dots').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
// the top bar: page links, and Present
$('#cvLinks').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });

/* ---- present mode: full screen, one key press per machine, then per department, then the dates ---- */
const PSTEPS = [
  { page: 0, name: 'Overview' },
  ...['design', 'wait', 'build', 'ship', 'hold'].filter(s => P.some(p => p.stage === s))
    .flatMap(s => {   // at most 6 cards a screen, so the type can stay large: a busy stage takes two key presses
      const name = { design: 'Design & quote', wait: 'Waiting', build: 'Build & QC', ship: 'Ready to ship', hold: 'Parked' }[s];
      const parts = Math.ceil(P.filter(p => p.stage === s).length / 6);
      return Array.from({ length: parts }, (_, part) => ({ page: 0, stage: s, part, parts, name: parts > 1 ? `${name} ${part + 1}/${parts}` : name, c: `var(--${s})` }));
    }),
  { page: 1, name: 'All actions' },
  ...DEPTS.filter(d => ACTIONS.some(a => a.owners.includes(d.name))).map(d => ({ page: 1, dept: d.name, name: d.name, c: d.ic })),
  { page: 2, name: 'All dates' },
  ...AGENDA.map((g, k) => ({ page: 2, period: k, name: g.g.split(' · ')[0], c: k === 0 ? '#dc3c3d' : '' }))
];
let presenting = false, pAt = 0, pPage = 0, pApplyT = 0, pClearT = 0, pFsSeen = false, pLastWheel = 0;
const pvSteps = $('#pvSteps');
pvSteps.innerHTML = PSTEPS.map((st, i) => `${i && st.page !== PSTEPS[i - 1].page ? '<i></i>' : ''}<button data-step="${i}"${st.c ? ` style="--c:${st.c}"` : ''} aria-label="${esc(st.name)}" title="${esc(st.name)}"><span>${esc(st.name)}</span></button>`).join('');
const pvBtns = [...pvSteps.querySelectorAll('button')];
function presentShow(i) {
  i = Math.max(0, Math.min(PSTEPS.length - 1, i));
  const st = PSTEPS[i]; pAt = i;
  pvBtns.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  const apply = () => {
    if (st.page === 0) window.coverPresent?.show(st.stage || null, st.part || 0, st.parts || 1);
    if (st.page === 1) window.actsPresent?.dept(st.dept || null);
    if (st.page === 2) window.datesPresent?.period(st.period ?? null);
  };
  clearTimeout(pApplyT); clearTimeout(pClearT);
  if (st.page !== pPage) {
    pPage = st.page; go(st.page);
    pApplyT = setTimeout(apply, 650);        // while the page is still settling in
    // the page left behind goes back to its overview once it is covered
    pClearT = setTimeout(() => { if (st.page !== 0) window.coverPresent?.show(null); if (st.page !== 1) window.actsPresent?.dept(null); if (st.page !== 2) window.datesPresent?.period(null); }, 1200);
  } else apply();
}
function presentStart() {
  if (presenting) return;
  presenting = true; pFsSeen = false;
  document.body.classList.add('presenting');
  const fs = document.documentElement.requestFullscreen?.(); if (fs && fs.catch) fs.catch(() => { });
  pPage = cur; presentShow(Math.max(0, PSTEPS.findIndex(st => st.page === cur)));   // from the page on screen
}
function presentStop() {
  if (!presenting) return;
  presenting = false;
  clearTimeout(pApplyT); clearTimeout(pClearT);
  document.body.classList.remove('presenting');
  window.coverPresent?.end(); window.actsPresent?.dept(null); window.datesPresent?.period(null);
  if (document.fullscreenElement) document.exitFullscreen?.();
  // the top bar was hidden while presenting, and leaving full screen (Esc) resizes the window before this runs,
  // so the bar was measured while hidden (every name 0 wide) and its pill stopped following the pages
  requestAnimationFrame(() => { measure(); lastInd = ''; onScroll(); });
}
// → Space PageDown (and clickers) go on, ← PageUp go back, Esc ends
function presentKey(e) {
  if (!presenting) return false;
  const k = e.key;
  if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('.pv-bar button')) return false;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) presentShow(pAt + 1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) presentShow(pAt - 1);
  else if (k === 'Home') presentShow(0);
  else if (k === 'End') presentShow(PSTEPS.length - 1);
  else if (k === 'Escape') presentStop();
  else return false;
  return true;
}
// one wheel or trackpad gesture is one step
addEventListener('wheel', e => {
  if (!presenting) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const now = performance.now(), fresh = now - pLastWheel > 450;
  pLastWheel = now;
  if (fresh && Math.abs(e.deltaY) > 2) presentShow(pAt + (e.deltaY > 0 ? 1 : -1));
}, { capture: true, passive: false });
document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) pFsSeen = true; else if (presenting && pFsSeen) presentStop(); });
$('#cvPresent').onclick = presentStart;
$('#pvPrev').onclick = () => presentShow(pAt - 1);
$('#pvNext').onclick = () => presentShow(pAt + 1);
$('#pvExit').onclick = presentStop;
pvSteps.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) presentShow(+b.dataset.step); });
window.presentMode = { start: presentStart, stop: presentStop, show: presentShow, steps: PSTEPS };
document.addEventListener('keydown', e => {
  if (e.target.matches('input')) { if (e.key === ' ') return; }
  if ($('#drawer').classList.contains('open')) { if (e.key === 'Escape') closeDrawer(); return; }
  if (presentKey(e)) { e.preventDefault(); return; }
  if (window.coverKey && window.coverKey(e)) { e.preventDefault(); return; }
  if (window.actsKey && window.actsKey(e)) { e.preventDefault(); return; }
  if (window.datesKey && window.datesKey(e)) { e.preventDefault(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button')) return;
  const nextKeys = ['ArrowRight', 'ArrowDown', 'PageDown', ' '], prevKeys = ['ArrowLeft', 'ArrowUp', 'PageUp'];
  if (nextKeys.includes(e.key)) { e.preventDefault(); go(cur + 1); }
  else if (prevKeys.includes(e.key)) { e.preventDefault(); go(cur - 1); }
  else if (e.key === 'Home') { e.preventDefault(); go(0); }
  else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  else if (e.key === 'f' || e.key === 'F') toggleFS();
  else if (e.key === 'Enter' && e.target.matches('[data-open]')) openDrawer(e.target.dataset.open);
});
// hide the controls while presenting; any mouse movement brings them back
let idleT; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 2500); };
document.addEventListener('mousemove', wake); wake();
setTimeout(() => $('#hint').classList.add('gone'), 5000);

/* ============ detail panel ============ */
function openDrawer(pid) {
  const p = byId[pid]; if (!p) return;
  const acts = ACTIONS.map((a, i) => ({ ...a, i })).filter(a => a.pid === pid);
  const dates = AGENDA.flatMap(g => g.items.map(e => ({ ...e, g: g.g }))).filter(e => e.pid === pid);
  $('#dbody').innerHTML = `
<span class="sdot" style="--c:${STAGES[p.stage].c};font-size:.85em;color:var(--text2)"><i></i>${STAGES[p.stage].name}</span>
<h3>${esc(p.id)}</h3>
<div style="color:var(--text2)">Customer <b style="color:var(--text)">${esc(p.cust)}</b>${p.sub ? ' · ' + esc(p.sub) : ''} · ${p.crit ? '<span class="tag t-crit">' + esc(p.status) + '</span>' : esc(p.status)}</div>
<h4>Remarks</h4><p>${esc(p.remarks)}</p>
<h4>Actions this week</h4>${acts.length ? `<ul>${acts.map(a => `<li><b>${a.owners.join(' + ')}:</b> ${esc(a.text)}${done[a.i] ? ' ✓' : ''}</li>`).join('')}</ul>` : '<p style="color:var(--text3)">None this week.</p>'}
${dates.length ? `<h4>Dates</h4><ul>${dates.map(e => `<li><b>${e.when}</b> (${e.g}): ${esc(e.text)}</li>`).join('')}</ul>` : ''}`;
  $('#drawer').classList.remove('wide'); $('#drawer').classList.add('open'); $('#backdrop').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false'); $('#drawer').setAttribute('aria-label', 'Project detail');
  $('#drawer').scrollTop = 0; $('#dx').focus();
}
// Every project of one stage, with remarks, this week's actions and dates
function openStage(s) {
  const L = P.filter(p => p.stage === s).sort((a, b) => (!!b.crit - !!a.crit) || (!!b.today - !!a.today));
  const crit = L.filter(p => p.crit).length;
  $('#dbody').innerHTML = `<div class="sd-head" style="--c:${STAGES[s].c}"><i></i><div>
    <div class="sd-title">${STAGES[s].name}</div>
    <div class="sd-sub">${L.length} project${L.length === 1 ? '' : 's'}${crit ? `, ${crit} critical` : ''}</div></div></div>` +
    L.map(p => {
      const acts = ACTIONS.map((a, i) => ({ ...a, i })).filter(a => a.pid === p.id);
      const dates = AGENDA.flatMap(g => g.items).filter(e => e.pid === p.id);
      return `<article class="sd-card${p.crit ? ' crit' : ''}" style="--c:${STAGES[s].c}">
        <div class="sd-top"><span class="sd-id">${esc(p.id)}</span><span class="sd-cu">${esc(p.cust)}${p.sub ? ', ' + esc(p.sub) : ''}</span>
          ${p.crit ? `<span class="tag t-crit">${esc(p.status)}</span>` : `<span class="sd-status">${esc(p.status)}</span>`}</div>
        <p>${esc(p.remarks)}</p>
        ${acts.length || dates.length ? `<div class="sd-meta">${acts.map(a => `<div><b>Action (${a.owners.join(' + ')}):</b> ${esc(a.text)}${done[a.i] ? ' ✓' : ''}</div>`).join('')}${dates.map(e => `<div><b>${e.when}:</b> ${esc(e.text)}</div>`).join('')}</div>` : ''}
      </article>`;
    }).join('');
  $('#drawer').classList.add('wide', 'open'); $('#backdrop').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false'); $('#drawer').setAttribute('aria-label', STAGES[s].name + ' projects');
  $('#drawer').scrollTop = 0; $('#dx').focus();
}
function closeDrawer() { $('#drawer').classList.remove('open'); $('#backdrop').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); }
document.addEventListener('click', e => {
  if (e.target.closest('input,label,.nav,.dots')) return;
  const o = e.target.closest('[data-open]'); if (o) openDrawer(o.dataset.open);
});
$('#dx').addEventListener('click', closeDrawer); $('#backdrop').addEventListener('click', closeDrawer);
