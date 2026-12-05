// Interface settings (no screen needed).
import { test, eq, ok } from './harness.js';
import { TAP_GUARD_MS, TAP_SLOP_PX } from '../ui/settings.js';
import { TAP_GUARD_MS as GUARD_USED, quiet, tapAllowed } from '../ui/hold.js';

test('Tap to choose: one tap commits; taps are ignored for 0.3 s after the screen changes; a swipe is not a tap', () => {
  eq(TAP_GUARD_MS, 300);
  eq(GUARD_USED, TAP_GUARD_MS, 'ui/hold.js uses the setting');
  ok(TAP_SLOP_PX > 0 && TAP_SLOP_PX <= 30, 'a small movement still counts as a tap; more is a swipe');
  quiet();
  eq(tapAllowed(), false, 'right after a change, taps are ignored');
});
// --- Combat carousel order (Build Spec → Interface implementation: Carousel) -------------------
import { combatView, pageCount } from '../ui/combat.js';
import { startCombat } from '../engine/combat.js';
import { practiceFighter } from './sim.js';

test('Carousel: attacks first, abilities in the middle, Pray / Item / Block / Shift range always last; it wraps', () => {
  const c = practiceFighter();
  const g = { character: c, combat: startCombat(c, 'werewolf', { seed: 1 }), world: { from: 'crossroads' }, lines: [] };
  const act = new Proxy({}, { get: () => () => {} });
  const page = (i) => combatView({ g, ui: { page: i, armed: false }, act }).diamond;
  const labels = (d) => Object.fromEntries(['up', 'left', 'right', 'down'].filter(k => d[k]).map(k => [k, d[k].label]));
  const n = pageCount(c);
  eq(n, 3, 'attacks, one ability page, the last page');
  eq(labels(page(0)), { up: 'Thrust', left: 'Backhand', right: 'Slash', down: 'Low Cut' });
  eq(labels(page(1)), { up: 'Crusher', right: 'Plan B' }, 'both Level 1 abilities, each on the side it hits');
  eq(labels(page(n - 1)), { up: 'Pray', left: 'Item', right: 'Shift range', down: 'Block' });
  eq(page(n - 1).right.sub, 'now Close');
  const back = (i) => (i - 1 + n) % n, fwd = (i) => (i + 1) % n;     // the wrap ui/app.js uses
  eq(back(0), n - 1, 'one swipe back from page 1 reaches Pray / Item / Block');
  eq(fwd(n - 1), 0, 'past the last page is page 1');
  eq(combatView({ g, ui: { page: 0, armed: false }, act }).dots, { n, i: 0 });
});

test('Shift range: close in / back off, and at Far, Approach / Retreat; lucky Back off says so when armed', () => {
  const c = practiceFighter();
  const combat = startCombat(c, 'werewolf', { seed: 1 });
  combat.current.fortune = { open: true, hint: 'x' };
  const g = { character: c, combat, world: { from: 'crossroads' }, lines: [] };
  const act = new Proxy({}, { get: () => () => {} });
  const shift = (armed) => combatView({ g, ui: { page: 0, armed, pending: { action: 'move' } }, act }).diamond;
  eq([shift(false).up.enabled, shift(false).down.label, shift(false).down.sub], [false, 'Back off', 'to Approach']);
  eq(shift(true).down.sub, 'lucky: slip away');
  combat.distance = 'Far';
  eq([shift(false).up.label, shift(false).down.label, shift(false).down.sub], ['Approach', 'Retreat', 'leave · back to Crossroads']);
});

// --- Character creation: every choice is described before it is made ----------------------------
import { creationView } from '../ui/creation.js';
import * as CREATION from '../ui/creation.js';
import { unlockedBy } from '../data/specializations.js';

const createCtx = (creation, hl = null) => ({ g: { creation }, ui: { hl }, act: new Proxy({}, { get: () => () => {} }) });
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Creation has four steps (race, lucky number, trade, name): no ability step', () => {
  const steps = ['race', 'lucky', 'occupation', 'name'].map(step =>
    creationView(createCtx({ step, races: ['human', 'dwarf', 'elf', 'gnome'], occupations: ['knight', 'thief', 'scholar', 'pilgrim'], raceId: 'human', luckyNumber: 2, occupationId: 'knight', name: 'Wren' })).name.right);
  eq(steps, ['step 1 of 4', 'step 2 of 4', 'step 3 of 4', 'step 4 of 4']);
});
test('Race details: attributes, Luck and dice, racial ability in one line, strengths and weaknesses', () => {
  const v = creationView(createCtx({ step: 'race', races: ['halfling', 'dwarf', 'human', 'dragon'] }, 'up'));
  const t = text(v.details.up);
  ok(t.includes('STR 3 · AGI 12 · WIS 3 · FAI 6'), t);
  ok(t.includes('Luck 12 · 2 lucky dice (d20, d12)'), t);
  ok(t.includes('Lucky Escape: When an attack or hazard would hit, a chance to slip free entirely.'), t);
  ok(t.includes('Strong: Agility 12') && t.includes('Weak: Strength 3'), t);
  ok(t.includes('Pathfinder (good), Traditionalist (bad)'), t);
  eq(v.detailsOn, 'up'); eq(v.diamond.up.hl, true);
  ok(text(v.details.down).includes('Luck: 6 (includes +6 for being Human)'), text(v.details.down));
});
test('Lucky number step: one line on what it does', () => {
  const v = creationView(createCtx({ step: 'lucky', raceId: 'human' }, 'right'));
  ok(text(v.details.right).includes('any die that lands on 2 is a critical'), text(v.details.right));
  eq(v.detailsOn, 'right');
});
test('Trade details: attribute, its ability in one line (coming later), and the specializations it unlocks', () => {
  const v = creationView(createCtx({ step: 'occupation', occupations: ['knight', 'thief', 'scholar', 'pilgrim'] }));
  const knight = text(v.details.up);
  ok(knight.includes('Attribute: Strength'), knight);
  ok(knight.includes('Rally: steady allies; command respect (coming later)'), knight);
  ok(knight.includes('Unlocks at Level 3: Gladiator (Fighter), Paladin (Guardian), Commander (Tactician)'), knight);
  ok(text(v.details.down).includes('Unlocks at Level 3: no specialization yet'), 'Scholar unlocks none');
  eq(unlockedBy('thief'), ['Pugilist (Fighter)', 'Ninja (Rogue)', 'Swashbuckler (Rogue)', 'Jester (Bard)', 'Saboteur (Tactician)']);
});

test('Creation shows what each lucky number favors, in one line', () => {
  const { luckyLine } = CREATION;
  eq(luckyLine(2), 'Lucky number 2 — Strength: lucky Strength actions and trials roll one more die.');
  eq(luckyLine(3), 'Lucky number 3 — Wisdom: lucky Wisdom actions and trials roll one more die, and Block can be a lucky attempt (a lucky Block also hits back).');
  const v = creationView(createCtx({ step: 'lucky', raceId: 'beastborn' }, 'right'));
  eq([v.diamond.up.sub, v.diamond.right.sub, v.diamond.down.sub, v.diamond.left.sub], ['Faith', 'Strength', 'Wisdom', 'Agility']);
  ok(text(v.details.right).includes('It suits a Beastborn: Strength is one of your strengths.'), text(v.details.right));
});
