// Experience and levels (Build Spec Slice 2 → Leveling).
//
// XP comes from fights and trials (moral choices and quests later). Crossing
// a threshold doesn't level you up at once: it shows "You feel ready to grow"
// and the level-up screen opens at the next Rest or Sleep. There the player:
//   1. (Level 3, if an occupation qualifies) may specialize – Gladiator or
//      Pugilist for a Fighter. Specializing adds its Secondary attribute and
//      switches the Level 3 pick to the specialization's list; declining
//      keeps the offer open.
//   2. grows: +Primary, plus points split between Primary and Secondary;
//   3. picks one of two abilities for the level;
//   4. (Level 3) gives one Level 1 ability its first upgrade.
// Growth adds to the total and the current stamina alike.
//
// Every function is pure: it returns a new character.

import { XP, PACING, THRESHOLDS, GROWTH, MAX_LEVEL } from '../data/leveling.js';
import { getClass, baseClassOf } from '../data/classes.js';
import { getAbility, ABILITIES } from '../data/abilities.js';
import { specializationsFor } from '../data/specializations.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

export { XP, MAX_LEVEL };

// XP needed to reach a level, under the pacing setting.
export function xpForLevel(level, pacing = PACING) {
  return THRESHOLDS[pacing][level];
}

// Has the character earned its next level (not yet taken)?
export function readyToGrow(character, pacing = PACING) {
  const lvl = character.classLevel || 1;
  if (lvl >= MAX_LEVEL) return false;
  return (character.xp || 0) >= xpForLevel(lvl + 1, pacing);
}

// Gain XP. Returns { character, lines, nowReady }: a line for the XP, and
// nowReady when this XP crossed the next level's threshold.
export function gainXp(characterIn, amount, why = '', pacing = PACING) {
  const c = clone(characterIn);
  const wasReady = readyToGrow(c, pacing);
  c.xp = (c.xp || 0) + amount;
  const lines = [`+${amount} XP${why ? ` (${why})` : ''}.`];
  // The screens show "You feel ready to grow" on the status line from now until the level-up.
  return { character: c, lines, nowReady: !wasReady && readyToGrow(c, pacing) };
}

// The specializations a character could take at this level-up: Level 3 or
// later, still a base class, and an occupation that qualifies.
export function specializationOffers(character) {
  const cls = getClass(character.classId || 'fighter');
  if (cls.base) return [];
  return specializationsFor(character, cls.name).map(sp => {
    const s = getClass(sp.classId);
    return { classId: s.id, name: s.name, primary: s.primary, secondary: s.secondary, blurb: s.blurb, locked: s.locked || null,
             picks: s.picks[3] || [], upgrades: Object.values(ABILITIES).filter(a => a.spec === s.id && a.upgrades).map(a => a.id) };
  });
}

// Everything the level-up screen offers for the next level. specialize: the
// class id being taken this level-up (or null to stay as is).
// Returns { level, classId, primary, secondary, growth: { primary, split },
//           specs, picks, upgrades: [{ from, to }] }.
export function levelUpPlan(character, { specialize = null } = {}) {
  const level = (character.classLevel || 1) + 1;
  const specs = level >= 3 ? specializationOffers(character) : [];
  const classId = specialize && specs.some(s => s.classId === specialize && !s.locked) ? specialize : (character.classId || 'fighter');
  const cls = getClass(classId);
  const base = getClass(baseClassOf(classId));
  const picks = ((cls.picks && cls.picks[level]) || (base.picks && base.picks[level]) || [])
    .filter(id => ABILITIES[id] && !character.abilities.includes(id));
  // First upgrades (Level 3): for each Level 1 ability still held, the base
  // upgrade, or (specialized) the specialization's alternate.
  const upgrades = [];
  if (level === (base.upgradeAt || 3)) {
    for (const id of base.picks[1] || []) {
      if (!character.abilities.includes(id)) continue;
      for (const to of getAbility(id).upgradesTo || []) {
        const up = getAbility(to);
        if (!up.spec || up.spec === classId) upgrades.push({ from: id, to });
      }
    }
  }
  return { level, classId, primary: cls.primary, secondary: cls.secondary, growth: GROWTH[level],
           specs, picks, upgrades };
}

// The points a level's growth adds: { [attr]: n }. split: how the split
// points go between Primary and Secondary (default: all to the Primary).
export function growthPoints(plan, split = null) {
  const g = plan.growth;
  const sp = split || { [plan.primary]: g.split };
  const keys = Object.keys(sp);
  if (keys.some(k => k !== plan.primary && k !== plan.secondary)) throw new Error('Split points go to the Primary or Secondary only.');
  if (keys.reduce((n, k) => n + sp[k], 0) !== g.split || keys.some(k => sp[k] < 0)) throw new Error(`Split exactly ${g.split} points.`);
  const add = { [plan.primary]: g.primary };
  for (const k of keys) if (sp[k]) add[k] = (add[k] || 0) + sp[k];
  return add;
}
// The character after this level's growth (and specialization, if taken):
// growth adds to the total and the current stamina alike. Used for previews too.
export function grow(characterIn, plan, split = null) {
  const c = clone(characterIn);
  for (const [k, n] of Object.entries(growthPoints(plan, split))) {
    c.attrs[k].class += n;
    c.attrs[k].stamina += n;
  }
  c.classId = plan.classId;
  return c;
}
// The ways the split points can go: [{ [attr]: n }], Primary-heavy first.
// A pure class has one way (all to its Primary).
export function splitOptions(plan) {
  const n = plan.growth.split;
  if (plan.primary === plan.secondary) return [{ [plan.primary]: n }];
  const out = [];
  for (let s = 0; s <= n; s++) out.push({ [plan.primary]: n - s, [plan.secondary]: s });
  return out;
}

// Apply a level-up. choice: { specialize, split: { [attr]: n }, pick, upgrade }
//   split: how the split points go between Primary and Secondary (must add up);
//   pick: one of plan.picks; upgrade: one of plan.upgrades' `to` (Level 3).
export function applyLevelUp(characterIn, choice = {}) {
  if (!readyToGrow(characterIn)) throw new Error('Not ready to grow yet.');
  const plan = levelUpPlan(characterIn, { specialize: choice.specialize || null });
  if (choice.specialize && plan.classId !== choice.specialize) throw new Error('That specialization is not open.');
  const c = grow(characterIn, plan, choice.split);
  // Specialize.
  if (choice.specialize) {
    c.classId = plan.classId;
    c.specOffer = null;
  } else if (plan.specs.some(s => !s.locked)) {
    c.specOffer = plan.specs.filter(s => !s.locked).map(s => s.classId);     // declined: the offer stays open
  }
  // The level's ability.
  if (plan.picks.length) {
    if (!plan.picks.includes(choice.pick)) throw new Error('Pick one of: ' + plan.picks.join(', '));
    c.abilities.push(choice.pick);
  }
  // The first upgrade of a Level 1 ability: it replaces the original.
  if (plan.upgrades.length) {
    const up = plan.upgrades.find(u => u.to === choice.upgrade);
    if (!up) throw new Error('Choose which Level 1 ability to upgrade.');
    const i = c.abilities.indexOf(up.from);
    c.abilities[i] = up.to;
    if (c.cooldowns && c.cooldowns[up.from]) { c.cooldowns[up.to] = c.cooldowns[up.from]; delete c.cooldowns[up.from]; }
  }
  c.classLevel = plan.level;
  return c;
}
