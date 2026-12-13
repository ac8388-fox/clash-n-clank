// Class abilities (Class Abilities → Fighter, Gladiator). Slice 2 adds the
// Level 2 and 3 picks and the first upgrades.
//
// target: where the ability hits. 'main' = the target of the main attack of
//   the weapon in hand (Sword → Right, Dagger → Left); otherwise a fixed spot.
//   Abilities with no target (stances, pressure) leave it out; Feint picks its
//   own fake and real directions (target 'choose').
// cooldown: exchanges the ability is unavailable after use (Swift 1, Fair 2, Drawn 3).
// level: the class level it is learned at; upgradesTo: what it can become.
// tier: 'base' (Level 1 Base, Level 2 Minor, Level 3 Major) or 'upgrade1'
//   (a first upgrade, Level 3): the share of Primary and Secondary added to
//   its damage (engine/rules.js → SCALING).
// power: a damaging ability's own damage, before the attribute shares
//   (Build Spec Slice 2 → Ability scaling: 1 for light tricks, 2 for strong
//   attacks, 3 for Masteries). Abilities without power either use the weapon's
//   own attack (Plan B, a Basic Attack) or deal no damage.
// multiplier: abilities that multiply (Upend's 75%) multiply the scaled total.
// effect: what the engine does besides damage (engine/combat.js).
// chance (Press, Feint): the base chance, before +5% per class level.
//
// Placeholders are marked "PLACEHOLDER" where Class Abilities doesn't say
// (Build Spec Slice 2 → Open questions from Step 1).

export const ABILITIES = {
  // ---- Fighter, Level 1 (both from the start) ---------------------------------------------------
  planB: {
    id: 'planB', name: 'Plan B', speed: 'Fair', drains: 'STR', cooldown: 2, level: 1, tier: 'base',
    target: 'main', effect: 'planB', upgradesTo: ['followUp', 'weaponFlow'],
    short: 'Your main attack, then switch weapons; your next action is slower.',
    description: 'Your weapon’s main attack, then switch weapons; your next action has a Speed disadvantage.',
  },
  crusher: {
    id: 'crusher', name: 'Crusher', speed: 'Drawn', drains: 'STR', cooldown: 3, level: 1, tier: 'base',
    target: 'head', effect: 'strike', power: 2, upgradesTo: ['punisher', 'upend'],
    short: 'A stronger attack, brought down on the head.',
    description: 'A stronger attack, brought down on the head.',
  },

  // ---- Fighter, first upgrades (Level 3: choose one) --------------------------------------------
  followUp: {
    id: 'followUp', name: 'Follow-up', speed: 'Fair', drains: 'STR', cooldown: 2, level: 3, tier: 'upgrade1',
    target: 'main', effect: 'planB', noPenalty: true, upgrades: 'planB',
    short: 'Plan B without the slower next action.',
    description: 'Your weapon’s main attack, then switch weapons, with no Speed disadvantage after.',
  },
  punisher: {
    id: 'punisher', name: 'Punisher', speed: 'Drawn', drains: 'STR', cooldown: 3, level: 3, tier: 'upgrade1',
    target: 'head', effect: 'strike', power: 2, inflicts: 'offBalance', upgrades: 'crusher',
    short: 'Crusher that leaves it Off-Balance when it lands.',
    // PLACEHOLDER: "a fitting TNT" – Off-Balance, the one enemies already carry.
    description: 'Crusher, and a hit leaves it Off-Balance (its next attack can miss, its next Block only softens).',
  },

  // ---- Fighter, Level 2 (Minor: 1 of 2) ---------------------------------------------------------
  disrupt: {
    id: 'disrupt', name: 'Disrupt', speed: 'Swift', drains: 'STR', cooldown: 1, level: 2, tier: 'base',
    target: 'right', effect: 'disrupt', power: 1,
    short: 'A quick knock at its weapon hand: a held weapon goes flying.',
    // PLACEHOLDER: a disarmed enemy spends its next exchange picking the weapon up.
    description: 'A light, quick blow at its weapon hand. If it lands and the enemy holds a weapon (not claws or teeth), it drops it and spends its next exchange picking it up.',
  },
  feint: {
    id: 'feint', name: 'Feint', speed: 'Swift', drains: 'STR', cooldown: 1, level: 2, tier: 'base',
    target: 'choose', effect: 'feint', power: 1, chance: 0.5,
    short: 'Show one spot, strike another. Fooled, it can’t Block it.',
    // PLACEHOLDER: how the read works (see engine/combat.js → feintFools).
    description: 'Pick a false spot, then the real one. If it is fooled your strike lands with Advantage, even through a Block; if it reads you, it turns the strike aside. It is always fooled if its own attack was going for your false spot.',
  },

  // ---- Fighter, Level 3 (Major: 1 of 2) ---------------------------------------------------------
  retaliate: {
    id: 'retaliate', name: 'Retaliate', speed: 'Fair', drains: 'STR', cooldown: 2, level: 3, tier: 'base',
    effect: 'retaliate', power: 2,
    short: 'Readied: counter where it attacks you; if it doesn’t, Advantage next.',
    // PLACEHOLDER: the counter comes after its attack lands (Readied doesn't Block).
    description: 'Enter a Readied stance. If it attacks you, you take the blow and counter at the spot it attacked (the counter can’t miss). If it doesn’t attack, your next attack has Advantage.',
  },
  press: {
    id: 'press', name: 'Press', speed: 'Swift', drains: 'STR', cooldown: 1, level: 3, tier: 'base',
    effect: 'press', chance: 0.5,
    short: 'Crowd it: its next attack may be a step slower.',
    // PLACEHOLDER: base chance 50%, +5% per class level.
    description: 'Pressure with no strike. It may work (50%, +5% per class level): then its next attack has a Speed disadvantage.',
  },

  // ---- Gladiator (specialization, Level 3) ------------------------------------------------------
  weaponFlow: {
    id: 'weaponFlow', name: 'Weapon Flow', speed: 'Fair', drains: 'STR', cooldown: 2, level: 3, tier: 'upgrade1',
    target: 'main', effect: 'planB', flow: true, upgrades: 'planB', spec: 'gladiator',
    short: 'Plan B, then step to the new weapon’s reach.',
    description: 'Your main attack, switch weapons, and move to the new weapon’s reach; your next action has a Speed disadvantage.',
  },
  upend: {
    id: 'upend', name: 'Upend', speed: 'Drawn', drains: 'STR', cooldown: 3, level: 3, tier: 'upgrade1',
    target: 'head', effect: 'strike', power: 2, multiplier: 0.75, inflicts: 'offBalance', upgrades: 'crusher', spec: 'gladiator',
    short: 'An upward strike at 75% that leaves it Off-Balance.',
    description: 'An upward strike for 75% of Crusher’s damage that leaves it Off-Balance.',
  },
  counterweight: {
    id: 'counterweight', name: 'Counterweight', speed: 'Swift', drains: 'STR', cooldown: 1, level: 3, tier: 'base',
    effect: 'counterweight', spec: 'gladiator',
    short: 'A Block; if it stops an attack, you shift to your weapon’s reach.',
    description: 'Attempt a Block (it stops every normal attack). If it stops one, you shift to your weapon’s reach.',
  },
  weaponThrow: {
    id: 'weaponThrow', name: 'Weapon Throw', speed: 'Fair', drains: 'STR', cooldown: 2, level: 3, tier: 'base',
    target: 'main', effect: 'strike', power: 2, thrown: true, spec: 'gladiator',
    short: 'From Approach or Far, throw your weapon at it.',
    // PLACEHOLDER: the weapon comes back to hand; "sharp ones may stick" is not built.
    description: 'From Approach or Far, throw your melee weapon at its main target.',
  },

  // Bard (Class Abilities → Bard, Level 4). Not used by the Fighter; the engine
  // supports it so misses can be turned into hits later.
  fortunesFavor: {
    id: 'fortunesFavor', name: "Fortune's Favor", passive: true, reset: 'rest',
    description: 'Once per Rest, turn a miss into a hit.',
  },
};

export function getAbility(id) {
  const a = ABILITIES[id];
  if (!a) throw new Error('Unknown ability: ' + id);
  return a;
}
