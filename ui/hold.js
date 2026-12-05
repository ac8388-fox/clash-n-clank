// Tap controls (Build Spec → Controls). Every button commits on a single tap.
// Guards against mistakes: a touch that moves more than TAP_SLOP_PX (a swipe)
// is not a tap, and taps are ignored for TAP_GUARD_MS after the screen
// changes (ui/render.js calls quiet() after drawing), so one tap never lands
// twice. Works with touch, mouse, and keyboard (an arrow key or WASD chooses).

import { TAP_GUARD_MS, TAP_SLOP_PX } from './settings.js';
export { TAP_GUARD_MS };

let quietUntil = 0;
// Ignore taps for a moment (after the screen changes, or after a tap commits).
export function quiet(ms = TAP_GUARD_MS) { quietUntil = Math.max(quietUntil, now() + ms); }
export function tapAllowed() { return now() >= quietUntil; }
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// Make an element commit on a single tap. onPress(), if given, is called when
// a finger first touches it (for a pressed look). Returns { press } so the
// keyboard can tap it too.
export function attachTap(el, onCommit, { onPress = null } = {}) {
  let down = null;
  const cancel = () => { down = null; el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', (e) => {
    if ((e.button !== undefined && e.button !== 0) || el.disabled) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    down = { x: e.clientX, y: e.clientY };
    el.classList.add('pressed');
    if (onPress) onPress();
  });
  el.addEventListener('pointermove', (e) => {
    // Moving a finger far turns the touch into a swipe: not a tap.
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_SLOP_PX) cancel();
  });
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) <= TAP_SLOP_PX;
    cancel();
    if (still && !el.disabled && tapAllowed()) { quiet(); onCommit(); }
  });
  for (const ev of ['pointercancel', 'lostpointercapture']) el.addEventListener(ev, cancel);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => e.preventDefault());     // the tap is handled on pointerup
  return { press: () => { if (!el.disabled && tapAllowed()) { quiet(); onCommit(); } } };
}
// Older pages call it by its earlier name.
export const attachHold = attachTap;

// Keyboard: an arrow key or WASD taps that direction's button.
// getTap(dir) returns the tap controller for that direction.
export function attachKeyboard({ getHold, getTap = getHold, onPage, onBack, onLucky }) {
  const KEYS = {
    ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left',
    w: 'up', d: 'right', s: 'down', a: 'left', W: 'up', D: 'right', S: 'down', A: 'left',
  };
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const dir = KEYS[e.key];
    if (dir) {
      e.preventDefault();
      if (e.repeat) return;
      const t = getTap(dir);
      if (t) t.press();
      return;
    }
    if (e.key === 'q' || e.key === 'Q') onPage && onPage(-1);
    else if (e.key === 'e' || e.key === 'E') onPage && onPage(1);
    else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); onBack && onBack(); }
    else if (e.key === 'l' || e.key === 'L') onLucky && onLucky();
  });
}

// Swipes on an area: left / right pages, down goes back.
export function attachSwipes(el, { onPage, onBack }) {
  let x0 = 0, y0 = 0, tracking = false;
  el.addEventListener('touchstart', (e) => {
    // A scrolling text box (character creation details) scrolls instead of swiping.
    if (e.target.closest && e.target.closest('[data-noswipe]')) { tracking = false; return; }
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; tracking = true;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onPage && onPage(dx < 0 ? 1 : -1);
    else if (dy > 70 && dy > Math.abs(dx) * 1.5) onBack && onBack();
  }, { passive: true });
  // Mouse wheel pages the carousel on desktop (one page per flick).
  let lastWheel = 0;
  el.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < 20 && Math.abs(e.deltaX) < 20) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 400) return;
    lastWheel = now;
    onPage && onPage((e.deltaY || e.deltaX) > 0 ? 1 : -1);
  }, { passive: false });
}
