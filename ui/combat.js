// Combat (Build Spec → "Combat resolution", "Interface implementation").
// Carousel page 1 (opens first): the weapon's four attacks, each on the side
// it hits (Head up, Left left, Right right, Legs down). Middle pages: the
// abilities four at a time, each on its side where free; spent abilities stay
// in place, greyed, showing their reset. The LAST page, however many ability
// pages there are: Pray (up), Item (left), Block (down), Shift range (right:
// close in or back off a step between Close, Approach, and Far; at Far, Retreat). The carousel wraps around, so from page 1 one swipe back reaches
// Pray / Item / Block and one swipe forward the abilities. Every attack and
// ability has its own target; Block covers every spot. Out of reach, attacks
// show "can't reach" (greyed). The enemy's name tag shows its block-breaker's
// cooldown. A Clash opens a full-screen CLASH prompt with the four directions.
//
// The caption is always neutral; tells (clue chips, reverse style) appear only
// when a tell source gives one. Result lines show hits, misses, Clanks,
// Clashes, and Clash damage.
//
// Graphic displays draw the enemy as its own layer (data/enemyArt.js): the
// four zones are the targets (outlined while choosing where; hold one to
// choose it), tells dim the zones they rule out, and the last exchange's
// events (ui.fx) play as short effects on the zones and the screen edges.
import { getEnemy } from '../data/enemies.js';
import { ENEMY_ART } from '../data/enemyArt.js';
import { getEvent } from '../data/events.js';
import { getAbility } from '../data/abilities.js';
import { TRAITS } from '../data/traits.js';
import { availableActions, breakerStatus, nearer, farther } from '../engine/combat.js';
import { favoredAttr } from '../engine/rules.js';
import { ATTRS } from '../engine/rules.js';
import { statsFor, resultLines } from './common.js';

const DIRS = ['up', 'right', 'down', 'left'];
const TARGET = { up: 'head', left: 'left', right: 'right', down: 'legs' };
const TARGET_LABEL = { head: 'Head', left: '‹ Left', right: 'Right ›', legs: 'Legs' };
const TARGET_ICON = { head: 'head', left: 'left', right: 'right', legs: 'legs' };
const sum = (m) => ATTRS.reduce((s, k) => s + m[k], 0);

// Page 1 (the four attacks), then the abilities four at a time, then the last
// page (Pray, Item, Block). The carousel wraps: back from page 1 is the last page.
export function pageCount(character) {
  return 2 + Math.ceil(character.abilities.filter(id => !getAbility(id).passive).length / 4);
}

const DIR_OF = { head: 'up', left: 'left', right: 'right', legs: 'down' };
const SPOT = { head: 'Head', left: 'Left', right: 'Right', legs: 'Legs' };
const ABILITY_ICON = { crusher: 'hammer', punisher: 'hammer', upend: 'hammer', disrupt: 'fist', feint: 'swap',
                       retaliate: 'block', press: 'fist', counterweight: 'block', weaponThrow: 'right' };
const ABILITY_KIND = { retaliate: 'stance', press: 'pressure', counterweight: 'Block' };
// A weapon attack as a button: its name, where it hits, its speed (and −1 if it hits lighter).
function attackButton(a, act) {
  return {
    label: a.name, icon: TARGET_ICON[a.target], zone: a.target, enabled: a.enabled,
    sub: a.reach ? `${SPOT[a.target]} · ${a.speed}${a.damage ? ` · ${a.damage}` : ''}` : 'can’t reach',
    run: () => act.fight({ action: 'attack', attackId: a.id }),
  };
}

// Short status: conditions and blessings that matter this exchange.
function statusLine(c, cb) {
  const bits = [];
  for (const x of cb.player.conditions) bits.push(TRAITS[x.id].name);
  if (cb.player.advantageNext) bits.push('Advantage on your next attack');
  if (cb.player.speedPenaltyNext) bits.push('your next action is slower');
  for (const t of c.traits) {
    if (t.kind === 'TPT') bits.push(`${TRAITS[t.id].name}${t.left ? ` (${t.left})` : ''}`);
    if (t.kind === 'TNT') bits.push(TRAITS[t.id].name);
  }
  const foe = [];
  for (const x of cb.enemy.conditions) foe.push(TRAITS[x.id].name);
  if (cb.enemy.enraged) foe.push('Enraged');
  const parts = [];
  if (bits.length) parts.push(`You: ${bits.join(', ')}.`);
  if (foe.length) parts.push(`It: ${foe.join(', ')}.`);
  return parts.join(' ');
}

export function combatView(ctx) {
  const { g, ui, act } = ctx;
  const c = g.character, cb = g.combat, e = getEnemy(cb.enemyId);
  const fortune = cb.current.fortune;
  const clash = cb.pendingClash;
  const tells = clash ? clash.tells : cb.current.tells;
  const status = statusLine(c, cb);
  const results = resultLines(g.lines);
  const v = {
    art: e.art,
    topBar: { stats: statsFor(c), compass: { rose: true } },
    name: { text: e.name, kind: 'enemy', range: cb.distance || e.range,
            star: fortune.open && !clash ? { armed: ui.armed } : null,
            foe: sum(cb.enemy.stamina) / sum(cb.enemy.totals),
            breaker: (() => { const b = breakerStatus(cb); return b && { text: b.readyIn ? `${b.name} ready in ${b.readyIn}` : `${b.name} ready`, ready: !b.readyIn }; })() },
    caption: cb.current.caption,
    speech: cb.exchange === 1 && !g.lines.length ? `“${e.line}”` : null,
    hint: fortune.open && !clash ? `★ ${fortune.hint}${ui.armed ? ' Armed: tap a choice.' : ''}` : null,
    chips: clash ? [] : tells,
    top: [cb.current.caption, ...(cb.exchange === 1 && !g.lines.length ? [`“${e.line}”`] : []),
          ...tells.map(t => ({ text: t, cls: 'tell' }))],
    bottom: [
      ...(fortune.open && !clash ? [{ text: `★ ${fortune.hint} ${ui.armed ? 'Armed: tap a choice.' : 'Tap the star, then tap a choice, for a lucky attempt.'}`, cls: 'hint' }] : []),
      ...results,
      ...(status ? [{ text: status, cls: 'dim' }] : []),
    ],
    results: [...results, ...(status ? [{ text: status, cls: '' }] : [])],
    dice: ui.dice,
    corners: true,
  };

  const ea = ENEMY_ART[cb.enemyId];
  if (ea) {
    const tell = clash ? clash.tell : cb.current.tell;
    v.art = `${e.art}-bg`;
    v.enemy = {
      sprite: `${e.art}-sprite`, box: ea.box, zones: ea.zones,
      health: sum(cb.enemy.stamina) / sum(cb.enemy.totals),
      enraged: !!cb.enemy.enraged,
      targeting: !!clash,
      ruledOut: tell ? tell.ruledOut : [],
      safe: tell && tell.level === 1 ? tell.ruledOut[0] : null,
      fx: ui.fx || null,
      falling: cb.outcome === 'victory',
    };
  }

  if (clash) {
    v.clash = { tells };
    v.caption = null; v.speech = null; v.hint = null;
    v.top = [];
    v.bottom = [...results];
    v.diamond = {};
    for (const d of DIRS) v.diamond[d] = { label: TARGET_LABEL[TARGET[d]], icon: TARGET_ICON[TARGET[d]], zone: TARGET[d], run: () => act.clash(TARGET[d]) };
    if (v.enemy) v.enemy.zoneRun = Object.fromEntries(DIRS.map(d => [TARGET[d], v.diamond[d].run]));
    return v;
  }

  // Every attack and ability has its own target; Block covers every spot.
  const acts = availableActions(c, cb);

  // Shift range: close in, back off, or (at Far) Retreat. Swipe down cancels.
  if (ui.pending && ui.pending.action === 'move') {
    const m = acts.move, lucky = ui.armed && fortune.open;
    const home = getEvent(g.world.from || 'crossroads').name;
    v.diamond = {
      up: m.closeIn
        ? { label: m.distance === 'Far' ? 'Approach' : 'Close in', sub: `to ${nearer(m.distance)}`, icon: 'right', run: () => act.fight({ action: 'move', dir: 'in' }) }
        : { label: 'Close in', sub: 'already Close', icon: 'right', enabled: false },
      down: m.distance === 'Far'
        ? (m.retreat
            ? { label: 'Retreat', icon: 'leave', run: () => act.retreat(),
                sub: m.enemyReachesFar ? (lucky ? 'lucky: no free hit' : `free hit · to ${home}`) : `leave · back to ${home}` }
            : { label: 'Retreat', sub: 'no retreat', icon: 'leave', enabled: false })
        : { label: 'Back off', sub: lucky ? 'lucky: slip away' : `to ${farther(m.distance)}`, icon: 'leave', run: () => act.fight({ action: 'move', dir: 'out' }) },
    };
    v.center = { html: `Shift range<br>(${m.distance})` };
    return v;
  }

  // Feint: pick a false spot, then the real one. Swipe down cancels.
  if (ui.pending && ui.pending.abilityId === 'feint') {
    const fake = ui.pending.fake || null;
    v.diamond = {};
    for (const d of DIRS) {
      const t = TARGET[d];
      v.diamond[d] = fake
        ? { label: TARGET_LABEL[t], sub: t === fake ? 'the false one' : 'strike here', icon: TARGET_ICON[t], zone: t, enabled: t !== fake,
            run: () => act.fight({ action: 'ability', abilityId: 'feint', fake, target: t }) }
        : { label: TARGET_LABEL[t], sub: 'show this one', icon: TARGET_ICON[t], zone: t,
            run: () => act.pend({ action: 'ability', abilityId: 'feint', fake: t }) };
    }
    v.center = { html: fake ? 'Feint<br>real spot?' : 'Feint<br>false spot?' };
    v.bottom = [...v.bottom, { text: fake ? `False: ${SPOT[fake]}. Now the spot you really strike. Swipe down to cancel.` : 'First the spot you pretend to strike. Swipe down to cancel.', cls: 'dim' }];
    if (v.enemy) { v.enemy.targeting = true; v.enemy.zoneRun = Object.fromEntries(DIRS.filter(d => TARGET[d] !== fake).map(d => [TARGET[d], v.diamond[d].run])); }
    return v;
  }

  const n = pageCount(c);
  v.dots = { n, i: ui.page };
  v.diamond = {};
  if (ui.page === 0) {
    // The weapon's four attacks, each on the side it hits.
    for (const a of acts.attacks) v.diamond[DIR_OF[a.target]] = attackButton(a, act);
    if (!acts.attacks.length) v.diamond.right = { label: 'Attack', sub: 'no weapon', icon: 'STR', enabled: false };
  } else if (ui.page === n - 1) {
    // Always the last page, so it sits right behind page 1 (one swipe back):
    // Pray, Item, Block, and Shift range.
    const [pray, , block, item] = acts.page1;
    v.diamond = {
      up: { label: 'Pray', sub: 'Faith', icon: 'FAI', enabled: pray.enabled, run: () => act.fight({ action: 'pray' }) },
      down: { label: 'Block', icon: 'block', enabled: block.enabled, run: () => act.fight({ action: 'block' }),
              sub: ui.armed && fortune.open && favoredAttr(c) === 'WIS' ? 'lucky: hits back' : 'every side · Wisdom' },
      left: { label: 'Item', sub: item.enabled ? `Draught ×${item.detail.split('×')[1]}` : 'none left', icon: 'item', enabled: item.enabled, run: () => act.fight({ action: 'item' }) },
      // Shift range: close in or back off a step; at Far, Retreat.
      right: { label: 'Shift range', sub: `now ${acts.move.distance}`, icon: 'swap', run: () => act.pend({ action: 'move' }) },
    };
  } else {
    // Abilities, four at a time, each on the side it hits where that side is free.
    const list = acts.abilities.slice((ui.page - 1) * 4, ui.page * 4);
    for (const a of list) {
      const want = a.target ? DIR_OF[a.target] : null;
      const d = want && !v.diamond[want] ? want : DIRS.find(x => !v.diamond[x]);
      const spent = a.cooldownLeft > 0 || a.winded;
      // The sub line: where it hits (or what it is), its speed, and its damage now.
      const where = a.target ? SPOT[a.target] : a.choose ? 'you pick' : ABILITY_KIND[a.id] || '';
      v.diamond[d] = {
        label: a.name, icon: ABILITY_ICON[a.id] || 'swap', dashed: spent, zone: a.target, enabled: a.enabled,
        sub: a.winded ? 'Winded' : a.cooldownLeft ? `ready in ${a.cooldownLeft}` : !a.reach ? (getAbility(a.id).thrown ? 'too close' : 'can’t reach')
          : [where, a.speed, a.damage ? `${a.damage} dmg` : null].filter(Boolean).join(' · '),
        run: a.choose ? () => act.pend({ action: 'ability', abilityId: a.id }) : () => act.fight({ action: 'ability', abilityId: a.id }),
      };
    }
  }
  v.center = { text: 'Choose your action' };
  // Graphic: tap a part of the enemy to strike it with the weapon's attack aimed there.
  if (v.enemy) {
    v.enemy.zoneRun = {};
    for (const a of acts.attacks) if (a.enabled) v.enemy.zoneRun[a.target] = () => act.fight({ action: 'attack', attackId: a.id });
  }
  return v;
}
