/* Small helpers every page uses. */

/* ============ helpers ============ */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const slides = [...document.querySelectorAll('.slide')];

// Heavy work that can wait until the first page's opening has played, so a refresh animates smoothly.
// It runs after `ms` (when the browser is free), or straight away once anyone heads for another page:
// a wheel, a key, a scroll, a touch, or a press on the page links, arrows, dots or Present.
function afterOpening(fn, ms) {
  let done = false;
  const run = () => { if (done) return; done = true; fn(); };
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 800 }) : run()), ms);
  ['wheel', 'keydown', 'scroll', 'touchstart'].forEach(t => addEventListener(t, run, { once: true, passive: true, capture: true }));
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-go], .nav, .dots, .cv-present, .pv-bar')) run(); }, { passive: true, capture: true });
  return run;
}

// Confetti burst from a screen point
const CONF = ['#1f5bbd', '#13a0a8', '#f69320', '#0aac23', '#ff9db5', '#1f5bbd', '#ffd34d'];
function confetti(x, y, count = 30, power = 1) {
  if (RM) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div'); el.className = 'confetti';
    el.style.cssText = `left:${x}px;top:${y}px;background:${CONF[i % CONF.length]};${Math.random() < .3 ? 'border-radius:50%;' : ''}`;
    document.body.appendChild(el);
    const a = Math.random() * Math.PI * 2, v = (50 + Math.random() * 130) * power;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 110 * power;
    el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${dx * 1.3}px,${dy + 240 * power}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }
    ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => el.remove();
  }
}
