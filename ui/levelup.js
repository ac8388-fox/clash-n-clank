// The level-up screen (Build Spec Slice 2 → Leveling). It opens at the next
// Rest or Sleep after "You feel ready to grow". In order:
//   specialize (Level 3, when an occupation qualifies; declining keeps the offer open),
//   grow (+Primary, and the split points shown as a choice),
//   pick the level's ability (1 of 2),
//   upgrade a Level 1 ability (Level 3),
//   then a summary and Done.
// Every option is described before it is chosen, like character creation:
// tap to read its details, tap it again to choose it. Damage numbers are
// worked out with the attributes after this level's growth.
import { getAbility } from '../data/abilities.js';
import { getClass } from '../data/classes.js';
import { getWeapon, mainAttack } from '../data/items.js';
import { levelUpPlan, splitOptions, grow, growthPoints } from '../engine/leveling.js';
import { abilityHitFor } from '../engine/combat.js';
import { SCALING, attrTotal, abilityDamage } from '../engine/rules.js';
import { getEvent } from '../data/events.js';
import { esc } from './render.js';
import { ATTR_WORD } from './common.js';

const DIRS = ['up', 'right', 'down', 'left'];
const SPOT = { head: 'Head', left: 'Left', right: 'Right', legs: 'Legs' };
const pct = (x) => Math.round(100 * x) + '%';

// The steps this level-up has, in order.
export function levelUpSteps(character, lu) {
  const plan = levelUpPlan(character, { specialize: lu.specialize || null });
  const steps = [];
  if (plan.specs.length) steps.push('spec');
  steps.push('grow');
  if (plan.picks.length) steps.push('pick');
  if (plan.upgrades.length) steps.push('upgrade');
  steps.push('done');
  return steps;
}

// "Swift · Right · 2 damage" – what an ability button and its details show.
function targetText(a, weapon) {
  if (a.target === 'choose') return 'a false spot and a real one (you pick)';
  if (a.target === 'main') return weapon ? `${SPOT[mainAttack(weapon).target]} (your ${weapon.name.toLowerCase()}’s main attack)` : 'your weapon’s main attack';
  if (a.target) return SPOT[a.target];
  if (a.effect === 'retaliate') return 'none (the counter hits where it attacked you)';
  return 'none';
}
export function damageText(c, a, weapon) {
  const d = abilityHitFor(c, a, weapon);
  if (a.power) {
    const cls = getClass(c.classId || 'fighter');
    const sh = SCALING[a.tier || 'base'];
    const parts = [`power ${a.power}`, `${pct(sh.p)} of ${ATTR_WORD[cls.primary]} ${attrTotal(c, cls.primary)}`];
    if (sh.s) parts.push(`${pct(sh.s)} of ${ATTR_WORD[cls.secondary]} ${attrTotal(c, cls.secondary)}`);
    return `${d}${a.multiplier ? ` (${pct(a.multiplier)} of ${abilityDamage(a, c)})` : ''} · ${parts.join(' + ')}`;
  }
  if (a.effect === 'planB') return `${d} · your ${weapon ? weapon.name.toLowerCase() : 'weapon'}’s main attack`;
  return 'none';
}
export function abilityDetails(c, id, heading = null) {
  const a = getAbility(id);
  const weapon = c.gear.ready[0] ? getWeapon(c.gear.ready[0]) : null;
  return `<h3>${esc(heading || a.name)}</h3>
    <p class="attrline">${esc(a.speed)} · Target: ${esc(targetText(a, weapon))}</p>
    <p>Damage now: ${esc(damageText(c, a, weapon))}</p>
    <p><b>${esc(a.short)}</b></p>
    <p class="note">${esc(a.description)} Ready again after ${a.cooldown} exchange${a.cooldown === 1 ? '' : 's'}.</p>`;
}

function splitLabel(add) {
  return Object.entries(add).filter(([, n]) => n).map(([k, n]) => `+${n} ${k}`).join(' ');
}

export function levelUpView(ctx) {
  const { g, ui, act } = ctx;
  const c = g.character, lu = g.levelup;
  const plan = levelUpPlan(c, { specialize: lu.specialize || null });
  const steps = levelUpSteps(c, lu);
  const step = steps.includes(lu.step) ? lu.step : steps[0];
  const stepNo = steps.indexOf(step) + 1;
  const hl = ui.hl || (step === 'pick' || step === 'upgrade' ? 'left' : 'up');   // the first option starts highlighted
  const after = grow(c, plan, lu.split);           // attributes after this level's growth
  const v = { art: getEvent(g.world.eventId).art, always: true, helper: 'tap to read · tap again to choose',
              name: { text: `Level ${plan.level}`, kind: 'place', right: `step ${stepNo} of ${steps.length}` },
              diamond: {}, details: {} };
  const pickable = (d, o, html) => { v.diamond[d] = { ...o, hl: d === hl }; v.details[d] = html; };
  const cls = getClass(plan.classId);

  if (step === 'spec') {
    v.center = { text: 'A new path?' };
    plan.specs.forEach((sp, i) => {
      const d = ['up', 'right'][i];
      pickable(d, { label: sp.name, sub: sp.locked ? 'not yet' : `${sp.primary} / ${sp.secondary}`, icon: 'star',
                    run: () => act.levelUp('spec', sp.locked ? { locked: sp } : sp.classId) },
        `<h3>${esc(sp.name)}</h3>
         <p class="attrline">Primary ${esc(ATTR_WORD[sp.primary])} · Secondary ${esc(ATTR_WORD[sp.secondary])}</p>
         <p>${esc(sp.blurb)}</p>
         ${sp.locked ? `<p class="tnt">${esc(sp.locked)}</p>` : `
         <p><b>What changes:</b> your growth points can go to ${esc(ATTR_WORD[sp.secondary])} too, and upgraded abilities add a share of it to their damage. Your Level 3 pick becomes ${sp.picks.map(id => esc(getAbility(id).name)).join(' or ')}, and Plan B and Crusher can take the ${esc(sp.name)}’s upgrades (${sp.upgrades.map(id => esc(getAbility(id).name)).join(', ')}) as well as the Fighter’s.</p>
         <p class="note">Abilities you already have stay.</p>`}`);
    });
    pickable('down', { label: `Stay a ${getClass(c.classId || 'fighter').name}`, sub: 'offer stays open', icon: 'leave', run: () => act.levelUp('spec', null) },
      `<h3>Stay a ${esc(getClass(c.classId || 'fighter').name)}</h3><p>Keep growing as you are. The offer stays open: the guild hall can take you later.</p>`);
  } else if (step === 'grow') {
    v.center = { text: 'Grow' };
    const g2 = plan.growth;
    splitOptions(plan).forEach((sp, i) => {
      const add = growthPoints(plan, sp);
      const after2 = grow(c, plan, sp);
      pickable(DIRS[i], { label: splitLabel(add), sub: Object.keys(add).map(k => `${k} ${attrTotal(after2, k)}`).join(' · '), icon: 'STR',
                          run: () => act.levelUp('grow', sp) },
        `<h3>${esc(splitLabel(add))}</h3>
         <p>+${g2.primary} ${esc(ATTR_WORD[plan.primary])} (your Primary), and ${g2.split} more to share between ${esc(ATTR_WORD[plan.primary])} and ${esc(ATTR_WORD[plan.secondary])}${plan.primary === plan.secondary ? ` (a ${esc(cls.name)} is pure ${esc(ATTR_WORD[plan.primary])}, so they all go there)` : ''}.</p>
         ${Object.keys(add).map(k => `<p>${esc(ATTR_WORD[k])}: ${attrTotal(c, k)} → <b>${attrTotal(after2, k)}</b></p>`).join('')}
         <p class="note">Growth raises the total and your current stamina alike, so it never refills a drained bar.</p>`);
    });
  } else if (step === 'pick') {
    v.center = { text: 'Learn one' };
    plan.picks.forEach((id, i) => {
      const a = getAbility(id);
      pickable(['left', 'right'][i], { label: a.name, sub: `${a.speed}${a.power ? ` · ${abilityHitFor(after, a, null)} dmg` : ''}`, icon: a.power ? 'hammer' : 'swap',
                                      run: () => act.levelUp('pick', id) }, abilityDetails(after, id));
    });
  } else if (step === 'upgrade') {
    v.center = { text: 'Upgrade one' };
    const spots = plan.upgrades.length <= 2 ? ['left', 'right'] : ['left', 'up', 'right', 'down'];
    plan.upgrades.forEach((u, i) => {
      const a = getAbility(u.to), from = getAbility(u.from);
      pickable(spots[i], { label: a.name, sub: `${from.name} → · ${a.power ? `${abilityHitFor(after, a, null)} dmg` : a.speed}`, icon: a.power ? 'hammer' : 'swap',
                           run: () => act.levelUp('upgrade', u.to) },
        abilityDetails(after, u.to, `${from.name} → ${a.name}`) +
        `<p class="note">It replaces ${esc(from.name)}. ${a.power && from.power ? `${esc(from.name)} now: ${abilityHitFor(after, from, null)} damage.` : ''} The other Level 1 ability upgrades at Level 5.</p>`);
    });
  } else {
    v.details = null;
    v.center = { text: 'Ready?' };
    const lines = [`Level ${plan.level} ${cls.name}.`, `Growth: ${splitLabel(growthPoints(plan, lu.split))}.`];
    if (lu.pick) lines.push(`New ability: ${getAbility(lu.pick).name}.`);
    if (lu.upgrade) { const u = plan.upgrades.find(x => x.to === lu.upgrade); lines.push(`${getAbility(u.from).name} becomes ${getAbility(u.to).name}.`); }
    if (plan.specs.length && !lu.specialize) lines.push('The specialization offer stays open.');
    v.top = lines;
    v.bottom = [{ text: 'Swipe down to go back a step.', cls: 'dim' }];
    v.diamond = { up: { label: 'Done', icon: 'play', run: () => act.levelUp('done') } };
    return v;
  }
  v.detailsOn = hl;
  v.bottom = [{ text: stepNo > 1 ? 'Swipe down to go back a step.' : 'You feel ready to grow.', cls: 'dim' }];
  return v;
}
