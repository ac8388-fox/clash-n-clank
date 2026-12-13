// Experience and levels (Build Spec Slice 2 → Leveling). All numbers are
// placeholders for playtesting.
//
// XP: what each kind of success is worth. Fights and trials give XP now;
// moral choices, quests and the bandit ambush come in later steps.
export const XP = {
  fight: 10,          // per enemy defeated
  trial: 5,           // pass a trial, any way (clean or with a setback)
  moralChoice: 5,     // Step 3
  quest: 15,          // Step 4
  ambush: 30,         // Step 5, plus captain
  captain: 10,
};

// PACING picks which threshold table the game uses. "test" makes Level 3
// reachable in one run of the slice; "full" is a placeholder until the real
// pace (a class level every 20–40 hours of play) is set. Changing the pace
// only changes this file, never the rules.
export const PACING = 'test';
export const THRESHOLDS = {
  test: { 1: 0, 2: 30, 3: 80 },
  full: { 1: 0, 2: 300, 3: 800 },     // PLACEHOLDER: to be set later
};

// Attribute growth per level: +primary to the class's Primary, plus split
// points shared between Primary and Secondary as the player chooses.
export const GROWTH = {
  2: { primary: 2, split: 2 },
  3: { primary: 3, split: 3 },
};

// The highest class level in this slice (Levels 4 and 5 wait for Slice 3).
export const MAX_LEVEL = 3;
