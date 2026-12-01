// Interface settings (no screen needed).
import { test, eq } from './harness.js';
import { HOLD_SECONDS, HOLD_MS, holdWords } from '../ui/settings.js';
import { HOLD_MS as HOLD_USED } from '../ui/hold.js';

test('Hold to choose: half a second, set in one place and used by the hold controls', () => {
  eq(HOLD_SECONDS, 0.5);
  eq(HOLD_MS, 500);
  eq(HOLD_USED, HOLD_MS, 'ui/hold.js uses the setting');
  eq(holdWords(), 'half a second');
});

// --- Combat carousel order (Build Spec → Interface implementation: Carousel) -------------------
import { combatView, pageCount } from '../ui/combat.js';
import { startCombat } from '../engine/combat.js';
import { practiceFighter } from './sim.js';

test('Carousel: attacks first, abilities in the middle, Pray / Item / Block / Retreat always last; it wraps', () => {
  const c = practiceFighter();
  const g = { character: c, combat: startCombat(c, 'werewolf', { seed: 1 }), world: { from: 'crossroads' }, lines: [] };
  const act = new Proxy({}, { get: () => () => {} });
  const page = (i) => combatView({ g, ui: { page: i, armed: false }, act }).diamond;
  const labels = (d) => Object.fromEntries(['up', 'left', 'right', 'down'].filter(k => d[k]).map(k => [k, d[k].label]));
  const n = pageCount(c);
  eq(n, 3, 'attacks, one ability page, the last page');
  eq(labels(page(0)), { up: 'Thrust', left: 'Backhand', right: 'Slash', down: 'Low Cut' });
  eq(labels(page(1)), { right: 'Plan B' });
  eq(labels(page(n - 1)), { up: 'Pray', left: 'Item', right: 'Retreat', down: 'Block' });
  eq(page(n - 1).right.sub, 'free hit · back to Crossroads');
  const back = (i) => (i - 1 + n) % n, fwd = (i) => (i + 1) % n;     // the wrap ui/app.js uses
  eq(back(0), n - 1, 'one swipe back from page 1 reaches Pray / Item / Block');
  eq(fwd(n - 1), 0, 'past the last page is page 1');
  eq(combatView({ g, ui: { page: 0, armed: false }, act }).dots, { n, i: 0 });
});

test('Retreat button: shows "lucky: no free hit" while the Fortune star is armed', () => {
  const c = practiceFighter();
  const combat = startCombat(c, 'werewolf', { seed: 1 });
  combat.current.fortune = { open: true, hint: 'x' };
  const g = { character: c, combat, world: { from: 'crossroads' }, lines: [] };
  const act = new Proxy({}, { get: () => () => {} });
  const last = pageCount(c) - 1;
  eq(combatView({ g, ui: { page: last, armed: true }, act }).diamond.right.sub, 'lucky: no free hit');
  eq(combatView({ g, ui: { page: last, armed: false }, act }).diamond.right.sub, 'free hit · back to Crossroads');
});
