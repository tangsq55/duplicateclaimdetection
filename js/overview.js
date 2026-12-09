/* Page 1, Overview: the 3D machines scene and the project details card. */

/* ============ 1 · cover: 3D scene ============ */
(function () {
  const cover = $('.cover'), canvas = $('#w3d'), lblLayer = $('#w3dLabels'), detail = $('#cvDetail');
  const FLOW = ['design', 'wait', 'build', 'ship'], ALL = [...FLOW, 'hold'];
  const LABEL = { design: 'Design & quote', wait: 'Waiting for parts or machine', build: 'Build & QC', ship: 'Ready to ship', hold: 'Parked' };
  const HEX = { design: '#13a0a8', wait: '#f69320', build: '#1f5bbd', ship: '#008a17', hold: '#9ea8b8' };
  const list = s => P.filter(p => p.stage === s).sort((a, b) => (!!b.crit - !!a.crit) || (!!b.today - !!a.today));
  const STILL = RM || /[?&]still\b/.test(location.search);   // no motion: reduced motion, or ?still for testing
  let scene = null;
  // the total
  $('#cvCount').innerHTML = `<div class="cc-head"><b>${P.length}</b><span>projects</span></div>`;
  const critAt = s => P.filter(p => p.stage === s && p.crit).length;

  // Labels pinned to the stations (they are also the fallback when 3D is not available)
  lblLayer.innerHTML = ALL.map(s =>
    `<button class="w3d-lbl" role="listitem" data-stage="${s}" style="--c:${HEX[s]}" aria-label="${LABEL[s]}: ${list(s).length} projects${critAt(s) ? `, ${critAt(s)} critical` : ''}"><b>${list(s).length}</b><span>${LABEL[s]}</span>${critAt(s) ? `<em>${critAt(s)}</em>` : ''}</button>`).join('');
  const lbls = Object.fromEntries([...lblLayer.children].map(b => [b.dataset.stage, b]));

  // Point at a stage (label or 3D station): its projects are listed under the title
  const HINT = '';   // nothing under the total until a machine is pointed at
  let active = null, leaveT;
  detail.innerHTML = HINT;
  function setActive(s) {
    clearTimeout(leaveT);
    if (s === active) return;
    active = s;
    lblLayer.classList.toggle('dim', !!s);
    for (const k in lbls) lbls[k].classList.toggle('act', k === s);
    if (scene) scene.onActive(s);
    if (!s) { detail.innerHTML = HINT; return; }
    detail.style.setProperty('--c', HEX[s]);
    detail.innerHTML = `<h3>${LABEL[s]}</h3>` + list(s).map((p, i) =>
      `<button class="cv-chip${p.crit ? ' crit' : ''}" data-pick="${esc(p.id)}" style="--i:${i}"><b>${esc(p.id)}</b><small>${esc(p.cust)}</small></button>`).join('');
  }
  // the list goes away as soon as the pointer leaves the machine (no delay)
  const clearSoon = () => { clearTimeout(leaveT); setActive(null); };
  for (const ev of ['mouseover', 'focusin']) lblLayer.addEventListener(ev, e => { const b = e.target.closest('.w3d-lbl'); if (b) setActive(b.dataset.stage); });
  lblLayer.addEventListener('click', e => { const b = e.target.closest('.w3d-lbl'); if (b) { if (scene) scene.enter(b.dataset.stage); else openStage(b.dataset.stage); } });
  // leaving a label: clear now, unless the pointer moved onto another label or onto the 3D scene (the scene decides next frame)
  lblLayer.addEventListener('mouseout', e => { const to = e.relatedTarget; if (!to || !to.closest || !(to.closest('.w3d-lbl') || to === canvas)) clearSoon(); });
  detail.addEventListener('click', e => { const c = e.target.closest('[data-pick]'); if (!c) return; const p = byId[c.dataset.pick]; if (scene) scene.enter(p.stage, p.id); else openDrawer(p.id); });
  detail.addEventListener('mouseenter', () => clearTimeout(leaveT));
  detail.addEventListener('mouseleave', clearSoon);

  try { if (window.THREE) scene = build3D(); } catch (err) { console.warn('3D scene not available', err); scene = null; }
  if (!scene) { cover.classList.add('no3d'); lblLayer.classList.add('show'); }

  // Present mode: one machine per key press. Its boxes land in front of it and every project
  // flies out of them as a readable card, so nothing has to be clicked one by one.
  const pvHead = $('#pvHead'), pvBoard = $('#pvBoard');
  let pvTok = 0, pvStage = null;
  function pvCard(p) {
    const crit = p.crit ? (/critical/i.test(p.status) ? p.status : 'Critical, ' + p.status.toLowerCase()) : '';
    const owners = new Map();
    ACTIONS.forEach((a, k) => { if (a.pid === p.id) a.owners.forEach(o => owners.set(o, (owners.get(o) ?? true) && !!done[k])); });
    const ac = [...owners].map(([o, dn]) => { const d = DEPTS.find(d => d.name === o); return `<span class="${dn ? 'done' : ''}" style="--d:${d ? d.ic : '#9ea8b8'}">${esc(o)}</span>`; }).join('');
    return `<article class="pv-card${p.crit ? ' crit' : ''}" style="--c:${HEX[p.stage]}">
      <div class="pv-top"><b${p.id.length > 9 ? ' class="long"' : ''}>${esc(p.id)}</b><span>${esc(p.cust)}</span></div>
      ${crit ? `<div class="pv-alert">${esc(crit)}</div>` : ''}
      ${!crit || p.today ? `<div class="pv-st">${crit ? '' : `<span>${esc(p.status)}</span>`}${p.today ? '<span class="today">Ships today</span>' : ''}</div>` : ''}
      <p class="pv-rem">${esc(p.remarks)}</p>
      ${ac ? `<div class="pv-acts" title="Actions this week">${ac}</div>` : ''}
    </article>`;
  }
  // the cards on screen leave quickly, then the next ones come
  function pvLeave(done_) {
    const old = [...pvBoard.children];
    if (!old.length || STILL) { done_(); return; }
    old.forEach((c, i) => c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(1.2em) scale(.96)' }], { duration: 220, delay: i * 12, easing: 'ease-in', fill: 'forwards' }));
    setTimeout(done_, 230 + old.length * 12);
  }
  window.coverPresent = {
    // s: the stage; part of parts: which six of its projects (critical first)
    show(s, part = 0, parts = 1) {
      const tok = ++pvTok, same = s && s === pvStage;
      pvStage = s || null;
      if (scene) scene.setPresent(true);
      if (!s) { pvHead.innerHTML = ''; pvLeave(() => { if (tok === pvTok) pvBoard.innerHTML = ''; }); if (scene) scene.exit(false); return; }
      if (scene && !same) scene.enter(s);   // the next page of the same machine: the camera stays
      const L = list(s), n = L.length, nc = L.filter(p => p.crit).length, M = L.slice(part * 6, part * 6 + 6), m = M.length;
      pvHead.style.setProperty('--c', HEX[s]);
      pvHead.innerHTML = `<i></i><div><div class="pv-name">${LABEL[s]}</div><div class="pv-sub">${n} project${n === 1 ? '' : 's'}${nc ? `, <b>${nc} critical</b>` : ''}${parts > 1 ? `<span class="pv-page">${part + 1} of ${parts}</span>` : ''}</div></div>`;
      if (!same) { pvHead.classList.remove('in'); void pvHead.offsetWidth; pvHead.classList.add('in'); }
      pvLeave(() => {
        if (tok !== pvTok) return;
        pvBoard.style.setProperty('--cols', 3);
        pvBoard.style.setProperty('--lines', 12);
        pvBoard.style.fontSize = '1.218em';   // remarks 20px on a 1600-wide screen
        pvBoard.innerHTML = M.map(pvCard).join('');
        // end each remark on the last whole line that fits its card (with "…" when cut)
        pvBoard.querySelectorAll('.pv-rem').forEach((r, i) => {
          const cs = getComputedStyle(r), lh = parseFloat(cs.lineHeight) || 1, k = Math.max(1, Math.floor((r.clientHeight + 1) / lh));
          r.style.setProperty('-webkit-line-clamp', k); r.style.setProperty('line-clamp', k);
          if (STILL || RM || r.scrollHeight <= r.clientHeight + 2) return;
          // too long for its card: the whole remark scrolls slowly up through it instead, holds at the end,
          // then fades back to the top and starts again (at reading pace: about a line every 1.6 s)
          r.style.removeProperty('-webkit-line-clamp'); r.style.removeProperty('line-clamp');
          r.innerHTML = `<span>${r.innerHTML}</span>`; r.classList.add('roll');
          const sp = r.firstChild, dist = r.scrollHeight - r.clientHeight;
          if (dist < 2) return;
          const run = dist / (lh / 1.6) * 1000, hold = 2600, back = 700, T = hold + run + hold + back, at = x => x / T;
          const up = `translateY(${-dist}px)`;
          sp.animate([
            { transform: 'none', offset: 0 },
            { transform: 'none', offset: at(hold), easing: 'ease-in-out' },
            { transform: up, offset: at(hold + run) },
            { transform: up, opacity: 1, offset: at(2 * hold + run) },
            { transform: up, opacity: 0, offset: at(2 * hold + run + back * .45) },
            { transform: 'none', opacity: 0, offset: at(2 * hold + run + back * .5) },
            { transform: 'none', opacity: 1, offset: 1 }
          ], { duration: T, delay: 1300 + i * 70, iterations: Infinity });
        });
        if (STILL) return;
        // each card opens out of the boxes landing on the right, turning up to face the room
        const ox = innerWidth * .8, oy = innerHeight * .6;
        [...pvBoard.children].forEach((c, i) => {
          const r = c.getBoundingClientRect(), dx = ox - (r.left + r.width / 2), dy = oy - (r.top + r.height / 2);
          c.animate([
            { transform: `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px) scale(.1) rotateX(70deg) rotateZ(${i % 2 ? 9 : -9}deg)`, opacity: 0 },
            { opacity: 1, offset: .3 },
            { transform: 'none', opacity: 1 }
          ], { duration: 900, delay: 380 + i * 70, easing: 'cubic-bezier(.2, .85, .25, 1)', fill: 'backwards' })
            .finished.then(() => { if (c.isConnected) c.classList.add('alarm'); }, () => { });
        });
      });
    },
    end() {
      pvTok++; pvStage = null; pvHead.innerHTML = ''; pvBoard.innerHTML = '';
      if (scene) { scene.exit(false); scene.setPresent(false); }
    }
  };

  function build3D() {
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
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200);
    const camDir = new T.Vector3(1, 1.05, 1.25).normalize();

    // Soft daylight: bright sky fill plus a warm sun that comes in through a window
    const hemi = new T.HemisphereLight('#ffffff', '#d2dbe9', 1.8); sc.add(hemi);
    const sun = new T.DirectionalLight('#ffe7cc', 2.3);
    sun.position.set(-14, 26, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 100 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sc.add(sun, sun.target);

    // Rounded box, the shape everything is made of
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
    const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
    const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };

    // Layout: each stage's boxes queue two abreast on the conveyor, its station stands behind them
    const PITCH = 1.32, GAP = 2.3, segs = {};
    let x = 0;
    for (const s of FLOW) {
      const n = list(s).length, cols = Math.ceil(n / 2), len = Math.max(3.8, cols * PITCH);
      segs[s] = { start: x, len, cols, cx: x + len / 2 };
      x += len + GAP;
    }
    // Parked stands in the same row, after the last stage, with its boxes on the floor beside it (off the line)
    const flowLen = x - GAP, rowLen = flowLen + GAP + 5, shift = -rowLen / 2;
    for (const s of FLOW) { segs[s].start += shift; segs[s].cx += shift; }
    const parkX = shift + flowLen + GAP + 1.9, parkZ = -3.9;
    const target = new T.Vector3(0, 1.2, 0);
    const view = { c: target.clone(), zoom: 1 };
    let vFrom = null, vTo = null, vT0 = 0;
    function flyTo(c, zoom) { vFrom = { c: view.c.clone(), zoom: view.zoom }; vTo = { c: c.clone(), zoom }; vT0 = performance.now(); dirty = true; }

    // Floor of soft rounded tiles
    const base = new T.Mesh(new T.PlaneGeometry(200, 200), mat('#d8e0eb', 1));
    base.rotation.x = -Math.PI / 2; base.position.y = -.28; base.receiveShadow = true; sc.add(base);
    const tileG = rbox(3.72, .3, 3.72, .12, 2), STEP = 4, NX = 18, NZ = 14;
    const tiles = new T.InstancedMesh(tileG, mat('#eef2f8', .95), NX * NZ);
    const m4 = new T.Matrix4(); let ti = 0;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { m4.makeTranslation((i - NX / 2) * STEP + target.x, -.15, (j - NZ / 2) * STEP); tiles.setMatrixAt(ti++, m4); }
    tiles.receiveShadow = true; sc.add(tiles);

    // Conveyor: white body, rails, and a belt whose lines move
    const BL = flowLen + 30, bx = shift + flowLen / 2 - 6;
    const body = shadowy(new T.Mesh(rbox(BL, .8, 3.3, .3), mat('#f5f7fb', .55)));
    body.position.set(bx, .4, 0); sc.add(body);
    for (const z of [-1.62, 1.62]) { const r = shadowy(new T.Mesh(rbox(BL, .26, .26, .12), mat('#ffffff', .4))); r.position.set(bx, .95, z); sc.add(r); }
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8;
    const cx2 = cv.getContext('2d'); cx2.fillStyle = '#d6dde8'; cx2.fillRect(0, 0, 64, 8); cx2.fillStyle = '#c4ccd9'; cx2.fillRect(0, 0, 6, 8);
    const beltTex = new T.CanvasTexture(cv); beltTex.colorSpace = T.SRGBColorSpace; beltTex.wrapS = T.RepeatWrapping; beltTex.repeat.set(BL / .9, 1);
    const belt = new T.Mesh(new T.PlaneGeometry(BL - .5, 2.9), mat('#ffffff', .9, { map: beltTex }));
    belt.rotation.x = -Math.PI / 2; belt.position.set(bx, .81, 0); belt.receiveShadow = true; sc.add(belt);

    // Stations: soft white blocks with a coloured sign
    const stG = rbox(3.4, 3.2, 3.0, .6); stG.translate(0, 1.6, 0);
    const signG = rbox(2.4, .95, .3, .14), lidG = rbox(2.7, .2, 2.3, .09);
    const stations = {}, anchors = {}, pick = [];
    function station(s, px, pz) {
      const g = new T.Group(); g.position.set(px, 0, pz);
      const body = shadowy(new T.Mesh(stG, mat('#fbfbfe', .5)));
      // the sign faces the camera in the station's shade: the orange is painted to show as the logo orange there
      const sc3 = HEX[s] === ORANGE ? orange3D(.82) : HEX[s];
      const sign = shadowy(new T.Mesh(signG, mat(sc3, .45, { emissive: sc3, emissiveIntensity: .12 })));
      sign.position.set(0, 2.15, 1.55);
      const lid = new T.Mesh(lidG, mat('#edf1f6', .6)); lid.position.y = 3.07; lid.receiveShadow = true; g.add(lid);
      body.userData.stage = sign.userData.stage = s;
      g.add(body, sign); sc.add(g); pick.push(body, sign);
      stations[s] = { g, sign };
      anchors[s] = new T.Vector3(px, 4.05, pz);
    }
    FLOW.forEach(s => station(s, segs[s].cx, -3.9));
    station('hold', parkX, parkZ);

    // Alarm pole: one long pole standing on the floor in the top-right corner of the scene, a red alarm lamp on top.
    // The lamp pulses; in the critical view it spins its beams. Clicking the pole opens the critical view.
    const beacons = [];
    if (P.some(p => p.crit)) {
      const POLE = 5.0, LAMP = .5;
      const poleG = new T.CylinderGeometry(.075, .075, POLE, 12); poleG.translate(0, POLE / 2, 0);
      const footG = new T.CylinderGeometry(.36, .46, .14, 28), lampG = new T.CylinderGeometry(.3, .3, LAMP, 28), capG = new T.CylinderGeometry(.2, .3, .12, 28), collarG = new T.CylinderGeometry(.3, .24, .1, 28);
      const beamG = new T.ConeGeometry(.6, 3.4, 20, 1, true); beamG.translate(0, -1.7, 0); beamG.rotateZ(Math.PI / 2);
      const poleM = mat('#ffffff', .35), g = new T.Group();
      const foot = shadowy(new T.Mesh(footG, poleM)); foot.position.y = .07;
      const pole = shadowy(new T.Mesh(poleG, poleM));
      const collar = shadowy(new T.Mesh(collarG, poleM)); collar.position.y = POLE + .05;
      const domeM = mat('#ff4a4a', .3, { emissive: '#ff2020', emissiveIntensity: .6 });
      const lamp = shadowy(new T.Mesh(lampG, domeM)); lamp.position.y = POLE + .1 + LAMP / 2;
      const cap = shadowy(new T.Mesh(capG, poleM)); cap.position.y = POLE + .1 + LAMP + .06;
      const beamM = new T.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const spin = new T.Group(); spin.position.y = lamp.position.y;
      const b2 = new T.Mesh(beamG, beamM); b2.rotation.y = Math.PI; spin.add(new T.Mesh(beamG, beamM), b2); spin.visible = false;
      const light = new T.PointLight('#ff3030', 0, 8, 2); light.position.set(0, lamp.position.y, .5);
      for (const m of [foot, pole, collar, lamp, cap]) { m.userData = { beacon: true }; pick.push(m); }
      // the floor tile it stands on: a soft red pad, and alarm rings that ripple out across it with each flash
      const pad = new T.Mesh(rbox(3.3, .06, 3.3, .025, 2), mat('#f8dede', .9, { emissive: '#ff3030', emissiveIntensity: 0 }));
      pad.position.y = .03; pad.receiveShadow = true;
      pad.userData = { beacon: true }; pick.push(pad);   // the pad is clickable too
      const ringG = new T.RingGeometry(.92, 1, 56); ringG.rotateX(-Math.PI / 2);
      const rings = [0, 1].map(() => { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: '#e23b3b', transparent: true, opacity: 0, depthWrite: false })); m.position.y = .075; return m; });
      const top = new T.Group(); top.add(collar, lamp, cap, spin, light);   // the lamp head, which bobs when pointed at
      g.add(pad, ...rings, foot, pole, top); sc.add(g);
      beacons.push({ g, top, pad, rings, domeM, beamM, spin, light, hov: 0, spd: 2.2, last: 0 });
    }

    // Boxes: one per project, cardboard with tape (red tape = critical)
    const boxG = rbox(1.1, .9, 1.0, .1, 2), tapeG = new T.BoxGeometry(1.13, .03, .24);
    const card = mat('#d8b57c', .85), tape = mat('#c9a467', .6), redTape = mat('#dc3c3d', .55);
    const cardCrit = card.clone();   // critical boxes keep full colour when the others fade
    card.transparent = tape.transparent = true;
    // the company logo printed in the bottom-right corner of each carton's front, like a shipping stamp
    const logoTex = new T.TextureLoader().load(LOGO_ICON, () => { dirty = true; });
    logoTex.colorSpace = T.SRGBColorSpace; logoTex.anisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 1);
    const logoM = mat('#ffffff', .85, { map: logoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const logoCrit = logoM.clone();   // like the carton: critical boxes keep their stamp when the others fade
    const LW = .4, logoG = new T.PlaneGeometry(LW, LW * 154 / 256);
    logoG.translate(.55 - .12 - LW / 2, -.45 + .1 + LW * 77 / 256, .5 + .002);
    const boxes = [];
    function box(p, s, k, fx, fy, fz) {
      const g = new T.Group();
      const b = shadowy(new T.Mesh(boxG, p.crit ? cardCrit : card)); b.userData = { stage: s, pid: p.id };
      const t = new T.Mesh(tapeG, p.crit ? redTape : tape); t.position.y = .46; t.userData = b.userData;
      const lg = new T.Mesh(logoG, p.crit ? logoCrit : logoM); lg.receiveShadow = true; lg.renderOrder = 1;
      g.add(b, t, lg); sc.add(g); pick.push(b, t);
      const o = { g, s, k, p, fx, fy, fz, hop: 0, pv: 0, pFrom: 0, pTo: 0, pT0: 0, dest: null };
      boxes.push(o); return o;
    }
    for (const s of FLOW) {
      const L = list(s), sg = segs[s], pad = (sg.len - sg.cols * PITCH) / 2;
      L.forEach((p, k) => box(p, s, k, sg.start + pad + Math.floor(k / 2) * PITCH + PITCH / 2, .81 + .45, k % 2 ? -.68 : .68));
    }
    list('hold').forEach((p, k) => box(p, 'hold', k, parkX + 2.75, .45 + k * .92, parkZ + .2));
    // Critical view: the critical boxes leave the line and line up on a red priority pad at the front
    const colsFor = n => n <= 3 ? n : n <= 6 ? 3 : 4, SP = 2.5;
    const critBoxes = boxes.filter(b => b.p.crit).sort((a, b) => ALL.indexOf(a.s) - ALL.indexOf(b.s) || a.k - b.k);
    const CC = Math.max(1, colsFor(critBoxes.length)), CR = Math.ceil(critBoxes.length / CC), CZ0 = 3.9, CX = 0;
    const laneZ = CZ0 + (CR - 1) * SP / 2, lane = new T.Group();
    {
      const lw = CC * SP + .5, ld = CR * SP + .3;
      const lo = new T.Mesh(rbox(lw + .4, .14, ld + .4, .05, 2), mat('#e04a4a', .6)); lo.position.y = .07;
      const li = new T.Mesh(rbox(lw, .14, ld, .05, 2), mat('#fdecec', .9)); li.position.y = .09;
      lo.receiveShadow = li.receiveShadow = true;
      lane.add(lo, li); lane.position.set(CX, 0, laneZ); lane.visible = false; sc.add(lane);
    }
    let critFade = 0;
    const inGroup = (b, g) => g === 'crit' ? !!b.p.crit : b.s === g;
    // boxes nearest the end of the line lead the train when it rolls in
    const train = boxes.filter(b => b.s !== 'hold').sort((a, b) => b.fx - a.fx);
    train.forEach((b, r) => b.rank = r);

    // Glowing ring under the project being looked at
    const ring = new T.Mesh(new T.RingGeometry(.8, 1.0, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .03; sc.add(ring);

    // Window: an invisible frame between the sun and the scene, so sunlight falls in window-shaped patches
    const win = new T.Shape();
    win.moveTo(-70, -70); win.lineTo(70, -70); win.lineTo(70, 70); win.lineTo(-70, 70);
    for (const wx of [-22, 1]) for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
      const h = new T.Path(), px = wx + c * 10.4, py = -16 + r * 11.4;
      h.moveTo(px, py); h.lineTo(px + 9.8, py); h.lineTo(px + 9.8, py + 10.8); h.lineTo(px, py + 10.8); win.holes.push(h);
    }
    const gobo = new T.Mesh(new T.ShapeGeometry(win), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }));
    gobo.material.shadowSide = T.DoubleSide;
    gobo.castShadow = true;
    sc.add(gobo);
    const sunDir = sun.position.clone().normalize(), goboRight = new T.Vector3().crossVectors(sunDir, new T.Vector3(0, 1, 0)).normalize();
    function placeLight(t) {
      sun.position.copy(target).addScaledVector(sunDir, 34);
      sun.target.position.copy(target);
      const drift = STILL ? 0 : Math.sin(t * .045) * 3;
      gobo.position.copy(target).addScaledVector(sunDir, 15).addScaledVector(goboRight, drift);
      gobo.lookAt(sun.position);
    }

    // Camera: orthographic, scene sits right of the title; leans a little toward the pointer
    const VIEW_H = 23, camRight = new T.Vector3(), camUp = new T.Vector3();
    let W = 1, H = 1;
    function resize() {
      W = cover.clientWidth; H = cover.clientHeight;
      renderer.setSize(W, H, false);
      const a = W / H, vh = VIEW_H, vw = vh * a, wide = a > 1.25;
      cam.left = -vw * (wide ? .575 : .5); cam.right = vw * (wide ? .425 : .5);
      cam.top = vh * .6; cam.bottom = -vh * .4;   // a little low, leaving room for the top bar
      cam.updateProjectionMatrix();
      placePole();
      dirty = true;
    }
    // the alarm pole stands on the floor where the overview shows the point 86% across and 37% down the screen
    function placePole() {
      if (!beacons.length) return;
      const r = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), camDir).normalize(), u = new T.Vector3().crossVectors(camDir, r).normalize();
      const sx = cam.left + .86 * (cam.right - cam.left), sy = cam.top - .37 * (cam.top - cam.bottom);
      const p = target.clone().addScaledVector(r, sx).addScaledVector(u, sy);
      p.addScaledVector(camDir, -p.y / camDir.y);
      beacons[0].g.position.set(Math.round((p.x - target.x) / STEP) * STEP + target.x, 0, Math.round(p.z / STEP) * STEP);   // centred on a floor tile
    }
    let px = 0, py = 0, ox = 0, oy = 0;
    function placeCamera() {
      camRight.crossVectors(new T.Vector3(0, 1, 0), camDir).normalize();
      camUp.crossVectors(camDir, camRight).normalize();
      if (cam.zoom !== view.zoom) { cam.zoom = view.zoom; cam.updateProjectionMatrix(); }
      cam.position.copy(view.c).addScaledVector(camDir, 60).addScaledVector(camRight, ox).addScaledVector(camUp, oy);
      cam.lookAt(cam.position.clone().addScaledVector(camDir, -60));
    }

    // Labels follow their stations on screen
    const v = new T.Vector3();
    function placeLabels() {
      for (const s of ALL) {
        const st = stations[s].g.scale.y;
        v.copy(anchors[s]); v.y = .6 + (anchors[s].y - .6) * st + stations[s].lift;
        v.project(cam);
        lbls[s].style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
    for (const s of ALL) stations[s].lift = 0;

    // Timeline: stations rise, then the conveyor rolls every box in to its station
    const ease = u => 1 - Math.pow(1 - u, 3);
    const back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
    const clamp = u => Math.max(0, Math.min(1, u));
    const easeIO = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    let t0 = performance.now(), labelsT;
    function restart() {
      t0 = performance.now();
      lblLayer.classList.remove('show');
      clearTimeout(labelsT);
      labelsT = setTimeout(() => lblLayer.classList.add('show'), STILL ? 0 : 2300);
    }
    const ROLL = 26, ROLL_START = .55, ROLL_DUR = 1.9;
    let beltPos = 0, lastBelt = 0;
    function animate(now) {
      const t = STILL ? 99 : (now - t0) / 1000;
      let flying = 0;
      if (vTo) {
        const u = STILL ? 1 : clamp((now - vT0) / 1100), e = easeIO(u);
        view.c.lerpVectors(vFrom.c, vTo.c, e); view.zoom = vFrom.zoom + (vTo.zoom - vFrom.zoom) * e;
        if (u >= 1) vTo = null; else flying++;
      }
      ALL.forEach((s, i) => {
        const u = clamp((t - i * .12) / .7), sy = Math.max(.001, back(u));
        stations[s].g.scale.set(.85 + .15 * u, sy, .85 + .15 * u);
      });
      let rolling = 0;
      for (const b of boxes) {
        let x = b.fx, y = b.fy;
        if (b.s === 'hold') {
          const u = clamp((t - 1.7 - b.k * .18) / .55);
          y = b.fy + (1 - ease(u)) * 7;
          b.g.visible = u > 0;
        } else {
          const u = clamp((t - ROLL_START - b.rank * .028) / ROLL_DUR);
          x = b.fx - ROLL * (1 - ease(u));
          if (u < 1) rolling++;
        }
        // hop when its stage is chosen
        const hu = (now - b.hop) / 1000 - b.k * .06;
        if (hu > 0 && hu < .38) y += Math.sin(hu / .38 * Math.PI) * .6;
        // details view: the box flies from the conveyor to a spot in front of its machine, spinning once
        let z = b.fz, ry = 0;
        const fu = STILL ? 1 : clamp((now - b.pT0) / 950);
        b.pv = b.pFrom + (b.pTo - b.pFrom) * easeIO(fu);
        if (fu < 1) flying++;
        if (b.pv > 0 && b.dest) {
          const q = b.pv;
          x += (b.dest.x - x) * q; z += (b.dest.z - z) * q; y += (b.dest.y - y) * q + Math.sin(Math.PI * q) * 2.4;
          ry = q * Math.PI * 2;
          if (b.p.id === sel && q > .99 && !STILL) { y += .4 + Math.sin(now / 1000 * 2.2) * .08; ry += Math.sin(now / 1000 * 1.3) * .3; }
          else if (b.p.id === sel && q > .99) y += .4;
        }
        b.g.position.set(x, y, z);
        b.g.rotation.y = ry;
      }
      // critical view: the other boxes fade, the light dims, the pad opens and the beacons spin
      const cTo = mode === 'crit' ? 1 : 0;
      critFade = STILL ? cTo : critFade + (cTo - critFade) * .09;
      if (Math.abs(cTo - critFade) < .002) critFade = cTo; else flying++;
      card.opacity = tape.opacity = logoM.opacity = 1 - .72 * critFade;
      hemi.intensity = 1.8 - .5 * critFade; sun.intensity = 2.3 - .6 * critFade;
      lane.visible = critFade > .01; lane.scale.setScalar(Math.max(.001, back(critFade)));
      const PER = 1.6, ph = STILL ? 0 : (now / 1000 / PER) % 1, pulse = STILL ? .5 : .5 + .5 * Math.cos(ph * Math.PI * 2);   // one flash per 1.6 s
      for (const bc of beacons) {
        bc.g.scale.set(1, Math.max(.001, back(clamp((t - .75) / .7))), 1);   // rises from the floor after the machines
        bc.hov += ((hoverBeacon ? 1 : 0) - bc.hov) * .2;
        bc.domeM.emissiveIntensity = .35 + .6 * pulse + .5 * Math.max(critFade, bc.hov);
        bc.light.intensity = (1.5 + 3 * pulse) * (.6 + critFade + bc.hov);
        // the beam always turns slowly; it gets brighter and faster when pointed at and in the critical view
        const lit = Math.max(critFade, bc.hov);
        bc.beamM.opacity = .07 + .18 * lit; bc.spin.visible = !STILL || lit > .01;
        bc.spd += ((2.2 + 4.4 * lit) - bc.spd) * .08;                       // turns per second eases up and down
        bc.spin.rotation.y = (bc.spin.rotation.y + bc.spd * Math.min(.05, (now - (bc.last || now)) / 1000)) % (Math.PI * 2); bc.last = now;   // by elapsed time, so the turn is even
        // the lamp head bobs and grows a little when pointed at
        bc.top.position.y = bc.hov * (.25 + (STILL ? 0 : Math.sin(now / 1000 * 9) * .05)); bc.top.scale.setScalar(1 + .12 * bc.hov);
        bc.pad.material.emissiveIntensity = (.05 + .25 * pulse) * (1 + lit);
        bc.rings.forEach((r, k) => { const q = (ph + k / 2) % 1; r.scale.setScalar(.45 + q * 1.3); r.material.opacity = STILL ? 0 : (1 - q) * (.45 + .3 * lit); });
      }
      // belt lines move with the boxes
      const lead = train.length ? train[0] : null;
      if (lead) beltPos = lead.g.position.x;
      beltTex.offset.x -= (beltPos - lastBelt) / .9 * 1; lastBelt = beltPos;
      // the chosen station's sign glows and the station bobs once
      for (const s of ALL) {
        const on = s === active || s === mode, sg = stations[s].sign.material;
        sg.emissiveIntensity += ((on ? .55 : .12) - sg.emissiveIntensity) * .15;
        const hu = (now - (stations[s].hopAt || -1e9)) / 1000;
        stations[s].lift = hu > 0 && hu < .45 ? Math.sin(hu / .45 * Math.PI) * .25 : 0;
        stations[s].g.position.y = stations[s].lift;
      }
      const sb = sel && boxes.find(b => b.p.id === sel);
      if (sb && sb.pv > .99) {
        ring.position.set(sb.dest.x, .03, sb.dest.z);
        ring.material.color.set(sb.p.crit ? '#dc3c3d' : HEX[sb.s] === ORANGE ? orange3D(1) : HEX[sb.s]);
        ring.material.opacity += (.9 - ring.material.opacity) * .15;
        ring.scale.setScalar(1 + (STILL ? 0 : Math.sin(now / 1000 * 3) * .06));
      } else ring.material.opacity += (0 - ring.material.opacity) * .25;
      return t < ROLL_START + ROLL_DUR + 1.2 || rolling > 0 || flying > 0 || !!mode;
    }

    // Picking: which station or box is under the pointer
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    let pointer = null, hoverPid = null, hoverStage = null, hoverBeacon = false, dirty = true;
    function doPick() {
      if (!pointer) return;
      const r = canvas.getBoundingClientRect();
      ndc.set((pointer.x - r.left) / r.width * 2 - 1, -((pointer.y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(pick, false)[0], ud = hit ? hit.object.userData : null;
      hoverPid = ud && ud.pid || null;
      hoverStage = ud && ud.stage || null;
      hoverBeacon = !!(ud && ud.beacon);
      canvas.style.cursor = ud ? 'pointer' : '';
      if (mode) { pointer = null; return; }
      if (ud && ud.stage) setActive(ud.stage); else if (active) clearSoon();
      pointer = null;
    }
    cover.addEventListener('pointermove', e => {
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      const overUI = !!(e.target.closest && e.target.closest('.cv-detail, .cv-count, .w3d-lbl, .w3d-tag, .cv-panel, .nav'));
      pointer = overUI ? null : { x: e.clientX, y: e.clientY, overUI };
      if (overUI) { canvas.style.cursor = ''; hoverBeacon = false; if (active && !mode && !e.target.closest('.w3d-lbl')) clearSoon(); }
      dirty = true;
    });
    cover.addEventListener('pointerleave', () => { px = py = 0; hoverBeacon = false; dirty = true; if (active && !mode) clearSoon(); });
    // click a box: that project; click a machine: every project at that stage
    canvas.addEventListener('click', e => {
      pointer = { x: e.clientX, y: e.clientY };
      doPick();
      // the alarm pole opens the critical view
      if (hoverBeacon) { enter('crit'); return; }
      if (mode) {
        if (hoverPid && order.includes(hoverPid)) select(hoverPid);
        else if (hoverStage && hoverStage !== mode) enter(hoverStage, hoverPid);
        return;
      }
      if (hoverStage) enter(hoverStage, hoverPid);
    });

    // Details view: fly to a machine, bring its boxes forward, show one project at a time
    const tagLayer = $('#w3dTags'), cardEl = $('#cvCard');
    let mode = null, sel = null, order = [], tagEls = [], tagT, pres = false;
    function placeTags() {
      for (const t of tagEls) {
        v.copy(t.b.g.position); v.y += .95; v.project(cam);
        t.el.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
    function sendBack(g, base) { boxes.forEach(b => { if (inGroup(b, g)) { b.pFrom = b.pv; b.pTo = 0; b.pT0 = base + b.k * 40; } }); }
    function enter(s, pid) {
      const now = performance.now();
      if (mode && mode !== s) sendBack(mode, now);
      mode = s;
      setActive(null);
      cover.classList.add('detail');
      const crit = s === 'crit';
      if (crit) { for (const k of ALL) if (critAt(k)) stations[k].hopAt = now; } else stations[s].hopAt = now;
      const L = crit ? critBoxes : boxes.filter(b => b.s === s).sort((a, b) => a.k - b.k), n = L.length;
      const cols = crit ? CC : colsFor(n), rows = Math.ceil(n / cols);
      const cx = crit ? CX : stations[s].g.position.x, zBack = -3.9, z0 = crit ? CZ0 : 3.1, y0 = crit ? .61 : .45;
      L.forEach((b, i) => {
        b.dest = new T.Vector3(cx + (i % cols - (cols - 1) / 2) * SP, y0, z0 + Math.floor(i / cols) * SP);
        b.pFrom = b.pv; b.pTo = 1; b.pT0 = now + (crit ? 250 + i * 90 : i * 70);
      });
      order = L.map(b => b.p.id);
      $('#cvDots').innerHTML = L.map(b => `<button class="${b.p.crit ? 'crit' : ''}" data-pid="${esc(b.p.id)}" aria-label="${esc(b.p.id)}"></button>`).join('');
      const zEnd = z0 + (rows - 1) * SP, span = Math.max(cols * SP + 3, zEnd - zBack + 4.5);
      // aim a little left of the boxes so they sit clear of the details card on wide screens
      // presenting: the cards take the left of the screen, so the machine sits smaller, further right
      const zoom = Math.min(2.4, Math.max(pres ? .8 : 1.25, VIEW_H * (pres ? .5 : .78) / span)), aim = new T.Vector3(cx, 1, (zBack + zEnd) / 2 - (crit ? 1.6 : 0));
      if (W / H > 1.25) aim.addScaledVector(new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), camDir).normalize(), -(VIEW_H * W / H / zoom) * (pres ? .33 : .13));
      flyTo(aim, zoom);
      const nc = L.filter(b => b.p.crit).length, nm = new Set(L.map(b => b.s)).size;
      $('.cv-phead').style.setProperty('--c', crit ? '#dc3c3d' : HEX[s]);
      $('#cvPName').textContent = crit ? 'Critical projects' : LABEL[s];
      $('#cvPSub').textContent = crit ? `${n} project${n === 1 ? '' : 's'} at ${nm} machine${nm === 1 ? '' : 's'}`
        : `${n} project${n === 1 ? '' : 's'}${nc ? `, ${nc} critical` : ''}`;
      tagLayer.innerHTML = L.map(b => `<button class="w3d-tag${b.p.crit ? ' crit' : ''}" data-pid="${esc(b.p.id)}">${esc(b.p.id.split(' / ')[0])}${b.p.id.includes(' / ') ? '+' : ''}</button>`).join('');
      tagEls = [...tagLayer.children].map((el, i) => ({ el, b: L[i] }));
      tagLayer.classList.remove('show');
      clearTimeout(tagT); tagT = setTimeout(() => tagLayer.classList.add('show'), STILL ? 0 : (crit ? 1250 : 1000) + n * 80);
      if (pres) { sel = null; for (const t of tagEls) t.el.classList.remove('sel'); }   // every card is shown, so no single box is singled out
      else select(pid && order.includes(pid) ? pid : order[0]);
      dirty = true;
    }
    function exit(instant) {
      if (!mode) return;
      sendBack(mode, instant ? performance.now() - 5000 : performance.now());
      mode = null; sel = null; tagEls = []; tagLayer.innerHTML = ''; tagLayer.classList.remove('show');
      cover.classList.remove('detail');
      if (instant) { view.c.copy(target); view.zoom = 1; vTo = null; } else flyTo(target, 1);
      dirty = true;
    }
    function select(pid) {
      if (!pid) return;
      sel = pid;
      const p = byId[pid], i = order.indexOf(pid);
      for (const t of tagEls) t.el.classList.toggle('sel', t.b.p.id === pid);
      for (const dt of $('#cvDots').children) dt.classList.toggle('on', dt.dataset.pid === pid);
      $('#cvPos').textContent = `${i + 1} / ${order.length}`;
      const acts = ACTIONS.map((a, k) => ({ ...a, k })).filter(a => a.pid === pid);
      const STEPS = ['design', 'wait', 'build', 'ship'], SHORT = { design: 'Design', wait: 'Waiting', build: 'Build & QC', ship: 'Ship' }, si = STEPS.indexOf(p.stage);
      const critLabel = /critical/i.test(p.status) ? p.status : 'Critical, ' + p.status.toLowerCase();
      const badge = o => { const d = DEPTS.find(d => d.name === o) || { tint: '#ebf0f7', ic: '#55637d', ico: '<circle cx="12" cy="12" r="4"/>' }; return `<span style="--t:${d.tint};--ic:${d.ic}" title="${esc(o)}"><svg viewBox="0 0 24 24">${d.ico}</svg></span>`; };
      cardEl.className = 'cv-card';
      cardEl.style.setProperty('--c', HEX[p.stage]);
      cardEl.innerHTML = `${p.crit ? `<div class="cv-alert"><i></i>${esc(critLabel)}</div>` : ''}
        <div class="cv-cbody">
          <div class="cv-ctop">
            <div><div class="cv-cid">${esc(p.id)}</div>
              <div class="cv-cst">${p.crit ? '' : `<span class="cv-stat">${esc(p.status)}</span>`}${p.today ? '<span class="tag t-ship">Ships today</span>' : ''}</div></div>
            <div class="cv-cust"><small>Customer</small><b>${esc(p.cust)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}</div>
          </div>
          ${si < 0 ? '<div class="cv-parked">Parked, not on the line right now</div>'
            : `<div class="cv-track" style="--fill:${si / 3}">${STEPS.map((s, i) => `<div class="cv-tstep${i < si ? ' done' : i === si ? ' now' : ''}"><i></i>${SHORT[s]}</div>`).join('')}</div>`}
          <p class="cv-rem">${esc(p.remarks)}</p>
          ${acts.length ? `<div class="cv-sec"><div class="cv-sh">Action this week</div>${acts.map(a => `<div class="cv-act"><div class="cv-av">${a.owners.map(badge).join('')}</div><div class="cv-aw"><b>${esc(a.owners.join(' + '))}${done[a.k] ? ', done ✓' : ''}</b><span>${esc(a.text)}</span></div></div>`).join('')}</div>` : ''}
        </div>`;
      cardEl.classList.remove('flip'); void cardEl.offsetWidth; cardEl.classList.add('flip');
      const b = boxes.find(b => b.p.id === pid); if (b) b.hop = performance.now() - b.k * 60;
      dirty = true;
    }
    const step = d => { if (!mode) return; const i = order.indexOf(sel); select(order[(i + d + order.length) % order.length]); };
    $('#cvBack').addEventListener('click', () => exit(false));
    $('#cvPrev').addEventListener('click', () => step(-1));
    $('#cvNext').addEventListener('click', () => step(1));
    tagLayer.addEventListener('click', e => { const t = e.target.closest('.w3d-tag'); if (t) select(t.dataset.pid); });
    $('#cvDots').addEventListener('click', e => { const t = e.target.closest('[data-pid]'); if (t) select(t.dataset.pid); });
    // the card leans a little toward the pointer
    if (!STILL) {
      cardEl.addEventListener('pointermove', e => {
        const r = cardEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cardEl.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); cardEl.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
      });
      cardEl.addEventListener('pointerleave', () => { cardEl.style.setProperty('--ry', '0deg'); cardEl.style.setProperty('--rx', '0deg'); });
    }
    window.coverKey = e => {
      if (!mode || !cover.classList.contains('on')) return false;
      if (e.key === 'Escape' || e.key === 'Backspace') { exit(false); return true; }
      if (e.key === 'ArrowRight') { step(1); return true; }
      if (e.key === 'ArrowLeft') { step(-1); return true; }
      return false;
    };

    // Render loop: full speed while something moves, slow while only the sunlight drifts
    // Render loop: the scene keeps moving whenever any of it is on screen, also while the page turns
    let lastRender = 0, wasOn = false, played = false;
    function frame(now) {
      requestAnimationFrame(frame);
      // keeps moving while the page turns: drawn whenever any of it shows, not only once scrolling stops
      const top = cover.offsetTop - scrollY, vh = innerHeight;
      const inView = cover.classList.contains('on') || (cover.offsetHeight > 0 && top > -vh + 2 && top < vh - 2);
      if (!inView) {
        // fully covered: close any open view at once and draw that one picture, so coming back shows no jump
        if (wasOn) { wasOn = false; if (mode) { exit(true); animate(now); placeCamera(); renderer.render(sc, cam); } }
        return;
      }
      if (document.hidden || !ready) return;
      // the opening plays the first time only; coming back, the scene simply carries on
      if (!wasOn) { wasOn = true; if (!played) { played = true; restart(); } }
      const tx = STILL ? 0 : px * 2.2, ty = STILL ? 0 : -py * 1.4;
      const moving = Math.abs(tx - ox) + Math.abs(ty - oy) > .002;
      ox += (tx - ox) * .06; oy += (ty - oy) * .06;
      doPick();
      const busy = animate(now) || (beacons.length > 0 && !STILL) ||   // the alarm pole turns all the time: draw every frame
        moving || dirty || boxes.some(b => now - b.hop < 1500) || ALL.some(s => now - (stations[s].hopAt || 0) < 600);
      if (!busy && now - lastRender < 90) return;
      placeLight(now / 1000);
      placeCamera();
      renderer.render(sc, cam);
      placeLabels();
      placeTags();
      lastRender = now; dirty = false;
    }
    resize();
    addEventListener('resize', resize);
    // the shaders are prepared in the background first (the graphics driver builds them on its own threads),
    // so the opening starts on a ready scene instead of stuttering through its first frames
    let ready = false;
    const go = () => { ready = true; };
    if (renderer.compileAsync && !STILL) { renderer.compileAsync(sc, cam).then(go, go); setTimeout(go, 1500); } else go();
    requestAnimationFrame(frame);

    // for testing: ?stage=wait opens that machine straight away
    const qs = location.search.match(/[?&]stage=([a-z]+)/);
    if (qs && (stations[qs[1]] || qs[1] === 'crit')) setTimeout(() => enter(qs[1]), 0);

    return {
      enter,
      exit,
      setPresent(v) { pres = v; },
      onActive(s) {
        const now = performance.now();
        if (!s) return;
        boxes.forEach(b => { if (b.s === s) b.hop = now; });
        stations[s].hopAt = now;
        dirty = true;
      }
    };
  }
})();
