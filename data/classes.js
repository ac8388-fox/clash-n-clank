// Classes (Class Abilities → Class system rules, Fighter family).
// Slice 2 builds the Fighter to Level 3 and its specializations' offers.
//
// primary / secondary: a base class is pure (Primary = Secondary); a
//   specialization adds its own Secondary.
// picks: the abilities offered at each level (1 of 2). At Level 3 the player
//   also gives one Level 1 ability its first upgrade (upgrade: true).
// base: for a specialization, the class it grows from; occupations: the ones
//   that qualify (any one, Main or Minor; data/specializations.js).
// locked: a specialization shown but not yet playable, and why.

export const CLASSES = {
  fighter: {
    id: 'fighter',
    name: 'Fighter',
    primary: 'STR',
    secondary: 'STR',
    // Class-layer points at Level 1 (Slice 1): +1 STR fixed, +1 free (STR).
    start: { STR: 2 },
    picks: { 1: ['planB', 'crusher'], 2: ['disrupt', 'feint'], 3: ['retaliate', 'press'] },
    upgradeAt: 3,
  },
  gladiator: {
    id: 'gladiator',
    name: 'Gladiator',
    base: 'fighter',
    primary: 'STR',
    secondary: 'WIS',
    picks: { 3: ['counterweight', 'weaponThrow'] },
    upgradeAt: 3,
    blurb: 'Adapts through many weapons and positions.',
  },
  pugilist: {
    id: 'pugilist',
    name: 'Pugilist',
    base: 'fighter',
    primary: 'STR',
    secondary: 'AGI',
    picks: { 3: ['clinch', 'bobAndWeave'] },
    upgradeAt: 3,
    blurb: 'Wins at Close with fists, rhythm, and grappling.',
    locked: 'Pugilist abilities need fists or gauntlets and grappling, which aren’t in the game yet.',
  },
};

export function getClass(id) {
  const cls = CLASSES[id];
  if (!cls) throw new Error('Unknown class: ' + id);
  return cls;
}

// The class a specialization grows from (itself for a base class).
export function baseClassOf(id) {
  return getClass(id).base || id;
}

// The class-layer points a new character starts with.
export function startingClassAttrs(classId) {
  const cls = getClass(baseClassOf(classId));
  const out = { STR: 0, AGI: 0, WIS: 0, FAI: 0 };
  for (const k of Object.keys(cls.start || {})) out[k] += cls.start[k];
  return out;
}
// Kept for older callers: the class-layer points at Level 1.
export function classAttrsAt(classId) {
  return startingClassAttrs(classId);
}
