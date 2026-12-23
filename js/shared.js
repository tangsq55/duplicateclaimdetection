/* Small helpers every page uses. */

/* ============ helpers ============ */
const $ = s => document.querySelector(s);
// which way the page last moved (1 down, -1 up): during a page turn the 3D page being left keeps its last
// picture instead of drawing every frame, so only one 3D scene draws at a time
let scrollDir = 0;
{ let y0 = scrollY; addEventListener('scroll', () => { const y = scrollY; if (y !== y0) scrollDir = Math.sign(y - y0); y0 = y; }, { passive: true }); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// one colour per phase, in PHASES order (page 1's rose, and a task's card on page 3)
const PHASE_C = ['#5470c6', '#9fc63b', '#4c5175', '#fc8452', '#17a2d8', '#f2c230', '#ee6688'];
const slides = [...document.querySelectorAll('.slide')];
