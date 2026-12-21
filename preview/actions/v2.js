/* Second round of Actions previews: shared team list, headline sentence and priority switch. Needs act.js first. */
const shortTeam = t => t === 'all' ? 'All teams' : t.replace(' (ME/EE/SW)', '');
const openOf = team => ofTeam(team).filter(t => !t.done);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// teams as a plain list: name, open actions, and a red count when something is overdue
function teamList(el, cur, pick, vertical = true) {
  el.className = vertical ? 'trail' : 'ttabs';
  el.innerHTML = ['all', ...TEAMS].map(t => {
    const o = openOf(t), od = o.filter(isOver).length;
    return `<button data-t="${esc(t)}" aria-pressed="${t === cur}"><span>${esc(shortTeam(t))}</span><em>${o.length}</em>${od ? `<i title="${od} overdue">${od}</i>` : ''}</button>`;
  }).join('') + (vertical ? '' : '<b class="ul"></b>');
  const mark = () => { if (vertical) return; const b = $('[aria-pressed=true]', el), u = $('.ul', el); u.style.left = b.offsetLeft + 'px'; u.style.width = b.offsetWidth + 'px'; };
  $$('button', el).forEach(b => b.onclick = () => { $$('button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); mark(); pick(b.dataset.t); });
  requestAnimationFrame(mark);
}
// the headline: the week's numbers as one sentence, numbers counting up
function headline(el, team) {
  const k = kpis(team), who = team === 'all' ? 'Across all teams there' : esc(shortTeam(team));
  const verb = team === 'all' ? (k.over === 1 ? ' is' : ' are') : ' has';
  el.innerHTML = `<p class="hl">${who}${verb} ${k.over ? `<b class="r"><em data-n="${k.over}">0</em> overdue</b>` : '<b class="g">nothing overdue</b>'} and <b class="o"><em data-n="${k.high}">0</em> high-priority</b> ${k.high === 1 ? 'action' : 'actions'} due by ${WD(WEEK[6])} ${DM(WEEK[6])}.</p>
    <p class="hl2">${plural(k.all, 'action is', 'actions are')} due this week in all; <b>${k.done} of ${k.total}</b> are done.</p>`;
  $$('em[data-n]', el).forEach((e, i) => countUp(e, +e.dataset.n, 150 + i * 150));
}
// a two-way switch with a sliding thumb
function prioSwitch(el, high, cb) {
  el.className = 'psw';
  el.innerHTML = `<b class="th"></b><button data-h="1" aria-pressed="${high}">High priority</button><button data-h="0" aria-pressed="${!high}">All priorities</button>`;
  const place = () => { const b = $('[aria-pressed=true]', el), th = $('.th', el); th.style.left = b.offsetLeft + 'px'; th.style.width = b.offsetWidth + 'px'; };
  $$('button', el).forEach(b => b.onclick = () => { $$('button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); place(); cb(b.dataset.h === '1'); });
  requestAnimationFrame(place);
}
// one task in words, for tooltips and detail boxes
function detail(t) {
  return `<div class="dt-f">${flag(t)} ${typeTag(t)}</div><b class="dt-t">${esc(t.title)}</b>
    <dl><dt>Person</dt><dd>${esc(t.pic)}</dd><dt>Project</dt><dd><a href="#">${t.pid}</a></dd><dt>Phase</dt><dd>${esc(t.ph)}</dd>${t.disc ? `<dt>Discipline</dt><dd>${t.disc}</dd>` : ''}<dt>Due</dt><dd>${DMY(t.due)}</dd><dt>Priority</dt><dd>${PRI[t.pri].name}</dd></dl>`;
}
const SHADE = t => isOver(t) ? 'var(--late)' : PRI[t.pri].c;
