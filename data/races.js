// The nine races from "Core Rules" → Races.
// attrs are the 24 Natural points each race starts with (STR, AGI, WIS, FAI).
// startingLuck is the race's Luck floor: Luck never drops below it.
// luckModifier is the fixed racial modifier added to Luck (Human +6, Dragon −10).
// abilityText: the racial ability in one line (Core Rules → Racial abilities).
// positive / negative: the race's permanent traits; their effects come later.

export const RACES = [
  { id: 'halfling',  name: 'Halfling',  attrs: { STR: 3,  AGI: 12, WIS: 3,  FAI: 6  }, startingLuck: 12, luckModifier: 0,   ability: 'Lucky Escape', abilityText: 'When an attack or hazard would hit, a chance to slip free entirely.',     positive: 'Pathfinder',  negative: 'Traditionalist', drinkTolerance: 'High' },
  { id: 'goblin',    name: 'Goblin',    attrs: { STR: 5,  AGI: 12, WIS: 6,  FAI: 1  }, startingLuck: 12, luckModifier: 0,   ability: 'Scavenge', abilityText: 'Grab a usable item mid-fight; turn up extra supplies outside it.',         positive: 'Tenacious',   negative: 'Impulsive',      drinkTolerance: 'Moderate' },
  { id: 'dwarf',     name: 'Dwarf',     attrs: { STR: 10, AGI: 6,  WIS: 6,  FAI: 2  }, startingLuck: 8,  luckModifier: 0,   ability: 'Bedrock', abilityText: 'Become unbreakable for one exchange or one hazard.',          positive: 'Stout',       negative: 'Stubborn',       drinkTolerance: 'High' },
  { id: 'elf',       name: 'Elf',       attrs: { STR: 4,  AGI: 6,  WIS: 4,  FAI: 10 }, startingLuck: 8,  luckModifier: 0,   ability: 'Elven Grace', abilityText: 'Act with fluid precision, avoiding a stumble, hazard, or misstep.',      positive: 'Lightfooted', negative: 'Arrogant',       drinkTolerance: 'Low' },
  { id: 'gnome',     name: 'Gnome',     attrs: { STR: 3,  AGI: 6,  WIS: 10, FAI: 5  }, startingLuck: 8,  luckModifier: 0,   ability: 'Invent', abilityText: 'Rig a quick device: a trip line, a smoke pouch, a makeshift shield.',           positive: 'Precise',     negative: 'Perfectionist',  drinkTolerance: 'Low' },
  { id: 'beastborn', name: 'Beastborn', attrs: { STR: 12, AGI: 7,  WIS: 2,  FAI: 3  }, startingLuck: 6,  luckModifier: 0,   ability: 'Beast Fusion', abilityText: 'Outside battle, merge with a beast carcass to gain its strengths.',     positive: 'Resilient',   negative: 'Alienated',      drinkTolerance: 'Varies' },
  { id: 'human',     name: 'Human',     attrs: { STR: 6,  AGI: 6,  WIS: 6,  FAI: 6  }, startingLuck: 6,  luckModifier: 6,   ability: 'Resourceful', abilityText: 'Use an ordinary item, or a different attribute, to solve a problem.',      positive: 'Curious',     negative: 'Mortal',         drinkTolerance: 'Moderate' },
  { id: 'dragon',    name: 'Dragon',    attrs: { STR: 7,  AGI: 3,  WIS: 12, FAI: 2  }, startingLuck: 4,  luckModifier: -10, ability: 'Word of Power', abilityText: 'An ancient word that halts, humbles, or scatters weaker creatures.',    positive: 'Keen Senses', negative: 'Greedy',         drinkTolerance: 'Moderate' },
  { id: 'ent',       name: 'Ent',       attrs: { STR: 4,  AGI: 2,  WIS: 8,  FAI: 10 }, startingLuck: 4,  luckModifier: 0,   ability: 'Entangling Roots', abilityText: 'Bind a target so it can’t move or change position.', positive: 'Ancient',     negative: 'Slow',           drinkTolerance: 'High' },
];

export function getRace(id) {
  const race = RACES.find(r => r.id === id);
  if (!race) throw new Error('Unknown race: ' + id);
  return race;
}
