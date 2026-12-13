// The rules engine (Build Spec → "Rules engine").
// Every function here is pure: it takes values or state and returns new
// values or new state, never changing what it was given. That lets the
// automatic tests check each rule without any screens.

import { getRace } from '../data/races.js';
import { WEAPONS, ARMOR } from '../data/items.js';
import { TRAITS, PRAY_TPTS } from '../data/traits.js';
import { getClass } from '../data/classes.js';
import { rollDie, pickDistinct } from './random.js';

export const ATTRS = ['STR', 'AGI', 'WIS', 'FAI'];          // order everywhere
export const TIMES_OF_DAY = ['Morning', 'Afternoon', 'Evening', 'Night'];
export const DICE_ORDER = [20, 12, 10, 8, 6, 4, 4];          // lucky dice, biggest first
export const MAX_LUCKY_DICE = 7;
export const START_DURABILITY = 20;

const clone = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------------------
// Attributes and Luck
// ---------------------------------------------------------------------------

// Bonus from equipped gear for one attribute (no slice item has one yet).
export function gearBonus(character, attr) {
  let bonus = 0;
  const g = character.gear || {};
  const ids = [...(g.ready || []), ...Object.values(g.armor || {}), g.shield].filter(Boolean);
  for (const id of ids) {
    const item = WEAPONS[id] || ARMOR[id];
    if (item && item.bonus && item.bonus[attr]) bonus += item.bonus[attr];
  }
  return bonus;
}

// Penalties to an attribute's total from traits such as Injured (a CNT that
// records which attribute it weakens).
export function traitPenalty(character, attr) {
  let p = 0;
  for (const t of character.traits || []) {
    const def = TRAITS[t.id];
    if (def && def.totalPenalty && t.attr === attr) p += def.totalPenalty;
  }
  return p;
}

// Total = Natural + Class + Gear − trait penalties (never below 0).
export function attrTotal(character, attr) {
  const a = character.attrs[attr];
  return Math.max(0, a.natural + a.class + gearBonus(character, attr) - traitPenalty(character, attr));
}

export function attrTotals(character) {
  const out = {};
  for (const k of ATTRS) out[k] = attrTotal(character, k);
  return out;
}

export function staminaOf(character) {
  const out = {};
  for (const k of ATTRS) out[k] = character.attrs[k].stamina;
  return out;
}

// Luck = |STR − AGI| + |WIS − FAI| on Natural + Class, plus the race modifier
// and unique gear Luck (at most two unique items count), never below the
// race's starting Luck.
export function calcLuck({ attrs, raceId, uniqueGearLuck = [] }) {
  const race = getRace(raceId);
  const base = Math.abs(attrs.STR - attrs.AGI) + Math.abs(attrs.WIS - attrs.FAI);
  const gear = uniqueGearLuck.slice().sort((a, b) => b - a).slice(0, 2).reduce((s, n) => s + n, 0);
  return Math.max(race.startingLuck, base + race.luckModifier + gear);
}

// Luck for a character (uses Natural + Class only, never current stamina).
export function luckOf(character) {
  const attrs = {};
  for (const k of ATTRS) attrs[k] = character.attrs[k].natural + character.attrs[k].class;
  const uniqueGearLuck = [];
  const g = character.gear || {};
  const ids = [...(g.ready || []), ...Object.values(g.armor || {}), g.shield].filter(Boolean);
  for (const id of ids) {
    const item = WEAPONS[id] || ARMOR[id];
    if (item && item.unique && item.luck) uniqueGearLuck.push(item.luck);
  }
  return calcLuck({ attrs, raceId: character.raceId, uniqueGearLuck });
}

// ---------------------------------------------------------------------------
// Lucky dice and Fortune openings
// ---------------------------------------------------------------------------

// 1 die, plus 1 per 10 Luck, to a maximum of 7.
export function luckyDiceCount(luck) {
  return Math.min(MAX_LUCKY_DICE, 1 + Math.floor(Math.max(0, luck) / 10));
}

// Which dice: d20, d12, d10, d8, d6, d4, d4 (as numbers of sides).
export function luckyDice(luck) {
  return DICE_ORDER.slice(0, luckyDiceCount(luck));
}

// extra: dice added on top (the lucky number's favored attribute adds one);
// never past the 7-die maximum.
export function rollLuckyDice(luck, rng, extra = 0) {
  const n = Math.min(MAX_LUCKY_DICE, luckyDiceCount(luck) + Math.max(0, extra));
  return DICE_ORDER.slice(0, n).map(sides => ({ sides, value: rollDie(rng, sides) }));
}

// The lucky number favors one attribute: 1 Faith, 2 Strength, 3 Wisdom,
// 4 Agility. Lucky attempts with any action that uses it (Pray, attacks,
// abilities, Back off, Retreat, trial options) roll one extra die. A character
// may choose the attribute instead (character.luckAttr: an Explorer, whose
// lucky number is only 1 or 2, picks which attribute it favors at creation).
export const LUCKY_ATTR = { 1: 'FAI', 2: 'STR', 3: 'WIS', 4: 'AGI' };
export function favoredAttr(character) {
  return character.luckAttr || LUCKY_ATTR[character.luckyNumber] || null;
}
export function favorDice(character, attr) {
  return attr && attr === favoredAttr(character) ? 1 : 0;
}

// The result of a lucky attempt.
// No lucky number: a penalty (in combat the enemy gets a free Basic Attack
// and you become Off-Balance). Each lucky number adds ×1 (1 = ×2, 2 = ×3...).
export function luckyResult(rolls, luckyNumber) {
  const matches = rolls.filter(r => r.value === luckyNumber).length;
  if (matches === 0) return { matches: 0, success: false, multiplier: 1, penalty: true };
  return { matches, success: true, multiplier: matches + 1, penalty: false };
}

// Chance of a Fortune opening each exchange or trial: 5% + Luck%, capped at
// 50%. The Explorer always gets one. Returned as a fraction (0.17 = 17%).
export function fortuneChance(luck, { explorer = false } = {}) {
  if (explorer) return 1;
  return Math.min(50, 5 + Math.max(0, luck)) / 100;
}

export function rollFortune(luck, rng, opts) {
  return rng.next() < fortuneChance(luck, opts);
}

// ---------------------------------------------------------------------------
// Clues
// ---------------------------------------------------------------------------

// Tells. By default the enemy gives none. A tell needs a source (a trait,
// ability, or item with a `tell` strength). Each exchange the WIS + FAI
// comparison decides how often the best source works:
//   reading score = (player's current WIS + FAI stamina) − (enemy's current
//   WIS + FAI stamina) + any `read` bonuses
//   chance the source works = TELLS.workLo … TELLS.workHi on a smooth S-curve,
//   so a big lead works most exchanges and a big deficit only now and then
//   (never 0%, never 100%).
// Strengths: reverse (rules out one option), narrow (rules out two: two
// options left), exact (names the move). Night lowers a tell one step:
// exact → narrow, narrow → reverse, reverse → nothing.
export const TELLS = {
  workLo: 0.08, workHi: 0.95,   // chance at a huge deficit / a huge lead
  center: 0,                    // reading score where the chance is halfway
  scale: 5,                     // how gently the chance changes per point
};
export const TELL_LEVEL = { reverse: 1, narrow: 2, exact: 3 };
export const TELL_NAME = ['none', 'reverse', 'narrow', 'exact'];

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

// Chance that a tell source works this exchange, for a reading score.
export function tellWorkChance(score) {
  return TELLS.workLo + (TELLS.workHi - TELLS.workLo) * sigmoid((score - TELLS.center) / TELLS.scale);
}

// The reading score before bonuses: player's WIS + FAI stamina minus the enemy's.
export function readingLead(character, enemyStamina) {
  return (character.attrs.WIS.stamina + character.attrs.FAI.stamina) - (enemyStamina.WIS + enemyStamina.FAI);
}

// The tell level after Night (0 means no tell).
export function tellLevelAfterNight(level, night) {
  return Math.max(0, level - (night ? 1 : 0));
}

// ---------------------------------------------------------------------------
// Misses
// ---------------------------------------------------------------------------

// Chance that an attack misses (when it isn't Blocked, Clanked, or Clashed and
// no situational miss applies). Compare (current AGI stamina + Luck) of the
// attacker and the defender:
//   defender ahead: 3% + 1.2% per point of difference
//   level:          3%
//   attacker ahead: 2%
// Enraged attackers add 8%. Never more than 20%.
export const MISS = { level: 0.03, perPoint: 0.012, ahead: 0.02, enraged: 0.08, max: 0.2 };
export function missChance({ attackerAgi, attackerLuck = 0, defenderAgi, defenderLuck = 0, enraged = false }) {
  const diff = (defenderAgi + defenderLuck) - (attackerAgi + attackerLuck);
  let p = diff > 0 ? MISS.level + MISS.perPoint * diff : diff === 0 ? MISS.level : MISS.ahead;
  if (enraged) p += MISS.enraged;
  return Math.min(MISS.max, p);
}

// Melee reach: a weapon reaches targets up to its own reach (a Close weapon
// can't reach a foe at Approach; an Approach weapon reaches Close or Approach).
// Fighting distances, nearest first. A weapon reaches its own reach and anything
// nearer (Far is the same as Ranged reach; no slice weapon reaches it).
export const DISTANCES = ['Close', 'Approach', 'Far'];
const REACH_ORDER = { Close: 0, Approach: 1, Ranged: 2, Far: 2 };
export function inReach(weapon, distance) {
  return REACH_ORDER[weapon.reach] >= REACH_ORDER[distance];
}

// ---------------------------------------------------------------------------
// Damage
// ---------------------------------------------------------------------------

export const TIER_DAMAGE = { Light: 1, Medium: 2, Heavy: 3 };
export const ARMOR_REDUCTION = { Light: 0, Medium: 1, Heavy: 2 };

// Which attribute adds its total ÷ 5 to a weapon's damage.
export function bonusAttrFor(weapon) {
  const t = weapon.traits || [];
  if (weapon.tier === 'Heavy' || t.includes('heavy') || t.includes('blunt')) return 'STR';
  if (t.includes('finesse') || weapon.reach === 'Ranged') return 'AGI';
  return weapon.drains;
}

// Base weapon damage: tier (Light 1, Medium 2, Heavy 3) + attribute total ÷ 5, rounded down.
export function weaponDamage(weapon, totals) {
  const attr = bonusAttrFor(weapon);
  return TIER_DAMAGE[weapon.tier] + Math.floor((totals[attr] || 0) / 5);
}

// ---------------------------------------------------------------------------
// Ability scaling (Build Spec Slice 2 → Ability scaling)
// ---------------------------------------------------------------------------
// A damaging ability deals its own power plus a share of the character's
// Primary and Secondary totals, rounded down. A base class's Secondary is its
// Primary. Advantage, armor, resist / weak and lucky multipliers then apply as usual.
export const SCALING = {
  base:     { p: 0.20, s: 0.00 },   // Level 1 Base, Level 2 Minor, Level 3 Major
  upgrade1: { p: 0.25, s: 0.10 },   // first upgrade (Level 3)
  upgrade2: { p: 0.30, s: 0.15 },   // second upgrade (Level 5, Slice 3)
};
export function abilityDamage(ability, character, totals = attrTotals(character)) {
  if (!ability || !ability.power) return null;
  const cls = getClass(character.classId || 'fighter');
  const { p, s } = SCALING[ability.tier || 'base'];
  return Math.floor(ability.power + p * (totals[cls.primary] || 0) + s * (totals[cls.secondary] || 0) + 1e-9);
}

// Advantage: +50% damage, rounded up. Disadvantage: −50%, rounded down, minimum 1.
export function applyAttackModifier(damage, modifier) {
  if (modifier === 'advantage') return Math.ceil(damage * 1.5);
  if (modifier === 'disadvantage') return Math.max(1, Math.floor(damage / 2));
  return damage;
}

// Armor: Light 0, Medium −1, Heavy −2 to hits on its slot; minimum 1 damage.
export function applyArmor(damage, armorWeight) {
  if (!armorWeight) return damage;
  return Math.max(1, damage - ARMOR_REDUCTION[armorWeight]);
}

// Resist / weak multipliers (×0.5 or ×2), applied after armor. Halving rounds
// down but never below 1.
export function applyResistWeak(damage, multiplier = 1) {
  if (multiplier === 1) return damage;
  return Math.max(1, Math.floor(damage * multiplier));
}

// Full hit: weapon damage (× any ability multiplier), then Advantage or
// Disadvantage, armor, resist or weak, then a lucky multiplier.
// bonus: the attack's own damage change (Thrust and Jab −1); never below 1.
// base: a damaging ability's own damage (abilityDamage), in place of the weapon's.
export function computeHit({ weapon, totals, modifier = null, armorWeight = null,
                             resistWeak = 1, abilityMultiplier = 1, luckyMultiplier = 1, bonus = 0, base = null }) {
  let d = Math.max(1, (base ?? weaponDamage(weapon, totals)) + bonus);
  if (abilityMultiplier !== 1) d = Math.ceil(d * abilityMultiplier);
  d = applyAttackModifier(d, modifier);
  d = applyArmor(d, armorWeight);
  d = applyResistWeak(d, resistWeak);
  d = d * luckyMultiplier;
  return d;
}

// A correct Block normally stops the hit. With Advantage it also deals 1
// damage back; with Disadvantage it only halves the damage (rounded up).
export function blockResult(incomingDamage, modifier = null) {
  if (modifier === 'advantage') return { taken: 0, dealtBack: 1 };
  if (modifier === 'disadvantage') return { taken: Math.ceil(incomingDamage / 2), dealtBack: 0 };
  return { taken: 0, dealtBack: 0 };
}

// ---------------------------------------------------------------------------
// Stamina, overflow, defeat
// ---------------------------------------------------------------------------

// Apply damage to a stamina map {STR, AGI, WIS, FAI}. Damage beyond an empty
// pool moves to the leftmost pool with stamina: STR, AGI, WIS, FAI.
// Returns { stamina, applied: [{ attr, amount }] }.
export function applyDamage(stamina, attr, amount) {
  const s = { ...stamina };
  const applied = [];
  let left = amount;
  const take = (k) => {
    const n = Math.min(s[k], left);
    if (n > 0) { s[k] -= n; left -= n; applied.push({ attr: k, amount: n }); }
  };
  take(attr);
  for (const k of ATTRS) { if (left <= 0) break; take(k); }
  return { stamina: s, applied };
}

export function damageCharacter(character, attr, amount) {
  const r = applyDamage(staminaOf(character), attr, amount);
  const c = clone(character);
  for (const k of ATTRS) c.attrs[k].stamina = r.stamina[k];
  return { character: c, applied: r.applied };
}

// Defeat: all four pools at 0.
export function isDefeated(stamina) {
  return ATTRS.every(k => stamina[k] <= 0);
}

// While a pool is 0, each action using it lowers that attribute's Natural
// total by 1 (the stamina stays at 0), until the next Sleep gives it back.
export function useAttribute(character, attr) {
  const c = clone(character);
  if (attr && c.attrs[attr].stamina === 0 && c.attrs[attr].natural > 0) {
    c.attrs[attr].natural -= 1;
    c.attrs[attr].worn = (c.attrs[attr].worn || 0) + 1;     // given back at the next Sleep
  }
  return c;
}

// Natural points worn away on empty pools come back at the next Sleep.
export function restoreWorn(character) {
  const c = clone(character);
  for (const k of ATTRS) {
    if (c.attrs[k].worn) { c.attrs[k].natural += c.attrs[k].worn; c.attrs[k].worn = 0; }
  }
  return c;
}

// Restore stamina, never above the attribute's total.
export function restoreStamina(character, attr, amount) {
  const c = clone(character);
  const total = attrTotal(c, attr);
  c.attrs[attr].stamina = Math.min(total, c.attrs[attr].stamina + amount);
  return c;
}

// The pool with the least stamina (first in STR, AGI, WIS, FAI order on a tie).
export function lowestPool(character) {
  let best = ATTRS[0];
  for (const k of ATTRS) if (character.attrs[k].stamina < character.attrs[best].stamina) best = k;
  return best;
}

// A Block that stops an attack refills the lowest bar by percentage: 10% of that bar's total,
// rounded up, at least 1, never above the total. stamina and totals are
// maps {STR, AGI, WIS, FAI}. Returns { attr, amount } (amount 0 if it is full).
export const BLOCK_REFILL = 0.1;
export function blockRefill(stamina, totals) {
  let best = null;
  for (const k of ATTRS) {
    if (totals[k] <= 0) continue;
    if (best === null || stamina[k] / totals[k] < stamina[best] / totals[best]) best = k;
  }
  if (!best) return { attr: null, amount: 0 };
  const add = Math.max(1, Math.ceil(totals[best] * BLOCK_REFILL));
  return { attr: best, amount: Math.max(0, Math.min(add, totals[best] - stamina[best])) };
}

// A draught refills every bar by its share of that bar's total (the herbal
// draught: 10%), rounded up (at least 1 each), never above the total.
// Returns { character, gained: {attr: n} }.
export const DRAUGHT_REFILL = 0.1;
export function drinkDraught(character, times = 1, share = DRAUGHT_REFILL) {
  const c = clone(character);
  const gained = {};
  for (const k of ATTRS) {
    const total = attrTotal(c, k);
    if (total <= 0) continue;
    const add = Math.max(1, Math.ceil(total * share)) * times;
    const before = c.attrs[k].stamina;
    c.attrs[k].stamina = Math.min(total, before + add);
    if (c.attrs[k].stamina > before) gained[k] = c.attrs[k].stamina - before;
  }
  return { character: c, gained };
}

// The lowest pool that has room to refill (stamina below a total above 0),
// for the herbal draught. null when every pool is full.
export function lowestPoolWithRoom(character) {
  let best = null;
  for (const k of ATTRS) {
    const total = attrTotal(character, k);
    if (total <= 0 || character.attrs[k].stamina >= total) continue;
    if (best === null || character.attrs[k].stamina < character.attrs[best].stamina) best = k;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

// Pray FAI, Attack = the weapon's attribute, Block WIS, abilities their listed
// attribute. An Item uses no attribute unless that item says so (item.drains);
// null means nothing is used (no fatigue, no wearing down an empty pool).
export function actionAttribute(action, { weapon = null, ability = null, item = null } = {}) {
  switch (action) {
    case 'pray': return 'FAI';
    case 'attack': return weapon.drains;
    case 'block': return 'WIS';
    case 'item': return (item && item.drains) || null;
    case 'ability': return ability.drains;
    default: throw new Error('Unknown action: ' + action);
  }
}

// Cooldowns: Swift 1 exchange, Fair 2, Drawn 3.
export const COOLDOWN_BY_SPEED = { Swift: 1, Fair: 2, Drawn: 3 };
export function cooldownFor(speed) {
  return COOLDOWN_BY_SPEED[speed];
}

// Tick every cooldown down by one exchange; remove those that reach 0.
export function tickCooldowns(cooldowns) {
  const out = {};
  for (const [id, n] of Object.entries(cooldowns)) if (n - 1 > 0) out[id] = n - 1;
  return out;
}

// Predictable: the same action at the same target two exchanges running.
// history is a list of { action, target } with the newest last.
// Blocking is left out: its cost is that the enemy's block-breaker comes
// round sooner (engine/combat.js → breaker cooldown).
export function isPredictable(history) {
  if (history.length < 2) return false;
  const a = history[history.length - 1];
  const b = history[history.length - 2];
  if (a.action === 'block' || a.action === 'move') return false;   // Blocking and moving draw no counter
  return a.action === b.action && (a.target || null) === (b.target || null);
}

// Pray: one random combat TPT, or two (different ones) if the enemy took no
// offensive action.
export function prayTraits(rng, enemyTookOffensiveAction) {
  return pickDistinct(rng, PRAY_TPTS, enemyTookOffensiveAction ? 1 : 2);
}

// Combat fatigue: after a fight, each attribute's stamina drops by half the
// number of actions that used it, rounded up. usage = { STR: 3, WIS: 1, ... }
export function applyCombatFatigue(character, usage) {
  const c = clone(character);
  for (const k of ATTRS) {
    const drop = Math.ceil((usage[k] || 0) / 2);
    c.attrs[k].stamina = Math.max(0, c.attrs[k].stamina - drop);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Trials
// ---------------------------------------------------------------------------

// Success if the attribute's current stamina ≥ the requirement.
export function trialCheck(stamina, requirement) {
  return stamina >= requirement;
}

// Falling short in a trial: the player still gets through, but that
// attribute's stamina drops to 0 and they gain a negative trait:
//   short by 1–3: a TNT matched to the attribute (cleared by Rest or Sleep)
//   short by 4 or more: a CNT, Injured in that attribute (−2 to its total)
export const TRIAL_SETBACK = { STR: 'winded', AGI: 'bruised', WIS: 'dazed', FAI: 'shaken' };
export const CHRONIC_SHORTFALL = 4;
export function trialSetback(attr, shortfall) {
  if (shortfall <= 0) return null;
  if (shortfall >= CHRONIC_SHORTFALL) return { id: 'injured', kind: 'CNT', attr };
  return { id: TRIAL_SETBACK[attr], kind: 'TNT' };
}

// A trial option 4 or more short of the requirement (on current stamina) can
// only be passed with a lucky attempt; a failed one doesn't get through.
export function isLuckyOnly(shortfall) {
  return shortfall >= CHRONIC_SHORTFALL;
}

// ---------------------------------------------------------------------------
// Time, Rest, Sleep, travel
// ---------------------------------------------------------------------------

export function nextTimeOfDay(time) {
  return TIMES_OF_DAY[(TIMES_OF_DAY.indexOf(time) + 1) % 4];
}

// Advance the world one part of the day (a new day starts after Night).
export function advanceTime(world) {
  const w = clone(world);
  if (w.timeOfDay === 'Night') w.day = (w.day || 1) + 1;
  w.timeOfDay = nextTimeOfDay(w.timeOfDay);
  return w;
}

// Each journey takes one part of the day.
export function travel(world, toEventId, facing) {
  const w = advanceTime(world);
  w.from = world.eventId;                                  // where Retreat would go back to
  w.eventId = toEventId;
  if (facing) w.facing = facing;
  w.visited = { ...w.visited, [toEventId]: true };
  return w;
}

function hasTrait(character, id) {
  return (character.traits || []).some(t => t.id === id);
}

// Rest: +50% of each total to stamina (rounded down), clears Rest-cleared
// TNTs, resets Rest abilities (unless Fatigued), takes one part of the day.
export function rest(character, world) {
  let c = clone(character);
  for (const k of ATTRS) c = restoreStamina(c, k, Math.floor(attrTotal(c, k) * 0.5));
  const fatigued = hasTrait(c, 'fatigued');
  c.traits = c.traits.filter(t => {
    if (t.kind !== 'TNT') return true;
    const def = TRAITS[t.id];
    return !(def && def.clearedBy.includes('rest'));
  });
  if (!fatigued) { c.racialReady = true; c.favorUsed = false; }
  return { character: c, world: advanceTime(world) };
}

export function canSleep(world) {
  return world.timeOfDay === 'Evening' || world.timeOfDay === 'Night';
}

// Sleep: Evening or Night only. Full stamina, clears all TPTs and TNTs,
// resets everything, wakes in the Morning.
export function sleep(character, world) {
  if (!canSleep(world)) return { ok: false, reason: 'You can only sleep in the Evening or at Night.', character, world };
  const c = restoreWorn(character);                       // worn Natural points come back first
  for (const k of ATTRS) c.attrs[k].stamina = attrTotal(c, k);
  c.traits = c.traits.filter(t => t.kind !== 'TPT' && t.kind !== 'TNT');
  c.racialReady = true;
  c.favorUsed = false;
  c.cooldowns = {};
  const w = clone(world);
  w.day = (w.day || 1) + 1;
  w.timeOfDay = 'Morning';
  w.wounded = {};                                          // enemies left wounded by a Retreat recover too
  return { ok: true, character: c, world: w };
}

// ---------------------------------------------------------------------------
// Durability
// ---------------------------------------------------------------------------

// 20 for every item; −1 per Clank, Block, or hit taken; broken at 0.
export function wearItem(durability, itemId, amount = 1) {
  const cur = durability[itemId] ?? START_DURABILITY;
  return { ...durability, [itemId]: Math.max(0, cur - amount) };
}

export function isBroken(durability, itemId) {
  return (durability[itemId] ?? START_DURABILITY) <= 0;
}
