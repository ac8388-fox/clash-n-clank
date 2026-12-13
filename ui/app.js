// The game shell: one state, screens that read it, and engine calls that
// change it (Build Spec → Tech approach: screens only read the state and
// call engine functions). Autosaves after every event and every exchange.

import { render, fitStage } from './render.js';
import { attachKeyboard, attachSwipes } from './hold.js';
import { titleView } from './title.js';
import { creationView } from './creation.js';
import { travelView } from './travel.js';
import { trialView, campView } from './event.js';
import { combatView, pageCount } from './combat.js';
import { endView } from './end.js';
import { levelUpView, levelUpSteps } from './levelup.js';
import { menuOverlay, settingsPanel, journalPanel, mapPanel, helpPanel } from './menu.js';
import { characterPanel } from './character.js';
import { inventoryPanel } from './inventory.js';
import { diceFrom } from './common.js';

import { RACES } from '../data/races.js';
import { OCCUPATIONS } from '../data/occupations.js';
import { getEvent } from '../data/events.js';
import { getEnemy } from '../data/enemies.js';
import { createRng, newSeed, pickDistinct } from '../engine/random.js';
import { newRun, go, arrival, campRest, campSleep, beginFight, endFight } from '../engine/world.js';
import { attemptTrial, beginTrial } from '../engine/trial.js';
import { submitAction, submitClash, retreat } from '../engine/combat.js';
import { ATTRS, favoredAttr } from '../engine/rules.js';
import { readyToGrow, applyLevelUp, gainXp } from '../engine/leveling.js';
import { getAbility } from '../data/abilities.js';
import { getClass } from '../data/classes.js';

const GAME_KEY = 'clash-n-clank.game';
const GAME_VERSION = 1;
const SETTINGS_KEY = 'clash-n-clank.settings';
const NAMES = ['Wren', 'Aldric', 'Tamsin', 'Bram', 'Isolde', 'Corin', 'Mira', 'Osric', 'Elsbeth', 'Garrick', 'Nell', 'Rowan'];

const app = document.getElementById('app');
fitStage(app);

// ---- Saved state ------------------------------------------------------------------------------
function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* private mode: play on */ } }
const loadGame = () => { const s = read(GAME_KEY); return s && s.v === GAME_VERSION && s.screen !== 'end' ? s : null; };

const prefersLess = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let settings = { display: 'text', motion: prefersLess ? 'reduce' : 'full', ...(read(SETTINGS_KEY) || {}) };
let fxCount = 0;                              // each exchange's effects play once (ui.fx.id)
let g = null;                                 // the run (null on the title screen)
let ui = freshUi();
let holds = {};
let view = null;
function freshUi() { return { page: 0, pending: null, armed: false, overlay: null, dice: null, toast: null, fx: null, busy: false, hl: null }; }
function save() { if (g) write(GAME_KEY, g); }

// ---- Helpers ----------------------------------------------------------------------------------
function say(lines) { g.lines = lines; g.log.push(...lines); if (g.log.length > 300) g.log = g.log.slice(-300); }
function addLines(lines) { g.lines = [...g.lines, ...lines]; g.log.push(...lines); }

// fresh: time has passed here (a Rest or Sleep), so a trial rolls a new Fortune opening.
function arrive(a, fresh) {
  g.text = a.text;
  if (a.screen === 'trial') { g.screen = 'trial'; if (fresh || !g.world.trial) g.world = beginTrial(g.character, g.world, a.trialId); }
  else if (a.screen === 'combat') startFight(a.enemyId);
  else g.screen = 'travel';
}
function startFight(enemyId) {
  const f = beginFight(g.character, g.world, enemyId);
  g.world = f.world; g.combat = f.combat; g.screen = 'combat'; g.lastEnemyArt = getEnemy(enemyId).art;
  ui.page = 0; ui.pending = null; ui.armed = false; ui.fx = null;
}
function startLevelUp() {
  g.screen = 'levelup';
  g.levelup = { step: null, specialize: null, split: null, pick: null, upgrade: null };
  ui.hl = null;
}
function finish(outcome) { g.screen = 'end'; g.runOver = outcome; g.combat = null; }

// ---- Actions (what the screens can ask for) --------------------------------------------------
const act = {
  newGame() {
    const seed = newSeed();
    const rng = createRng(seed);
    const races = pickDistinct(rng, RACES.map(r => r.id), 4);
    const occupations = pickDistinct(rng, OCCUPATIONS.map(o => o.id), 4);
    const name = NAMES[Math.floor(rng.next() * NAMES.length)];
    g = { v: GAME_VERSION, screen: 'creation', creation: { seed, step: 'race', races, occupations, name }, log: [], lines: [] };
    ui = freshUi();
  },
  continueGame() {
    g = loadGame(); ui = freshUi();
    if (g && g.screen === 'combat' && g.combat && g.combat.outcome) finishFight();   // closed mid-fall
  },
  openSettings() { ui.overlay = 'settings'; },
  pick(field, value) {
    const cr = g.creation;
    cr[field] = value;
    cr.step = { raceId: 'lucky', luckyNumber: 'occupation', occupationId: 'name' }[field];
    ui.hl = null;                                   // the next step starts with its first option highlighted
  },
  begin() {
    const cr = g.creation;
    const name = (cr.name || '').trim() || 'Wanderer';
    const run = newRun({ name, raceId: cr.raceId, luckyNumber: cr.luckyNumber, occupationId: cr.occupationId }, cr.seed);
    g = { v: GAME_VERSION, screen: 'travel', character: run.character, world: run.world, combat: null,
          text: getEvent('crossroads').text, lines: [], log: [], runOver: null };
    say([`${name} sets out from the Crossroads. It is Morning.`]);
  },
  travel(dir) {
    const r = go(g.world, g.character, dir);
    g.world = r.world;
    if (r.camp) { g.screen = 'camp'; say(['You make camp.']); return; }
    const way = r.journeys > 1 ? ' the long way round' : '';
    say([`You travel ${{ N: 'north', E: 'east', S: 'south', W: 'west' }[dir]}${way} to the ${getEvent(g.world.eventId).name}. It is ${g.world.timeOfDay}.`]);
    arrive(r.arrival);
  },
  faceTrial() { arrive(arrival(g.world)); },
  trial(dir) {
    const lucky = ui.armed && g.world.trial && g.world.trial.fortune.open;
    let r;
    try { r = attemptTrial(g.character, g.world, { dir, lucky }); }
    catch (e) { say([e.message]); return; }
    g.character = r.character; g.world = r.world; ui.armed = false;
    ui.dice = diceFrom(r.lines, g.character.luckyNumber);
    say(r.lines);
    if (r.outcome === 'defeat') return finish('defeat');
    if (r.outcome === 'blocked') return;                 // still at the trial: try another way, or leave
    const ev = getEvent(g.world.eventId);
    if (r.next === 'combat') { g.text = ev.doneText; startFight(ev.enemy); }
    else { g.screen = 'travel'; g.text = ev.doneText || g.text; }
  },
  camp(which) {
    if (which === 'rest') {
      const r = campRest(g.character, g.world);
      g.character = r.character; g.world = r.world;
      say([`You rest. Your strength comes back a little. It is ${g.world.timeOfDay}.`]);
    } else {
      const r = campSleep(g.character, g.world);
      if (!r.ok) { say([r.reason]); return; }
      g.character = r.character; g.world = r.world;
      const healed = r.treated && r.treated.length ? ` Your injuries are tended: no longer Injured (${r.treated.map(t => t.attr).join(', ')}).` : '';
      const still = !healed && g.character.traits.some(t => t.id === 'injured') ? ' Your injury still aches; it needs the Village.' : '';
      say([`You sleep and wake in the Morning, fully rested. Day ${g.world.day}.${healed}${still}`]);
    }
    // Ready to grow: the level-up screen opens now, then the journey goes on.
    if (readyToGrow(g.character)) return startLevelUp();
    act.leaveCamp(true);
  },
  // The level-up screen: each step records a choice and moves on; Done applies them.
  levelUp(kind, value) {
    const lu = g.levelup;
    if (kind === 'spec' && value && value.locked) { say([`${value.name}: ${value.locked}`]); return; }
    if (kind === 'done') {
      const before = g.character;
      g.character = applyLevelUp(g.character, lu);
      const c = g.character;
      const got = [`You grow to Level ${c.classLevel}${c.classId !== before.classId ? `, a ${getClass(c.classId).name}` : ''}.`];
      if (lu.pick) got.push(`You learn ${getAbility(lu.pick).name}.`);
      if (lu.upgrade) got.push(`${getAbility(lu.upgrade).name} replaces ${getAbility(getAbility(lu.upgrade).upgrades).name}.`);
      say(got);
      g.levelup = null; ui.hl = null;
      if (readyToGrow(g.character)) return startLevelUp();        // enough XP for another level
      g.screen = 'travel';
      return act.leaveCamp(true);
    }
    if (kind === 'spec') lu.specialize = value;
    if (kind === 'grow') lu.split = value;
    if (kind === 'pick') lu.pick = value;
    if (kind === 'upgrade') lu.upgrade = value;
    // A different specialization changes the picks: clear the later choices.
    if (kind === 'spec') { lu.split = null; lu.pick = null; lu.upgrade = null; }
    const steps = levelUpSteps(g.character, lu);
    lu.step = steps[steps.indexOf(kind) + 1] || 'done';
    ui.hl = null;
  },
  leaveCamp(rested) {
    if (!rested) say(['You break camp.']);
    arrive(arrival(g.world), rested);
  },
  fight(choice) {
    // Block can be lucky only when the lucky number favors Wisdom (3).
    const lucky = ui.armed && g.combat.current.fortune.open && (choice.action !== 'block' || favoredAttr(g.character) === 'WIS');
    let r;
    try { r = submitAction(g.character, g.combat, { ...choice, lucky }); }
    catch (e) { say([e.message]); ui.pending = null; return; }
    g.character = r.character; g.combat = r.combat;
    ui.pending = null; ui.armed = false; ui.page = 0;
    ui.dice = diceFrom(r.lines, g.character.luckyNumber);
    ui.fx = { id: ++fxCount, events: r.events || [] };
    say(r.lines);
    afterExchange();
  },
  pend(choice) { ui.pending = choice; },
  // Retreat (from Far): back to where you came from.
  retreat() {
    let r;
    const lucky = ui.armed && g.combat.current.fortune.open;   // armed star: a lucky Retreat
    try { r = retreat(g.character, g.combat, { lucky }); }
    catch (e) { say([e.message]); return; }
    g.character = r.character; g.combat = r.combat;
    ui.pending = null; ui.armed = false; ui.page = 0; ui.dice = diceFrom(r.lines, g.character.luckyNumber);
    ui.fx = { id: ++fxCount, events: r.events || [] };
    say(r.lines);
    afterExchange();
  },
  clash(dir) {
    const r = submitClash(g.character, g.combat, dir);
    g.character = r.character; g.combat = r.combat;
    ui.fx = { id: ++fxCount, events: r.events || [] };
    addLines(r.lines);
    afterExchange();
  },
  toTitle() { if (g && g.screen === 'end') { try { localStorage.removeItem(GAME_KEY); } catch {} } g = null; ui = freshUi(); },
};

// A fight that just ended: in the Graphic displays the last blow (and the
// enemy sinking away) plays for a moment before the fight closes.
function afterExchange() {
  if (!g.combat.outcome) return;
  if (settings.display === 'text') return finishFight();
  ui.busy = true;
  setTimeout(() => { ui.busy = false; ui.fx = null; finishFight(); save(); draw(); }, 750);
}
function finishFight() {
  const f = endFight(g.character, g.world, g.combat);
  g.character = f.character; g.world = f.world;
  const drops = ATTRS.filter(k => f.fatigue[k]).map(k => `−${f.fatigue[k]} ${k}`).join(', ') || 'none';
  const outcome = g.combat.outcome;
  addLines([outcome === 'victory' ? `Victory! Combat fatigue: ${drops}.`
    : outcome === 'retreat' ? `You fall back to the ${getEvent(g.world.eventId).name}. It is ${g.world.timeOfDay}. Combat fatigue: ${drops}.`
    : 'You are defeated.', ...(f.xpLines || [])]);
  g.combat = null;
  if (f.runOver) return finish(f.runOver);
  if (outcome === 'retreat') return arrive(arrival(g.world));   // back where you came from (it may hold a trial or a fight)
  g.screen = 'travel';
  g.text = arrival(g.world).text;
}

// ---- Drawing ----------------------------------------------------------------------------------
function currentView() {
  const ctx = { g, ui, act, hasSave: !!loadGame() };
  let v;
  if (!g) v = titleView(ctx);
  else if (g.screen === 'creation') v = creationView(ctx);
  else if (g.screen === 'travel') v = travelView(ctx);
  else if (g.screen === 'trial') v = trialView(ctx);
  else if (g.screen === 'camp') v = campView(ctx);
  else if (g.screen === 'combat') v = combatView(ctx);
  else if (g.screen === 'levelup') v = levelUpView(ctx);
  else v = endView(ctx);
  const inRun = !!(g && g.character && g.screen !== 'end');
  if (ui.overlay === 'menu') v.overlay = menuOverlay(inRun);
  else if (ui.overlay === 'settings') v.overlay = settingsPanel(settings, inRun);
  else if (ui.overlay === 'journal') v.overlay = journalPanel(g.log);
  else if (ui.overlay === 'map') v.overlay = mapPanel(g.world);
  else if (ui.overlay === 'help') v.overlay = helpPanel();
  else if (ui.overlay === 'character') v.overlay = characterPanel(g);
  else if (ui.overlay === 'inventory') v.overlay = inventoryPanel(g);
  if (ui.toast) v.toast = ui.toast;
  return v;
}

function draw() {
  view = currentView();
  app.dataset.motion = settings.motion;
  holds = render(app, view, settings.display, { choose, tap, input, zone, highlight: (d) => { ui.hl = d; } });
}

function choose(dir) {
  if (ui.overlay || ui.busy) return;
  const slot = view.diamond && view.diamond[dir];
  if (!slot || slot.enabled === false || !slot.run) return;
  ui.toast = null;
  if (!['pend'].includes(slot.run.name)) ui.dice = ui.dice && g && g.screen === 'combat' ? ui.dice : null;
  slot.run();
  save();
  draw();
}

// Tapping a part of the enemy (Graphic fights): the attack aimed there, a Block there, or a Clash push.
function zone(z) {
  if (ui.overlay || ui.busy) return;
  const run = view.enemy && view.enemy.zoneRun && view.enemy.zoneRun[z];
  if (!run) return;
  ui.toast = null;
  run();
  save();
  draw();
}

function tap(id) {
  if (ui.busy) return;
  const inRun = !!(g && g.character && g.screen !== 'end');
  if (id === 'close') ui.overlay = null;
  else if (id === 'menu') ui.overlay = ui.overlay === 'menu' ? null : 'menu';
  else if (id === 'compass') ui.overlay = inRun ? 'map' : null;
  else if (id === 'character' || id === 'inventory') ui.overlay = inRun ? id : null;
  else if (['settings', 'journal', 'map', 'help'].includes(id)) ui.overlay = id;
  else if (id === 'save') { save(); ui.overlay = null; ui.toast = 'Game saved.'; setTimeout(() => { ui.toast = null; draw(); }, 1500); }
  else if (id === 'quit') { save(); g = null; ui = freshUi(); }
  else if (id.startsWith('display:')) { settings.display = id.split(':')[1]; write(SETTINGS_KEY, settings); }
  else if (id.startsWith('motion:')) { settings.motion = id.split(':')[1]; write(SETTINGS_KEY, settings); }
  else if (id === 'star') toggleLucky();
  else if (id === 'testxp' && inRun) {
    // Settings → Testing: +10 XP (to try leveling without playing it out).
    const r = gainXp(g.character, 10, 'testing');
    g.character = r.character;
    addLines(r.lines);
    ui.toast = readyToGrow(g.character) ? '+10 XP. You feel ready to grow.' : `+10 XP (${g.character.xp} in all).`;
    save();
    setTimeout(() => { ui.toast = null; draw(); }, 1500);
  }
  else if (id === 'faceTrial') { act.faceTrial(); save(); }
  draw();
}

function input(id, value) {
  if (id === 'name' && g && g.creation) { g.creation.name = value; save(); }
}

function toggleLucky() {
  if (!g) return;
  const open = g.screen === 'combat' ? g.combat.current.fortune.open && !g.combat.pendingClash
    : g.screen === 'trial' ? g.world.trial.fortune.open : false;
  if (open) ui.armed = !ui.armed;
}

function back() {
  if (ui.overlay) { ui.overlay = null; draw(); return; }
  if (!g) return;
  if (g.screen === 'combat' && ui.pending) { ui.pending = null; draw(); return; }
  if (g.screen === 'levelup') {
    const steps = levelUpSteps(g.character, g.levelup);
    const i = steps.indexOf(g.levelup.step || steps[0]);
    if (i > 0) { g.levelup.step = steps[i - 1]; ui.hl = null; save(); draw(); }
    return;
  }
  if (g.screen === 'creation') {
    const order = ['race', 'lucky', 'occupation', 'name'];
    const i = order.indexOf(g.creation.step);
    if (i > 0) { g.creation.step = order[i - 1]; ui.hl = null; draw(); }
    return;
  }
  if (g.screen === 'trial') { g.screen = 'travel'; ui.armed = false; say(['You step back from it for now. You can rest, go round, or come back.']); save(); draw(); }
}

function turnPage(d) {
  if (!g || g.screen !== 'combat' || ui.pending || g.combat.pendingClash || ui.overlay) return;
  const n = pageCount(g.character);
  ui.page = (ui.page + d + n) % n;
  draw();
}

attachKeyboard({ getHold: (d) => (ui.overlay ? null : holds[d]), onPage: turnPage, onBack: back, onLucky: () => { toggleLucky(); draw(); } });
attachSwipes(app, { onPage: turnPage, onBack: back });

// Save once more when the app is closed or hidden (every action already autosaves).
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

// Start on the title screen (Continue offers the saved run).
draw();
