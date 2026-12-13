// Automatic tests for Slice 2, Step 1: XP, levels 1–3, attribute growth, the
// level-up choices, specialization offers, ability scaling, and the new
// Fighter abilities (Disrupt, Feint, Retaliate, Press, Follow-up, Punisher)
// and the Gladiator's (Weapon Flow, Upend, Counterweight, Weapon Throw).

import { test as baseTest, eq, ok, throws } from './harness.js';
import * as L from '../engine/leveling.js';
import * as C from '../engine/combat.js';
import * as W from '../engine/world.js';
import * as T from '../engine/trial.js';
import { createCharacter } from '../engine/state.js';
import { abilityDamage, attrTotal, staminaOf, MISS, SCALING } from '../engine/rules.js';
import { ABILITIES, getAbility } from '../data/abilities.js';
import { ENEMIES } from '../data/enemies.js';
import { XP, THRESHOLDS, PACING } from '../data/leveling.js';
import { variantOdds } from '../engine/combat.js';

// Exact fights: no chance misses, no block-breakers or distance tactics, usual Clash directions.
function exact(fn) {
  const m = { ...MISS };
  const saved = Object.values(ENEMIES).map(e => [e.breaker && e.breaker.chance, e.keepAway, e.springBack, e.clashHabit]);
  Object.assign(MISS, { level: 0, perPoint: 0, ahead: 0, enraged: 0 });
  Object.values(ENEMIES).forEach(e => { if (e.breaker) e.breaker.chance = { base: 0, afterBlock: 0, afterTwoBlocks: 0 }; e.keepAway = 0; e.springBack = 0; e.clashHabit = 1; });
  try { return fn(); } finally {
    Object.assign(MISS, m);
    Object.values(ENEMIES).forEach((e, i) => { if (e.breaker) e.breaker.chance = saved[i][0]; [, e.keepAway, e.springBack, e.clashHabit] = saved[i]; });
  }
}
const test = (name, fn) => baseTest(name, () => exact(fn));

const hero = (occupationId = 'knight') => createCharacter({ name: 'T', raceId: 'human', luckyNumber: 2, occupationId });
const withXp = (c, xp) => ({ ...c, xp });
const level2 = (pick = 'feint', occ) => L.applyLevelUp(withXp(hero(occ), 30), { pick });
const level3 = (opts = {}, occ) => L.applyLevelUp(withXp(level2(opts.l2 || 'feint', occ), 80), { pick: 'retaliate', upgrade: 'punisher', ...opts });
const total = (c) => Object.values(staminaOf(c)).reduce((a, b) => a + b, 0);
// A fight, with the enemy pinned to one of this exchange's moves.
function fight(c, enemyId, variantId, seed = 1) {
  let cb = C.startCombat(c, enemyId, { seed });
  if (variantId) cb = C.withVariant(cb, variantId);
  cb.current.fortune.open = false;
  return cb;
}

// ---- XP ----------------------------------------------------------------------------------------

test('XP: the sources and the test thresholds are one table (Level 2 at 30, Level 3 at 80)', () => {
  eq([XP.fight, XP.trial, XP.moralChoice, XP.quest, XP.ambush, XP.captain], [10, 5, 5, 15, 30, 10]);
  eq(PACING, 'test');
  eq(THRESHOLDS.test, { 1: 0, 2: 30, 3: 80 });
  ok(THRESHOLDS.full && THRESHOLDS.full[2] > THRESHOLDS.test[2], 'a "full" pacing exists (placeholder)');
  eq(L.xpForLevel(2, 'full'), THRESHOLDS.full[2]);
});
test('XP: a new character has 0 XP at Level 1, and is ready to grow at 30', () => {
  const c = hero();
  eq([c.xp, c.classLevel], [0, 1]);
  ok(!L.readyToGrow(withXp(c, 29)));
  ok(L.readyToGrow(withXp(c, 30)));
  ok(!L.readyToGrow(withXp(c, 30), 'full'), 'the full pacing asks for more');
});
test('XP: gainXp says how much, and flags the moment you become ready to grow', () => {
  const a = L.gainXp(hero(), 20, 'victory');
  eq(a.lines, ['+20 XP (victory).']);
  eq(a.nowReady, false);
  const b = L.gainXp(a.character, 10, 'testing');
  eq([b.character.xp, b.nowReady], [30, true]);
  eq(L.gainXp(b.character, 10).nowReady, false, 'already ready: not flagged again');
});
test('XP: winning a fight gives 10; a Retreat gives none', () => {
  const run = W.newRun({ name: 'T', raceId: 'human', luckyNumber: 2, occupationId: 'knight' }, 1);
  const cb = { ...fight(run.character, 'werewolf'), outcome: 'victory' };
  const f = W.endFight(run.character, run.world, cb);
  eq(f.character.xp, 10);
  ok(f.xpLines.includes('+10 XP (victory).'), f.xpLines.join(' | '));
  const r = W.endFight(run.character, { ...run.world, from: 'crossroads' }, { ...cb, outcome: 'retreat' });
  eq(r.character.xp || 0, 0);
});
test('XP: passing a trial gives 5 (clean or with a setback)', () => {
  let run = W.newRun({ name: 'T', raceId: 'human', luckyNumber: 2, occupationId: 'knight' }, 1);
  let w = W.go(run.world, run.character, 'S').world;          // the Gorge
  w = T.beginTrial(run.character, w, 'gorge');
  w.trial.fortune = { open: false };
  const opt = T.trialOptions(run.character, 'gorge').find(o => !o.racial && !o.luckyOnly);
  const r = T.attemptTrial({ ...run.character, racialReady: false }, w, { dir: opt.dir });
  ok(['success', 'shortfall'].includes(r.outcome), r.outcome);
  eq(r.character.xp, 5);
  ok(r.lines.includes('+5 XP (trial passed).'), r.lines.join(' | '));
});

// ---- Levels and growth ---------------------------------------------------------------------------

test('Level 2: +2 Strength and +2 split (all Strength for a pure Fighter); pick Disrupt or Feint', () => {
  const c = withXp(hero(), 30);
  const plan = L.levelUpPlan(c);
  eq([plan.level, plan.primary, plan.secondary], [2, 'STR', 'STR']);
  eq(plan.growth, { primary: 2, split: 2 });
  eq(plan.picks, ['disrupt', 'feint']);
  eq(plan.upgrades, []);
  eq(plan.specs, []);
  eq(L.splitOptions(plan), [{ STR: 2 }], 'one way to split: a Fighter is pure Strength');
  const c2 = L.applyLevelUp(c, { pick: 'disrupt' });
  eq(c2.classLevel, 2);
  eq(attrTotal(c2, 'STR'), attrTotal(c, 'STR') + 4);
  eq(c2.abilities, ['planB', 'crusher', 'disrupt']);
  throws(() => L.applyLevelUp(c, { pick: 'retaliate' }), 'a Level 3 ability is not offered at Level 2');
  throws(() => L.applyLevelUp(hero(), { pick: 'feint' }), 'not ready yet');
});
test('Growth adds to the total and the current stamina alike: a drained bar stays drained', () => {
  const c = withXp(hero(), 30);
  c.attrs.STR.stamina = 3;
  const c2 = L.applyLevelUp(c, { pick: 'feint' });
  eq(c2.attrs.STR.stamina, 7);
  eq(attrTotal(c2, 'STR') - c2.attrs.STR.stamina, attrTotal(c, 'STR') - 3, 'the same gap as before');
});
test('Level 3: +3 and +3 split; Retaliate or Press; and Plan B → Follow-up or Crusher → Punisher', () => {
  const c = withXp(level2(), 80);
  const plan = L.levelUpPlan(c);
  eq(plan.level, 3);
  eq(plan.growth, { primary: 3, split: 3 });
  eq(plan.picks, ['retaliate', 'press']);
  eq(plan.upgrades, [{ from: 'planB', to: 'followUp' }, { from: 'crusher', to: 'punisher' }]);
  throws(() => L.applyLevelUp(c, { pick: 'press' }), 'the upgrade must be chosen');
  const c3 = L.applyLevelUp(c, { pick: 'press', upgrade: 'followUp' });
  eq(c3.abilities, ['followUp', 'crusher', 'feint', 'press'], 'Follow-up replaces Plan B where it was');
  eq(attrTotal(c3, 'STR'), attrTotal(c, 'STR') + 6);
  ok(!L.readyToGrow(withXp(c3, 999)), 'Level 3 is the top in this slice');
});
test('Enough XP for two levels: each level-up is taken in turn', () => {
  const c = withXp(hero(), 80);
  eq(L.levelUpPlan(c).level, 2);
  const c2 = L.applyLevelUp(c, { pick: 'feint' });
  ok(L.readyToGrow(c2), 'still ready: Level 3 next');
  eq(L.levelUpPlan(c2).level, 3);
});

// ---- Specialization ------------------------------------------------------------------------------

test('Specialization: offered at Level 3 to a Knight, Mercenary or Blacksmith (Gladiator); never at Level 2', () => {
  eq(L.levelUpPlan(withXp(hero('knight'), 30)).specs, []);
  eq(L.levelUpPlan(withXp(level2('feint', 'knight'), 80)).specs.map(s => s.classId), ['gladiator']);
  eq(L.levelUpPlan(withXp(level2('feint', 'blacksmith'), 80)).specs.map(s => s.classId), ['gladiator']);
  eq(L.levelUpPlan(withXp(level2('feint', 'scholar'), 80)).specs, [], 'a Scholar qualifies for neither');
});
test('Specialization: a Thief is offered Pugilist, shown but not yet playable (no fists or grappling)', () => {
  const specs = L.levelUpPlan(withXp(level2('feint', 'thief'), 80)).specs;
  eq(specs.map(s => s.classId), ['pugilist']);
  ok(specs[0].locked, 'locked, with a reason');
  throws(() => L.applyLevelUp(withXp(level2('feint', 'thief'), 80), { specialize: 'pugilist', pick: 'retaliate', upgrade: 'punisher' }));
});
test('Specializing as a Gladiator: Secondary Wisdom, its Level 3 list, and its upgrades beside the Fighter’s', () => {
  const c = withXp(level2(), 80);
  const plan = L.levelUpPlan(c, { specialize: 'gladiator' });
  eq([plan.classId, plan.primary, plan.secondary], ['gladiator', 'STR', 'WIS']);
  eq(plan.picks, ['counterweight', 'weaponThrow']);
  eq(plan.upgrades.map(u => u.to), ['followUp', 'weaponFlow', 'punisher', 'upend']);
  eq(L.splitOptions(plan), [{ STR: 3, WIS: 0 }, { STR: 2, WIS: 1 }, { STR: 1, WIS: 2 }, { STR: 0, WIS: 3 }]);
  const g = L.applyLevelUp(c, { specialize: 'gladiator', split: { STR: 1, WIS: 2 }, pick: 'weaponThrow', upgrade: 'upend' });
  eq(g.classId, 'gladiator');
  eq([attrTotal(g, 'STR') - attrTotal(c, 'STR'), attrTotal(g, 'WIS') - attrTotal(c, 'WIS')], [4, 2]);
  eq(g.abilities, ['planB', 'upend', 'feint', 'weaponThrow'], 'abilities learned before stay');
  throws(() => L.applyLevelUp(c, { specialize: 'gladiator', split: { STR: 2, WIS: 2 }, pick: 'weaponThrow', upgrade: 'upend' }), 'split exactly 3');
  throws(() => L.applyLevelUp(c, { pick: 'retaliate', upgrade: 'upend' }), 'Upend only for a Gladiator');
});
test('Declining the specialization keeps the offer open', () => {
  const c = L.applyLevelUp(withXp(level2(), 80), { pick: 'retaliate', upgrade: 'punisher' });
  eq(c.classId, 'fighter');
  eq(c.specOffer, ['gladiator']);
});

// ---- Ability scaling -----------------------------------------------------------------------------

test('Scaling table: Base 20% / 0%, first upgrade 25% / 10%, second 30% / 15%', () => {
  eq(SCALING, { base: { p: 0.2, s: 0 }, upgrade1: { p: 0.25, s: 0.1 }, upgrade2: { p: 0.3, s: 0.15 } });
});
test('Scaling: the spec’s worked examples (Crusher 5, Punisher 12, a Gladiator’s Punisher 11)', () => {
  const at = (classId, STR, WIS) => { const c = hero(); c.classId = classId; c.attrs.STR.natural = STR - c.attrs.STR.class; c.attrs.WIS.natural = WIS - c.attrs.WIS.class; return c; };
  eq(abilityDamage(ABILITIES.crusher, at('fighter', 18, 6)), 5, 'Level 1 Fighter, STR 18: 2 + 3.6');
  eq(abilityDamage(ABILITIES.punisher, at('fighter', 30, 6)), 12, 'STR 30: 2 + 7.5 + 3');
  eq(abilityDamage(ABILITIES.punisher, at('gladiator', 30, 20)), 11, 'STR 30, WIS 20: 2 + 7.5 + 2');
  eq(abilityDamage(ABILITIES.planB, hero()), null, 'Plan B is the weapon’s own attack');
  eq(abilityDamage(ABILITIES.press, hero()), null, 'Press does no damage');
});
test('Scaling: Crusher’s damage rises with Strength (STR 8 → 3, STR 12 → 4), and Punisher at STR 18 → 8', () => {
  const c1 = hero(), c2 = level2(), c3 = level3();
  eq([attrTotal(c1, 'STR'), attrTotal(c2, 'STR'), attrTotal(c3, 'STR')], [8, 12, 18]);
  // Punisher (first upgrade): 2 + 25% of 18 + 10% of 18 (a Fighter's Secondary is Strength) = 8.3
  eq([abilityDamage(ABILITIES.crusher, c1), abilityDamage(ABILITIES.crusher, c2), abilityDamage(ABILITIES.punisher, c3)], [3, 4, 8]);
});
test('Ability buttons carry their damage now (Plan B: the weapon’s main attack)', () => {
  const c = level2('disrupt');
  const acts = C.availableActions(c, fight(c, 'werewolf'));
  const by = Object.fromEntries(acts.abilities.map(a => [a.id, a.damage]));
  eq(by, { planB: 4, crusher: 4, disrupt: 3 }, 'sword 2 + 12 ÷ 5; 2 + 2.4; 1 + 2.4');
});
test('Every Fighter and Gladiator ability has a speed, a cooldown by speed, a short line and a description', () => {
  const cd = { Swift: 1, Fair: 2, Drawn: 3 };
  for (const a of Object.values(ABILITIES).filter(x => !x.passive)) {
    ok(cd[a.speed] === a.cooldown, `${a.id}: cooldown ${a.cooldown} for ${a.speed}`);
    ok(a.short && a.description, a.id);
    ok(['base', 'upgrade1'].includes(a.tier), a.id + ' tier');
  }
});

// ---- The new abilities in a fight ----------------------------------------------------------------

test('Crusher: power 2 + 20% Strength, then the usual rules (slower than its claws: Disadvantage)', () => {
  const c = hero(), cb = fight(c, 'werewolf', 'w1-legs');
  const r = C.submitAction(c, cb, { action: 'ability', abilityId: 'crusher' });
  eq(ENEMIES.werewolf.attrs.STR - r.combat.enemy.stamina.STR, Math.max(1, Math.floor(3 / 2)), '3, halved: Drawn against Swift claws');
});
test('Follow-up: Plan B without the slower next action', () => {
  const c = level3({ upgrade: 'followUp' });
  const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'followUp' });
  eq(r.combat.player.weaponIndex, 1, 'switched to the dagger');
  eq(r.combat.player.speedPenaltyNext, false);
  const p = C.submitAction(hero(), fight(hero(), 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'planB' });
  eq(p.combat.player.speedPenaltyNext, true, 'Plan B still slows the next action');
});
test('Punisher: a hit to the head leaves it Off-Balance', () => {
  const c = level3({ upgrade: 'punisher' });
  const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'punisher' });
  ok(r.lines.includes('It reels, Off-Balance.'), r.lines.join(' | '));
  ok(r.combat.enemy.conditions.some(x => x.id === 'offBalance'), 'Off-Balance through its next exchange');
});
test('Disrupt: knocks the knight’s greatsword away; it spends its next exchange picking it up', () => {
  const c = level2('disrupt');
  const r = C.submitAction(c, fight(c, 'barrowKnight', 'k1-legs'), { action: 'ability', abilityId: 'disrupt' });
  ok(r.lines.includes('Its greatsword goes flying!'), r.lines.join(' | '));
  eq(r.combat.current.stepId, 'recover');
  const before = total(r.character);
  const r2 = C.submitAction(r.character, r.combat, { action: 'attack', attackId: 'slash' });
  ok(r2.lines.includes('It snatches up its greatsword.'), r2.lines.join(' | '));
  eq(total(r2.character), before, 'it doesn’t attack while picking it up');
  eq(r2.combat.enemy.disarmed, null);
  ok(r2.combat.current.stepId !== 'recover', 'back to its pattern');
});
test('Disrupt: claws and teeth can’t be knocked away', () => {
  const c = level2('disrupt');
  const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'disrupt' });
  ok(r.lines.includes('There is nothing in its hands to knock away.'), r.lines.join(' | '));
  ok(!r.combat.enemy.disarmed);
});
test('Feint: always fooled when its attack goes for your false spot; Advantage, even through a Block', () => {
  const c = level2('feint');
  // w1-legs: claws at your legs. False spot: legs; real: head.
  const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'feint', fake: 'legs', target: 'head' });
  ok(r.lines.some(l => l.startsWith('It falls for your feint')), r.lines.join(' | '));
  eq(ENEMIES.werewolf.attrs.STR - r.combat.enemy.stamina.STR, Math.ceil(abilityDamage(ABILITIES.feint, c) * 1.5), 'with Advantage');
  // Against a Block: a fooled feint still lands; a read one doesn't.
  const seen = new Set();
  for (let seed = 1; seed < 60 && seen.size < 2; seed++) {
    const cb = fight(c, 'werewolf', null, seed);
    cb.current.step = { id: 'x', when: 'x', variants: [{ id: 'blk', action: 'block', target: 'head' }] }; cb.current.variantId = 'blk';
    const b = C.submitAction(c, cb, { action: 'ability', abilityId: 'feint', fake: 'left', target: 'right' });
    const fooled = b.lines.some(l => l.startsWith('It falls for your feint'));
    seen.add(fooled);
    eq(b.combat.enemy.stamina.STR < ENEMIES.werewolf.attrs.STR, fooled, b.lines.join(' | '));
  }
  eq(seen.size, 2, 'both happen');
});
test('Feint: read, the strike is turned aside; it needs two different spots', () => {
  const c = level2('feint');
  const saved = getAbility('feint').chance; getAbility('feint').chance = -5;    // never fooled by chance
  try {
    const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'feint', fake: 'left', target: 'head' });
    ok(r.lines.some(l => l.startsWith('It reads your feint')), r.lines.join(' | '));
    eq(r.combat.enemy.stamina, ENEMIES.werewolf.attrs);
  } finally { getAbility('feint').chance = saved; }
  throws(() => C.submitAction(c, fight(c, 'werewolf'), { action: 'ability', abilityId: 'feint', fake: 'head', target: 'head' }));
  throws(() => C.submitAction(c, fight(c, 'werewolf'), { action: 'ability', abilityId: 'feint', target: 'head' }));
});
test('Feint: the chance it is fooled grows with class level and your Wisdom lead (10%–90%)', () => {
  const c = level2('feint'), cb = fight(c, 'werewolf');
  const lead = c.attrs.WIS.stamina - cb.enemy.stamina.WIS;
  eq(Math.round(100 * C.feintChance(c, cb, ABILITIES.feint)), Math.round(100 * (0.5 + 0.1 + 0.05 * lead)));
  c.attrs.WIS.stamina = 0;
  ok(C.feintChance(c, cb, ABILITIES.feint) >= 0.1);
});
test('Retaliate: attacked, you take the blow and counter where it struck', () => {
  const c = level3({ pick: 'retaliate' });
  const cb = fight(c, 'werewolf', 'w1-legs');                    // claws at your legs
  const r = C.submitAction(c, cb, { action: 'ability', abilityId: 'retaliate' });
  ok(r.lines.includes('Readied, you counter!'), r.lines.join(' | '));
  ok(total(r.character) < total(c), 'its claws land');
  ok(r.lines.some(l => l.includes('its legs')), 'the counter hits its legs: ' + r.lines.join(' | '));
  eq(ENEMIES.werewolf.attrs.STR - r.combat.enemy.stamina.STR, abilityDamage(ABILITIES.retaliate, c));
});
test('Retaliate: not attacked, Advantage on your next attack', () => {
  const c = level3({ pick: 'retaliate' });
  const cb = fight(c, 'werewolf');
  cb.current.step = { id: 'x', when: 'x', variants: [{ id: 'blk', action: 'block', target: 'head' }] }; cb.current.variantId = 'blk';
  const r = C.submitAction(c, cb, { action: 'ability', abilityId: 'retaliate' });
  eq(r.combat.player.advantageNext, true);
});
test('Press: when it works, its next attack is a step slower', () => {
  const c = level3({ pick: 'press' });
  let worked = 0, failed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs', seed), { action: 'ability', abilityId: 'press' });
    const ok1 = r.lines.includes('You press it hard: its next attack will be slower.');
    if (ok1) { worked++; eq(r.combat.enemy.speedPenaltyNext || r.combat.current.variantId === 'spring', true); }
    else { failed++; ok(r.lines.includes('You press, but it holds its ground.'), r.lines.join(' | ')); }
  }
  ok(worked > failed && failed > 0, `${worked} worked, ${failed} didn’t`);
  eq(C.scaledChance(0.5, c), 0.65, '50% + 5% per class level (Level 3)');
});
test('Counterweight (Gladiator): a Block that stops an attack shifts you to your weapon’s reach', () => {
  let c = L.applyLevelUp(withXp(level2(), 80), { specialize: 'gladiator', pick: 'counterweight', upgrade: 'punisher' });
  const cb = fight(c, 'werewolf', 'w1-legs');
  cb.distance = 'Close';
  c.gear.ready = ['dagger', 'sword', null];                        // a dagger: reach Close
  const r = C.submitAction(c, { ...cb, distance: 'Close' }, { action: 'ability', abilityId: 'counterweight' });
  ok(r.lines.some(l => l.startsWith('You block its claws')), r.lines.join(' | '));
  eq(total(r.character) >= total(c), true, 'nothing lands');
  const k = C.startCombat(c, 'barrowKnight', { seed: 1 });
  const kcb = C.withVariant(k, 'k1-head'); kcb.distance = 'Close'; kcb.current.fortune.open = false;
  c.gear.ready = ['sword', 'dagger', null];                         // the sword reaches Approach
  const r2 = C.submitAction(c, kcb, { action: 'ability', abilityId: 'counterweight' });
  ok(r2.lines.some(l => l.startsWith('Counterweight: you shift to Approach')), r2.lines.join(' | '));
});
test('Weapon Throw (Gladiator): from Approach or Far, not Close; it reaches Far', () => {
  const c = L.applyLevelUp(withXp(level2(), 80), { specialize: 'gladiator', pick: 'weaponThrow', upgrade: 'punisher' });
  const cb = fight(c, 'werewolf', 'w1-legs');
  throws(() => C.submitAction(c, cb, { action: 'ability', abilityId: 'weaponThrow' }), 'too close');
  const far = { ...cb, distance: 'Far' };
  ok(C.availableActions(c, far).abilities.find(a => a.id === 'weaponThrow').enabled);
  const r = C.submitAction(c, far, { action: 'ability', abilityId: 'weaponThrow' });
  ok(r.combat.enemy.stamina.STR < ENEMIES.werewolf.attrs.STR, r.lines.join(' | '));
});
test('Weapon Flow (Gladiator): Plan B, then step to the new weapon’s reach', () => {
  const c = L.applyLevelUp(withXp(level2(), 80), { specialize: 'gladiator', pick: 'counterweight', upgrade: 'weaponFlow' });
  const k = C.withVariant(C.startCombat(c, 'barrowKnight', { seed: 1 }), 'k1-legs');
  k.current.fortune.open = false;
  const r = C.submitAction(c, k, { action: 'ability', abilityId: 'weaponFlow' });
  ok(r.lines.includes('You flow to Close range.'), r.lines.join(' | '));
  eq(r.combat.player.speedPenaltyNext, true, 'the Speed disadvantage applies');
});
test('Upend (Gladiator): 75% of the scaled damage, and Off-Balance', () => {
  const c = L.applyLevelUp(withXp(level2(), 80), { specialize: 'gladiator', pick: 'counterweight', upgrade: 'upend' });
  const r = C.submitAction(c, fight(c, 'werewolf', 'w1-legs'), { action: 'ability', abilityId: 'upend' });
  // 75% of the scaled damage (rounded up), then halved: Drawn against its Swift claws.
  eq(ENEMIES.werewolf.attrs.STR - r.combat.enemy.stamina.STR, Math.floor(Math.ceil(abilityDamage(ABILITIES.upend, c) * 0.75) / 2));
  ok(r.lines.includes('It reels, Off-Balance.'));
});

// ---- Part 0: the knight's light shove ------------------------------------------------------------

test('Knight: a light shield shove (2 less damage, at least 1) a fifth of the time on k1, k2 and k4', () => {
  const k = ENEMIES.barrowKnight;
  for (const id of ['k1', 'k2', 'k4']) {
    const st = k.pattern.find(s => s.id === id);
    const i = st.variants.findIndex(v => v.light);
    ok(i >= 0, id);
    eq(st.variants[i].weapon, 'shield');
    eq(st.variants[i].bonus, -2);
    const odds = variantOdds(k, st);
    eq(Math.round(100 * odds[i]), 20);
    eq(Math.round(100 * odds.reduce((a, b) => a + b, 0)), 100);
    eq(Math.round(100 * odds[0]), Math.round(100 * 0.8 * (1 - k.feintChance)), 'the main move keeps its share of the rest');
  }
  const c = hero();
  const r = C.submitAction(c, fight(c, 'barrowKnight', 'k1-shove'), { action: 'pray' });
  ok(r.lines.some(l => l.startsWith('Its shield shoves your right side')), r.lines.join(' | '));
  const dealt = total(c) - total(r.character);
  ok(dealt >= 1 && dealt <= 3, 'a light knock: ' + dealt);
});
test('Press: its slowed attack loses a speed step (Swift claws come in at Fair)', () => {
  const c = level3({ pick: 'press' });
  const cb = fight(c, 'werewolf', 'w1-legs');
  cb.enemy.speedPenaltyNext = true;
  // Your Slash (Fair) against its claws (Swift → Fair): no longer slower, so no Disadvantage on your hit.
  const r = C.submitAction(c, cb, { action: 'attack', attackId: 'lowCut' });
  eq(r.combat.enemy.speedPenaltyNext, false, 'used up');
});
