/* Page 3, Dates: the periods as lanes in 3D, and the list without 3D. */

/* ============ 3 · dates: the deck's six periods as lanes on the floor; each date is a card in its period ============ */
// Many dates have no exact day ("Late Dec", "3rd week"), so a period is the finest place a date is shown,
// and each card says the date exactly as the deck does.
(function () {
  const sec = $('.slide.dates'), canvas = $('#d3d'), cardEl = $('#dtCard'), tip = $('#dtTip'), keysEl = $('#dtKeys');
  const STILL = RM || /[?&]still\b/.test(location.search);
  const KINDS = {
    ship: { n: 'Ship', c: '#008a17', many: 'shipments', one: 'shipment' },
    arrive: { n: 'Arrival', c: '#f69320', many: 'arrivals', one: 'arrival' },
    due: { n: 'Deadline', c: '#1f5bbd', many: 'deadlines', one: 'deadline' },
    slip: { n: 'Slipped', c: '#13a0a8', many: 'slipped dates', one: 'slipped date' },
    missed: { n: 'Missed', c: '#dc3c3d', many: 'missed dates', one: 'missed date' },
    hold: { n: 'On hold', c: '#9ea8b8', many: 'on hold', one: 'on hold' },
  };
  // each type's icon: simple white line drawings on a 24-unit grid, shown in a round badge of the type's colour
  const ICON = {
    ship: 'M3 6h10v10H3z M13 9h4l3 3.5V16h-7 M8.8 17.5a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 1 1 3.6 0 M18.3 17.5a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 1 1 3.6 0',
    arrive: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9',
    due: 'M6 21V4 M6 4h11l-2.5 4 2.5 4H6',
    slip: 'M4 18c0-6 4-10 10-10h5 M15 4l4 4-4 4',
    missed: 'M12 5v9 M12 19v.01',
    hold: 'M9 6v12 M15 6v12',
  };
  const badge = (k, c) => `<i class="dt-ico" style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></i>`;
  const EV = AGENDA.flatMap((g, gi) => g.items.map(e => ({ ...e, g: g.g, gi, k: g.g === 'On hold' ? 'hold' : e.k })));
  EV.forEach((e, i) => { e.i = i; });
  const code = e => e.pid.split(' / ')[0] + (e.pid.includes(' / ') ? '+' : '');
  const whenLong = e => e.k === 'hold' ? 'On hold for 3 months' : e.when === 'Today' ? 'Today' : e.when === 'By Fri' ? 'By Friday, 11 Dec' : e.when;
  let scene = null, cur = null, only = null, per = null;
  const shown = () => EV.filter(e => (!only || e.k === only) && (per == null || e.gi === per)).map(e => e.i);

  keysEl.innerHTML = Object.entries(KINDS).map(([k, v]) => `<button class="dt-key" data-k="${k}" style="--c:${v.c}" aria-pressed="false">${badge(k, v.c)}${v.n}<b>${EV.filter(e => e.k === k).length}</b></button>`).join('');
  function refresh() {
    keysEl.classList.toggle('only', !!only);
    [...keysEl.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === only)));
    if (scene) scene.counts();
  }

  function renderCard(flip) {
    const e = EV[cur], p = byId[e.pid], K = KINDS[e.k], L = shown(), k = L.indexOf(cur);
    $('#dtPos').textContent = `${k + 1} / ${L.length}`;
    cardEl.style.setProperty('--c', K.c);
    cardEl.setAttribute('aria-label', `${K.n}, ${whenLong(e)}, ${e.pid}`);
    cardEl.innerHTML = `
      <div class="ad-top"><span class="dd-kind">${badge(e.k, K.c)}${K.n}</span><span class="dd-when">${esc(whenLong(e))}</span></div>
      <h3 class="ad-task">${esc(e.text)}</h3>
      ${e.wasT ? `<div class="dd-moved"><s>${esc(e.wasT)}</s><span aria-hidden="true">→</span><b>${esc(e.when)}</b></div>` : ''}
      <dl class="ad-facts">
        <div><dt>Project</dt><dd>${esc(e.pid)}${p && p.crit ? '<span class="ad-crit">Critical</span>' : ''}</dd></div>
        ${p ? `<div><dt>Customer</dt><dd>${esc(p.cust)}</dd></div>
        <div><dt>Stage</dt><dd><i style="--c:${STAGES[p.stage].c}"></i>${STAGES[p.stage].name}</dd></div>` : ''}
      </dl>
      <button class="dd-open" data-open="${esc(e.pid)}">Project details</button>`;
    if (flip) { cardEl.classList.remove('flip'); void cardEl.offsetWidth; cardEl.classList.add('flip'); }
  }
  function open(i) {
    if (i == null || !EV[i]) return;
    const same = cur === i; cur = i;
    sec.classList.add('detail'); renderCard(!same);
    if (scene) scene.focus(i);
  }
  function close() { if (cur == null) return; cur = null; sec.classList.remove('detail'); if (scene) scene.focus(null); }
  function step(dir) { if (cur == null) return; const L = shown(), k = L.indexOf(cur); open(L[(k + dir + L.length) % L.length]); }
  function setOnly(k) { only = only === k ? null : k; if (cur != null && only && EV[cur].k !== only) close(); refresh(); if (cur != null) renderCard(false); }
  // one period, zoomed in: its cards rise into a grid big enough to read; the title says which period
  const allBtn = $('#dtAll'), titleEl = $('#dtTitle'), pnav = $('#dtPnav'), TITLE = titleEl.innerHTML;
  function periodHead() {
    const on = per != null;
    allBtn.hidden = pnav.hidden = !on;
    sec.classList.toggle('in-period', on);
    if (!on) { titleEl.innerHTML = TITLE; return; }
    const [nm, sub] = AGENDA[per].g.split(' · '), n = EV.filter(e => e.gi === per).length;
    titleEl.innerHTML = `${esc(nm)}<small>${sub ? esc(sub) + ', ' : ''}${n} ${n === 1 ? 'date' : 'dates'}</small>`;
    $('#dtPPos').textContent = `${per + 1} / ${AGENDA.length}`;
    $('#dtPPrev').disabled = per === 0; $('#dtPNext').disabled = per === AGENDA.length - 1;
  }
  function openPeriod(k) {
    if (!scene || !AGENDA[k]) return;
    close();
    if (per === k) return;
    per = k; periodHead(); scene.period(k);
  }
  function closePeriod() { close(); if (per == null) return; per = null; periodHead(); if (scene) scene.period(null); }
  function stepPeriod(d) { if (per != null && AGENDA[per + d]) openPeriod(per + d); }
  allBtn.addEventListener('click', closePeriod);
  $('#dtPPrev').addEventListener('click', () => stepPeriod(-1));
  $('#dtPNext').addEventListener('click', () => stepPeriod(1));

  keysEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) setOnly(b.dataset.k); });
  $('#dtBack').addEventListener('click', close);
  $('#dtPrev').addEventListener('click', () => step(-1));
  $('#dtNext').addEventListener('click', () => step(1));
  if (!STILL) {
    cardEl.addEventListener('pointermove', e => {
      const r = cardEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cardEl.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); cardEl.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
    });
    cardEl.addEventListener('pointerleave', () => { cardEl.style.setProperty('--ry', '0deg'); cardEl.style.setProperty('--rx', '0deg'); });
  }
  window.datesKey = e => {
    if (!sec.classList.contains('on')) return false;
    if (cur != null) {
      if (e.key === 'Escape' || e.key === 'Backspace') { close(); return true; }
      if (e.key === 'ArrowRight') { step(1); return true; }
      if (e.key === 'ArrowLeft') { step(-1); return true; }
      return false;
    }
    if (per != null) {
      if (e.key === 'Escape' || e.key === 'Backspace') { closePeriod(); return true; }
      if (e.key === 'ArrowRight') { stepPeriod(1); return true; }
      if (e.key === 'ArrowLeft') { stepPeriod(-1); return true; }
    }
    // 1-6: straight to a period
    if (scene && /^[1-9]$/.test(e.key) && AGENDA[+e.key - 1] && !document.body.classList.contains('presenting')) { openPeriod(+e.key - 1); return true; }
    return false;
  };
  // present mode: one period per key press (null: all periods)
  window.datesPresent = { period(k) { ensure3D(); close(); if (k != null) openPeriod(k); else closePeriod(); } };
  refresh();

  // the 3D scene is built once the first page's opening has played (or sooner, as soon as anyone heads this way)
  const build3D = () => {
    try { if (window.THREE) scene = build(); } catch (err) { console.warn('Dates 3D not available', err); scene = null; }
    if (!scene) sec.classList.add('no3d');
    refresh();
  };
  const ensure3D = window.THREE ? afterOpening(build3D, 3300) : build3D;
  if (!window.THREE) ensure3D();

  // The scene, in the first page's style: lavender room and warm sun, over a clean loading-bay floor.
  // Six lanes, one per period, left to right in time; a lane is as long as its list of dates.
  function build() {
    const T = THREE;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if (renderer.debug) renderer.debug.checkShaderErrors = false;   // checking makes the browser wait for each shader to finish compiling
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const sc = new T.Scene();
    sc.background = new T.Color('#e8edf4');
    sc.fog = new T.Fog('#e8edf4', 45, 110);
    const cam = new T.PerspectiveCamera(30, 1, .5, 400);

    sc.add(new T.HemisphereLight('#ffffff', '#d2dbe9', 1.8));
    const sun = new T.DirectionalLight('#ffe7cc', 2.3);
    sun.position.set(-12, 24, 14); sun.target.position.set(0, 0, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 80 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    sc.add(sun, sun.target);

    function rbox(w, h, d, r, seg = 3) {
      const s = new T.Shape(), e = 1e-5, rr = r - e;
      s.absarc(e, e, e, -Math.PI / 2, -Math.PI, true);
      s.absarc(e, h - rr * 2, e, Math.PI, Math.PI / 2, true);
      s.absarc(w - rr * 2, h - rr * 2, e, Math.PI / 2, 0, true);
      s.absarc(w - rr * 2, e, e, 0, -Math.PI / 2, true);
      const g = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSegments: seg * 2, steps: 1, bevelSize: rr, bevelThickness: r, curveSegments: seg });
      g.center();
      return g;
    }
    function pillGeo(w, h, d) {
      const r = h / 2, s = new T.Shape();
      s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2);
      const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 18 });
      g.translate(0, 0, -d / 2); return g;
    }
    const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
    const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
    const F = '"Segoe UI Variable Text", "Segoe UI", sans-serif', FD = '"Segoe UI Variable Display", "Segoe UI", sans-serif';
    function tex(cv) { const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; return x; }
    function canvas2d(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); return [cv, c && c.fillText ? c : null]; }
    function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    const fit = (c, text, max, size, weight, face = F) => { let s = size; do { c.font = `${weight} ${s}px ${face}`; } while (c.measureText(text).width > max && --s > 10); return s; };
    function wrap(c, text, max, lines) {
      const out = []; let ln = '';
      for (const w of text.split(' ')) { const t = ln ? ln + ' ' + w : w; if (c.measureText(t).width > max && ln) { out.push(ln); ln = w; } else ln = t; }
      if (ln) out.push(ln);
      if (out.length > lines) { out.length = lines; let l = out[lines - 1]; while (l && c.measureText(l + '…').width > max) l = l.slice(0, -1); out[lines - 1] = l.trimEnd() + '…'; }
      return out;
    }

    /* ---- the floor's surface: pale terrazzo, small chips of grey, blue, white and a few of the logo orange ---- */
    const FL = { c: '#eef0f3', rough: .3, tu: 4, px: 1024, env: .35 };
    const tileTex = (cv, srgb) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; t.repeat.set(240 / FL.tu, 240 / FL.tu); return t; };
    const baseM = mat('#ffffff', FL.rough, { map: tileTex(terrazzoTile(FL.px, FL.c), true) });
    const base = new T.Mesh(new T.PlaneGeometry(240, 240), baseM);
    base.rotation.x = -Math.PI / 2; base.receiveShadow = true; sc.add(base);
    // the polished floor mirrors a soft, bright room (see softRoomEnv)
    baseM.envMap = softRoomEnv(renderer); baseM.envMapIntensity = FL.env;
    const m4 = new T.Matrix4();   // shared scratch matrix

    /* ---- the lanes ---- */
    const LW = 2.7, LP = 3.15, CWd = 2.3, CDp = 1.0, CT = .03, GAP = .12, ZB = -4.4, LH = .22;
    const laneX = k => (k - (AGENDA.length - 1) / 2) * LP;
    // a lane's places: its dates, plus a dashed "was here" mark for a date that slipped out of it
    const lanes = AGENDA.map((g, k) => ({ g, k, slots: EV.filter(e => e.gi === k).map(e => ({ e })), bump: -1e9 }));
    EV.filter(e => e.wasG != null).forEach(e => { const S = lanes[e.wasG].slots; S.splice(Math.min(e.wasPos, S.length), 0, { e, ghost: true }); });
    const slotZ = j => ZB + .5 + j * (CDp + GAP) + CDp / 2;
    const DEPTH = n => .5 + n * (CDp + GAP) + .32;
    const maxD = Math.max(...lanes.map(L => DEPTH(L.slots.length)));

    /* ---- the paint on the floor: a clean dispatch area, like a loading bay ----
       painted lines mark out one bay per period, a striped strip runs along the dock edge behind the signs,
       and a dashed walkway crosses in front. The overdue bay is tinted red, on hold grey. */
    {
      const COLS = 10, SW = COLS * LP, Z0 = ZB - 4.5, SD = 30, U = 56;     // U: canvas pixels per unit
      const [fcv, fc] = canvas2d(Math.round(SW * U), Math.round(SD * U));
      if (fc) {
        const X = x => (x + SW / 2) * U, Z = z => (z - Z0) * U, Wc = SW * U, Hc = SD * U;
        fc.clearRect(0, 0, Wc, Hc);   // the paint only: the surface shows through everywhere else
        const bay0 = ZB - .35, bay1 = ZB + maxD + .45, L0 = laneX(0) - LP / 2, L1 = laneX(AGENDA.length - 1) + LP / 2;
        // the overdue and on-hold bays carry their colour on the floor
        AGENDA.forEach((g, k) => {
          const tint = k === 0 ? 'rgba(220,60,61,.06)' : g.g === 'On hold' ? 'rgba(110,125,150,.07)' : null;
          if (tint) { fc.fillStyle = tint; fc.fillRect(X(laneX(k) - LP / 2), Z(bay0), LP * U, Z(bay1) - Z(bay0)); }
        });
        const PAINT = orange3D(1.1), LINE = .075 * U;   // the logo orange, as it shows on the lit floor
        fc.fillStyle = PAINT;
        // the bay lines: one between each pair of periods and one at each end, with a short foot at the front
        for (let k = 0; k <= AGENDA.length; k++) {
          const x = X(laneX(k) - LP / 2);
          fc.fillRect(x - LINE / 2, Z(bay0), LINE, Z(bay1) - Z(bay0));
          fc.fillRect(x - .35 * U, Z(bay1) - LINE, .7 * U, LINE);
        }
        // the dock edge behind the signs: diagonal stripes, softly painted
        const d0 = Z(ZB - 1.55), d1 = Z(ZB - .7);
        fc.save(); fc.beginPath(); fc.rect(X(L0 - .6), d0, X(L1 + .6) - X(L0 - .6), d1 - d0); fc.clip();
        fc.fillStyle = 'rgba(255,255,255,.75)'; fc.fillRect(X(L0 - .6), d0, X(L1 + .6) - X(L0 - .6), d1 - d0);
        fc.fillStyle = PAINT;
        for (let x = X(L0 - 2); x < X(L1 + 2); x += .5 * U) { fc.beginPath(); fc.moveTo(x, d1); fc.lineTo(x + .25 * U, d1); fc.lineTo(x + .25 * U + (d1 - d0), d0); fc.lineTo(x + (d1 - d0), d0); fc.closePath(); fc.fill(); }
        fc.restore();
        fc.fillStyle = 'rgba(15,44,94,.18)'; fc.fillRect(X(L0 - .6), d1, X(L1 + .6) - X(L0 - .6), 2);
        // the walkway in front of the bays: two dashed lines
        fc.fillStyle = PAINT;
        [bay1 + .7, bay1 + 2.1].forEach(z => { for (let x = L0 - 2.5; x < L1 + 2.5; x += .9) fc.fillRect(X(x), Z(z) - LINE / 2, .5 * U, LINE); });
      }
      const ftex = tex(fcv); ftex.anisotropy = 16;
      // a see-through layer just above the surface; drawn first of the see-through things, so trails and marks show over it
      const face = new T.Mesh(new T.PlaneGeometry(SW, SD), mat('#ffffff', FL.rough, { map: ftex, transparent: true, depthWrite: false }));
      face.rotation.x = -Math.PI / 2; face.position.set(0, .004, Z0 + SD / 2); face.receiveShadow = true; face.renderOrder = -1; sc.add(face);
    }
    const signGeo = pillGeo(2.4, .64, .07), postGeo = new T.CylinderGeometry(.035, .035, 1, 10), signFace = new T.PlaneGeometry(2.4, .64);
    const postM = mat('#ffffff', .5);
    function drawSign(L) {
      const c = L.c; if (!c) return;
      const n = L.slots.filter(s => !s.ghost && (!only || s.e.k === only)).length;
      let [nm, sub] = L.g.g.split(' · '); const y = /^(\w+) (\d{4})$/.exec(nm); if (y) { nm = y[1]; sub = y[2]; }
      c.clearRect(0, 0, 640, 172);
      c.fillStyle = '#ffffff'; rrect(c, 0, 0, 640, 172, 86); c.fill();
      c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#0f2c5e';
      fit(c, nm, 400, 58, 700, FD); c.fillText(nm, 56, sub ? 68 : 88);
      if (sub) { c.font = `500 38px ${F}`; c.fillStyle = '#6a7891'; c.fillText(sub, 56, 120); }
      c.fillStyle = L.k === 0 && n ? '#dc3c3d' : n ? '#0f2c5e' : '#c7cfdb'; c.beginPath(); c.arc(552, 86, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = `700 62px ${FD}`; c.fillText(String(n), 552, 90);
      if (L.tex) L.tex.needsUpdate = true;
    }
    lanes.forEach((L, k) => {
      const d = DEPTH(L.slots.length), geo = rbox(LW, LH, d, .1); geo.translate(0, 0, d / 2);
      // the lane itself is not drawn: the cards lie straight on its painted bay; this unseen box is only
      // what the mouse finds when it points at the bay (hover lifts the sign, a click opens the period)
      L.mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
      L.mesh.userData = { L };
      L.mesh.position.set(laneX(k), LH / 2, ZB); sc.add(L.mesh);
      // the sign at the back of the lane: the period and how many dates are in it
      L.sg = new T.Group(); L.sg.position.set(laneX(k), 0, ZB - .05); sc.add(L.sg);
      const post = shadowy(new T.Mesh(postGeo, postM)); post.scale.y = 1.17; post.position.y = 1.17 / 2; L.sg.add(post);
      const board = new T.Group(); board.position.y = 1.37; board.rotation.x = -.42; L.sg.add(board);
      board.add(shadowy(new T.Mesh(signGeo, mat('#ffffff', .5, { emissive: '#ffffff', emissiveIntensity: .25 }))));
      [L.cv, L.c] = canvas2d(640, 172); L.tex = tex(L.cv); drawSign(L);
      const face = new T.Mesh(signFace, new T.MeshBasicMaterial({ map: L.tex, transparent: true, toneMapped: false }));
      face.position.z = .057; board.add(face);
      board.children.forEach(m => { m.userData = { L }; });
      L.board = board;
      L.t = { v: 0 }; L.s = { v: 0 }; L.f = 0; L.h = 0;
    });

    // today: a thin line on the floor between the overdue lane and this week, with its own small sign
    const nowG = new T.Group(); nowG.position.set((laneX(0) + laneX(1)) / 2, 0, 0); sc.add(nowG);
    const nowLineM = new T.MeshBasicMaterial({ color: '#0f2c5e', transparent: true, opacity: .7 });
    const nowLine = new T.Mesh(new T.BoxGeometry(.05, .02, maxD + .3), nowLineM); nowLine.position.set(0, .02, ZB + (maxD + .3) / 2 - .3); nowG.add(nowLine);
    const [ncv, nc] = canvas2d(240, 120);
    if (nc) { nc.fillStyle = '#0f2c5e'; rrect(nc, 0, 0, 240, 120, 60); nc.fill(); nc.fillStyle = '#fff'; nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.font = `700 52px ${FD}`; nc.fillText('Today', 120, 62); }
    const nowSign = new T.Mesh(new T.PlaneGeometry(.75, .375), new T.MeshBasicMaterial({ map: tex(ncv), transparent: true, toneMapped: false }));
    nowSign.position.set(0, 1.85, ZB - .35); nowSign.rotation.x = -.42; nowG.add(nowSign);
    const nowPost = new T.Mesh(postGeo, mat('#0f2c5e', .5)); nowPost.scale.y = 1.66; nowPost.position.set(0, .83, ZB - .3); nowPost.castShadow = true; nowG.add(nowPost);
    const nowT = { v: 0 };

    /* ---- the dates: standing tags. Each is a stiff white tag standing in its bay on a small foot of its type's colour,
       leaning back a little so it faces you; the face has its type's colour round the edge and a round badge with the type's icon ---- */
    // the tag's face: white, with a touch of shade toward the foot, and a line of the type's colour all round
    function paper(c, W, H, col, lw) {
      c.fillStyle = '#fdfdff'; c.fillRect(0, 0, W, H);
      const sh = c.createLinearGradient(0, H * .5, 0, H); sh.addColorStop(0, 'rgba(15,44,94,0)'); sh.addColorStop(1, 'rgba(15,44,94,.06)');
      c.fillStyle = sh; c.fillRect(0, 0, W, H);
      if (!c.stroke) return;
      c.strokeStyle = col; c.lineWidth = lw; rrect(c, lw / 2 + 2, lw / 2 + 2, W - lw - 4, H - lw - 4, lw * 3); c.stroke();
    }
    // the type's badge: a circle of its colour with the white icon inside
    function drawBadge(c, k, cx, cy, r) {
      c.fillStyle = KINDS[k].c; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      if (typeof Path2D === 'undefined' || !c.stroke) return;
      const s = r * 1.2 / 24;
      c.save(); c.translate(cx - 12 * s, cy - 12 * s); c.scale(s, s);
      c.strokeStyle = '#ffffff'; c.lineWidth = k === 'missed' ? 3 : 2.2; c.lineCap = c.lineJoin = 'round';
      c.stroke(new Path2D(ICON[k])); c.restore();
    }
    const unit = rbox(1, 1, 1, .08, 2), topGeo = new T.PlaneGeometry(1, 1); topGeo.rotateX(-Math.PI / 2);
    // the tag: its printed face covers nearly all of it. TAGH: its height; TILT: how far it stands up from the floor
    // (90° is upright; at 65° it leans back toward the camera's line of sight, so it reads without hiding the tag behind);
    // FOOT: the height of its coloured foot; TT: its thickness
    const PV = (/[?&]pv=(\w+)/.exec(location.search) || [])[1] || '';   // TEMP: tag forms
    const PAPER = '#fdfdff', PX = .97, PZ = .95, TAGH = .9, TILT = (PV === 'carton' ? 8 : 65) * Math.PI / 180, FOOT = .1, TT = PV === 'keycap' ? .2 : .05;
    function drawCard(e) {
      const [cv, c] = canvas2d(512, Math.round(512 * (TAGH * PZ) / (CWd * PX))); if (!c) return cv;
      const W = cv.width, H = cv.height;
      paper(c, W, H, KINDS[e.k].c, 11); drawBadge(c, e.k, 50, 46, 28);
      c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#0f2c5e';
      fit(c, e.when, 220, 58, 700, FD); c.fillText(e.when, 92, 66);
      c.textAlign = 'right'; c.fillStyle = '#566683'; fit(c, code(e), 160, 38, 700, F); c.fillText(code(e), W - 22, 64);
      c.textAlign = 'left'; c.fillStyle = '#2f4466'; c.font = `500 37px ${F}`;
      wrap(c, e.text, W - 44, 2).forEach((ln, k) => c.fillText(ln, 24, 120 + k * 44));
      return cv;
    }
    // the same date, zoomed in: when, what type, the whole description, project and customer
    const PW = 3.4, PDp = 1.9, PG = .34;
    function drawBig(e) {
      const [cv, c] = canvas2d(768, Math.round(768 * (PDp * PZ) / (PW * PX))); if (!c) return cv;
      const W = cv.width, H = cv.height, K = KINDS[e.k], p = byId[e.pid] || byId[e.pid.split(' / ')[0]];
      paper(c, W, H, K.c, 11);
      c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      // the type, top right: a tinted pill with the type's colour
      c.font = `600 32px ${F}`; const kw = c.measureText(K.n).width, kx = W - 34 - kw - 66;
      c.fillStyle = K.c + '1f'; rrect(c, kx, 40, kw + 66, 54, 27); c.fill();
      c.fillStyle = K.c; c.beginPath(); c.arc(kx + 28, 67, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0f2c5e'; c.fillText(K.n, kx + 48, 78);
      drawBadge(c, e.k, 72, 66, 38);
      c.fillStyle = '#0f2c5e'; fit(c, e.when, kx - 150, 66, 700, FD); c.fillText(e.when, 128, 90);
      if (e.wasT) {   // a slipped date keeps its old date beside the new one, struck through
        const x = 128 + c.measureText(e.when).width + 22;
        c.font = `500 32px ${F}`; c.fillStyle = '#8794aa'; c.fillText(e.wasT, x, 86);
        c.fillRect(x - 2, 74, c.measureText(e.wasT).width + 4, 3);
      }
      c.fillStyle = '#2f4466'; c.font = `500 41px ${F}`;
      wrap(c, e.text, W - 68, 3).forEach((ln, k) => c.fillText(ln, 34, 156 + k * 51));
      c.fillStyle = '#e4e9f1'; c.fillRect(34, H - 104, W - 68, 2);
      let x = 34;
      c.fillStyle = '#0f2c5e'; fit(c, e.pid, 400, 38, 700, F); c.fillText(e.pid, x, H - 42); x += c.measureText(e.pid).width + 18;
      if (p) { c.fillStyle = '#566683'; c.font = `500 38px ${F}`; c.fillText(p.cust, x, H - 42); }
      if (p && p.crit) {
        // the same "Critical" mark as the Actions notes: a pale red pill with a red dot
        c.font = `700 27px ${F}`; const cw = c.measureText('Critical').width + 56;
        c.fillStyle = '#fdeeee'; rrect(c, W - 34 - cw, H - 80, cw, 46, 23); c.fill();
        c.fillStyle = '#dc3c3d'; c.beginPath(); c.arc(W - 34 - cw + 22, H - 57, 8, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#a8211f'; c.textAlign = 'left'; c.fillText('Critical', W - 34 - cw + 38, H - 47);
      }
      return cv;
    }
    function drawGhost(e) {
      const [cv, c] = canvas2d(512, Math.round(512 * CDp / CWd)); if (!c) return cv;
      const W = cv.width, H = cv.height;
      c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(19, 160, 168, .07)'; rrect(c, 6, 6, W - 12, H - 12, 26); c.fill();
      c.fillStyle = KINDS.slip.c; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      fit(c, e.wasT, 220, 56, 700, FD); c.fillText(e.wasT, 34, 86);
      const tw = c.measureText(e.wasT).width; c.fillRect(30, 66, tw + 8, 5);   // struck through: the old date
      c.font = `600 36px ${F}`; c.fillText(`${code(e)} moved to ${e.when}`, 34, 160);
      return cv;
    }
    const blocks = EV.map(e => ({ e }));
    const GREY = new T.Color('#b6bfcd');
    // rounded-rectangle path, for the moving dashed outline of a "was here" mark
    function rrPath(w, h, r) {
      const a = w - 2 * r, b = h - 2 * r, q = Math.PI * r / 2, hw = w / 2, hh = h / 2;
      return { L: 2 * a + 2 * b + 4 * q, r, S: [
        [0, -hw + r, hh, 0, a], [1, hw - r, hh - r, Math.PI / 2, q], [0, hw, hh - r, -Math.PI / 2, b], [1, hw - r, -hh + r, 0, q],
        [0, hw - r, -hh, Math.PI, a], [1, -hw + r, -hh + r, -Math.PI / 2, q], [0, -hw, -hh + r, Math.PI / 2, b], [1, -hw + r, hh - r, Math.PI, q]] };
    }
    function rrAt(P, t) {
      let d = t * P.L;
      for (const [arc, x0, y0, g, len] of P.S) {
        if (d <= len) {
          if (!arc) return [x0 + Math.cos(g) * d, y0 + Math.sin(g) * d, g];
          const th = g - d / P.r; return [x0 + P.r * Math.cos(th), y0 + P.r * Math.sin(th), th - Math.PI / 2];
        }
        d -= len;
      }
      return [P.S[0][1], P.S[0][2], 0];
    }
    const dashGeo = new T.BoxGeometry(1, 1, .01), antPath = rrPath(CWd - .04, CDp - .04, .1);
    const q4 = new T.Matrix4(), qp = new T.Vector3(), qq = new T.Quaternion(), qs = new T.Vector3(.11, .035, 1), zAx = new T.Vector3(0, 0, 1);
    function placeAnts(im, n, t) {
      for (let i = 0; i < n; i++) { const [x, y, g] = rrAt(antPath, ((i / n + t) % 1 + 1) % 1); qq.setFromAxisAngle(zAx, g); qp.set(x, y, 0); q4.compose(qp, qq, qs); im.setMatrixAt(i, q4); }
      im.instanceMatrix.needsUpdate = true;
    }
    const ghosts = [], dotGeo = new T.SphereGeometry(.05, 10, 8);
    lanes.forEach(L => L.slots.forEach((S, j) => {
      const x = laneX(L.k), z = slotZ(j);
      if (S.ghost) {
        const b = blocks[S.e.i], g = new T.Group(); g.position.set(x, .012, z); g.rotation.x = -Math.PI / 2; sc.add(g);
        const pm = new T.MeshBasicMaterial({ map: tex(drawGhost(S.e)), transparent: true, depthWrite: false });
        const plane = new T.Mesh(new T.PlaneGeometry(CWd, CDp), pm); g.add(plane);
        const am = new T.MeshBasicMaterial({ color: KINDS.slip.c, transparent: true, depthWrite: false });
        const N = 30, ants = new T.InstancedMesh(dashGeo, am, N); g.add(ants); placeAnts(ants, N, 0);
        // drawn after the lanes: both are see-through, and a lane drawn later would paint over the mark lying on it
        plane.renderOrder = ants.renderOrder = 2;
        plane.userData = { b };
        ghosts.push({ g, pm, am, ants, N, L, plane });
        b.from = new T.Vector3(x, FOOT * .6, z + .2); b.ghost = g;
      } else {
        // home: the middle of the tag's bottom edge, sitting in its foot
        const b = blocks[S.e.i]; b.L = L; b.home = new T.Vector3(x, FOOT * .6, z + .2);
      }
    }));
    blocks.forEach((b, n) => {
      const K = KINDS[b.e.k];
      b.c0 = new T.Color(PAPER);
      // the tag itself: stiff white, a little glossy, like acrylic
      b.bodyM = mat(PAPER, .35, { emissive: '#ffffff', emissiveIntensity: .15, transparent: true });
      // the printed face is unlit, so its colours show exactly as in the key and the details card
      b.cM = new T.MeshBasicMaterial({ map: tex(drawCard(b.e)), transparent: true, toneMapped: false });
      b.dM = new T.MeshBasicMaterial({ map: tex(drawBig(b.e)), transparent: true, opacity: 0, toneMapped: false });   // unlit: white paper, true colours
      b.body = shadowy(new T.Mesh(unit, b.bodyM));
      b.body.rotation.order = 'YXZ';   // turn about the upright last, so a tag can spin round where it stands
      // the foot it stands in, in its type's colour
      const fc = K.c === ORANGE ? orange3D(1.1) : K.c;
      b.f0 = new T.Color(fc); b.footM = mat(fc, .45, { transparent: true });
      b.foot = shadowy(new T.Mesh(unit, b.footM)); b.foot.scale.set(CWd * .46, FOOT, .3); sc.add(b.foot);
      const face = new T.Mesh(topGeo, b.cM); face.position.y = .52; face.scale.set(PX, 1, PZ);
      const face2 = new T.Mesh(topGeo, b.dM); face2.position.y = .53; face2.scale.set(PX, 1, PZ); face2.renderOrder = 1;
      b.body.add(face, face2); sc.add(b.body);
      b.body.userData = face.userData = face2.userData = { b };
      b.face = face; b.face2 = face2;
      Object.assign(b, { ord: n, op: 1, vis: 1, hov: 0, sel: 0, start: Infinity, hop: Infinity, fl: 0, flT: { v: 0 }, pT: { v: 0 }, pp: new T.Vector3() });
      if (b.from) {
        // the slipped date's way from its old period to its new one: a dotted arc that draws as it travels
        const mid = b.from.clone().add(b.home).multiplyScalar(.5); mid.y = 3.4;
        b.curve = new T.QuadraticBezierCurve3(b.from, mid, b.home);
        b.dotM = new T.MeshBasicMaterial({ color: KINDS.slip.c, transparent: true, depthWrite: false });
        b.dots = new T.InstancedMesh(dotGeo, b.dotM, 34);
        // from the old mark's edge to the card's edge, so no dot sits on either one's writing
        for (let i = 0; i < 34; i++) { m4.makeTranslation(...b.curve.getPoint(.12 + .76 * (i + .5) / 34).toArray()); b.dots.setMatrixAt(i, m4); }
        b.dots.count = 0; sc.add(b.dots);
      }
    });

    /* ---- TEMP: tag forms (?pv=plinth|pallet|carton|keycap): each tag gets a 3D object around it ---- */
    const LIFT = { plinth: .26, pallet: .16, carton: .42 }[PV] || 0;
    const UP = new T.Vector3(0, 1, 0), pv1 = new T.Vector3(), pv2 = new T.Vector3(), pv3 = new T.Vector3();
    const rodGeo = new T.CylinderGeometry(1, 1, 1, 10);
    function between(m, a, c, r) { pv3.subVectors(c, a); const L = pv3.length(); m.position.addVectors(a, c).multiplyScalar(.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(UP, pv3.normalize()); }
    const plinthGeo = (() => {   // a long, low cushion with rounded ends and soft edges
      const w = 2.45, d = .62, r = d / 2, sh = new T.Shape();
      sh.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); sh.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2);
      const g = new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 5, curveSegments: 24 });
      g.rotateX(-Math.PI / 2); g.translate(0, .06, 0); return g;
    })();
    function palletGroup(M) {   // a small pallet: three runners, four deck boards
      const g = new T.Group();
      [-1.05, 0, 1.05].forEach(x => { const m = shadowy(new T.Mesh(rbox(.14, .1, .72, .02), M)); m.position.set(x, .05, 0); g.add(m); });
      [-.29, -.1, .1, .29].forEach(z => { const m = shadowy(new T.Mesh(rbox(2.45, .04, .15, .015), M)); m.position.set(0, .12, z); g.add(m); });
      return g;
    }
    const keyGeo = rbox(1, 1, 1, .22, 3);
    if (PV) blocks.forEach(b => {
      b.propM = mat('#f6f8fb', .45, { transparent: true });
      b.props = new T.Group(); sc.add(b.props);
      if (PV === 'pallet') { b.woodM = mat('#e6d6b8', .7, { transparent: true }); b.pal = palletGroup(b.woodM); b.props.add(b.pal); }
      else if (PV === 'carton') {
        b.box = shadowy(new T.Mesh(rbox(2.5, LIFT, 1.06, .05), b.propM)); b.props.add(b.box);
        b.tape = new T.Mesh(new T.PlaneGeometry(.34, LIFT * .96), b.footM); b.props.add(b.tape);
      } else if (PV === 'keycap') { b.body.geometry = keyGeo; }
      else if (PV === 'plinth') {
        b.cush = shadowy(new T.Mesh(plinthGeo, b.propM)); b.props.add(b.cush);
        b.band = shadowy(new T.Mesh(plinthGeo, b.footM)); b.props.add(b.band);
      }
    });
    // after the tag has moved: the object follows it
    function propTick(b, pm, fl, foot) {
      if (!b.props) return;
      if (PV !== 'keycap') b.foot.visible = false;
      b.props.visible = b.body.visible && pm < .6;
      if (!b.props.visible) return;
      b.propM.opacity = b.footM.opacity; b.propM.color.set('#f6f8fb').lerp(GREY, fl);
      b.body.updateMatrixWorld();
      const P = (x, z, o) => b.body.localToWorld(o.set(x, 0, z));
      if (PV === 'pallet') { b.woodM.opacity = b.footM.opacity; b.woodM.color.set('#e6d6b8').lerp(GREY, fl); b.foot.visible = b.body.visible && pm < .98; b.foot.position.y += LIFT; b.pal.position.set(foot.x, Math.max(0, foot.y - LIFT - FOOT * .1), foot.z - .22); }
      else if (PV === 'carton') {   // the label lies on the lid; a strip of tape in the type's colour down the front
        const y0 = Math.max(0, foot.y - FOOT * .1);
        b.box.position.set(foot.x, y0 + LIFT / 2, foot.z - .43); b.tape.position.set(foot.x, y0 + LIFT / 2, foot.z - .43 + .531);
      }
      else if (PV === 'plinth') {   // a soft cushion under the tag, with a band of the type's colour round its foot
        const y0 = Math.max(0, foot.y - FOOT * .1);
        b.band.position.set(foot.x, y0, foot.z - .2); b.band.scale.set(1.035, .3, 1.12);
        b.cush.position.set(foot.x, y0 + .05, foot.z - .2);
      }
    }

    /* ---- motion ---- */
    const clamp = u => Math.max(0, Math.min(1, u));
    const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const easeOut = u => 1 - Math.pow(1 - u, 3), backOut = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    const tween = (o, to, now, delay, dur, fn) => { o.from = val(o, now); o.to = to; o.start = now + delay * 1000; o.dur = dur * 1000; o.fn = fn; };
    function val(o, now) { if (o.to == null) return o.v; const u = clamp((now - o.start) / o.dur); return o.from + (o.to - o.from) * o.fn(u); }
    let hover = null, lastOnly = null;
    // filtering: the other dates turn over one after another, face down and grey
    function flipAll(now, instant) {
      lastOnly = only;
      blocks.forEach(b => {
        const to = only && b.e.k !== only ? 1 : 0;
        if (instant || STILL) { b.flT.to = null; b.flT.v = to; }
        else if (b.flT.to !== to && !(b.flT.to == null && b.flT.v === to)) tween(b.flT, to, now, b.ord * .03, .55, ease);
      });
    }
    // the opening: the lanes slide out from their signs' side, the signs pop up, the cards drop in one by one,
    // and last the slipped dates hop from where they were to where they are now
    function restart(play = true) {
      const now = performance.now(), fin = STILL ? 1 : 0;
      lanes.forEach(L => { L.t.to = L.s.to = null; L.t.v = L.s.v = fin; L.bump = -1e9; });
      nowT.to = null; nowT.v = fin;
      blocks.forEach(b => { b.hov = b.sel = 0; b.start = b.hop = STILL ? -1e9 : Infinity; });
      flipAll(now, true);
      if (STILL || !play) return;
      off.d = .84;   // the camera starts a little closer and settles back
      lanes.forEach((L, k) => { tween(L.t, 1, now, .1 + k * .09, .75, easeOut); tween(L.s, 1, now, .4 + k * .09, .6, backOut); });
      tween(nowT, 1, now, .25, .7, easeOut);
      blocks.forEach((b, n) => { b.start = now + 950 + n * 60; });
      let h = now + 950 + blocks.length * 60 + 300;
      blocks.filter(b => b.from).forEach(b => { b.hop = h; h += 500; });
    }

    // Camera: in front and well above, so the cards read like a list; the lanes fill the space between the title row and the type chips
    let W = 1, H = 1, px = 0, py = 0, ox = 0, oy = 0;
    const HOME = new T.Vector3(0, 0, ZB + maxD / 2 - .25), look = HOME.clone(), lookTo = HOME.clone(), off = { x: 0, b: 1, d: 1 }, offTo = { x: 0, b: 1, d: 1 };
    let focusB = null, per = null, lastPer = null, pc = 0, pf = 0, hoverL = null;
    const gridC = new T.Vector3(), PU = new T.Vector3(), topEl = sec.querySelector('.dt-top');
    let gridW = 1, gridH = 1, y0 = 0, y1 = 1;
    // where this page starts, measured on resize only (reading it every frame made the browser redo the layout mid-scroll)
    let secTop = sec.offsetTop;
    addEventListener('load', () => { secTop = sec.offsetTop; });
    function resize() { secTop = sec.offsetTop; W = sec.clientWidth; H = sec.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    const th = Math.tan(15 * Math.PI / 180), EL = 54 * Math.PI / 180;
    PU.set(0, Math.cos(EL), -Math.sin(EL));   // "up" on screen: the zoomed-in grid stands square to the camera
    // a period's cards in reading order, three to a row at most, a short last row centred
    function layout(k) {
      const B = blocks.filter(b => b.L && b.L.k === k).sort((a, c) => a.home.z - c.home.z);
      const n = B.length, cols = n <= 3 ? n : n === 4 ? 2 : 3, rows = Math.ceil(n / cols);
      gridW = cols * PW + (cols - 1) * PG; gridH = rows * PDp + (rows - 1) * PG;
      gridC.set(laneX(k), .65 + Math.cos(EL) * gridH / 2, ZB + maxD * .5);
      B.forEach((b, j) => {
        const r = Math.floor(j / cols), inRow = r === rows - 1 ? n - r * cols : cols, c = j - r * cols;
        b.pp.copy(gridC).addScaledVector(PU, ((rows - 1) / 2 - r) * (PDp + PG)); b.pp.x += (c - (inRow - 1) / 2) * (PW + PG);
      });
      return B;
    }
    // the free band between the title row and the type chips (or the present bar), for framing the grid
    function room() {
      const s = sec.getBoundingClientRect(), t = topEl.getBoundingClientRect(), kt = keysEl.getBoundingClientRect().top - s.top;
      y0 = t.bottom - s.top + 18; y1 = kt > H / 2 ? kt - 18 : H * .88;
    }
    function placeCamera(k) {
      const fitW = (LP * (AGENDA.length - 1) + LW + .8) / (2 * th * (W / H) * .92);
      const fitH = (maxD * Math.sin(EL) + 1.5) / (2 * th * .75);
      const bar = !document.body.classList.contains('presenting');   // the top bar is on screen: leave room under it
      let D = Math.max(fitW, fitH) * (bar ? 1.08 : 1), dy = -(bar ? .063 : .03) * H;
      if (pc > .001) {
        const band = Math.max(.3, (y1 - y0) / H);
        const DP = Math.max((Math.max(gridW, 3 * PW + 2 * PG) + .9) / (2 * th * (W / H) * .9), (Math.max(gridH, 2 * PDp + PG) + .55) / (2 * th * band));
        D += (DP - D) * pc; dy += (H / 2 - (y0 + y1) / 2 - dy) * pc;
      }
      if (focusB) { focusB.body.getWorldPosition(lookTo); if (per != null) lookTo.set(lookTo.x, gridC.y, gridC.z); }   // in a period: slide sideways, rows stay put
      else if (per != null) lookTo.copy(gridC); else lookTo.copy(HOME);
      look.lerp(lookTo, k);
      D *= off.d;
      const sway = 1 - .7 * pc;
      cam.position.set(look.x + ox * 1.6 * sway, look.y + Math.sin(EL) * D + oy * .8 * sway, look.z + Math.cos(EL) * D);
      cam.lookAt(look);
      cam.setViewOffset(W, H, off.x * W, dy * off.b, W, H);
    }
    const v3 = new T.Vector3(), tg = new T.Vector3();
    const toScreen = p => { v3.copy(p).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
    function placeTip() {
      if (!hover || cur != null || per != null) return;
      hover.body.getWorldPosition(tg); tg.y += TAGH / 2 * Math.sin(TILT) + .12; tg.z -= TAGH / 2 * Math.cos(TILT);
      const [x, y] = toScreen(tg);
      tip.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,calc(-100% - 10px))`;
    }
    function showTip(b) {
      if (b === hover) return;
      hover = b;
      if (!b || per != null) { tip.classList.remove('show'); return; }
      const e = b.e, K = KINDS[e.k];
      tip.style.setProperty('--c', K.c);
      tip.innerHTML = `<div class="tt-h"><i></i>${esc(e.pid)}<span>${K.n}, ${esc(whenLong(e))}${e.wasT ? ` (was ${esc(e.wasT)})` : ''}</span></div><p>${esc(e.text)}</p>`;
      tip.classList.add('show');
    }

    let lastNow = 0;
    function animate(now) {
      const s = now / 1000;
      const dt = Math.min(.05, Math.max(0, (now - (lastNow || now)) / 1000)); lastNow = now;
      const R = r => STILL ? 1 : 1 - Math.pow(1 - r, dt * 60);
      if (only !== lastOnly) flipAll(now, false);
      pf += ((per != null ? 1 : 0) - pf) * R(.08);
      for (const L of lanes) {
        // a period zoomed in: the other lanes fade back and their signs sink away
        L.f += ((per != null && per !== L.k ? 1 : 0) - L.f) * R(.08);
        L.h += ((hoverL === L ? 1 : 0) - L.h) * R(.2);
        const t = val(L.t, now), sg = val(L.s, now) * (1 - pf), bump = STILL ? 0 : clamp((now - L.bump) / 450);
        L.mesh.scale.z = Math.max(.001, t); L.mesh.visible = t > .002;
        L.sg.scale.setScalar(Math.max(.001, sg) * (1 + .14 * Math.sin(Math.PI * bump))); L.sg.visible = sg > .002;
      }
      const nt = val(nowT, now) * (1 - pf);
      nowG.visible = nt > .002; nowG.scale.set(1, Math.max(.001, nt), 1);
      nowLine.scale.z = Math.max(.001, nt); nowLineM.opacity = STILL ? .7 : .55 + .25 * Math.sin(s * 2.4);
      for (const G of ghosts) {
        const o = clamp((val(G.L.t, now) - .7) / .3) * (1 - pf);
        G.g.visible = o > .01; G.pm.opacity = o; G.am.opacity = o;
        if (G.g.visible && !STILL) placeAnts(G.ants, G.N, s * .03);
      }
      for (const b of blocks) {
        // drop in, still moving a little when they land, with a soft squash
        const u = clamp((now - b.start) / 650), fly = 1 - (.35 * u + .65 * easeOut(u));
        const hp = b.from ? ease(clamp((now - b.hop) / 950)) : 1;
        if (b.from && hp < 1) b.curve.getPoint(hp, tg); else tg.copy(b.home);
        if (b.from && hp <= 0) tg.copy(b.from);
        b.foot.position.copy(tg);   // the foot stays on the floor when the tag rises into the zoomed-in grid
        // zoomed in: the tag rises out of its bay into the grid, turning square to the camera
        const pm = b.pm = val(b.pT, now);
        if (pm > 0) { tg.lerp(b.pp, pm); tg.y += Math.sin(Math.PI * pm) * .7; }
        tg.y += fly * 4.5; b.foot.position.y += fly * 4.5 + FOOT * (.5 - .6);
        const land = b.from && hp > 0 ? b.hop + 950 : b.start + 650, tl = STILL ? 1 : (now - land) / 380;
        const q = tl > 0 && tl < 1 ? Math.sin(Math.PI * tl) * (1 - tl) * 1.5 : 0;
        const fl = b.fl = val(b.flT, now);
        b.sel += ((cur === b.e.i ? 1 : 0) - b.sel) * R(.14); b.hov += ((hover === b && cur == null ? 1 : 0) - b.hov) * R(.22);
        // chosen, it rises a little out of its foot; filtered out, it hops as it spins round
        tg.y += (.12 * b.sel + .25 * Math.sin(Math.PI * fl) + LIFT) * (1 - pm);
        const g = 1 + .05 * b.hov + .06 * b.sel, cw = CWd + (PW - CWd) * pm, cd = TAGH + (PDp - TAGH) * pm;
        b.body.scale.set(cw * g * (1 + .05 * q), TT * g, cd * g * (1 - .1 * q));
        const wob = STILL ? 0 : fly * Math.sin(s * 5 + b.ord) * .35, spin = b.from ? Math.sin(Math.PI * hp) * .5 : 0;
        // standing, it leans toward you when pointed at or chosen; in the grid it faces the camera square on
        // turned round (filtered out), it stands up straight mid-spin and leans back again, so its blank back faces you
        const rx = (TILT + (Math.PI - 2 * TILT) * fl - fly * .5 - .22 * (b.hov + b.sel)) * (1 - pm) + (Math.PI / 2 - EL + .06 * b.hov) * pm;
        const yaw = (wob + spin) * (1 - pm) + Math.PI * fl;   // filtered out: turned round, its blank back to you
        b.body.rotation.set(rx, yaw, wob * .5 * (1 - pm));
        // it stands on its bottom edge: its middle is half its height up and back along its lean (in the grid, the middle is the place)
        const hh = cd * g / 2 * (1 - pm);
        b.body.position.set(tg.x - hh * Math.cos(rx) * Math.sin(yaw), tg.y + hh * Math.sin(rx), tg.z - hh * Math.cos(rx) * Math.cos(yaw));
        b.op = (1 - .3 * fl) * clamp(u * 4);
        b.vis = b.op * (1 - .9 * b.L.f);
        const xf = clamp((pm - .3) / .45);   // the short face gives way to the full one on the way up
        b.bodyM.opacity = b.vis; b.cM.opacity = b.vis * (1 - xf); b.dM.opacity = b.vis * xf;
        b.face.visible = xf < .99; b.face2.visible = xf > .01;
        b.bodyM.color.copy(b.c0).lerp(GREY, fl);
        // the missed date keeps glowing softly
        const pulse = b.e.k === 'missed' && !STILL ? .35 * (.5 + .5 * Math.sin(s * 3.4)) : 0;
        b.bodyM.emissiveIntensity = .15 + (.12 * b.hov + .1 * b.sel + pulse) * (1 - fl);
        b.body.visible = b.vis > .02;
        b.body.castShadow = b.vis > .5 && fl < .5;
        b.footM.opacity = b.vis * (1 - pm); b.foot.visible = b.body.visible && pm < .98; b.foot.castShadow = b.body.castShadow;
        b.footM.color.copy(b.f0).lerp(GREY, fl);
        propTick(b, pm, fl, b.foot.position);
        if (b.dots) {
          b.dots.count = Math.round(34 * clamp(hp)); b.dots.visible = b.dots.count > 0 && pf < .98;
          b.dotM.opacity = (.3 + .65 * Math.max(b.hov, b.sel)) * (1 - .8 * fl) * (1 - pf);
        }
      }
    }

    // Picking: a card (or the mark where a slipped date used to be) shows its date on hover and opens its card on click
    // a lane or its sign zooms into that period
    const ray = new T.Raycaster(), ndc = new T.Vector2(), picks = [...blocks.map(b => b.body), ...ghosts.map(G => G.plane), ...lanes.flatMap(L => [L.mesh, ...L.board.children])];
    function pickAt(x, y) {
      const r = canvas.getBoundingClientRect();
      ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(picks, true).find(h => {
        const { b, L } = h.object.userData;
        if (L) return per == null && cur == null && L.mesh.visible && L.sg.visible;
        return b && b.body.visible && b.vis > .5 && b.fl < .5 && (h.object.parent !== b.ghost || b.ghost.visible);
      });
      return hit ? hit.object.userData : {};
    }
    canvas.addEventListener('pointermove', e => {
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      const { b, L } = pickAt(e.clientX, e.clientY);
      showTip(cur == null && b ? b : null);
      if ((L || null) !== hoverL) { hoverL = L || null; if (L && !STILL) L.bump = performance.now(); }
      canvas.style.cursor = b || L ? 'pointer' : '';
    });
    canvas.addEventListener('click', e => {
      const { b, L } = pickAt(e.clientX, e.clientY);
      if (L) { hoverL = null; showTip(null); openPeriod(L.k); return; }
      if (!b) { if (cur != null) close(); return; }
      showTip(null); open(b.e.i);
    });
    sec.addEventListener('pointerleave', () => { px = py = 0; showTip(null); hoverL = null; });

    // Render loop: only while this section is on screen; off screen it goes back to the opening's first picture
    let wasOn = false;
    function settle() {
      focusB = null; Object.assign(offTo, { x: 0, b: 1, d: 1 }); Object.assign(off, offTo); ox = oy = 0; look.copy(HOME);
      per = null; pc = pf = 0; hoverL = null; blocks.forEach(b => { b.pT.to = null; b.pT.v = 0; }); lanes.forEach(L => { L.f = L.h = 0; });
      restart(false); placeCamera(1); animate(performance.now()); renderer.render(sc, cam);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      const top = secTop - scrollY, vh = innerHeight;
      const inView = sec.classList.contains('on') || (secTop > 0 && top < vh * .9 && top > -vh * .9);
      if (!inView) { if (wasOn) { wasOn = false; closePeriod(); showTip(null); settle(); } return; }
      if (document.hidden) return;
      // the page is turning away from here: keep the last picture, draw only the page arriving
      if (wasOn && ((top < -1 && scrollDir > 0) || (top > 1 && scrollDir < 0))) return;
      if (!wasOn) { wasOn = true; restart(); }
      const tx = STILL ? 0 : px, ty = STILL ? 0 : -py;
      ox += (tx - ox) * .05; oy += (ty - oy) * .05;
      const k = STILL ? 1 : .07, kd = STILL ? 1 : .035;
      off.x += (offTo.x - off.x) * k; off.b += (offTo.b - off.b) * k; off.d += (offTo.d - off.d) * (focusB ? k : kd);
      pc += ((per != null ? 1 : 0) - pc) * (STILL ? 1 : .06);
      if (pc > .001) room();
      animate(now);
      placeCamera(k);
      renderer.render(sc, cam);
      placeTip();
    }
    resize();
    addEventListener('resize', resize);
    restart(false); placeCamera(1); animate(performance.now());
    // prepare every shader and texture now (everything is hidden at first), so the first visit doesn't stall
    const hidden = [...lanes.flatMap(L => [L.mesh, L.sg]), nowG, ...ghosts.map(G => G.g), ...blocks.flatMap(b => b.dots ? [b.body, b.face2, b.foot, b.dots] : [b.body, b.face2, b.foot])].filter(o => !o.visible);
    const counts = blocks.filter(b => b.dots).map(b => b.dots.count);
    const show = v => { hidden.forEach(o => { o.visible = v; }); blocks.filter(b => b.dots).forEach((b, k) => { b.dots.count = v ? 34 : counts[k]; }); };
    // the graphics driver builds the shaders on its own threads first (no stall); then one hidden draw uploads the
    // pictures and shadows. compileAsync takes what is visible when it is called, so they can hide again at once
    const draw = () => { if (wasOn) return; show(true); try { renderer.render(sc, cam); } catch (e) { } show(false); renderer.render(sc, cam); };
    // the pictures go to the graphics card two per frame, so no single frame of the page on screen has to wait for them all
    const warm = () => {
      const tex = new Set(); sc.traverse(o => [].concat(o.material || []).forEach(m => ['map', 'emissiveMap', 'alphaMap'].forEach(k => m[k] && tex.add(m[k]))));
      const list = [...tex];
      const up = () => { if (wasOn) return; for (let k = 0; k < 2 && list.length; k++) try { renderer.initTexture(list.shift()); } catch (e) { } if (list.length) requestAnimationFrame(up); else requestAnimationFrame(draw); };
      if (renderer.initTexture) requestAnimationFrame(up); else draw();
    };
    show(true);
    if (renderer.compileAsync) { let pr; try { pr = renderer.compileAsync(sc, cam); } catch (e) { } show(false); (pr || Promise.resolve()).then(warm, warm); }
    else { try { renderer.compile(sc, cam); } catch (e) { } show(false); warm(); }
    // a dress rehearsal soon after load, while this page is still off screen: the finished opening, drawn twice, so the
    // graphics card has built every shader, shadow and picture it needs before the first real visit (not mid-scroll)
    function rehearse() {
      if (wasOn || document.hidden) { if (!wasOn) setTimeout(rehearse, 1500); return; }
      restart(true); animate(performance.now() + 9000);   // lanes out, cards landed, slipped dates moved
      placeCamera(1);
      renderer.render(sc, cam); renderer.render(sc, cam);
      lastNow = 0; settle();
    }
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(rehearse, { timeout: 1500 }) : rehearse()), 1400);
    requestAnimationFrame(frame);

    return {
      // a chosen date: the camera moves in on its card, to the right of the detail card
      focus(i) {
        focusB = i == null ? null : blocks[i];
        if (focusB) { Object.assign(offTo, per != null ? { x: -.17, b: 1, d: 1.04 } : { x: -.17, b: 0, d: .62 }); showTip(null); }
        else Object.assign(offTo, { x: 0, b: 1, d: 1 });
      },
      // a period zoomed in (null: all periods): its cards rise into a grid in reading order, the camera follows
      period(k) {
        const now = performance.now(), was = per;
        per = k; hoverL = null; showTip(null);
        if (k != null) { lastPer = k; layout(k).forEach((b, j) => { if (!STILL) tween(b.pT, 1, now, .1 + j * .06, .85, ease); }); room(); }
        if (was != null && was !== k) blocks.filter(b => b.L.k === was).forEach((b, j) => { if (!STILL) tween(b.pT, 0, now, j * .03, .65, ease); });
        if (STILL) blocks.forEach(b => { b.pT.to = null; b.pT.v = per != null && b.L.k === per ? 1 : 0; });
      },
      // the type filter changed: the signs show the new counts with a little bounce
      counts() { const now = performance.now(); lanes.forEach(L => { drawSign(L); if (!STILL) L.bump = now; }); },
    };
  }
})();

/* ============ agenda list: the dates page without 3D ============ */
function agenda() {
  let m = 0;
  return ['dec', 'jan'].map(sl => `<div>${AGENDA.filter(g => g.slide === sl).map(g => `<div class="grp ${g.cls || ''}"><div class="grp-h a" style="--d:${150 + m * 60}ms">${g.g}</div>
${g.items.map(e => `<div class="ev a" data-open="${esc(e.pid)}" tabindex="0" style="--d:${200 + (m++) * 70}ms">
  <div class="ev-date">${e.when}</div>
  <div><div class="ev-top"><span class="code">${esc(e.pid)}</span><span class="cu">${esc(byId[e.pid].cust)}</span><span class="tag t-${e.k}">${KIND[e.k]}</span></div><p>${esc(e.text)}</p></div>
</div>`).join('')}</div>`).join('')}</div>`).join('');
}
$('#dtList').innerHTML = agenda();
