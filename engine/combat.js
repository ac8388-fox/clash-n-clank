// The combat exchange loop (Build Spec → "Combat resolution").
//
// Each exchange runs eight steps:
//   1. Enemy commits     – beginExchange(): picks the pattern step, then the
//                          main action or a feint (seeded random)
//   2. Clues + Fortune   – beginExchange(): the shared first clue, then the
//                          variant's second clue if the player perceives it
//   3. Player chooses    – submitAction()
//   4. Order by speed    – submitAction()
//   5. Attacks meet      – submitAction()  (Clank, Clash, or no interaction;
//                          speeds equal or one step apart; only hard weapons Clank)
//   6. Clash event       – submitClash()   (only if step 5 started a Clash:
//                          the winner's attack lands, the loser's doesn't)
//   7. Resolve           – submitAction()  (Blocks, then misses, then damage)
//   8. Clean up          – cleanup(), then the next exchange begins
// After the fight, finishCombat() applies combat fatigue.
//
// Repetition: if the player uses the same action and target two exchanges
// running, the enemy's next step is a counter: a fast attack with Advantage,
// aimed where the player isn't guarding.
//
// Misses: an attack that isn't Blocked, Clanked, or Clashed can still miss.
// Always when attacking Off-Balance, out of reach, or at a target that
// shifted position first; otherwise by a small chance (rules.js → missChance).
// A successful lucky attempt never misses; Fortune's Favor saves one miss.
//
// Blocking: besides Block moves inside its pattern, an enemy may flinch after
// a hard hit (usually Blocking the spot just hit) or guard a spot the player
// keeps attacking. Hiding: some exchanges the enemy gives nothing away.
//
// Every function returns new objects and never changes what it was given.
// Randomness (feints, counter aim, Fortune openings, lucky dice, Pray) goes
// through the seeded generator stored in combat.rngState.

import { getEnemy } from '../data/enemies.js';
import { getAbility } from '../data/abilities.js';
import { getWeapon, WEAPONS, ARMOR, CONSUMABLES, mainAttack, weaponAttack } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { TRAITS, PRAY_TPTS } from '../data/traits.js';
import {
  ATTRS, attrTotals, luckOf, abilityDamage, weaponDamage, rollFortune, rollLuckyDice, luckyResult, favoredAttr, favorDice,
  computeHit, blockResult, applyDamage, damageCharacter, isDefeated, staminaOf,
  tellWorkChance, readingLead, tellLevelAfterNight, TELL_LEVEL, TELL_NAME,
  useAttribute, actionAttribute, isPredictable, tickCooldowns, restoreStamina,
  lowestPool, lowestPoolWithRoom, blockRefill, drinkDraught, applyCombatFatigue, wearItem, isBroken, missChance, inReach, DISTANCES,
} from './rules.js';
import { createRng, pickDistinct } from './random.js';

// Ability effects that strike a spot (the rest are stances, pressure, or a Block).
const STRIKES = new Set(['planB', 'strike', 'disrupt', 'feint']);

export const TARGETS = ['head', 'left', 'right', 'legs'];
export const SPEED_RANK = { Drawn: 0, Fair: 1, Swift: 2 };
const SPEED_NAME = ['Drawn', 'Fair', 'Swift'];
const SLOT_FOR = { head: 'head', left: 'body', right: 'body', legs: 'legs' };
const ENEMY_PART = { head: 'its head', left: 'its left side', right: 'its right side', legs: 'its legs' };
const YOUR_PART = { head: 'your head', left: 'your left side', right: 'your right side', legs: 'your legs' };
const PLAYER_VERB = { sword: 'bites', dagger: 'cuts' };
const ENEMY_VERB = { claws: 'rake', bite: 'snaps at', greatsword: 'cleaves' };

const clone = (x) => JSON.parse(JSON.stringify(x));
const sum = (m) => ATTRS.reduce((s, k) => s + m[k], 0);

export function speedName(rank) {
  if (rank === null || rank === undefined) return '—';
  if (rank < 0) return 'Drawn−';
  if (rank > 2) return 'Swift+';
  return SPEED_NAME[rank];
}

// ---------------------------------------------------------------------------
// Pattern steps, feints, and the counter
// ---------------------------------------------------------------------------

export function loopSteps(enemy) {
  return enemy.pattern.filter(s => s.when !== 'below50');
}

// The counter step: a fast attack with Advantage. After repeated Blocks it
// aims anywhere except the target being guarded; otherwise anywhere.
export function counterStep(enemy, repeated) {
  const weapon = enemy.weapons.map(getWeapon).sort((a, b) => SPEED_RANK[b.speed] - SPEED_RANK[a.speed])[0];
  const targets = repeated.action === 'block' ? TARGETS.filter(t => t !== repeated.target) : TARGETS;
  return {
    id: 'counter',
    when: 'counter',
    evenOdds: true,
    variants: targets.map(t => ({
      id: 'counter-' + t,
      action: 'attack', weapon: weapon.id, target: t, clash: t, advantage: true,
    })),
  };
}

// The enemy's block-breaker: a strong, unblockable attack with its own
// cooldown (enemy.breaker). Used on exchange k, it is normally ready again on
// k + 1 + cooldown; each exchange the player Blocks after Blocking the one
// before takes one more off (never below ready).
export function breakerStep(enemy) {
  const b = enemy.breaker;
  return {
    id: 'breaker', when: 'breaker',
    variants: [{ id: 'breaker-' + b.id, name: b.name, action: 'attack', weapon: b.weapon, target: b.target, clash: b.target,
                 unblockable: true, bonus: b.bonus || 0, breaker: true }],
  };
}
// How likely the enemy is to use its block-breaker now: only when it is ready,
// and more likely the more the player has been Blocking.
export function breakerChance(enemy, combat) {
  const b = enemy.breaker;
  if (!b || (combat.enemy.breakerCooldown || 0) > 0) return 0;
  const h = combat.player.history;
  const last = h.length >= 1 && h[h.length - 1].action === 'block';
  const both = last && h.length >= 2 && h[h.length - 2].action === 'block';
  return both ? b.chance.afterTwoBlocks : last ? b.chance.afterBlock : b.chance.base;
}

// For the enemy's name tag: { name, readyIn } (readyIn 0 = ready), or null.
export function breakerStatus(combat) {
  const b = getEnemy(combat.enemyId).breaker;
  return b ? { name: b.name, readyIn: combat.enemy.breakerCooldown || 0 } : null;
}

// A blocking step (kind 'flinch' or 'guard'): the main move Blocks `target`;
// the feints attack instead.
export function blockStep(enemy, kind, target) {
  const t = enemy[kind];
  return {
    id: kind,
    when: kind,
    variants: [
      { id: `${kind}-block-${target}`, action: 'block', target },
      ...t.feints.map((f, i) => ({ id: `${kind}-feint-${i}`, ...f })),
    ],
  };
}

// The spot the player keeps attacking: attacked in at least 2 of their last
// 3 exchanges (the most recent wins a tie), or null.
export function focusTarget(history) {
  const recent = history.slice(-3).filter(h => h.target && (h.action === 'attack' || h.action.startsWith('ability:')));
  const count = {};
  let best = null;
  for (const h of recent) {
    count[h.target] = (count[h.target] || 0) + 1;
    if (count[h.target] >= 2) best = h.target;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Distance: Close, Approach, Far
// ---------------------------------------------------------------------------

// Can any of the enemy's weapons reach this distance?
export function enemyReaches(enemy, distance) {
  return enemy.weapons.some(id => inReach(getWeapon(id), distance));
}
export const nearer = (d) => DISTANCES[Math.max(0, DISTANCES.indexOf(d) - 1)];
export const farther = (d) => DISTANCES[Math.min(DISTANCES.length - 1, DISTANCES.indexOf(d) + 1)];

// When the player is out of its reach, the enemy chases: with its chase
// chance it closes one step and strikes in the same move (its next attack in
// the pattern, or its block-breaker if that is ready and is a leap, like the
// werewolf's Pounce); otherwise it holds back for the exchange, on guard (a Block).
export function chaseOptions(enemy, combat) {
  const chase = enemy.chase ?? 0.5;
  const b = enemy.breaker;
  const leap = b && b.leaps && (combat.enemy.breakerCooldown || 0) === 0 && enemyReachesAfterStep(enemy, combat.distance, b.weapon);
  // A lunge comes in with its fastest weapon, aimed anywhere (hard to read on the move).
  const fast = enemy.weapons.map(getWeapon).sort((x, y) => SPEED_RANK[y.speed] - SPEED_RANK[x.speed])[0];
  const strikes = leap
    ? [{ id: 'chase-' + b.id, name: b.name, action: 'attack', weapon: b.weapon, target: b.target, clash: b.target,
         unblockable: true, bonus: b.bonus || 0, breaker: true, advance: true }]
    : TARGETS.map(t => ({ id: 'chase-lunge-' + t, action: 'attack', weapon: fast.id, target: t, clash: t, advance: true }));
  return [
    { step: { id: 'chase', when: 'chase', evenOdds: true, variants: strikes }, p: chase },
    // Holding back, it guards: a Block, so a player keeping their distance gets no free hits.
    { step: { id: 'hold', when: 'chase', variants: [{ id: 'hold', action: 'block', target: 'head', hold: true }] }, p: 1 - chase },
  ].filter(o => o.p > 0);
}
function enemyReachesAfterStep(enemy, distance, weaponId) {
  return inReach(getWeapon(weaponId), nearer(distance));
}
// The enemy's next attack in its pattern (the main move of the coming steps).
function nextPatternAttack(enemy, combat) {
  const loop = loopSteps(enemy);
  for (let k = 0; k < loop.length; k++) {
    const v = loop[(combat.enemy.loopIndex + k) % loop.length].variants[0];
    if (v.action === 'attack') return v;
  }
  return { action: 'attack', weapon: enemy.weapons[0], target: 'legs', clash: 'legs' };
}

// The steps the enemy could take this exchange, with their chances. This is
// everything a player who knows the patterns could work out; the engine then
// picks one with the seeded random function.
export function stepOptions(combat) {
  const enemy = getEnemy(combat.enemyId);
  const E = combat.enemy;
  const h = combat.player.history;
  const loop = loopSteps(enemy);

  const below = enemy.pattern.find(s => s.when === 'below50');
  if (below && !E.enrageUsed && sum(E.stamina) < sum(E.totals) / 2) return [{ step: below, p: 1 }];
  // Disarmed (Disrupt): it picks its weapon back up.
  if (E.disarmed) return [{ step: { id: 'recover', when: 'recover', variants: [{ id: 'recover', action: 'recover', weapon: E.disarmed }] }, p: 1 }];
  // Out of its reach: it chases (closes one step and strikes) or holds back.
  if (!enemyReaches(enemy, combat.distance)) return chaseOptions(enemy, combat);
  if (h.length >= 2 && isPredictable(h)) return [{ step: counterStep(enemy, h[h.length - 1]), p: 1 }];

  let base = null;
  if (E.wasBlocked) {
    const jump = loop.find(s => s.when === 'afterBlocked');
    if (jump && jump.id !== E.lastStepId) base = jump;
  }
  if (!base) base = loop[E.loopIndex];
  let options = [{ step: base, p: 1 }];

  // After a hard hit it may flinch (never twice running).
  if (enemy.flinch && E.lastHit && E.lastHit.damage >= enemy.hardHit && E.lastStepId !== 'flinch') {
    const f = enemy.flinchChance;
    options = [{ step: blockStep(enemy, 'flinch', E.lastHit.target), p: f }, { step: base, p: 1 - f }];
  }

  // If the player keeps attacking one spot, it may guard that spot instead.
  const focus = focusTarget(h);
  if (focus && enemy.guard) {
    const g = enemy.guardChance;
    const guard = blockStep(enemy, 'guard', focus);
    const out = [];
    let guardP = 0;
    for (const o of options) {
      if (o.step.when === 'flinch') { out.push(o); continue; }
      guardP += o.p * g;
      out.push({ step: o.step, p: o.p * (1 - g) });
    }
    options = [{ step: guard, p: guardP }, ...out];
  }

  // The block-breaker, when it is ready (more likely after the player Blocks).
  const bp = breakerChance(enemy, combat);
  if (bp > 0) options = [{ step: breakerStep(enemy), p: bp }, ...options.map(o => ({ step: o.step, p: o.p * (1 - bp) }))];

  // Distance tactics. Keep away: closer than its own range (the player has
  // stepped inside its long weapon), it steps back to its range as it strikes.
  // Spring back: at Close with its leaping block-breaker ready, it leaps back
  // so it can pounce in next.
  const d = combat.distance || enemy.range;
  const tactic = (step, p) => { if (p > 0) options = [{ step, p }, ...options.map(o => ({ step: o.step, p: o.p * (1 - p) }))]; };
  if (enemy.keepAway && DISTANCES.indexOf(d) < DISTANCES.indexOf(enemy.range)) {
    tactic({ id: 'keepaway', when: 'keepaway', variants: [{ ...nextPatternAttack(enemy, combat), id: 'keepaway', backstep: true }] }, enemy.keepAway);
  }
  const b = enemy.breaker;
  if (enemy.springBack && b && b.leaps && d === 'Close' && (E.breakerCooldown || 0) === 0) {
    tactic({ id: 'spring', when: 'spring', variants: [{ id: 'spring', action: 'backoff' }] }, enemy.springBack);
  }
  return options.filter(o => o.p > 0);
}

// The step the enemy is on this exchange.
export function stepFor(combat) {
  return combat.current.step;
}

// The move the enemy committed to this exchange.
export function moveFor(combat) {
  return stepFor(combat).variants.find(v => v.id === combat.current.variantId);
}

// How likely each variant of a step is: the main move, then the feints.
export function variantOdds(enemy, step) {
  const n = step.variants.length;
  if (n === 1) return [1];
  if (step.evenOdds) return step.variants.map(() => 1 / n);
  // A variant with its own `share` (the knight's light shove) takes that share;
  // the main move and the feints split the rest as usual.
  const fixed = step.variants.reduce((s, v) => s + (v.share || 0), 0);
  const rest = step.variants.filter(v => !v.share).length;
  const f = enemy.feintChance;
  return step.variants.map((v, i) => v.share ? v.share
    : rest === 1 ? 1 - fixed
    : (1 - fixed) * (i === 0 ? 1 - f : f / (rest - 1)));
}

// For tests and simulations: the same combat with the enemy committed to a
// particular variant of one of this exchange's possible steps.
export function withVariant(combat, variantId) {
  const cb = clone(combat);
  const opt = cb.current.options.find(o => o.step.variants.some(v => v.id === variantId));
  if (!opt) throw new Error('Not a possible move this exchange: ' + variantId);
  cb.current.step = opt.step;
  cb.current.stepId = opt.step.id;
  cb.current.variantId = variantId;
  return cb;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function hasCondition(side, id) {
  return side.conditions.some(c => c.id === id);
}

// One-exchange conditions (Off-Balance, Hindered) gained during exchange n
// apply through exchange n + 1 and are cleared at the end of it.
function addCondition(side, id, exchange) {
  if (!hasCondition(side, id)) side.conditions.push({ id, until: exchange + 1 });
}

function hasTrait(character, id) {
  return character.traits.some(t => t.id === id);
}

function removeTrait(character, id) {
  const i = character.traits.findIndex(t => t.id === id);
  if (i >= 0) character.traits.splice(i, 1);
}

// The player gains a TNT condition, unless Steeled stops it.
function playerGainsTNT(character, combat, id, lines) {
  if (hasTrait(character, 'steeled')) {
    removeTrait(character, 'steeled');
    lines.push(`Steeled, you shrug off being ${TRAITS[id].name}.`);
    return;
  }
  addCondition(combat.player, id, combat.exchange);
}

function netModifier(adv, dis) {
  if (adv && !dis) return 'advantage';
  if (dis && !adv) return 'disadvantage';
  return null;
}

function damageText(applied) {
  if (applied.length === 0) return 'No effect.';
  return applied.map(a => `−${a.amount} ${a.attr}`).join(', ') + '.';
}

// The weapon in hand. If it is broken, switch to the next usable ready weapon.
function currentWeapon(character, player) {
  const ready = character.gear.ready;
  for (let i = 0; i < ready.length; i++) {
    const idx = (player.weaponIndex + i) % ready.length;
    const id = ready[idx];
    if (id && !isBroken(character.durability, id)) {
      player.weaponIndex = idx;
      return getWeapon(id);
    }
  }
  return null;
}

function nextWeaponIndex(character, player) {
  const ready = character.gear.ready;
  for (let i = 1; i <= ready.length; i++) {
    const idx = (player.weaponIndex + i) % ready.length;
    const id = ready[idx];
    if (id && !isBroken(character.durability, id)) return idx;
  }
  return player.weaponIndex;
}

function playerArmorWeight(character, target) {
  const id = character.gear.armor[SLOT_FOR[target]];
  if (!id || isBroken(character.durability, id)) return null;
  return ARMOR[id].weight;
}

function damageMultiplier(enemy, attr) {
  return (enemy.weak && enemy.weak[attr]) || (enemy.resist && enemy.resist[attr]) || 1;
}

function draughtCount(character) {
  const p = character.pack.find(x => x.itemId === 'herbalDraught');
  return p ? p.qty : 0;
}

// Where two attacks point, from the player's perspective: opposite sides
// (Left against Right) would Clank; the same label (Left against Left, Head
// against Head, Legs against Legs) Clashes; anything else doesn't interact.
export function attacksMeet(playerTarget, enemyTarget) {
  if (playerTarget === enemyTarget) return 'clash';
  const sides = new Set([playerTarget, enemyTarget]);
  if (sides.has('left') && sides.has('right')) return 'clank';
  return 'none';
}

// Only hard weapons Clank (metal meeting metal: blades, hafts, gauntlets,
// shields). Natural weapons (claws, bites, fists, hand wraps) never do.
export function canClank(weapon) {
  return !!weapon && !weapon.natural;
}

// Whether two attacks actually meet, and how. Attacks meet when their speeds
// are equal or one step apart (Swift and Fair, Fair and Drawn); Swift and
// Drawn never meet. A Clank needs two hard weapons; otherwise it is no
// interaction. Clashes work with any weapons.
export function attacksInteract({ playerTarget, enemyTarget, playerSpeed, enemySpeed, playerWeapon, enemyWeapon }) {
  if (Math.abs(playerSpeed - enemySpeed) > 1) return 'none';
  const meet = attacksMeet(playerTarget, enemyTarget);
  if (meet === 'clank' && !(canClank(playerWeapon) && canClank(enemyWeapon))) return 'none';
  return meet;
}

// ---------------------------------------------------------------------------
// Reading the enemy (tells)
// ---------------------------------------------------------------------------

// Tell sources: everything the character has (traits, learned abilities, and
// equipped items) can be a source by carrying `tell: 'reverse' | 'narrow' |
// 'exact'`; `blocksTells: true` shuts tells off; `read` adds points to the
// reading score. The strongest source is the one used.
export function tellSources(character) {
  const sources = [];
  let blocked = false, read = 0;
  const add = (src, from) => {
    if (!src) return;
    if (src.blocksTells) blocked = true;
    if (src.tell) sources.push({ from, name: src.name || from, strength: src.tell, level: TELL_LEVEL[src.tell] });
    read += src.read || 0;
  };
  for (const t of character.traits || []) add(TRAITS[t.id], t.id);
  for (const id of character.abilities || []) add(ABILITIES[id], id);
  const g = character.gear || {};
  for (const id of [...(g.ready || []), ...Object.values(g.armor || {}), g.shield].filter(Boolean)) add(WEAPONS[id] || ARMOR[id], id);
  sources.sort((a, b) => b.level - a.level);
  return { sources, best: sources[0] || null, blocked, read };
}

// This exchange's reading: the WIS + FAI comparison sets how often the best
// source works (an Enraged enemy is harder to read: −2); Night lowers its level.
export const ENRAGED_READ = -2;
export function readingFor(character, combat) {
  const ts = tellSources(character);
  const lead = readingLead(character, combat.enemy.stamina);
  const score = lead + ts.read + (combat.enemy.enraged ? ENRAGED_READ : 0);
  const night = combat.timeOfDay === 'Night';
  const level = ts.blocked || !ts.best ? 0 : tellLevelAfterNight(ts.best.level, night);
  return { lead, score, workChance: tellWorkChance(score), source: ts.best, blocked: ts.blocked, level };
}

// A plain word for how well the player is reading the enemy right now.
// With a working source: good (works 70%+ of exchanges), fair (40%+), or poor.
export function readingLabel(character, combat) {
  const rd = readingFor(character, combat);
  let label;
  if (rd.blocked) label = 'blocked (Dazed)';
  else if (!rd.source) label = 'no tells';
  else if (rd.level === 0) label = 'no tells at Night';
  else label = rd.workChance >= 0.7 ? 'good' : rd.workChance >= 0.4 ? 'fair' : 'poor';
  return { label, workChance: rd.workChance, strength: TELL_NAME[rd.level], source: rd.source };
}

// A tell about the enemy's move. Always true: it rules out spots the move
// won't strike (reverse: one; narrow: two), or names the move (exact).
// Returns { level, ruledOut, attacking, exact, text } or null.
export function moveTell(level, move, rng) {
  if (level <= 0) return null;
  const hit = move.action === 'attack' ? move.target : null;
  if (level >= 3) {
    const text = move.action === 'attack' ? `It's going for ${YOUR_PART[move.target]}.`
      : move.action === 'block' ? 'It will block instead of striking.'
      : move.action === 'hold' ? 'It will hold back this time.'
      : move.action === 'backoff' ? 'It is about to spring back.'
      : "It's about to throw back its head and howl.";
    return { level: 3, ruledOut: TARGETS.filter(t => t !== hit), attacking: move.action === 'attack',
             exact: { action: move.action, target: move.target || null }, text };
  }
  const safe = TARGETS.filter(t => t !== hit);
  const ruledOut = pickDistinct(rng, safe, level).sort((a, b) => TARGETS.indexOf(a) - TARGETS.indexOf(b));
  if (level === 1) return { level, ruledOut, attacking: null, exact: null, text: `It's avoiding ${YOUR_PART[ruledOut[0]]}.` };
  const left = TARGETS.filter(t => !ruledOut.includes(t));
  return hit
    ? { level, ruledOut, attacking: true, exact: null, text: `It's going for ${YOUR_PART[left[0]]} or ${YOUR_PART[left[1]]}.` }
    : { level, ruledOut, attacking: false, exact: null, text: `It won't strike ${YOUR_PART[ruledOut[0]]} or ${YOUR_PART[ruledOut[1]]}.` };
}

// A tell about which way the enemy goes in a Clash (same strengths).
const DIR_WORD = { head: 'high, at your head', left: 'to your left', right: 'to your right', legs: 'low, at your legs' };
export function clashTell(level, dir, rng) {
  if (level <= 0) return null;
  if (level >= 3) return { level: 3, ruledOut: TARGETS.filter(t => t !== dir), text: `In the Clash it will go ${DIR_WORD[dir]}.` };
  const ruledOut = pickDistinct(rng, TARGETS.filter(t => t !== dir), level).sort((a, b) => TARGETS.indexOf(a) - TARGETS.indexOf(b));
  if (level === 1) return { level, ruledOut, text: `In the Clash it won't go ${DIR_WORD[ruledOut[0]]}.` };
  const left = TARGETS.filter(t => !ruledOut.includes(t));
  return { level, ruledOut, text: `In the Clash it will go ${DIR_WORD[left[0]]} or ${DIR_WORD[left[1]]}.` };
}

// ---------------------------------------------------------------------------
// Start a fight
// ---------------------------------------------------------------------------

// enemyStamina: the enemy's stamina if it is still wounded from a fight the
// player Retreated from (world.wounded); otherwise it starts full.
export function startCombat(character, enemyId, { seed = 1, timeOfDay = 'Morning', enemyStamina = null } = {}) {
  const enemy = getEnemy(enemyId);
  const combat = {
    enemyId,
    exchange: 0,
    rngState: seed >>> 0,
    timeOfDay,
    player: {
      weaponIndex: 0,
      conditions: [],
      advantageNext: false,      // won a Clash: Advantage on the next attack
      speedPenaltyNext: false,   // Plan B: next action has a Speed disadvantage
      history: [],               // [{ action, target }] for repetition
      usage: { STR: 0, AGI: 0, WIS: 0, FAI: 0 },  // for combat fatigue
    },
    enemy: {
      stamina: { ...(enemyStamina || enemy.attrs) },
      totals: { ...enemy.attrs },
      conditions: [],
      loopIndex: 0,
      lastStepId: null,
      wasBlocked: false,
      lastHit: null,             // { damage, target } from the player this exchange
      enrageUsed: false,
      enraged: false,
      advantageNext: false,
      breakerCooldown: 0,        // exchanges until its block-breaker is ready (0 = ready)
    },
    current: null,
    pendingClash: null,
    distance: enemy.range,       // Close, Approach, or Far: starts at the enemy's own range
    stats: { playerAttacks: 0, playerMisses: 0, enemyAttacks: 0, enemyMisses: 0, chanceMisses: 0, situationalMisses: 0,
             clashWins: 0, clashLosses: 0, playerBlocks: 0, blocksBroken: 0, breakers: 0, enemyBlocks: 0 },
    log: [`${enemy.name}: “${enemy.line}”`],
    outcome: null,
  };
  return beginExchange(character, combat);
}

// Steps 1 and 2: the enemy commits, the player gets clues, Fortune is rolled.
export function beginExchange(character, combatIn) {
  const combat = clone(combatIn);
  const c = clone(character);
  const enemy = getEnemy(combat.enemyId);
  const E = combat.enemy;
  const loop = loopSteps(enemy);
  const rng = createRng(combat.rngState);
  combat.exchange += 1;

  // 1. Enemy commits: which step (see stepOptions), then main move or feint.
  const options = stepOptions(combat);
  let r = rng.next(), si = 0;
  while (si < options.length - 1 && r >= options[si].p) { r -= options[si].p; si++; }
  const step = options[si].step;
  if (step.when === 'below50') E.enrageUsed = true;
  const li = loop.findIndex(s => s.id === step.id);
  if (li >= 0) E.loopIndex = li;
  E.wasBlocked = false;
  E.lastHit = null;

  const odds = variantOdds(enemy, step);
  r = rng.next();
  let pick = 0;
  while (pick < odds.length - 1 && r >= odds[pick]) { r -= odds[pick]; pick++; }
  const variant = step.variants[pick];

  // 2. Tells: none by default. A tell source, if the player has one, works
  //    with the chance the WIS + FAI comparison gives; Night lowers it a step.
  //    The caption is always neutral.
  const luck = luckOf(c);
  const reading = readingFor(c, combat);
  const tell = reading.level > 0 && rng.next() < reading.workChance ? moveTell(reading.level, variant, rng) : null;
  const caption = enemy.neutralCaptions[Math.floor(rng.next() * enemy.neutralCaptions.length)];

  const fortuneOpen = rollFortune(luck, rng);
  const hint = fortuneOpen ? enemy.fortuneHints[Math.floor(rng.next() * enemy.fortuneHints.length)] : null;

  combat.current = {
    stepId: step.id,
    step,
    variantId: variant.id,
    options,
    caption,
    tell,
    tells: tell ? [tell.text] : [],
    fortune: { open: fortuneOpen, hint },
  };
  combat.rngState = rng.getState();
  return combat;
}

// What the player can choose right now (for the carousel).
export function availableActions(character, combat) {
  const P = clone(combat.player);
  const weapon = currentWeapon(character, P);
  const enemy = getEnemy(combat.enemyId);
  const distance = combat.distance || enemy.range;
  const reach = !!weapon && inReach(weapon, distance);
  // The weapon in hand's four attacks (main first); out of reach, they can't be chosen.
  const attacks = weapon ? weapon.attacks.map(a => ({
    id: a.id, name: a.name, target: a.target, speed: a.speed, damage: a.damage || 0, main: !!a.main,
    enabled: reach, reach,
  })) : [];
  const main = attacks.find(a => a.main) || null;
  const page1 = [
    { id: 'pray',   name: 'Pray',   enabled: true },
    { id: 'attack', name: main ? main.name : 'Attack', enabled: !!main && reach, weapon: weapon && weapon.name, attack: main, reach },
    { id: 'block',  name: 'Block',  enabled: true },
    { id: 'item',   name: 'Item',   enabled: draughtCount(character) > 0, detail: `Herbal draught ×${draughtCount(character)}` },
    { id: 'retreat', name: 'Retreat', enabled: !enemy.noRetreat && distance === 'Far' },
  ];
  // Shift range: close in (not at Close), back off (not at Far); at Far, Retreat.
  const move = { distance, closeIn: distance !== 'Close', backOff: distance !== 'Far',
                 retreat: !enemy.noRetreat && distance === 'Far', enemyReachesFar: enemyReaches(enemy, 'Far') };
  const abilities = character.abilities.filter(id => !getAbility(id).passive).map(id => {
    const a = getAbility(id);
    const cd = character.cooldowns[id] || 0;
    const winded = a.speed === 'Drawn' && hasTrait(character, 'winded');   // Winded: no Drawn actions
    const target = a.target === 'main' ? (main && main.target) : a.target === 'choose' ? null : a.target || null;
    // Plan B switches weapons, so it stays usable out of reach (the hit misses, the switch happens).
    // A thrown weapon reaches Approach and Far but not Close; stances and Blocks need no reach.
    const canReach = a.thrown ? distance !== 'Close'
      : !STRIKES.has(a.effect) && a.effect !== 'retaliate' ? true
      : reach || a.effect === 'planB';
    return { id, name: a.name, enabled: cd === 0 && !!weapon && !winded && canReach, cooldownLeft: cd, speed: a.speed, winded,
             target, choose: a.target === 'choose', reach: canReach, damage: abilityHitFor(character, a, weapon) };
  });
  return { page1, attacks, abilities, weapon: weapon && weapon.name, reach, move };
}

// The damage an ability's strike would do now, before the enemy's armor and any
// Advantage (what its button shows): a damaging ability's scaled damage
// (× its multiplier), or the weapon's main attack for Plan B; null for none.
export function abilityHitFor(character, ability, weapon) {
  const totals = attrTotals(character);
  if (ability.power) {
    const d = Math.max(1, abilityDamage(ability, character, totals));
    return ability.multiplier ? Math.ceil(d * ability.multiplier) : d;
  }
  if (ability.effect === 'planB' && weapon) return Math.max(1, weaponDamage(weapon, totals) + (mainAttack(weapon).damage || 0));
  return null;
}

// ---------------------------------------------------------------------------
// Steps 3 to 7
// ---------------------------------------------------------------------------

// choice: { action: 'pray'|'attack'|'block'|'item'|'ability', abilityId, target, lucky }
// Returns { character, combat, lines }. If a Clash starts, combat.pendingClash
// is set and the exchange pauses until submitClash().
export function submitAction(characterIn, combatIn, choice) {
  if (combatIn.outcome) throw new Error('The fight is over.');
  if (combatIn.pendingClash) throw new Error('A Clash is waiting for a direction.');

  let c = clone(characterIn);
  const cb = clone(combatIn);
  const enemy = getEnemy(cb.enemyId);
  const step = stepFor(cb);
  const mv = moveFor(cb);
  const P = cb.player;
  const E = cb.enemy;
  const k = cb.exchange;
  const rng = createRng(cb.rngState);
  const lines = [];

  // --- 3. Player chooses -----------------------------------------------------
  const action = choice.action;
  let ability = null;
  if (action === 'ability') {
    ability = getAbility(choice.abilityId);
    if (!c.abilities.includes(ability.id)) throw new Error('You have not learned ' + ability.name);
    if (c.cooldowns[ability.id]) throw new Error(ability.name + ' is cooling down');
    if (ability.speed === 'Drawn' && hasTrait(c, 'winded')) throw new Error('Winded: you can’t use Drawn actions');
  } else if (!['pray', 'attack', 'block', 'item', 'move'].includes(action)) {
    throw new Error('Unknown action: ' + action);
  }
  // Strikes hit a spot; stances and pressure (Retaliate, Press) don't, and
  // Counterweight is a Block. A Block covers every spot; it asks no target.
  const isAttack = action === 'attack' || (action === 'ability' && STRIKES.has(ability.effect));
  const targeted = isAttack;
  const blocking = action === 'block' || (action === 'ability' && ability.effect === 'counterweight');
  if (action === 'item' && draughtCount(c) === 0) throw new Error('No items left');
  // Shift range: one step closer ('in') or farther ('out'). Retreat (from Far) is retreat().
  const distanceBefore = cb.distance || enemy.range;
  let distanceAfter = distanceBefore;
  if (action === 'move') {
    if (choice.dir === 'in' && distanceBefore !== 'Close') distanceAfter = nearer(distanceBefore);
    else if (choice.dir === 'out' && distanceBefore !== 'Far') distanceAfter = farther(distanceBefore);
    else throw new Error(choice.dir === 'in' ? 'You are already as close as you can get.' : 'You are already at Far range: Retreat from here.');
  }

  const weapon = currentWeapon(c, P);
  if (isAttack && !weapon) throw new Error('No usable weapon');

  // Every attack has its own target: the weapon's attack (by attackId, or the
  // one aimed at choice.target, or its main attack), or the ability's fixed
  // target ('main' = the main attack's). Only Block asks where.
  let attack = null;
  if (action === 'attack') {
    attack = weaponAttack(weapon, { attackId: choice.attackId, target: choice.attackId ? null : choice.target });
    if (!attack) throw new Error('No such attack');
    choice = { ...choice, attackId: attack.id, target: attack.target };
  } else if (action === 'ability' && ability.target === 'choose') {
    // Feint: a false spot and a real one.
    if (!TARGETS.includes(choice.fake) || !TARGETS.includes(choice.target) || choice.fake === choice.target) {
      throw new Error('Pick a false spot and a different real one');
    }
  } else if (action === 'ability') {
    const t = ability.target === 'main' ? mainAttack(weapon).target : ability.target;
    if (t) choice = { ...choice, target: t };
  }
  if (targeted && !TARGETS.includes(choice.target)) throw new Error('Choose Head, Left, Right, or Legs');
  if (ability && ability.thrown && distanceBefore === 'Close') throw new Error('Too close to throw: step back first.');

  // Feint: is the enemy fooled? Always, if its own attack goes for the false
  // spot; otherwise by chance (engine/combat.js → feintChance).
  let feint = null;
  if (ability && ability.effect === 'feint') {
    const auto = mv.action === 'attack' && mv.target === choice.fake;
    feint = { fake: choice.fake, fooled: auto || rng.next() < feintChance(c, cb, ability) };
  }

  // Using an attribute: counts toward fatigue; at 0 stamina it wears Natural down.
  const attr = action === 'move' ? 'AGI' : actionAttribute(action, { weapon, ability, item: action === 'item' ? CONSUMABLES.herbalDraught : null });
  if (attr) {                                // an Item uses no attribute unless it says so
    c = useAttribute(c, attr);
    P.usage[attr] += 1;
  }


  // Lucky attempt: only when a Fortune opening is showing. Block can be one
  // only for a lucky number that favors Wisdom (3): a lucky Block also hits back.
  // An action using the lucky number's favored attribute rolls one extra die.
  let lucky = null;
  const luckyBlock = action === 'block' && favoredAttr(c) === 'WIS';
  // A move can be a lucky attempt only when the enemy's attack would still reach you after it.
  const moveCanBeLucky = action === 'move' && mv.action === 'attack' &&
    inReach(getWeapon(mv.weapon), mv.advance ? nearer(distanceAfter) : distanceAfter);
  if (choice.lucky && cb.current.fortune.open && (action !== 'block' || luckyBlock) && (action !== 'move' || moveCanBeLucky)) {
    const rolls = rollLuckyDice(luckOf(c), rng, favorDice(c, attr));
    lucky = { rolls, ...luckyResult(rolls, c.luckyNumber) };
    cb.current.fortune.open = false;
    const shown = rolls.map(r => `d${r.sides}: ${r.value}`).join(', ');
    lines.push(lucky.success
      ? (action === 'move' || action === 'block' ? `Lucky! (${shown})` : `Lucky! (${shown}) Critical ×${lucky.multiplier}.`)
      : `No luck. (${shown})`);
  }

  // --- 4. Order by speed -----------------------------------------------------
  let pSpeed = null;
  if (action === 'ability' && !blocking) pSpeed = SPEED_RANK[ability.speed];
  else if (action === 'attack') pSpeed = SPEED_RANK[attack.speed];
  else if (action === 'pray') pSpeed = SPEED_RANK.Fair;
  else if (action === 'item') pSpeed = SPEED_RANK[CONSUMABLES.herbalDraught.speed];
  else if (action === 'move') pSpeed = SPEED_RANK.Fair;
  if (pSpeed !== null) {
    if (hasCondition(P, 'hindered')) pSpeed -= 1;
    if (P.speedPenaltyNext) pSpeed -= 1;
  }
  P.speedPenaltyNext = false;

  let eSpeed = null;
  if (mv.action === 'attack') eSpeed = SPEED_RANK[getWeapon(mv.weapon).speed];
  else if (mv.action === 'enrage') eSpeed = SPEED_RANK.Fair;
  if (eSpeed !== null && hasCondition(E, 'hindered')) eSpeed -= 1;
  // Pressed: its next attack has a Speed disadvantage.
  if (eSpeed !== null && E.speedPenaltyNext && mv.action === 'attack') { eSpeed -= 1; E.speedPenaltyNext = false; }

  const bothTimed = pSpeed !== null && eSpeed !== null;
  const playerSlower = bothTimed && pSpeed < eSpeed;
  const enemySlower = bothTimed && eSpeed < pSpeed;

  let playerAdv = false;
  if (isAttack) {
    playerAdv = P.advantageNext || hasTrait(c, 'emboldened') || !!(feint && feint.fooled);
    P.advantageNext = false;
    removeTrait(c, 'emboldened');
  }
  const playerAttackMod = netModifier(playerAdv, playerSlower || hasTrait(c, 'bruised'));   // Bruised: Disadvantage
  const playerBlockMod = netModifier(false, hasCondition(P, 'offBalance'));
  let enemyAdv = false;
  if (mv.action === 'attack') { enemyAdv = E.advantageNext || !!mv.advantage; E.advantageNext = false; }
  const enemyAttackMod = netModifier(enemyAdv, enemySlower);
  const enemyBlockMod = netModifier(false, hasCondition(E, 'offBalance'));

  P.history.push({ action: action === 'ability' ? 'ability:' + ability.id : action, target: targeted ? choice.target : null });

  // events: what happened where, for the screen's effects (no effect on the rules):
  //   { type: 'hit' | 'miss' | 'block', who: 'player' | 'enemy' (who acted), target, amount }
  //   { type: 'clank', target } · { type: 'clash' } · { type: 'clashResult', won }
  //   { type: 'enrage' } · { type: 'victory' } · { type: 'defeat' }
  //   { type: 'refill', who, attr, amount } (a Block steadies the blocker)
  const events = [];
  const ctx = { c, cb, enemy, step, mv, ability, lines, rng, lucky, events };

  // --- 5. Attacks meet (equal speed, or one step apart) -----------------------
  // (A Feint never meets its attack: that is the point of it.)
  if (isAttack && mv.action === 'attack' && !feint) {
    const meet = attacksInteract({
      playerTarget: choice.target, enemyTarget: mv.target, playerSpeed: pSpeed, enemySpeed: eSpeed,
      playerWeapon: weapon, enemyWeapon: getWeapon(mv.weapon),
    });
    if (meet === 'clank') {
      lines.push(`Clank! Your ${weapon.name.toLowerCase()} meets its ${mv.weapon}. You are both Off-Balance.`);
      events.push({ type: 'clank', target: choice.target });
      c.durability = wearItem(c.durability, c.gear.ready[P.weaponIndex]);
      playerGainsTNT(c, cb, 'offBalance', lines);
      addCondition(E, 'offBalance', k);
      if (ability) afterAbility(ctx);
      return cleanup(ctx);
    }
    if (meet === 'clash') {
      lines.push('CLASH! Your attacks meet. Read its next move and pick a direction.');
      // The enemy usually goes its pattern's Clash direction (clashHabit), but
      // not always: otherwise one of the other three, by the seeded random function.
      const usual = mv.clash || mv.target;
      let enemyDir = usual;
      if (rng.next() >= (enemy.clashHabit ?? 1)) {
        const others = TARGETS.filter(t => t !== usual);
        enemyDir = others[Math.floor(rng.next() * others.length)];
      }
      // Clash tells follow the same rule: only from a source.
      const rd = readingFor(c, cb);
      const ctell = rd.level > 0 && rng.next() < rd.workChance ? clashTell(rd.level, enemyDir, rng) : null;
      cb.pendingClash = {
        enemyDir,
        usualDir: usual,
        caption: cb.current.caption,
        tell: ctell,
        tells: ctell ? [ctell.text] : [],
        abilityId: ability ? ability.id : null,
        attackId: attack ? attack.id : null,
        lucky,
        // What each side's attack would do if it wins the Clash.
        playerTarget: choice.target, playerAttackMod, pSpeed, eSpeed,
        enemyTarget: mv.target, enemyWeapon: mv.weapon, enemyAttackMod, enemyMove: mv,
      };
      cb.rngState = rng.getState();
      cb.log.push(...lines);
      events.push({ type: 'clash' });
      return { character: c, combat: cb, lines, events };
    }
  }

  // --- 7. Resolve, in speed order ------------------------------------------
  // A move happens first: the enemy's attack this exchange must reach the new
  // distance. A lucky move (any lucky number) slips away before it strikes.
  let slipped = false;
  if (action === 'move') {
    cb.distance = distanceAfter;
    lines.push(choice.dir === 'in' ? `You close in to ${distanceAfter} range.` : `You back off to ${distanceAfter} range.`);
    events.push({ type: 'move', who: 'player', distance: distanceAfter });
    if (lucky && lucky.success) { slipped = true; lines.push('You slip back before it can strike.'); }
  }
  if (mv.hold) lines.push('It holds back, on guard.');
  if (mv.action === 'recover') lines.push(`It snatches up its ${getWeapon(mv.weapon).name.toLowerCase()}.`);
  // Its own step back (keep away, or spring back to pounce) happens first too.
  if ((mv.backstep && DISTANCES.indexOf(cb.distance || enemy.range) < DISTANCES.indexOf(enemy.range)) || mv.action === 'backoff') {
    cb.distance = farther(cb.distance || enemy.range);
    lines.push(mv.action === 'backoff' ? `It springs back to ${cb.distance} range, crouching low.` : `It steps back to ${cb.distance} range, out of your reach.`);
    events.push({ type: 'move', who: 'enemy', distance: cb.distance });
  }
  const actors = [];
  const readied = action === 'ability' && ability.effect === 'retaliate';
  if (!blocking && action !== 'move' && !readied) actors.push({ side: 'player', speed: pSpeed });
  if ((mv.action === 'attack' && !slipped) || mv.action === 'enrage') actors.push({ side: 'enemy', speed: eSpeed });
  actors.sort((a, b) => b.speed - a.speed);

  const canceled = new Set();
  let i = 0;
  while (i < actors.length) {
    const group = actors.filter(a => a.speed === actors[i].speed);
    const enemyDown = isDefeated(E.stamina);
    const playerDown = isDefeated(staminaOf(ctx.c));
    for (const a of group) {
      if (canceled.has(a.side)) continue;
      if (a.side === 'player' && !playerDown) {
        resolvePlayer(ctx, { action, weapon, ability, attack, target: choice.target, pSpeed, eSpeed, feint,
                             playerAttackMod, enemyBlockMod, enemyOffensive: mv.action === 'attack' });
      }
      if (a.side === 'enemy' && !enemyDown && mv.action === 'enrage') {
        E.enraged = true;
        lines.push('It howls at the moon. It is Enraged!');
        events.push({ type: 'enrage' });
      } else if (a.side === 'enemy' && !enemyDown) {
        if (mv.advance) {                                       // a chase: it closes one step as it strikes
          cb.distance = nearer(cb.distance || enemy.range);
          lines.push(`It closes in to ${cb.distance} range.`);
          events.push({ type: 'move', who: 'enemy', distance: cb.distance });
        }
        const staggered = resolveEnemy(ctx, { weaponId: mv.weapon, target: mv.target, enemyAttackMod, move: mv,
                                              playerBlocking: blocking, playerBlockMod });
        if (readied) ctx.attackedAt = mv.target;
        if (staggered) for (const b of actors.slice(i + group.length)) if (b.side === 'player') canceled.add('player');
      }
    }
    i += group.length;
  }

  // Lucky attempt with no lucky number: a free Basic Attack and Off-Balance
  // (a lucky move that fails is just a normal move: no extra penalty).
  if (lucky && !lucky.success && action !== 'move' && !isDefeated(E.stamina) && !isDefeated(staminaOf(ctx.c))) {
    lines.push('It seizes the opening!');
    resolveEnemy(ctx, {
      weaponId: mv.action === 'attack' ? mv.weapon : enemy.weapons[0],
      target: mv.target || 'left',
      enemyAttackMod: null,
      playerBlocking: blocking,
      playerBlockMod, move: mv.action === 'attack' ? mv : null,
      free: true,     // the opening it was handed: it can't miss
    });
    playerGainsTNT(ctx.c, cb, 'offBalance', lines);
  }

  // A Block that stopped an attack steadies the blocker: 10% of its lowest
  // bar's total (by share). A Block when nothing came still protects, but
  // refills nothing.
  // A lucky Block that stopped an attack strikes back: the weapon's main attack, with the critical multiplier.
  if (action === 'block' && lucky && lucky.success && ctx.playerStopped && weapon && !isDefeated(E.stamina)) {
    const main = mainAttack(weapon);
    if (inReach(weapon, cb.distance || enemy.range)) {
      const dmg = computeHit({ weapon, totals: attrTotals(ctx.c), armorWeight: enemy.armor[SLOT_FOR[main.target]],
                               resistWeak: damageMultiplier(enemy, weapon.drains), luckyMultiplier: lucky.multiplier, bonus: main.damage || 0 });
      const r = applyDamage(E.stamina, weapon.drains, dmg);
      E.stamina = r.stamina;
      const landed = r.applied.reduce((n, a) => n + a.amount, 0);
      lines.push(`Lucky Block! You strike back: your ${weapon.name.toLowerCase()} ${PLAYER_VERB[weapon.id] || 'hits'} ${ENEMY_PART[main.target]}. ${damageText(r.applied)}`);
      events.push({ type: 'hit', who: 'player', target: main.target, amount: landed });
    }
  }
  // Retaliate (Readied): counter where it attacked; if it didn't attack, Advantage next.
  if (readied && !isDefeated(E.stamina) && !isDefeated(staminaOf(ctx.c))) {
    if (ctx.attackedAt && weapon && inReach(weapon, cb.distance || enemy.range)) {
      lines.push('Readied, you counter!');
      resolvePlayer(ctx, { action, weapon, ability, target: ctx.attackedAt, playerAttackMod: null, clashWin: true });
    } else if (!ctx.attackedAt) {
      P.advantageNext = true;
      lines.push('Readied, you wait; nothing comes. Advantage on your next attack.');
    }
  }
  // Counterweight: a Block that stopped an attack shifts you to your weapon's reach.
  if (action === 'ability' && ability.effect === 'counterweight' && ctx.playerStopped && weapon) {
    const to = weapon.reach === 'Far' ? 'Far' : weapon.reach;
    if ((cb.distance || enemy.range) !== to) {
      cb.distance = to;
      lines.push(`Counterweight: you shift to ${to} range, your ${weapon.name.toLowerCase()}’s reach.`);
      events.push({ type: 'move', who: 'player', distance: to });
    }
  }

  if (blocking) cb.stats.playerBlocks += 1;
  if (blocking && ctx.playerStopped && !isDefeated(staminaOf(ctx.c))) {
    const totals = attrTotals(ctx.c);
    const rf = blockRefill(staminaOf(ctx.c), totals);
    if (rf.amount > 0) {
      ctx.c = restoreStamina(ctx.c, rf.attr, rf.amount);
      lines.push(`Blocking steadies you: +${rf.amount} ${rf.attr}.`);
      events.push({ type: 'refill', who: 'player', attr: rf.attr, amount: rf.amount });
    }
  }
  if (mv.action === 'block') cb.stats.enemyBlocks += 1;
  if (mv.action === 'block' && ctx.enemyStopped && !isDefeated(E.stamina)) {
    const rf = blockRefill(E.stamina, E.totals);
    if (rf.amount > 0) {
      E.stamina = { ...E.stamina, [rf.attr]: E.stamina[rf.attr] + rf.amount };
      events.push({ type: 'refill', who: 'enemy', attr: rf.attr, amount: rf.amount });
    }
  }

  return cleanup(ctx);
}

function resolvePlayer(ctx, o) {
  const { cb, enemy, mv, lines, lucky } = ctx;
  const E = cb.enemy;
  const mult = lucky && lucky.success ? lucky.multiplier : 1;

  // Pressure (Press): no strike; it may slow its next attack.
  if (o.action === 'ability' && o.ability.effect === 'press') {
    const p = scaledChance(o.ability.chance, ctx.c);
    if (ctx.rng.next() < p) { E.speedPenaltyNext = true; lines.push('You press it hard: its next attack will be slower.'); }
    else lines.push('You press, but it holds its ground.');
    return;
  }
  // Feint read: it turns the strike aside.
  if (o.feint && !o.feint.fooled) {
    lines.push(`It reads your feint (false: ${ENEMY_PART[o.feint.fake]}) and turns the strike aside.`);
    return;
  }

  if (o.action === 'attack' || o.action === 'ability') {
    const what = o.ability ? `${o.ability.name} (${o.weapon.name.toLowerCase()})` : `your ${o.weapon.name.toLowerCase()}`;
    let dmg = computeHit({
      weapon: o.weapon, totals: attrTotals(ctx.c), modifier: o.playerAttackMod,
      armorWeight: enemy.armor[SLOT_FOR[o.target]], resistWeak: damageMultiplier(enemy, o.weapon.drains),
      abilityMultiplier: o.ability && o.ability.multiplier ? o.ability.multiplier : 1, luckyMultiplier: mult,
      bonus: (o.attack && o.attack.damage) || 0,
      // A damaging ability: its own power plus its share of your attributes.
      base: o.ability && o.ability.power ? abilityDamage(o.ability, ctx.c) : null,
    });
    if (o.feint && o.feint.fooled) lines.push(`It falls for your feint (false: ${ENEMY_PART[o.feint.fake]}).`);
    let blocked = false;
    if (!o.clashWin && mv.action === 'block' && !(o.feint && o.feint.fooled)) {                // an enemy Block stops every attack
      const br = blockResult(dmg, o.enemyBlockMod);
      dmg = br.taken;
      blocked = true;
      ctx.enemyStopped = true;                                  // its Block caught an attack: it refills
      ctx.events.push({ type: 'block', who: 'enemy', target: o.target });
      if (dmg === 0) lines.push(`It blocks ${what}.`);
    }
    if (dmg > 0 && !blocked && !o.clashWin) {
      cb.stats.playerAttacks += 1;
      const miss = playerMisses(ctx, o);
      if (miss) {
        cb.stats.playerMisses += 1;
        lines.push(miss);
        ctx.events.push({ type: 'miss', who: 'player', target: o.target });
        dmg = 0;
      }
    }
    if (dmg > 0) {
      const r = applyDamage(E.stamina, o.weapon.drains, dmg);
      E.stamina = r.stamina;
      const landed = r.applied.reduce((n, a) => n + a.amount, 0);
      E.lastHit = { damage: ((E.lastHit && E.lastHit.damage) || 0) + landed, target: o.target };
      ctx.events.push({ type: 'hit', who: 'player', target: o.target, amount: landed });
      const verb = PLAYER_VERB[o.weapon.id] || 'hits';
      const subject = o.ability ? `${o.ability.name}: your ${o.weapon.name.toLowerCase()}` : `Your ${o.weapon.name.toLowerCase()}`;
      lines.push(`${subject} ${verb} ${ENEMY_PART[o.target]}. ${damageText(r.applied)}`);
      if (o.ability && o.ability.inflicts === 'offBalance' && !isDefeated(E.stamina)) {
        addCondition(E, 'offBalance', cb.exchange);
        lines.push('It reels, Off-Balance.');
      }
      if (o.ability && o.ability.effect === 'disrupt') disrupt(ctx);
    }
    if (o.ability) afterAbility(ctx);
    return;
  }

  if (o.action === 'pray') {
    const owned = new Set(ctx.c.traits.map(t => t.id));
    const pool = PRAY_TPTS.filter(id => !owned.has(id));
    const count = Math.min(5, (o.enemyOffensive ? 1 : 2) * mult);
    const got = pickDistinct(ctx.rng, pool, count);
    // Prayer clears TNTs that Prayer can clear (Shaken, Fear, Enraged).
    const cleared = ctx.c.traits.filter(t => t.kind === 'TNT' && TRAITS[t.id] && TRAITS[t.id].clearedBy.includes('prayer'));
    if (cleared.length) {
      ctx.c.traits = ctx.c.traits.filter(t => !cleared.includes(t));
      lines.push(`Your prayer steadies you: no longer ${cleared.map(t => TRAITS[t.id].name).join(' or ')}.`);
    }
    for (const id of got) {
      const def = TRAITS[id];
      ctx.c.traits.push(def.duration ? { id, kind: 'TPT', source: 'pray', left: def.duration, gainedAt: cb.exchange }
                                     : { id, kind: 'TPT', source: 'pray', expires: 'used' });
    }
    lines.push(got.length
      ? `You pray. You feel ${got.map(id => TRAITS[id].name).join(' and ')}.`
      : 'You pray, already blessed in every way you can be.');
    return;
  }

  if (o.action === 'item') {
    // Every bar + its share of its total (herbal draught: 30%; rounded up, at least 1), never above the total.
    const p = ctx.c.pack.find(x => x.itemId === 'herbalDraught');
    p.qty -= 1;
    if (p.qty <= 0) ctx.c.pack = ctx.c.pack.filter(x => x !== p);
    const d = drinkDraught(ctx.c, mult, CONSUMABLES.herbalDraught.effect.share);
    ctx.c = d.character;
    const got = ATTRS.filter(k => d.gained[k]).map(k => `+${d.gained[k]} ${k}`);
    lines.push(got.length ? `You drink a herbal draught. ${got.join(', ')}.` : 'You drink a herbal draught. +0: every bar is already full.');
  }
}

// Plan B: after the Basic Attack, switch weapons; the next action is slower.
function afterAbility(ctx) {
  const { c, cb, ability, lines } = ctx;
  if (ability.effect === 'planB') {
    const P = cb.player;
    const next = nextWeaponIndex(c, P);
    if (next !== P.weaponIndex) {
      P.weaponIndex = next;
      lines.push(`You switch to your ${getWeapon(c.gear.ready[next]).name.toLowerCase()}.`);
    }
    if (!ability.noPenalty) P.speedPenaltyNext = true;
    // Weapon Flow: step to the new weapon's reach.
    if (ability.flow) {
      const w = currentWeapon(c, P);
      if (w && (cb.distance || ctx.enemy.range) !== w.reach) {
        cb.distance = w.reach;
        lines.push(`You flow to ${w.reach} range.`);
        ctx.events.push({ type: 'move', who: 'player', distance: w.reach });
      }
    }
  }
}

// Disrupt: a weapon the enemy holds (not claws or teeth) goes flying; it
// spends its next exchange picking it up (stepOptions → the recover step).
function disrupt(ctx) {
  const { cb, enemy, mv, lines } = ctx;
  const held = enemy.weapons.filter(id => !getWeapon(id).natural);
  if (!held.length) { lines.push('There is nothing in its hands to knock away.'); return; }
  const id = held.includes(mv.weapon) ? mv.weapon : held[0];
  cb.enemy.disarmed = id;
  lines.push(`Its ${getWeapon(id).name.toLowerCase()} goes flying!`);
}

// Chances that grow with the class level: +5% per level (Build Spec Slice 2 →
// Ability scaling: non-damage effects).
export function scaledChance(base, character) {
  return Math.min(0.95, base + 0.05 * (character.classLevel || 1));
}
// Feint: the chance it is fooled. Its base chance and class level, then
// 5% for each point of Wisdom you have over it (less if it has more);
// never below 10% or above 90%.
export function feintChance(character, combat, ability) {
  const lead = character.attrs.WIS.stamina - combat.enemy.stamina.WIS;
  return Math.max(0.1, Math.min(0.9, scaledChance(ability.chance, character) + 0.05 * lead));
}

// Does the player's attack miss? Returns the result line if it does.
function playerMisses(ctx, o) {
  const { cb, enemy, mv, lucky } = ctx;
  if (lucky && lucky.success) return null;                 // a lucky hit never misses
  const w = o.weapon.name.toLowerCase();
  let line = null;
  if (hasCondition(cb.player, 'offBalance')) line = `Off-Balance, your ${w} swings wide.`;
  else if (!(o.ability && o.ability.thrown) && !inReach(o.weapon, cb.distance || enemy.range)) line = `Your ${w} can't reach it at ${cb.distance || enemy.range} range.`;
  else if (mv.shifts && o.eSpeed !== null && o.eSpeed >= o.pSpeed) line = `It sidesteps; your ${w} cuts empty air.`;
  if (line) cb.stats.situationalMisses += 1;
  else {
    const p = missChance({
      attackerAgi: ctx.c.attrs.AGI.stamina, attackerLuck: luckOf(ctx.c),
      defenderAgi: cb.enemy.stamina.AGI, defenderLuck: enemy.luck || 0,
      enraged: hasTrait(ctx.c, 'enraged'),
    });
    if (ctx.rng.next() < p) { line = `Your ${w} swings wide.`; cb.stats.chanceMisses += 1; }
  }
  if (line && ctx.c.abilities.includes('fortunesFavor') && !ctx.c.favorUsed) {
    ctx.c.favorUsed = true;
    ctx.lines.push(`Fortune's Favor! ${line.replace(/\.$/, '')}, but luck guides it home.`);
    return null;
  }
  return line;
}

// Does the enemy's attack miss? Returns the result line if it does.
function enemyMisses(ctx, weapon) {
  const { cb, enemy } = ctx;
  const w = weapon.name.toLowerCase();
  if (hasCondition(cb.enemy, 'offBalance')) { cb.stats.situationalMisses += 1; return `Off-Balance, its ${w} miss${w.endsWith('s') ? '' : 'es'} you.`; }
  if (cb.player.shifted) { cb.stats.situationalMisses += 1; return `You slip aside; its ${w} find${w.endsWith('s') ? '' : 's'} nothing.`; }
  const p = missChance({
    attackerAgi: cb.enemy.stamina.AGI, attackerLuck: enemy.luck || 0,
    defenderAgi: ctx.c.attrs.AGI.stamina, defenderLuck: luckOf(ctx.c),
    enraged: cb.enemy.enraged,
  });
  if (ctx.rng.next() < p) { cb.stats.chanceMisses += 1; return `Its ${w} swing${w.endsWith('s') ? '' : 's'} wide.`; }
  return null;
}

// Returns true if the hit carried a Stagger.
function resolveEnemy(ctx, o) {
  const { cb, enemy, lines } = ctx;
  const E = cb.enemy;
  const weapon = getWeapon(o.weaponId);

  // Out of reach at this distance: it can't hit you.
  const distance = cb.distance || enemy.range;
  if (!inReach(weapon, distance)) {
    lines.push(`Its ${weapon.name.toLowerCase()} can't reach you at ${distance} range.`);
    ctx.events.push({ type: 'miss', who: 'enemy', target: o.target });
    return false;
  }
  // A heavy weapon is awkward at Close: Disadvantage.
  let mod = o.enemyAttackMod;
  if ((weapon.traits || []).includes('heavy') && distance === 'Close') mod = mod === 'advantage' ? null : 'disadvantage';
  let dmg = computeHit({
    weapon, totals: E.totals, modifier: mod,
    armorWeight: playerArmorWeight(ctx.c, o.target),
  });
  dmg += enemy.damageBonus || 0;
  if (E.enraged) dmg += 1;
  const mv = o.move || {};
  dmg = Math.max(1, dmg + (mv.bonus || 0));      // a light move (bonus below 0) still does at least 1

  const verb = mv.verb || ENEMY_VERB[weapon.id] || 'hits';
  if (o.playerBlocking && mv.unblockable) {
    cb.stats.blocksBroken += 1;
    lines.push(`${mv.name || 'It'} breaks through your Block!`);
  }
  // A Block stops every normal attack, from any direction; unblockable ones get through.
  if (o.playerBlocking && !mv.unblockable) {
    const br = blockResult(dmg, o.playerBlockMod);
    E.wasBlocked = true;
    ctx.playerStopped = true;                                   // your Block caught an attack: it refills
    const wid = ctx.c.gear.ready[cb.player.weaponIndex];
    if (wid) ctx.c.durability = wearItem(ctx.c.durability, wid);
    ctx.events.push({ type: 'block', who: 'player', target: o.target });
    if (br.taken === 0) {
      lines.push(`You block its ${weapon.name.toLowerCase()}.`);
      return false;
    }
    dmg = br.taken;
    lines.push(`Off-Balance, your Block only softens its ${weapon.name.toLowerCase()}.`);
  }

  cb.stats.enemyAttacks += 1;
  const miss = o.free ? null : enemyMisses(ctx, weapon);
  if (miss) {
    cb.stats.enemyMisses += 1;
    lines.push(miss);
    ctx.events.push({ type: 'miss', who: 'enemy', target: o.target });
    return false;
  }

  if (hasTrait(ctx.c, 'blessed')) {
    dmg = Math.max(1, Math.floor(dmg * 0.75));
    removeTrait(ctx.c, 'blessed');
  }
  const r = damageCharacter(ctx.c, weapon.drains, dmg);
  ctx.c = r.character;
  const armorId = ctx.c.gear.armor[SLOT_FOR[o.target]];
  if (armorId) ctx.c.durability = wearItem(ctx.c.durability, armorId);
  lines.push(`Its ${weapon.name.toLowerCase()} ${verb} ${YOUR_PART[o.target]}. ${damageText(r.applied)}`);
  ctx.events.push({ type: 'hit', who: 'enemy', target: o.target, amount: r.applied.reduce((n, a) => n + a.amount, 0) });
  return (weapon.traits || []).includes('stagger');
}

// ---------------------------------------------------------------------------
// Step 6: the Clash event
// ---------------------------------------------------------------------------

export function submitClash(characterIn, combatIn, direction) {
  if (!combatIn.pendingClash) throw new Error('There is no Clash right now.');
  if (!TARGETS.includes(direction)) throw new Error('Choose Head, Left, Right, or Legs');
  const c = clone(characterIn);
  const cb = clone(combatIn);
  const enemy = getEnemy(cb.enemyId);
  const pc = cb.pendingClash;
  const lines = [];
  const ctx = { c, cb, enemy, step: stepFor(cb), mv: moveFor(cb),
                ability: pc.abilityId ? getAbility(pc.abilityId) : null,
                lines, rng: createRng(cb.rngState), lucky: pc.lucky, events: [] };
  cb.pendingClash = null;

  // The winner's attack lands with its normal damage and can't miss (they
  // won the Clash); the loser's attack doesn't land. Then the winner gets
  // Advantage on their next attack and the loser becomes Off-Balance.
  if (direction === pc.enemyDir) {
    cb.stats.clashWins += 1;
    ctx.events.push({ type: 'clashResult', won: true });
    lines.push('You read it and win the Clash!');
    const weapon = currentWeapon(ctx.c, cb.player);
    // Shaken: Disadvantage in Clashes (the winning hit is weaker).
    const shaken = hasTrait(ctx.c, 'shaken');
    const mod = !shaken ? pc.playerAttackMod : pc.playerAttackMod === 'advantage' ? null : 'disadvantage';
    resolvePlayer(ctx, {
      action: ctx.ability ? 'ability' : 'attack', weapon, ability: ctx.ability, target: pc.playerTarget,
      attack: pc.attackId ? weaponAttack(weapon, { attackId: pc.attackId }) : null,
      pSpeed: pc.pSpeed, eSpeed: pc.eSpeed, playerAttackMod: mod, clashWin: true,
    });
    cb.player.advantageNext = true;
    addCondition(cb.enemy, 'offBalance', cb.exchange);
    lines.push('Advantage on your next attack; it is Off-Balance.');
  } else {
    cb.stats.clashLosses += 1;
    ctx.events.push({ type: 'clashResult', won: false });
    lines.push(`It wins the Clash (it went ${pc.enemyDir}).`);
    resolveEnemy(ctx, {
      weaponId: pc.enemyWeapon, target: pc.enemyTarget, enemyAttackMod: pc.enemyAttackMod,
      playerBlocking: false, free: true, move: pc.enemyMove,
    });
    cb.enemy.advantageNext = true;
    lines.push('It has Advantage on its next attack.');
    playerGainsTNT(ctx.c, cb, 'offBalance', lines);
    if (ctx.ability) afterAbility(ctx);       // a won Clash runs the ability's effect in resolvePlayer
  }
  if (pc.lucky && !pc.lucky.success) playerGainsTNT(ctx.c, cb, 'offBalance', lines);
  return cleanup(ctx);
}

// ---------------------------------------------------------------------------
// Retreat
// ---------------------------------------------------------------------------

// The enemy move that lands as the player Retreats: the move it committed to
// this exchange if that is an attack; otherwise the next attack in its pattern
// (the main move of the following steps); otherwise its first weapon at the legs.
export function retreatMove(combat) {
  const enemy = getEnemy(combat.enemyId);
  const mv = moveFor(combat);
  if (mv && mv.action === 'attack') return mv;
  const loop = loopSteps(enemy);
  const i = loop.findIndex(st => st.id === combat.current.stepId);
  for (let k = 1; k <= loop.length; k++) {
    const v = loop[((i < 0 ? combat.enemy.loopIndex : i) + k) % loop.length].variants[0];
    if (v.action === 'attack') return v;
  }
  return { id: 'retreat-hit', action: 'attack', weapon: enemy.weapons[0], target: 'legs', clash: 'legs' };
}

// Retreat: leave the fight. It happens only from Far range (back off to get
// there). It is free, unless the enemy has an attack that reaches Far: then
// that attack lands as a free hit (Block doesn't apply, it can't miss) unless
// a lucky attempt succeeds. combat.outcome becomes 'retreat' (not a defeat), or
// 'defeat' if the hit ends it. Enemies marked noRetreat (bosses) can't be
// Retreated from. A lucky attempt (choice.lucky, with a Fortune opening): any
// lucky number and the player slips away before the enemy strikes; none and
// it is a normal Retreat (no extra penalty, no Off-Balance).
// Returns { character, combat, lines, events }.
export function retreat(characterIn, combatIn, { lucky = false } = {}) {
  if (combatIn.outcome) throw new Error('The fight is over.');
  if (combatIn.pendingClash) throw new Error('A Clash is waiting for a direction.');
  const enemy = getEnemy(combatIn.enemyId);
  if (enemy.noRetreat) throw new Error(`There is no retreat from the ${enemy.name.toLowerCase()}.`);
  if ((combatIn.distance || enemy.range) !== 'Far') throw new Error('Back off to Far range first, then Retreat.');
  const c = clone(characterIn);
  const cb = clone(combatIn);
  const lines = ['You turn and run.'];
  const events = [];
  const ctx = { c, cb, enemy, step: stepFor(cb), mv: moveFor(cb), ability: null, lines, rng: createRng(cb.rngState), lucky: null, events };
  // From Far, only an enemy with an attack that reaches Far can hit you as you go.
  const exposed = enemyReaches(enemy, 'Far');
  let slipped = !exposed;
  if (exposed && lucky && cb.current.fortune.open) {
    const rolls = rollLuckyDice(luckOf(c), ctx.rng, favorDice(c, 'AGI'));   // getting away is an Agility action
    const res = luckyResult(rolls, c.luckyNumber);
    cb.current.fortune.open = false;
    const shown = rolls.map(r => `d${r.sides}: ${r.value}`).join(', ');
    slipped = res.success;
    lines.push(slipped ? `Lucky! (${shown}) You slip away before it can strike.` : `No luck. (${shown})`);
  }
  if (!slipped) {
    const mv = retreatMove(cb);
    resolveEnemy(ctx, { weaponId: mv.weapon, target: mv.target, enemyAttackMod: null, move: mv, playerBlocking: false, free: true });
  }
  cb.player.history.push({ action: 'retreat', target: null });
  cb.rngState = ctx.rng.getState();
  if (isDefeated(staminaOf(ctx.c))) {
    cb.outcome = 'defeat';
    lines.push('You collapse. Your strength is spent.');
    events.push({ type: 'defeat' });
  } else {
    cb.outcome = 'retreat';
    lines.push(`You get away. The ${enemy.name.toLowerCase()} stays wounded until you Sleep.`);
    events.push({ type: 'retreat' });
  }
  cb.log.push(...lines);
  return { character: ctx.c, combat: cb, lines, events };
}

// ---------------------------------------------------------------------------
// Step 8: clean up, then begin the next exchange
// ---------------------------------------------------------------------------

function cleanup(ctx) {
  const { cb, enemy, step, ability, lines, rng } = ctx;
  const c = ctx.c;
  const E = cb.enemy, P = cb.player;
  const k = cb.exchange;

  c.cooldowns = tickCooldowns(c.cooldowns);
  if (ability) c.cooldowns[ability.id] = ability.cooldown;

  // Combat traits with a duration (Focused) count down each exchange after
  // the one they were gained in.
  c.traits = c.traits
    .map(t => (t.left !== undefined && t.gainedAt !== k ? { ...t, left: t.left - 1 } : t))
    .filter(t => t.left === undefined || t.left > 0);

  P.conditions = P.conditions.filter(x => x.until > k);
  E.conditions = E.conditions.filter(x => x.until > k);

  // The block-breaker's cooldown: set when used; one less each exchange, and one
  // more off when the player Blocks two exchanges running (never below ready).
  const breaker = enemy.breaker;
  if (breaker) {
    if (step.id === 'breaker' || (ctx.mv && ctx.mv.breaker)) { E.breakerCooldown = breaker.cooldown + 1; cb.stats.breakers += 1; }
    const h = P.history;
    const twoBlocks = h.length >= 2 && h[h.length - 1].action === 'block' && h[h.length - 2].action === 'block';
    E.breakerCooldown = Math.max(0, (E.breakerCooldown || 0) - 1 - (twoBlocks ? 1 : 0));
  }

  // Pattern steps advance the loop; a counter, the block-breaker, or the howl leaves it where it was.
  const loop = loopSteps(enemy);
  const idx = loop.findIndex(s => s.id === step.id);
  if (idx >= 0) E.loopIndex = (idx + 1) % loop.length;
  E.lastStepId = step.id;
  if (step.id === 'recover') E.disarmed = null;

  if (isDefeated(E.stamina)) {
    cb.outcome = 'victory';
    lines.push(`The ${enemy.name.toLowerCase()} falls.`);
    ctx.events.push({ type: 'victory' });
  } else if (isDefeated(staminaOf(c))) {
    cb.outcome = 'defeat';
    lines.push('You collapse. Your strength is spent.');
    ctx.events.push({ type: 'defeat' });
  }

  cb.rngState = rng.getState();
  cb.log.push(...lines);
  const next = cb.outcome ? cb : beginExchange(c, cb);
  return { character: c, combat: next, lines, events: ctx.events };
}

// ---------------------------------------------------------------------------
// After the fight
// ---------------------------------------------------------------------------

// Combat fatigue: each attribute drops by half the actions that used it, rounded up.
export function finishCombat(character, combat) {
  const before = staminaOf(character);
  const after = applyCombatFatigue(character, combat.player.usage);
  const drops = {};
  for (const k of ATTRS) drops[k] = before[k] - after.attrs[k].stamina;
  return { character: after, fatigue: drops, outcome: combat.outcome };
}
