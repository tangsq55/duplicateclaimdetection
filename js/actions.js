/* Page 2, Actions: the 3D board of department notes. */

/* ============ 2 · actions: a board of department piles; open a department to see what it needs to do ============ */
const KEY = 'nsw-actions-2026-12-07';
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { }
(function () {
  const sec = $('.slide.acts'), canvas = $('#a3d'), cardEl = $('#acCard'), labels = $('#acLabels'), allBtn = $('#acAll');
  const STILL = RM || /[?&]still\b/.test(location.search);
  const DEPT = Object.fromEntries(DEPTS.map(d => [d.name, d]));
  const OK = '#0b8a3a', N = ACTIONS.length;
  const icon = d => `<svg viewBox="0 0 24 24">${d.ico}</svg>`;
  const ofDept = name => ACTIONS.map((a, i) => i).filter(i => ACTIONS[i].owners.includes(name));
  const isCrit = i => { const p = byId[ACTIONS[i].pid]; return !!(p && p.crit); };
  labels.innerHTML = DEPTS.map(d => `<button class="w3d-lbl" role="listitem" data-dept="${esc(d.name)}" style="--c:${d.ic}"></button>`).join('');
  const lbls = [...labels.children];
  let scene = null, cur = null, dept = null;
  const scope = () => dept ? ofDept(dept) : ACTIONS.map((a, i) => i);

  // the totals: under the title and on each department label (red bubble: open actions on critical projects)
  function refresh() {
    const L = scope();
    $('#acNum').textContent = L.length;
    $('#acWhat').textContent = dept ? `${dept} actions` : 'actions';
    lbls.forEach(b => {
      const name = b.dataset.dept, all = ofDept(name), open = all.filter(i => !done[i]), cr = open.filter(isCrit).length;
      b.innerHTML = `<b>${open.length || '✓'}</b><span>${esc(name)}</span>${cr ? `<em>${cr}</em>` : ''}`;
      b.classList.toggle('act', name === dept);
      b.setAttribute('aria-label', `${name}: ${open.length} of ${all.length} actions to do${cr ? `, ${cr} on critical projects` : ''}`);
    });
    labels.classList.toggle('dim', !!dept);
  }

  // the card for the chosen action
  function renderCard(flip) {
    const i = cur, a = ACTIONS[i], p = byId[a.pid], L = scope(), k = L.indexOf(i);
    const own = dept && a.owners.includes(dept) ? dept : a.owners[0], d0 = DEPT[own], partners = a.owners.filter(o => o !== own);
    const dn = !!done[i], crit = !!(p && p.crit);
    $('#acPos').textContent = `${k + 1} / ${L.length}`;
    cardEl.style.setProperty('--c', d0.ic);
    cardEl.classList.toggle('is-done', dn);
    cardEl.setAttribute('aria-label', `${own}, action ${k + 1} of ${L.length}`);
    cardEl.innerHTML = `
      <div class="ad-top">
        <span class="ad-dept"><i>${icon(d0)}</i>${esc(own)}</span>
        <span class="ad-state">${dn ? 'Done' : 'To do'}</span>
      </div>
      <h3 class="ad-task">${esc(a.text)}</h3>
      <dl class="ad-facts">
        <div><dt>Project</dt><dd>${esc(a.pid)}${crit ? '<span class="ad-crit">Critical</span>' : ''}</dd></div>
        ${p ? `<div><dt>Customer</dt><dd>${esc(p.cust)}</dd></div>
        <div><dt>Stage</dt><dd><i style="--c:${STAGES[p.stage].c}"></i>${STAGES[p.stage].name}</dd></div>` : ''}
      </dl>
      ${partners.length ? `<div class="ad-with">Together with ${partners.map(o => `<b style="--c:${DEPT[o].ic}"><i>${icon(DEPT[o])}</i>${esc(o)}</b>`).join('')}</div>` : ''}
      <button class="ad-tick${dn ? ' on' : ''}" id="acTick" aria-pressed="${dn}">
        <i class="ad-check" aria-hidden="true"></i>
        <span class="ad-tl"><b>${dn ? 'Done' : 'Mark as done'}</b>${dn ? '' : '<small>The note moves to the done ledge</small>'}</span>
        ${dn ? '<em>Undo</em>' : ''}
      </button>`;
    if (flip) { cardEl.classList.remove('flip'); void cardEl.offsetWidth; cardEl.classList.add('flip'); }
  }

  function open(i) {
    if (i == null || !ACTIONS[i]) return;
    const same = cur === i;
    cur = i;
    sec.classList.add('detail');
    renderCard(!same);
    if (scene) scene.focus(i);
  }
  function close() { if (cur == null) return; cur = null; sec.classList.remove('detail'); if (scene) scene.focus(null); }
  function step(dir) { if (cur == null) return; const L = scope(), k = L.indexOf(cur); open(L[(k + dir + L.length) % L.length]); }
  // a department: its pile fans out into readable notes; the other piles fade away
  function openDept(name) {
    if (!DEPT[name]) return;
    if (dept !== name) { close(); dept = name; sec.classList.add('in-dept'); allBtn.hidden = false; refresh(); }
    if (!scene) { const L = ofDept(name), i = L.find(j => !done[j]); open(i != null ? i : L[0]); }
  }
  function closeDept() { close(); if (!dept) return; dept = null; sec.classList.remove('in-dept'); allBtn.hidden = true; refresh(); }
  function toggle(i) {
    done[i] = !done[i];
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { }
    refresh(); renderCard(false);
    if (done[i]) $('#acTick').classList.add('just');   // play the tick pop only when it was just pressed
    if (scene) scene.setDone(i);
    if (!done[i]) return;
    // celebrate: a small burst at the button, a big one when the whole week is finished
    const b = $('#acTick').getBoundingClientRect();
    confetti(b.left + b.width / 2, b.top + b.height / 2, 26, .8);
    if (ACTIONS.every((a, j) => done[j])) setTimeout(() => confetti(innerWidth * .5, innerHeight * .35, 90, 1.6), 700);
  }
  labels.addEventListener('click', e => { const b = e.target.closest('[data-dept]'); if (b) openDept(b.dataset.dept); });
  labels.addEventListener('mouseover', e => { const b = e.target.closest('[data-dept]'); if (scene) scene.hover(b ? b.dataset.dept : null); });
  labels.addEventListener('mouseleave', () => { if (scene) scene.hover(null); });
  allBtn.addEventListener('click', closeDept);
  $('#acBack').addEventListener('click', close);
  $('#acPrev').addEventListener('click', () => step(-1));
  $('#acNext').addEventListener('click', () => step(1));
  cardEl.addEventListener('click', e => { if (e.target.closest('#acTick') && cur != null) toggle(cur); });
  if (!STILL) {
    cardEl.addEventListener('pointermove', e => {
      const r = cardEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cardEl.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); cardEl.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
    });
    cardEl.addEventListener('pointerleave', () => { cardEl.style.setProperty('--ry', '0deg'); cardEl.style.setProperty('--rx', '0deg'); });
  }
  window.actsKey = e => {
    if (!sec.classList.contains('on')) return false;
    if (cur != null) {
      if (e.key === 'Escape' || e.key === 'Backspace') { close(); return true; }
      if (e.key === 'ArrowRight') { step(1); return true; }
      if (e.key === 'ArrowLeft') { step(-1); return true; }
      return false;
    }
    if (dept && (e.key === 'Escape' || e.key === 'Backspace')) { closeDept(); return true; }
    return false;
  };
  // present mode: one department per key press (null: all departments)
  window.actsPresent = { dept(name) { ensure3D(); close(); if (name) openDept(name); else closeDept(); } };
  refresh();

  // the 3D scene is built once the first page's opening has played (or sooner, as soon as anyone heads this way)
  const build3D = () => {
    try { if (window.THREE) scene = build(); } catch (err) { console.warn('Actions 3D not available', err); scene = null; }
    if (!scene) sec.classList.add('no3d');
  };
  const ensure3D = window.THREE ? afterOpening(build3D, 2600) : build3D;
  if (!window.THREE) ensure3D();

  // The scene: a pale sky, the departments on floating plinths, warm sun, soft white blocks with coloured signs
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
    sc.fog = new T.Fog('#e8edf4', 42, 95);   // the far clouds melt into the pale sky
    const cam = new T.PerspectiveCamera(30, 1, .5, 300);

    sc.add(new T.HemisphereLight('#ffffff', '#d2dbe9', 1.8));
    const sun = new T.DirectionalLight('#ffe7cc', 2.3);
    sun.position.set(-12, 22, 16); sun.target.position.set(0, 4, 0);
    // a soft cool fill from in front, so the board face and the paper read white instead of grey
    const fill = new T.DirectionalLight('#f0f4ff', .9); fill.position.set(5, 9, 30); fill.target.position.set(0, 5, 0); sc.add(fill, fill.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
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
    const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
    const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };

    const m4 = new T.Matrix4();   // shared scratch matrix

    // The board: a soft white block standing on a plinth, a ledge along its bottom for finished notes
    const BW = 12.4, BH = 9.4, BD = .5, PL = .7, NW = 2.3, NH = 2.5, LY = -BH / 2 + .5;
    let pres = false;   // present mode: the camera frames the board close up and the notes carry larger type
    const PWX = 1.3;    // present, inside a department: notes this much wider (the text drawn narrower to match, so it keeps its shape)
    // present, each department step opens on its symbol alone in the middle, so the room sees whose actions follow;
    // after INTRO ms it sinks and the board rises with the notes
    const INTRO = 1500;
    let intro = false, introDept = null, introEnd = 0;
    const dept0 = () => dept;   // the chosen department, for code that sees it as none during the intro
    // the board and its plinth stand together; with no department chosen they wait under the floor
    const stand = new T.Group(); sc.add(stand);
    const SUNK = -(PL + BH + 1.2);
    let standY = SUNK;
    const plinth = shadowy(new T.Mesh(rbox(BW + .6, PL, 1.8, .25), mat('#edf1f6', .6))); plinth.position.set(0, PL / 2, 0); stand.add(plinth);
    const board = new T.Group(); board.position.set(0, PL + BH / 2, 0); board.rotation.x = -.05; stand.add(board);
    // white enamel: a faint lavender toward the lower right and a soft diagonal sheen from the upper left
    const enamel = (() => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 388; const c = cv.getContext('2d');
      if (!c || !c.createLinearGradient) return null;
      let g = c.createLinearGradient(0, 0, 512, 388); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e7eef8');
      c.fillStyle = g; c.fillRect(0, 0, 512, 388);
      g = c.createLinearGradient(40, 0, 300, 260);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,.95)'); g.addColorStop(.58, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 512, 388);
      const x = tex(cv); x.wrapS = x.wrapT = T.ClampToEdgeWrapping; x.repeat.set(1 / BW, 1 / BH); x.offset.set(.5, .5); return x;
    })();
    const slabM = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .38, metalness: 0, clearcoat: .7, clearcoatRoughness: .3, map: enamel, emissive: '#ffffff', emissiveMap: enamel, emissiveIntensity: .1 });
    const slab = shadowy(new T.Mesh(rbox(BW, BH, BD, .3), slabM)); slab.position.z = -BD / 2; board.add(slab);
    const ledge = shadowy(new T.Mesh(rbox(BW - 1, .16, .6, .07), mat('#ffffff', .4))); ledge.position.set(0, LY, .3); board.add(ledge);

    // Department signs: coloured rounded blocks across the top, like the machine signs on the first page
    const D = DEPTS.length, colX = k => (k - (D - 1) / 2) * 3, SY0 = 2.3, SY1 = 3.75, PY0 = 1.6;
    const signG = rbox(2.5, .8, .3, .14), pick = [];
    const signs = DEPTS.map((d, k) => {
      const c3 = d.ic === ORANGE ? orange3D(1) : d.ic;   // the orange painted to show as the logo orange
      const m = shadowy(new T.Mesh(signG, mat(c3, .75, { emissive: c3, emissiveIntensity: .1, transparent: true })));
      m.position.set(colX(k), SY0, .15); m.userData = { dept: d.name, sign: true }; board.add(m); pick.push(m);
      // a soft glow of the department's colour on the board, spilling down from the sign
      const gcv = document.createElement('canvas'); gcv.width = 256; gcv.height = 192; const gc = gcv.getContext('2d');
      let glowM = null;
      if (gc && gc.createRadialGradient) {
        const rg = gc.createRadialGradient(128, 70, 6, 128, 84, 118); rg.addColorStop(0, d.ic + 'aa'); rg.addColorStop(.45, d.ic + '40'); rg.addColorStop(1, d.ic + '00');
        gc.fillStyle = rg; gc.fillRect(0, 0, 256, 192);
        glowM = new T.MeshBasicMaterial({ map: tex(gcv), transparent: true, depthWrite: false, toneMapped: false, opacity: .5 });
        const glow = new T.Mesh(new T.PlaneGeometry(3.5, 2.7), glowM); glow.position.set(0, -.8, -.14); m.add(glow);   // stays inside the board, even with the signs raised
      }
      return { m, glowM, name: d.name, x: colX(k), y: SY0, op: 1 };
    });

    // Notes: paper that hangs from its top edge and curls out a little at the bottom
    const noteG = new T.PlaneGeometry(NW, NH, 1, 12); noteG.translate(0, -NH / 2, 0);
    { const pa = noteG.attributes.position; for (let k = 0; k < pa.count; k++) { const u = -pa.getY(k) / NH; pa.setZ(k, .2 * u * u * u); } noteG.computeVertexNormals(); }
    const CVW = 512, CVH = 556, F = '"Segoe UI Variable Text", "Segoe UI", sans-serif';
    const code = a => a.pid.split(' / ')[0] + (a.pid.includes(' / ') ? '+' : '');
    function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function lines(c, text, max, n) {
      const out = []; let line = '';
      for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
      if (line) out.push(line);
      if (out.length > n) { out.length = n; let l = out[n - 1]; while (l && c.measureText(l + '…').width > max) l = l.slice(0, -1); out[n - 1] = l.replace(/\s+\S*$/, '') + '…'; }
      return out;
    }
    // front: what needs to be done first, in large type; the project code, Critical and any partner department underneath
    function drawFront(n) {
      const c = n.cv.getContext('2d'); if (!c || !c.fillText) return;
      const k = n.wide ? PWX : 1, a = ACTIONS[n.i], dn = !!done[n.i], W = CVW * k, H = CVH, crit = isCrit(n.i) && !dn;
      c.setTransform(1 / k, 0, 0, 1, 0, 0);   // a wide note stretches the picture by k: draw k times narrower
      const partner = a.owners.filter(o => o !== n.d);
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#fdfdff'; c.fillRect(0, 0, W, H);
      const sh = c.createLinearGradient(0, H * .5, 0, H); sh.addColorStop(0, 'rgba(15,44,94,0)'); sh.addColorStop(1, 'rgba(15,44,94,.07)');
      c.fillStyle = sh; c.fillRect(0, 0, W, H);
      c.fillStyle = dn ? '#c7cfdb' : DEPT[n.d].ic; c.fillRect(0, 0, W, 18);
      // B: present mode, read from across the room: larger type, the small labels most of all
      const B = pres, z = B ? 1.33 : 1;
      c.font = `600 ${B ? 43 : 38}px ${F}`; c.fillStyle = dn ? '#b2bccb' : '#0f2c5e';   // 43: 22px on a 1600-wide screen
      lines(c, a.text, W - 64, B ? 6 : partner.length ? 6 : 7).forEach((l, k) => c.fillText(l, 32, (B ? 88 : 84) + k * (B ? 53 : 50)));
      const by = partner.length ? H - (B ? 84 : 74) : H - 36;
      c.font = `700 ${B ? 45 : 40}px ${F}`; c.fillStyle = dn ? '#a1abbd' : '#2f4466'; c.fillText(code(a), 32, by);
      if (crit) {
        const x0 = 32 + c.measureText(code(a)).width + 18;
        c.font = `700 ${24 * z}px ${F}`; const tw = c.measureText('Critical').width;
        c.fillStyle = '#fdeeee'; rrect(c, x0, by - 32 * z, tw + 46 * z, 42 * z, 21 * z); c.fill();
        c.fillStyle = '#dc3c3d'; c.beginPath(); c.arc(x0 + 20 * z, by - 11 * z, 7 * z, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#a8211f'; c.fillText('Critical', x0 + 34 * z, by - 2 * z);
      }
      if (partner.length) {
        const zw = B ? 1.25 : 1;
        c.font = `600 ${26 * zw}px ${F}`; let x = 32;
        c.fillStyle = dn ? '#b2bccb' : '#55637d'; c.fillText('with', x, H - 30); x += c.measureText('with ').width + 4;
        for (const o of partner) {
          c.fillStyle = dn ? '#d3dae5' : DEPT[o].ic; c.beginPath(); c.arc(x + 9 * zw, H - 30 - 9 * zw, 9 * zw, 0, Math.PI * 2); c.fill();
          c.fillStyle = dn ? '#b2bccb' : '#2f4466'; c.fillText(o, x + 26 * zw, H - 30); x += 26 * zw + c.measureText(o).width + 18;
        }
      }
      if (dn) {
        c.save(); c.translate(W - 86, 96); c.rotate(-.18);
        c.fillStyle = OK; c.beginPath(); c.arc(0, 0, 56, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-24, 1); c.lineTo(-7, 18); c.lineTo(25, -17); c.stroke(); c.restore();
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      n.tex.needsUpdate = true;
    }
    // back: green with a white tick, drawn mirrored because this face is seen from behind
    function drawBack(n) {
      const c = n.cvB.getContext('2d'); if (!c || !c.fillText) return;
      const a = ACTIONS[n.i], W = CVW, H = CVH, cy = H * .4;
      c.save(); c.clearRect(0, 0, W, H); c.translate(W, 0); c.scale(-1, 1);
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2fb35e'); g.addColorStop(1, '#0b8a3a');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#ffffff'; c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(W / 2 - 70, cy + 4); c.lineTo(W / 2 - 20, cy + 54); c.lineTo(W / 2 + 74, cy - 50); c.stroke();
      c.fillStyle = '#ffffff'; c.font = `700 66px ${F}`; c.textAlign = 'center'; c.fillText(code(a), W / 2, cy + 190);
      c.restore();
      n.texB.needsUpdate = true;
    }
    function tex(cv) { const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return x; }

    // one note per department and action (a shared action sits in both piles; only one copy goes to the ledge when done)
    const notes = [];
    DEPTS.forEach(d => ofDept(d.name).forEach(i => {
      const n = { i, d: d.name, ord: notes.length };
      n.cv = document.createElement('canvas'); n.cv.width = CVW; n.cv.height = CVH;
      n.cvB = document.createElement('canvas'); n.cvB.width = CVW; n.cvB.height = CVH;
      n.tex = tex(n.cv); n.texB = tex(n.cvB);
      // crisp white paper: the note glows a little with its own picture, so the light can't turn it grey
      n.fM = new T.MeshStandardMaterial({ map: n.tex, roughness: .85, transparent: true, side: T.FrontSide, emissive: '#ffffff', emissiveMap: n.tex, emissiveIntensity: .3, toneMapped: false }); n.fM.shadowSide = T.DoubleSide;
      n.bM = new T.MeshStandardMaterial({ map: n.texB, roughness: .85, transparent: true, side: T.BackSide, emissive: '#ffffff', emissiveMap: n.texB, emissiveIntensity: .3, toneMapped: false });
      const front = new T.Mesh(noteG, n.fM), back = new T.Mesh(noteG, n.bM); front.castShadow = true;
      n.g = new T.Group(); n.g.add(front, back); board.add(n.g);
      front.userData = back.userData = { note: n }; pick.push(front, back);
      Object.assign(n, { p: new T.Vector3(), f: done[i] ? 1 : 0, s: 1, op: 1, rz: 0, hov: 0, sel: 0, gs: 1, go: 1, grz: 0, wx: 1, wide: false });
      drawFront(n); drawBack(n);
      notes.push(n);
    }));

    // Department symbols: each department's icon as a smooth 3D piece on a white plinth with a turntable;
    // a red ring round the turntable while any of its open actions is on a critical project
    const glossy = c => new T.MeshPhysicalMaterial({ color: c, roughness: .32, metalness: 0, clearcoat: .8, clearcoatRoughness: .25, emissive: c, emissiveIntensity: .06 });
    const whiteM = mat('#f7f9fc', .45), navyM = mat('#2a3f66', .5);
    function extrude(shape, depth, bev = .07) {
      const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .85, bevelSegments: 5, curveSegments: 32 });
      g.translate(0, 0, -depth / 2); return g;
    }
    const part = (g, m, x = 0, y = 0, z = 0) => { const o = shadowy(new T.Mesh(g, m)); o.position.set(x, y, z); return o; };
    const SYM = {
      // a shopping trolley, seen from the side: the basket, two wire lines, the handle and wheels
      Purchasing(c) {
        const g = new T.Group(), s = new T.Shape();
        s.moveTo(-.55, .36); s.lineTo(.72, .36); s.lineTo(.95, 1.36); s.lineTo(-.82, 1.36); s.closePath();
        g.add(part(extrude(s, .82, .09), glossy(c)));
        for (const [y, w] of [[.72, 1.42], [1.04, 1.62]]) g.add(part(rbox(w, .07, .05, .025, 2), whiteM, .07 + (y - .72) * .06, y, .5));
        for (const z of [-.36, .36]) {
          const curve = new T.CatmullRomCurve3([new T.Vector3(-.78, 1.3, z), new T.Vector3(-.98, 1.66, z), new T.Vector3(-1.26, 1.78, z)]);
          g.add(part(new T.TubeGeometry(curve, 24, .065, 12), navyM));
          const wheel = new T.CylinderGeometry(.16, .16, .1, 28); wheel.rotateX(Math.PI / 2);
          for (const x of [-.36, .58]) g.add(part(wheel, navyM, x, .16, z));
        }
        const grip = new T.CylinderGeometry(.085, .085, .92, 20); grip.rotateX(Math.PI / 2);
        g.add(part(grip, navyM, -1.27, 1.78, 0));
        return g;
      },
      // an open-ended wrench, standing at a slant
      Engineering(c) {
        const g = new T.Group(), w = new T.Group(), R = .62, r = .3, h = .52, a0 = Math.PI / 2 + h, a1 = Math.PI / 2 - h + Math.PI * 2;
        const s = new T.Shape();
        s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R); s.absarc(0, 0, R, a0, a1, false);
        s.lineTo(Math.cos(a1) * r, Math.sin(a1) * r); s.absarc(0, 0, r, a1, a0, true); s.closePath();
        const M = glossy(c);
        w.add(part(extrude(s, .3, .07), M), part(rbox(.42, 1.95, .44, .19), M, 0, -1.45, 0));
        const ring = new T.Shape(); ring.absarc(0, 0, .26, 0, Math.PI * 2, false);
        const hole = new T.Path(); hole.absarc(0, 0, .12, 0, Math.PI * 2, true); ring.holes.push(hole);
        w.add(part(extrude(ring, .46, .04), whiteM, 0, -2.18, 0));
        w.rotation.z = -.62; g.add(w);
        return g;
      },
      // a desk calendar: white pages, an orange header with two rings, one day marked
      PMO(c) {
        const g = new T.Group();
        g.add(part(rbox(1.9, 1.8, .42, .16), whiteM, 0, .9, 0), part(rbox(1.94, .52, .48, .17), glossy(c), 0, 1.58, 0));
        const ringG = new T.TorusGeometry(.14, .05, 12, 32); ringG.rotateY(Math.PI / 2);
        for (const x of [-.5, .5]) g.add(part(ringG, navyM, x, 1.86, 0));
        const cellG = rbox(.38, .25, .06, .05, 2), cellM = mat('#dfe5ef', .6), dayM = glossy(c);
        for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 3; cc++) g.add(part(cellG, rr === 1 && cc === 2 ? dayM : cellM, (cc - 1) * .5, 1.04 - rr * .34, .22));
        return g;
      },
      // a factory with a saw-tooth roof (the department icon's outline), windows and a door
      Production(c) {
        const g = new T.Group(), k = .12, s = new T.Shape();
        [[3, 20], [3, 10], [8, 13], [8, 10], [13, 13], [13, 7], [21, 11], [21, 20]].forEach(([x, y], i) => i ? s.lineTo((x - 12) * k, (20 - y) * k) : s.moveTo((x - 12) * k, (20 - y) * k));
        s.closePath();
        g.add(part(extrude(s, .95, .08), glossy(c)));
        for (const x of [-.72, -.22, .28]) g.add(part(rbox(.3, .24, .05, .05, 2), whiteM, x, .5, .57));
        g.add(part(rbox(.3, .5, .05, .05, 2), navyM, .74, .26, .57));
        return g;
      },
    };
    const PLH = .6, TT = .08, SYX = k => (k - (D - 1) / 2) * 4.1, SYZ = 1.2;
    // a round cushion: a low drum with softly rounded edges, turned on a lathe from its profile
    const plinthG = (() => {
      const R = 1.45, r = .22, pts = [new T.Vector2(0, -PLH / 2)];
      for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new T.Vector2(R - r + Math.cos(a) * r, -PLH / 2 + r + Math.sin(a) * r)); }
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(R - r + Math.cos(a) * r, PLH / 2 - r + Math.sin(a) * r)); }
      pts.push(new T.Vector2(0, PLH / 2));
      return new T.LatheGeometry(pts, 96);
    })(), discG = new T.CylinderGeometry(1.12, 1.12, TT, 64), critG = new T.TorusGeometry(1.2, .045, 12, 96);
    critG.rotateX(Math.PI / 2);
    const plinthM = mat('#f4f6fa', .5), discM = mat('#ffffff', .4);
    const syms = DEPTS.map((d, k) => {
      const g = new T.Group(), pl = part(plinthG, plinthM, 0, PLH / 2, 0), disc = part(discG, discM, 0, PLH + TT / 2, 0);
      const critM = mat('#e23b3b', .4, { emissive: '#ff2a2a', emissiveIntensity: .5 });
      const ring = new T.Mesh(critG, critM); ring.position.y = PLH + .04;
      const icon = (SYM[d.name] || SYM.PMO)(d.ic === ORANGE ? orange3D(1.05) : d.ic);   // the orange painted to show as the logo orange
      // stand it on the turntable, centred, about 2.9 high or wide
      const box = new T.Box3().setFromObject(icon), size = box.getSize(new T.Vector3()), sc2 = 2.9 / Math.max(size.x, size.y);
      icon.scale.setScalar(sc2); icon.position.set(-(box.min.x + size.x / 2) * sc2, -box.min.y * sc2, -(box.min.z + size.z / 2) * sc2);
      const spin = new T.Group(); spin.position.y = PLH + TT; spin.add(icon);
      g.add(pl, disc, ring, spin); sc.add(g);
      g.traverse(o => { if (o.isMesh) { o.userData = { dept: d.name, sym: k }; pick.push(o); } });
      ring.raycast = () => { };   // the ring is a signal, not a target
      return { d, k, g, pl, spin, ring, critM, top: PLH + TT + size.y * sc2 + .35, x: SYX(k), y: 0, z: SYZ, s: 1, ry: 0, hov: 0, up: 0, fl: 0 };
    });
    // present, inside a department: the symbol stands outside the board, left of its edge, level with the notes' middle (set by presentFrame)
    const PB = new T.Vector3(-9, 4, .9), PBS = .85;
    // where the chosen department's symbol waits beside the board
    const SIDE = new T.Vector3(-8.4, 0, -1.6);
    /* ---- no floor: each department's plinth floats, bobbing gently, over clouds drifting far below;
       the board rises from under the clouds ---- */
    // far below: a pale sky floor and soft clouds swaying slowly left and right
    const sky = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({ color: '#dfe7f2' })); sky.rotation.x = -Math.PI / 2; sky.position.y = -16; sc.add(sky);
    const puffM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, emissive: '#eef3fa', emissiveIntensity: .35, transparent: true, opacity: .8 });
    const puffG = new T.SphereGeometry(1, 24, 16);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // two staggered rows with clear gaps between them; each sways less than half a gap, so no two ever meet
    const CLOUD_AT = [[-28, -6], [-14, -6], [0, -6], [14, -6], [28, -6], [-21, -17], [-7, -17], [7, -17], [21, -17]];
    const clouds = CLOUD_AT.map(([x, z]) => {
      const g = new T.Group(), n = 3 + Math.floor(rnd() * 2);
      for (let j = 0; j < n; j++) { const p = new T.Mesh(puffG, puffM), r = .6 + rnd() * .5; p.scale.set(r * 1.5, r * .45, r); p.position.set((j - (n - 1) / 2) * 1.1 + rnd() * .3, rnd() * .35, (rnd() - .5) * 1); g.add(p); }
      g.position.set(x + (rnd() - .5) * 2, -8 - rnd() * 1.5, z + (rnd() - .5) * 2); sc.add(g); return { g, x0: g.position.x, a: 1.5 + rnd() * .8, w: .12 + rnd() * .08, ph: rnd() * Math.PI * 2 };
    });
    const skyTick = s => {
      syms.forEach((m, k) => { m.y0 = STILL ? 0 : .12 * Math.sin(s * .7 + k * 1.3); });   // each plinth bobs gently
      clouds.forEach(C => { C.g.position.x = C.x0 + (STILL ? 0 : C.a * Math.sin(s * C.w + C.ph)); });   // each sways round its own place, never leaving
    };

    const critOpen = name => ofDept(name).filter(i => !done[i] && isCrit(i)).length;

    // where each note belongs right now
    const LEDGE = LY + .08 + NH * .45 + .02;
    const READ = new T.Vector3(0, 2.9, 3.2), TILT = [.04, -.03, .025, -.045, .035, -.025, .04];
    // present grid: at most 3 in a row (4 = 3 + 1, 6 = 3 + 3); PCX column step, PRY row step
    const PG = 1.24, PCX = 3.95, PRY = NH * PG + .3;
    const presGrid = n => { const cols = Math.max(1, Math.min(3, n)); return { cols, rows: Math.ceil(n / cols) || 1 }; };
    function place(n, out) {
      const a = ACTIONS[n.i], k = DEPTS.findIndex(d => d.name === n.d), dept = intro ? null : dept0();
      // done: shown only inside its own department, standing on the ledge; hidden in the all-departments view
      if (done[n.i]) {
        const mine = ofDept(n.d).filter(j => done[j]), q = mine.indexOf(n.i);
        n.gs = .45; n.grz = 0; n.go = dept === n.d ? 1 : 0;
        if (dept === n.d) return out.set(-BW / 2 + 1.1 + q * 1.25, LEDGE, .32);
        return out.set(colX(k) + (q - (mine.length - 1) / 2) * .45, LEDGE, .32 + q * .012);
      }
      const open = ofDept(n.d).filter(j => !done[j]), p = open.indexOf(n.i);
      if (dept === n.d) {
        n.go = 1;
        if (cur === n.i) { n.gs = 1.45; n.grz = 0; return out.copy(READ); }
        n.gs = pres ? PG : 1.15; n.grz = TILT[p % TILT.length];
        if (pres) {   // present: the notes centred in even rows, so the camera can come as close as they allow
          const g = presGrid(open.length), r = Math.floor(p / g.cols), inRow = Math.min(g.cols, open.length - r * g.cols);
          return out.set((p % g.cols - (inRow - 1) / 2) * PCX, 3.0 - r * PRY, .06);
        }
        const r = Math.floor(p / 3), inRow = Math.min(3, open.length - r * 3);   // at most 3 in a row, each row centred
        return out.set((p % 3 - (inRow - 1) / 2) * 3, 3.0 - r * 3.05, .06);
      }
      // not its department's turn: hidden in a pile under its sign (the departments show as symbols until one is chosen)
      n.gs = 1; n.go = 0; n.grz = p % 2 ? -.05 : .035 * (p ? 1 : 0);
      return out.set(colX(k) + p * .07, PY0 - p * .06, .06 + (open.length - p) * .03);
    }

    // Camera: perspective from a little above; the board stands right of the title
    // home view: HL the point aimed at (left of the board, so it stands right of the title), HD the distance, HY the height above it
    const HL = new T.Vector3(-3.38, 5.2, 0), HD = 20, HY = 5.5 * HD / 24;
    // the departments view: the symbols seen from up and to the right, as the machines on the first page
    const SL = new T.Vector3(-1.5, 3.2, 2.3), SD = 21.5, SY = 9.2, SYAW = .4;
    const look = SL.clone(), lookTo = look.clone();
    let W = 1, H = 1, px = 0, py = 0, ox = 0, oy = 0, dist = SD, distTo = SD, lift = SY, liftTo = SY, yaw = SYAW, yawTo = SYAW;
    const homeView = () => { lookTo.copy(SL); distTo = SD; liftTo = SY; yawTo = SYAW; };
    // where this page starts, measured on resize only (reading it every frame made the browser redo the layout mid-scroll)
    let secTop = sec.offsetTop;
    addEventListener('load', () => { secTop = sec.offsetTop; });
    function resize() {
      secTop = sec.offsetTop;
      W = sec.clientWidth; H = sec.clientHeight;
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
    }
    function placeCamera() { cam.position.set(look.x + ox * 1.6 + Math.sin(yaw) * dist, look.y + lift + oy, look.z + Math.cos(yaw) * dist); cam.lookAt(look); }
    // present framing: the board centred and as close as the notes allow, clear of the heading and the step bar
    function presentFrame() {
      const t = Math.tan(cam.fov * Math.PI / 360), a = W / H;
      if (!dept) {   // all departments: the four symbols, centred and large
        const d = Math.max(18.5 / (2 * t * a * .92), 7.5 / (2 * t * .7));
        lookTo.set(.3, 1.9, SYZ); distTo = d; liftTo = d * .42; yawTo = SYAW; return;
      }
      if (intro) {   // a department's first moment: its symbol alone, in the middle, close
        const d = Math.max(9 / (2 * t), 6 / (2 * t * a * .6));
        lookTo.set(0, 2.2, SYZ); distTo = d; liftTo = d * .3; yawTo = .25; return;
      }
      yawTo = 0;
      let y0 = -1.7, y1 = 3.7, wc = 12.2;                              // all departments: signs, labels and piles
      if (dept) {
        const g = presGrid(ofDept(dept).filter(j => !done[j]).length);
        y1 = 3.3; y0 = 3.0 - (g.rows - 1) * PRY - NH * PG - .3; wc = g.cols * PCX + .5;
      }
      // the department's symbol stands outside the board, left of its edge, so the room keeps seeing whose actions these
      // are; the camera shows the symbol and the whole board, the same for every department
      const sm = syms.find(m => m.d.name === dept), sw = 2.9 * PBS, sh = sm ? sm.top - .35 + PLH : 4.2;
      PB.set(-BW / 2 - .7 - sw / 2, PL + BH / 2 + (y0 + y1) / 2 - sh * PBS / 2, .9);
      const left = PB.x - sw / 2 - .3, right = BW / 2 + .2, ww = right - left;
      // every department as close as a two-row one (Purchasing), never closer: the notes keep one size
      const dMin = dept ? (3.3 - (3.0 - PRY - NH * PG - .3)) / (2 * t * .76) * 1.04 : 0;
      const d = Math.max(dMin, Math.max((y1 - y0) / (2 * t * .76), ww / (2 * t * a * .95)) * 1.04), vis = 2 * t * d;
      lookTo.set((left + right) / 2, PL + BH / 2 + (y0 + y1) / 2 + .025 * vis, 0); distTo = d; liftTo = 5.5 * d / 24;
    }
    function setPresent(v) {
      if (v === pres) return;
      pres = v;
      notes.forEach(n => { drawFront(n); try { renderer.initTexture(n.tex); } catch (e) { } });
      if (!pres) { if (dept) { lookTo.copy(HL); distTo = HD; liftTo = HY; yawTo = 0; } else homeView(); }
    }
    const v = new T.Vector3();
    const toScreen = p => { v.copy(p); board.localToWorld(v); v.project(cam); return [((v.x + 1) / 2 * W).toFixed(1), ((1 - v.y) / 2 * H).toFixed(1)]; };
    const lv = new T.Vector3();
    // the department labels: over the symbols, or over the board's signs inside a department; they glide between the two
    const lpos = lbls.map(() => null);
    function placeOverlays(snap) {
      let x, y;
      signs.forEach((s, k) => {
        if (dept && !pres) [x, y] = toScreen(lv.set(s.x, s.m.position.y + .5, .3));
        else { const m = syms[k]; v.set(m.g.position.x, m.g.position.y + m.top * m.s, m.g.position.z).project(cam); x = (v.x + 1) / 2 * W; y = (1 - v.y) / 2 * H; }
        const p = lpos[k] || (lpos[k] = [+x, +y]), f = snap || STILL ? 1 : .2;
        p[0] += (x - p[0]) * f; p[1] += (y - p[1]) * f;
        lbls[k].style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`;
      });
    }

    // Motion: notes flutter onto the board one by one; a note that moves peels off, lifts out and swings as it goes
    const ease = u => 1 - Math.pow(1 - u, 3), clamp = u => Math.max(0, Math.min(1, u));
    let t0 = performance.now(), hoverNote = null, hoverDept = null;
    const tg = new T.Vector3();
    let labelsT = 0;
    // the opening's first picture: empty board, signs not yet up, notes waiting above; play = start the flutter now
    function restart(play = true) {
      t0 = performance.now(); labels.classList.remove('show'); clearTimeout(labelsT);
      if (play) labelsT = setTimeout(() => labels.classList.add('show'), STILL ? 0 : 1100);
      notes.forEach((n, k) => { place(n, n.p); n.s = n.gs; n.op = n.go; n.rz = n.grz; if (!STILL) n.p.add(v.set((k % 2 ? 1 : -1) * (1 + k * .2), 7 + k * .3, 5)); });
      syms.forEach(m => { m.cx = m.x; m.cz = m.z; m.cy = STILL ? 0 : -4.4; m.s = 1; m.ry = SYAW * .55; m.hov = 0; m.fl = 0; });
      standY = dept && !intro ? 0 : SUNK;
    }
    let lastNow = 0;
    function animate(now) {
      const t = STILL ? 99 : (now - t0) / 1000, s = now / 1000;
      // easing per real time, so the motion has the same speed on any screen refresh rate
      const dt = Math.min(.05, Math.max(0, (now - (lastNow || now)) / 1000)); lastNow = now;
      const R = r => STILL ? 1 : 1 - Math.pow(1 - r, dt * 60), K = R(.1);
      skyTick(s);
      signs.forEach((g, k) => {
        const u = ease(clamp((t - k * .08) / .6));
        g.y += ((dept ? SY1 : SY0) - g.y) * R(.08);
        g.op += ((pres && dept ? 0 : dept && dept !== g.name ? .35 : 1) - g.op) * K;
        g.m.visible = g.op > .02;
        g.m.position.y = g.y + (1 - u) * 1.2 + (hoverDept === g.name && !dept ? .08 : 0);
        g.m.scale.setScalar(Math.max(.001, u));
        g.m.material.opacity = g.op;
        if (g.glowM) g.glowM.opacity = .75 * g.op * g.op;
      });
      // the board rises out of the floor when a department is chosen, and sinks back when it is left
      const sTo = dept && !intro ? 0 : SUNK;
      standY += (sTo - standY) * R(.075); if (Math.abs(sTo - standY) < .005) standY = sTo;
      stand.position.y = standY; stand.visible = standY > SUNK + .05;
      // the symbols rise out of the floor one by one; the chosen one steps aside beside the board and turns
      // toward it, the others sink away; each turns slowly on its turntable
      const pulse = STILL ? .5 : .5 + .5 * Math.cos(s * 3.9);
      syms.forEach((m, k) => {
        const u = STILL ? 1 : ease(clamp((t - .1 - k * .12) / .8)), name = m.d.name;
        // present: the chosen symbol stands alone in the middle during its intro, then floats up beside the notes
        const solo = intro && dept === name, side = pres && !intro && dept === name;
        const mine = solo || side || (dept === name && !pres), gone = !!dept && !mine;
        const tx = solo ? 0 : side ? PB.x : mine ? SIDE.x : gone && pres ? m.cx : m.x;
        const tz = solo ? SYZ : side ? PB.z : mine ? SIDE.z : gone && pres ? m.cz : m.z;
        const ts = solo ? 1.25 : side ? PBS : mine ? .78 : 1, ty = side ? PB.y : (gone ? -4.4 : mine ? 0 : m.y0 || 0) - (1 - u) * 4.4;   // y0: its plinth's gentle bob
        const Q = R(solo || side ? .09 : mine || gone ? .07 : .12);
        // floating, it leaves its plinth behind and keeps only the turntable and the critical ring
        m.fl += ((side ? 1 : 0) - m.fl) * R(.1);
        m.pl.scale.setScalar(Math.max(.001, 1 - m.fl)); m.pl.visible = m.fl < .99;
        m.cx += (tx - m.cx) * Q; m.cz += (tz - m.cz) * Q; m.cy += (ty - m.cy) * Q; m.s += (ts - m.s) * Q;
        m.hov += ((hoverDept === name && (!dept || mine) ? 1 : 0) - m.hov) * R(.2);
        m.ry += ((solo ? .14 : side ? .35 : mine ? .5 : SYAW * .55) - m.ry) * R(.06);
        m.g.position.set(m.cx, m.cy, m.cz); m.g.scale.setScalar(Math.max(.001, m.s));
        m.g.visible = m.cy > -4.3;
        m.spin.position.y = PLH + TT + .14 * m.hov;
        m.spin.rotation.y = m.ry + (STILL ? 0 : Math.sin(s * .5 + k * 1.7) * .22) + .3 * m.hov;
        m.ring.visible = critOpen(name) > 0;
        m.critM.emissiveIntensity = .3 + .5 * pulse;
      });
      for (const n of notes) {
        place(n, tg);
        // a note leaving view (another department's) vanishes where it is, quickly, instead of flying across
        const hiding = n.go === 0 && n.op > .03;
        // out of sight: wait a little below its place, so it rises into it when its department is chosen
        if (n.go === 0 && !hiding) n.p.copy(tg).add(v.set(0, STILL ? 0 : -3.2 - .5 * (n.ord % 4), STILL ? 0 : 1.4));
        else if (!hiding && (STILL || t > .3 + n.ord * .09)) n.p.lerp(tg, R(.085));
        const away = hiding ? 0 : n.p.distanceTo(tg), sel = cur === n.i && dept === n.d ? 1 : 0;   // a vanishing note stays flat
        const top = !dept && !done[n.i] && ofDept(n.d).find(j => !done[j]) === n.i;
        n.hov += (((dept ? hoverNote === n : hoverDept === n.d && top) ? 1 : 0) - n.hov) * R(.2);
        n.sel += (sel - n.sel) * R(.12);
        n.f += ((done[n.i] ? 1 : 0) - n.f) * R(.09);
        n.s += (n.gs - n.s) * K; n.rz += (n.grz - n.rz) * K;
        const wide = pres && dept === n.d && !done[n.i];
        if (wide !== n.wide) { n.wide = wide; drawFront(n); }
        n.wx += ((wide ? PWX : 1) - n.wx) * K;
        n.op += (n.go - n.op) * (hiding ? R(.55) : K);
        const lift = Math.min(2.4, away * .35);
        n.g.position.set(n.p.x, n.p.y, n.p.z + lift + .18 * n.hov);
        const sway = STILL ? 0 : Math.sin(s * .9 + n.ord) * .01 + Math.sin(s * 7 + n.ord) * Math.min(.35, away * .06);
        n.g.rotation.set(.22 * n.sel - Math.min(.7, away * .16) - .4 * n.hov, Math.PI * n.f, n.rz + sway);
        n.g.scale.set(Math.max(.001, n.s * n.wx), Math.max(.001, n.s), Math.max(.001, n.s));
        n.fM.opacity = n.bM.opacity = n.op;
        // see-through only while fading, so overlapping notes never flicker in front of each other
        const see = n.op < .995;
        if (n.fM.transparent !== see) n.fM.transparent = n.bM.transparent = see;
        n.g.visible = n.op > .02 && n.s > .01;
      }
    }

    // Picking: a pile or sign opens its department; inside a department, a note opens its card
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function pickAt(x, y) {
      const r = canvas.getBoundingClientRect();
      ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(pick, false).find(h => {
        const u = h.object.userData;
        if (u.note) return u.note.g.visible && u.note.op > .3;
        if (u.sign) return standY > -1;                       // the board's signs only once it has risen
        if (u.sym != null) return syms[u.sym].g.visible && syms[u.sym].cy > -1;
        return true;
      });
      return hit ? hit.object.userData : null;
    }
    canvas.addEventListener('pointermove', e => {
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      const u = pickAt(e.clientX, e.clientY);
      hoverNote = u && u.note || null;
      hoverDept = u ? (u.dept || (u.note && !dept ? u.note.d : null)) : null;
      lbls.forEach(b => b.classList.toggle('hov', b.dataset.dept === hoverDept));
      canvas.style.cursor = u ? 'pointer' : '';
    });
    canvas.addEventListener('click', e => {
      const u = pickAt(e.clientX, e.clientY);
      if (!u) { if (cur != null) close(); return; }
      if (u.sym != null && dept === u.dept) return closeDept();   // the symbol beside the board: back to all departments
      if (u.dept) return openDept(u.dept);
      const n = u.note;
      if (dept === n.d || (done[n.i] && dept && ACTIONS[n.i].owners.includes(dept))) open(n.i);
      else openDept(n.d);
    });
    sec.addEventListener('pointerleave', () => { px = py = 0; hoverNote = hoverDept = null; });

    // Render loop: while any of this section is on screen, also while the page turns
    let wasOn = false;
    // off screen: go back to the opening's first picture and draw it once, so the next visit scrolls in on an
    // empty board and the notes flutter in again, the same as after a page refresh (with no jump)
    function settle() {
      homeView(); look.copy(lookTo); dist = distTo; lift = liftTo; yaw = yawTo; ox = oy = 0;
      signs.forEach(g => { g.y = SY0; g.op = 1; });
      notes.forEach(n => { n.f = done[n.i] ? 1 : 0; n.sel = n.hov = 0; });
      restart(false); placeCamera(); animate(performance.now()); renderer.render(sc, cam); placeOverlays(true);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      setPresent(document.body.classList.contains('presenting'));
      // present: a new department step starts on its symbol
      if (pres && dept) { if (dept !== introDept) { introDept = dept; introEnd = now + INTRO; } }
      else introDept = null;
      const was = intro; intro = pres && !!dept && now < introEnd;
      if (intro !== was) sec.classList.toggle('pv-intro', intro);
      // in view = marked on, or already a tenth of the way onto the screen while the page is still turning
      const top = secTop - scrollY, vh = innerHeight;
      const inView = sec.classList.contains('on') || (secTop > 0 && top < vh * .9 && top > -vh * .9);
      if (!inView) { if (wasOn) { wasOn = false; closeDept(); settle(); } return; }
      if (document.hidden) return;
      // the page is turning away from here: keep the last picture, draw only the page arriving
      if (wasOn && ((top < -1 && scrollDir > 0) || (top > 1 && scrollDir < 0))) return;
      // every arrival: the notes start fluttering onto the board while the page is still sliding in
      if (!wasOn) { wasOn = true; restart(); }
      const tx = STILL ? 0 : px, ty = STILL ? 0 : -py;
      ox += (tx - ox) * .05; oy += (ty - oy) * .05;
      if (pres) presentFrame();
      // a department: its signs rise to make room for two rows of notes, so the camera steps back a little and lower, clear of the top bar
      else if (cur == null) { if (dept) { lookTo.set(HL.x - .3, HL.y + .85, 0); distTo = HD + 1.9; liftTo = HY; yawTo = 0; } else homeView(); }
      const cf = STILL ? 1 : .06;
      look.lerp(lookTo, cf); dist += (distTo - dist) * cf; lift += (liftTo - lift) * cf; yaw += (yawTo - yaw) * cf;
      placeCamera();
      animate(now);
      renderer.render(sc, cam);
      placeOverlays();
    }
    resize();
    addEventListener('resize', resize);
    // before the first visit: prepare the shaders and draw the empty board the notes will flutter onto,
    // so scrolling here neither stalls nor shows a blank picture
    restart(false); placeCamera(); animate(performance.now());
    // the notes are hidden until they flutter in: show them for one hidden draw, so their shaders, shadows and
    // pictures are ready now and not built in the middle of the first scroll here
    const hid = [...notes.map(n => n.g), ...signs.map(g => g.m), ...syms.map(m => m.g), stand].filter(o => !o.visible);
    const show = v => hid.forEach(o => { o.visible = v; });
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
      const t = performance.now(); restart(false); t0 = t - 4000;
      for (let k = 0; k < 90; k++) animate(t + k * 50);   // the notes settle onto the board
      placeCamera();
      renderer.render(sc, cam); renderer.render(sc, cam);
      lastNow = 0; settle();
    }
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(rehearse, { timeout: 1500 }) : rehearse()), 900);
    requestAnimationFrame(frame);

    return {
      focus(i) {
        if (i == null) { if (dept) { lookTo.copy(HL); distTo = HD; liftTo = HY; yawTo = 0; } else homeView(); return; }
        lookTo.set(-6.4, 4.9, 0); distTo = 23; liftTo = 5.5; yawTo = 0;   // the details view (no top bar): as it always was
      },
      setDone(i) { notes.forEach(n => { if (n.i === i) drawFront(n); }); },
      hover(name) { hoverDept = name; }
    };
  }
})();
