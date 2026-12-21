/* Shared helpers for the four previews. Data comes from ../../js/data.js (PHASES, PIPELINE). */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const fmt = t => `${String(t.getUTCDate()).padStart(2, '0')} ${MON[t.getUTCMonth()]} ${String(t.getUTCFullYear()).slice(2)}`;
  const N = PHASES.length;
  const shipped = p => p.done >= N;
  const statusOf = p => shipped(p) ? 'shipped' : p.status;
  const kindOf = (p, i) => i < p.done ? 'done' : i === p.done ? 'act' : 'todo';
  const planned = p => new Date(day(p.forecast).getTime() - p.slip * 864e5);   // slip = forecast minus planned
  const slipTxt = p => (p.slip > 0 ? '+' : p.slip < 0 ? '−' : '') + Math.abs(p.slip) + 'd';
  const ST = { ontrack: 'On track', risk: 'At risk', delayed: 'Delayed', shipped: 'Shipped' };
  const COL = { ontrack: '#0b7a20', risk: '#8f5c00', delayed: '#ab2226', shipped: '#0b7a20', done: '#c5cad3' };
  const TINT = { ontrack: '#d3ecd8', risk: '#f5e4c3', delayed: '#f6d5d7', shipped: '#d3ecd8' };
  const EMPTY = { active: 'No active projects.', ontrack: 'No projects on track right now.', risk: 'No projects at risk right now.', delayed: 'No delayed projects right now.', shipped: 'No shipped projects yet.' };

  // the shared page head: top bar, title, filters, tools, an empty stage and the preview switcher
  function frame(letter) {
    document.body.insertAdjacentHTML('afterbegin', `
<header class="cv-top cv-bar" style="--ink:#0f2c5e;--ink2:#55637d">
  <div class="cv-brand"><img src="../../images/nsw-logo-bar.png" alt="NSW Automation" width="969" height="200"></div>
  <nav class="cv-links"><button>Overview</button><button aria-current="page">Phases</button><button>Actions</button><button>Dates</button></nav>
  <div class="cv-acts"><button class="cv-loginbtn" type="button">Login</button></div>
</header>
<main class="pg">
  <header class="ph-head">
    <h1 class="ph-title">Projects by phase</h1>
    <p class="ph-sub">Every project with the status of each phase. Slip is forecast minus planned delivery, in days.</p>
  </header>
  <div class="ph-bar">
    <div class="ph-filters" id="phFilters" role="group" aria-label="Show projects">
      <i class="ph-pill" id="phPill" aria-hidden="true"></i>
      <button data-f="active" aria-pressed="true">All active</button>
      <button data-f="ontrack" aria-pressed="false">On track</button>
      <button data-f="risk" aria-pressed="false">At risk</button>
      <button data-f="delayed" aria-pressed="false">Delayed</button>
      <button data-f="shipped" aria-pressed="false">Shipped</button>
    </div>
    <div class="ph-tools"><button id="phExpand">Expand all</button><button id="phCollapse">Collapse all</button></div>
  </div>
  <section class="stage" id="stage"><div class="ph-empty" id="phEmpty" hidden></div></section>
</main>
<nav class="pv-switch">Design ${['a', 'b', 'c', 'd'].map((k, i) => `<a href="${k}.html"${k === letter ? ' aria-current="page"' : ''}>${['A Metro', 'B Towers', 'C Dials', 'D 3D track'][i]}</a>`).join('')}</nav>`);
    const pill = $('#phPill'), btns = [...document.querySelectorAll('#phFilters button')];
    let filter = 'active'; const subs = [];
    const movePill = () => { const b = btns.find(x => x.dataset.f === filter); if (b && b.offsetWidth) { pill.style.transform = `translateX(${b.offsetLeft}px)`; pill.style.width = b.offsetWidth + 'px'; } };
    $('#phFilters').addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (!b || b.dataset.f === filter) return;
      filter = b.dataset.f; btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); movePill();
      const L = PIPELINE.filter(p => match(p, filter)), em = $('#phEmpty');
      em.hidden = L.length > 0; em.innerHTML = L.length ? '' : `<div><b>${EMPTY[filter]}</b>Choose another filter to see the rest.</div>`;
      subs.forEach(f => f(L, filter));
    });
    movePill(); addEventListener('resize', movePill); if (document.fonts) document.fonts.ready.then(movePill);
    return {
      stage: $('#stage'),
      onFilter: f => subs.push(f),            // f(visibleProjects, filterKey)
      onExpand: f => $('#phExpand').addEventListener('click', f),
      onCollapse: f => $('#phCollapse').addEventListener('click', f),
      visible: () => PIPELINE.filter(p => match(p, filter))
    };
  }
  const match = (p, f) => f === 'active' ? !shipped(p) : statusOf(p) === f;

  window.PH = { $, esc, RM, day, fmt, N, shipped, statusOf, kindOf, planned, slipTxt, ST, COL, TINT, frame, match };
})();
