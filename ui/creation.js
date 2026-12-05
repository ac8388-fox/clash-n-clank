// Character creation (Build Spec → "Character creation"): four races offered
// at random from all nine, a lucky number 1–4, four Main occupations offered
// at random from all 28, and a name. Every Fighter starts with both Level 1
// abilities (Plan B and Crusher), so there is no ability step.
//
// Every choice is described before it is made: tapping a button (or starting
// to hold it) highlights it and shows its details in the scene area above the
// buttons (they scroll if long); holding for the full half second chooses it.
import { getRace } from '../data/races.js';
import { OCCUPATIONS } from '../data/occupations.js';
import { ABILITIES } from '../data/abilities.js';
import { unlockedBy } from '../data/specializations.js';
import { calcLuck, luckyDice, ATTRS, LUCKY_ATTR } from '../engine/rules.js';
import { esc } from './render.js';
import { holdWords } from './settings.js';
import { ATTR_WORD } from './common.js';

const DIRS = ['up', 'right', 'down', 'left'];
const occ = (id) => OCCUPATIONS.find(o => o.id === id);
const STEPS = ['race', 'lucky', 'occupation', 'name'];
const HELP = () => 'tap to read · hold to choose';

// What each attribute does, in plain words (for strengths and weaknesses).
const DOES = {
  STR: 'sword hits and Strength options',
  AGI: 'dagger hits, dodging, and Agility options',
  WIS: 'Blocking, reading the enemy, and Wisdom options',
  FAI: 'Prayer, and the last bar to fall',
};
const diceText = (luck) => luckyDice(luck).map(d => 'd' + d).join(', ');

function raceDetails(id) {
  const r = getRace(id), luck = calcLuck({ attrs: r.attrs, raceId: id });
  const dice = luckyDice(luck);
  const strong = ATTRS.filter(k => r.attrs[k] >= 9), weak = ATTRS.filter(k => r.attrs[k] <= 3);
  const list = (ks) => ks.map(k => `${ATTR_WORD[k]} ${r.attrs[k]} (${DOES[k]})`).join('; ');
  const lines = [];
  if (strong.length) lines.push(`<b>Strong:</b> ${esc(list(strong))}.`);
  if (weak.length) lines.push(`<b>Weak:</b> ${esc(list(weak))}.`);
  if (!strong.length && !weak.length) lines.push('<b>Even:</b> no great strength and no great weakness.');
  lines.push(luck >= 12 ? '<b>Very lucky:</b> more lucky dice when Fortune opens a door.'
    : luck <= 4 ? '<b>Unlucky:</b> only one lucky die.' : `<b>Luck:</b> ${luck}${r.luckModifier > 0 ? ` (includes +${r.luckModifier} for being ${r.name})` : ''}.`);
  return `<h3>${esc(r.name)}</h3>
    <p class="attrline">STR ${r.attrs.STR} · AGI ${r.attrs.AGI} · WIS ${r.attrs.WIS} · FAI ${r.attrs.FAI}</p>
    <p>Luck ${luck} · ${dice.length} lucky ${dice.length === 1 ? 'die' : 'dice'} (${diceText(luck)})</p>
    <p><b>${esc(r.ability)}:</b> ${esc(r.abilityText)} <span class="note">In this slice: in trials it replaces your weakest option and always works; back after a Rest.</span></p>
    ${lines.map(l => `<p>${l}</p>`).join('')}
    <p>Traits: ${esc(r.positive)} (good), ${esc(r.negative)} (bad) <span class="note">(their effects are coming later)</span></p>
    <p class="note">As a Fighter you add +2 Strength.</p>`;
}

// "Lucky number 2 — Strength: lucky Strength actions and trials roll one more die."
export function luckyLine(n) {
  const word = ATTR_WORD[LUCKY_ATTR[n]];
  return `Lucky number ${n} — ${word}: lucky ${word} actions and trials roll one more die` +
    (LUCKY_ATTR[n] === 'WIS' ? ', and Block can be a lucky attempt (a lucky Block also hits back).' : '.');
}
function luckyDetails(n, raceId) {
  const r = getRace(raceId), luck = calcLuck({ attrs: r.attrs, raceId });
  const strong = r.attrs[LUCKY_ATTR[n]] >= 9 ? ` It suits a ${esc(r.name)}: ${esc(ATTR_WORD[LUCKY_ATTR[n]])} is one of your strengths.` : '';
  return `<h3>Lucky number ${n}</h3>
    <p><b>${esc(luckyLine(n))}</b></p>
    <p>When Fortune opens a door, you roll lucky dice: any die that lands on ${n} is a critical (×2, ×3 with two), and no ${n} means the attempt fails.</p>
    <p class="note">Your dice as a ${esc(r.name)}: ${diceText(luck)}, one more on ${esc(ATTR_WORD[LUCKY_ATTR[n]])} actions (never more than 7).${strong}</p>`;
}

function occupationDetails(id) {
  const o = occ(id);
  const unlocks = unlockedBy(id);
  return `<h3>${esc(o.name)}</h3>
    <p>Attribute: ${esc(ATTR_WORD[o.attr])}</p>
    <p><b>${esc(o.minor)}:</b> ${esc(o.minorText)} <span class="note">(coming later)</span></p>
    <p><b>Unlocks at Level 3:</b> ${esc(unlocks.length ? unlocks.join(', ') : 'no specialization yet')}</p>`;
}

export function creationView(ctx) {
  const { g, ui, act } = ctx;
  const cr = g.creation;
  if (cr.step === 'ability') cr.step = 'name';      // a game saved before the ability step was removed
  const stepNo = STEPS.indexOf(cr.step) + 1;
  const v = { art: 'crossroads', always: true, helper: HELP() };
  const back = cr.step !== 'race' ? 'Swipe down to go back.' : '';
  const hl = (ui.hl && STEPS.includes(cr.step)) ? ui.hl : 'up';
  const pickable = (d, o, html) => { v.diamond[d] = { ...o, hl: d === hl }; v.details[d] = html; };
  v.diamond = {}; v.details = {};
  if (cr.step === 'race') {
    v.name = { text: 'Choose a race', kind: 'place', right: `step ${stepNo} of 4` };
    cr.races.forEach((id, i) => {
      const r = getRace(id), luck = calcLuck({ attrs: r.attrs, raceId: id }), n = luckyDice(luck).length;
      pickable(DIRS[i], { label: r.name, sub: `Luck ${luck} · ${n} ${n === 1 ? 'die' : 'dice'}`, run: () => act.pick('raceId', id) }, raceDetails(id));
    });
    v.center = { text: 'Who are you?' };
  } else if (cr.step === 'lucky') {
    v.name = { text: 'A lucky number', kind: 'place', right: `step ${stepNo} of 4` };
    DIRS.forEach((d, i) => pickable(d, { label: String(i + 1), sub: ATTR_WORD[LUCKY_ATTR[i + 1]], run: () => act.pick('luckyNumber', i + 1) }, luckyDetails(i + 1, cr.raceId)));
    v.center = { text: 'Pick 1 to 4' };
  } else if (cr.step === 'occupation') {
    v.name = { text: 'Your trade', kind: 'place', right: `step ${stepNo} of 4` };
    cr.occupations.forEach((id, i) => pickable(DIRS[i], { label: occ(id).name, sub: ATTR_WORD[occ(id).attr], run: () => act.pick('occupationId', id) }, occupationDetails(id)));
    v.center = { text: 'Your past?' };
  } else {
    const r = getRace(cr.raceId);
    v.details = null;
    v.name = { text: 'Your name', kind: 'place', right: `step ${stepNo} of 4` };
    v.topHtml = `<p class="label">Type a name (or keep this one)</p><input data-input="name" maxlength="18" value="${esc(cr.name)}" aria-label="Name">`;
    v.bottom = [{ text: `${r.name} Fighter · lucky number ${cr.luckyNumber} · ${occ(cr.occupationId).name} · ${ABILITIES.planB.name} and ${ABILITIES.crusher.name}.`, cls: 'dim' },
                { text: back, cls: 'dim' }];
    v.diamond = { up: { label: 'Begin', icon: 'play', run: () => act.begin() } };
    v.center = { text: 'Ready?' };
    v.helper = `hold ${holdWords()} to choose`;
    return v;
  }
  v.detailsOn = hl;
  if (back) v.bottom = [{ text: back, cls: 'dim' }];
  return v;
}
