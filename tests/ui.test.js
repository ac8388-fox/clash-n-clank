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

// --- Slice 2, Step 1: the level-up screen, ability damage on buttons, Feint, Testing XP --------
import { levelUpView, levelUpSteps } from '../ui/levelup.js';
import { settingsPanel } from '../ui/menu.js';
import { growLines } from '../ui/common.js';
import * as LV from '../engine/leveling.js';
import { createCharacter } from '../engine/state.js';
import { createWorld } from '../engine/state.js';

const lvHero = (occ = 'knight', xp = 30) => ({ ...createCharacter({ name: 'T', raceId: 'human', luckyNumber: 2, occupationId: occ }), xp });
const lvCtx = (c, lu, hl = null) => ({ g: { character: c, world: createWorld(1), levelup: lu, lines: [] }, ui: { hl }, act: new Proxy({}, { get: () => () => {} }) });
const plainText = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Ready to grow: the status line says so until the level-up', () => {
  eq(growLines(lvHero('knight', 29)), []);
  eq(growLines(lvHero('knight', 30)).map(x => x.text), ['You feel ready to grow. Rest or Sleep to level up.']);
});
test('Level-up screen (Level 2): grow, pick, done; growth shown as a choice with the new total', () => {
  const c = lvHero();
  const lu = { step: null };
  eq(levelUpSteps(c, lu), ['grow', 'pick', 'done']);
  const g = levelUpView(lvCtx(c, lu));
  eq(g.name.text, 'Level 2');
  eq(g.diamond.up.label, '+4 STR');
  eq(g.diamond.up.sub, 'STR 12');
  ok(plainText(g.details.up).includes('Strength: 8 → 12'), g.details.up);
  const p = levelUpView(lvCtx(c, { step: 'pick' }));
  eq([p.diamond.left.label, p.diamond.right.label], ['Disrupt', 'Feint']);
  eq(p.detailsOn, 'left', 'the first option starts highlighted');
});
test('Level-up: every ability is described before choosing (speed, target, damage now, effect)', () => {
  const c = lvHero();
  const p = levelUpView(lvCtx(c, { step: 'pick' }));
  const d = plainText(p.details.left);
  ok(d.includes('Swift') && d.includes('Target: Right') && d.includes('Damage now: 3') && d.includes('power 1 + 20% of Strength 12'), d);
  ok(d.includes(ABILITY_SHORT('disrupt')), d);
  ok(plainText(p.details.right).includes('a false spot and a real one'), p.details.right);
});
import { ABILITIES as AB } from '../data/abilities.js';
const ABILITY_SHORT = (id) => AB[id].short.replace(/’/g, '’');
test('Level-up (Level 3, a Knight): the Gladiator offer first, then grow, pick, and the upgrade', () => {
  const c2 = LV.applyLevelUp(lvHero(), { pick: 'feint' });
  const c = { ...c2, xp: 80 };
  eq(levelUpSteps(c, {}), ['spec', 'grow', 'pick', 'upgrade', 'done']);
  const s = levelUpView(lvCtx(c, { step: 'spec' }));
  eq([s.diamond.up.label, s.diamond.down.label], ['Gladiator', 'Stay a Fighter']);
  ok(plainText(s.details.up).includes('Secondary Wisdom'), s.details.up);
  const u = levelUpView(lvCtx(c, { step: 'upgrade' }));
  eq([u.diamond.left.label, u.diamond.right.label], ['Follow-up', 'Punisher']);
  ok(plainText(u.details.right).includes('Crusher → Punisher'));
  const ug = levelUpView(lvCtx(c, { step: 'upgrade', specialize: 'gladiator' }));
  eq(Object.values(ug.diamond).map(x => x.label).sort(), ['Follow-up', 'Punisher', 'Upend', 'Weapon Flow']);
  const gg = levelUpView(lvCtx(c, { step: 'grow', specialize: 'gladiator' }));
  eq(Object.keys(gg.diamond).length, 4, 'four ways to split 3 points between Strength and Wisdom');
});
test('Ability buttons show their damage now; Feint asks a false spot, then the real one', () => {
  const c = LV.applyLevelUp(lvHero(), { pick: 'feint' });
  const g = { character: c, combat: startCombat(c, 'werewolf', { seed: 1 }), world: { from: 'crossroads' }, lines: [] };
  const act = new Proxy({}, { get: () => () => {} });
  const d = combatView({ g, ui: { page: 1, armed: false }, act }).diamond;
  const subs = Object.fromEntries(Object.values(d).map(x => [x.label, x.sub]).sort((a, b) => a[0].localeCompare(b[0])));
  eq(subs, { Crusher: 'Head · Drawn · 4 dmg', Feint: 'you pick · Swift · 3 dmg', 'Plan B': 'Right · Fair · 4 dmg' });
  const f1 = combatView({ g, ui: { page: 1, armed: false, pending: { action: 'ability', abilityId: 'feint' } }, act }).diamond;
  eq(f1.up.sub, 'show this one');
  const f2 = combatView({ g, ui: { page: 1, armed: false, pending: { action: 'ability', abilityId: 'feint', fake: 'head' } }, act }).diamond;
  eq([f2.up.enabled, f2.down.sub], [false, 'strike here']);
});
test('Settings: “Testing: +10 XP” appears during a run (not on the title screen)', () => {
  ok(settingsPanel({ display: 'text' }, true).html.includes('Testing: +10 XP'));
  ok(!settingsPanel({ display: 'text' }, false).html.includes('Testing'));
});
