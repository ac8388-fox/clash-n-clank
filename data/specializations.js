// Specializations (Class Abilities → "Specialization secondaries and occupations").
// A specialization opens at class Level 3 for a character who has any one of
// its qualifying occupations (Main or Minor). Drafts except Fighter's.

export const SPECIALIZATIONS = [
  { base: 'Fighter', name: 'Gladiator', classId: 'gladiator', occupations: ['knight', 'mercenary', 'blacksmith'] },
  { base: 'Fighter', name: 'Pugilist', classId: 'pugilist', occupations: ['acrobat', 'sailor', 'thief'] },
  { base: 'Guardian', name: 'Paladin', occupations: ['knight', 'acolyte', 'pilgrim'] },
  { base: 'Guardian', name: 'Sentinel', occupations: ['mason', 'porter', 'mercenary'] },
  { base: 'Ranger', name: 'Fletcher', occupations: ['hunter', 'woodcutter', 'angler'] },
  { base: 'Ranger', name: 'Tamer', occupations: ['shepherd', 'rider', 'hunter'] },
  { base: 'Rogue', name: 'Ninja', occupations: ['thief', 'acrobat', 'courier'] },
  { base: 'Rogue', name: 'Swashbuckler', occupations: ['sailor', 'thief', 'barkeep'] },
  { base: 'Bard', name: 'Troubadour', occupations: ['barkeep', 'pilgrim', 'scribe'] },
  { base: 'Bard', name: 'Jester', occupations: ['acrobat', 'thief', 'barkeep'] },
  { base: 'Cleric', name: 'Prophet', occupations: ['augur', 'pilgrim', 'shepherd'] },
  { base: 'Cleric', name: 'Zealot', occupations: ['gravedigger', 'porter', 'mason'] },
  { base: 'Sage', name: 'Hermit', occupations: ['herbalist', 'augur', 'miner'] },
  { base: 'Sage', name: 'Transmuter', occupations: ['alchemist', 'jeweler', 'blacksmith'] },
  { base: 'Tactician', name: 'Saboteur', occupations: ['thief', 'miner', 'alchemist'] },
  { base: 'Tactician', name: 'Commander', occupations: ['knight', 'mercenary', 'courier'] },
  { base: 'Explorer', name: 'Engineer', occupations: ['mason', 'blacksmith', 'woodcutter'] },
  { base: 'Explorer', name: 'Spelunker', occupations: ['miner', 'cartographer', 'gravedigger'] },
];

// The specializations an occupation unlocks, e.g. ['Gladiator (Fighter)', 'Commander (Tactician)'].
export function unlockedBy(occupationId) {
  return SPECIALIZATIONS.filter(s => s.occupations.includes(occupationId)).map(s => `${s.name} (${s.base})`);
}

// The specializations a character qualifies for (any one occupation, Main or
// Minor) that the game can offer for its base class: [{ name, classId, … }].
export function specializationsFor(character, baseName) {
  const occ = [character.mainOccupation && character.mainOccupation.id, ...(character.minorOccupations || []).map(o => o.id || o)];
  return SPECIALIZATIONS.filter(s => s.base === baseName && s.classId && s.occupations.some(o => occ.includes(o)));
}
