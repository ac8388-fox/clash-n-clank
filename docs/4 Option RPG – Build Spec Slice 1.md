# 4 Option RPG – Build Spec: Slice 1

Oct 30, 2026 · @Anthony Crockett

## Goal and scope

Slice 1 is the smallest playable loop that proves the game: create a character, travel between events, pass a trial, fight with directional prediction, and recover at camp. Everything else plugs into this loop later.

This spec is for building, not designing: where *Core Rules* or *Class Abilities* leave a number open, the value here is the one to code now, and playtesting will tune it. Slice numbers use a smaller scale than the final game so fights stay short.

**The slice loop**

1. Title screen, then character creation.
2. Start at the Crossroads in the Morning.
3. Travel to the Gorge (trial), the Sealed Crypt (trial, then a Barrow Knight fight; also reachable the long way round from the Hills), the Hills (werewolf fight), and the Village (safe Sleep).
4. Camp or Sleep to recover.
5. The slice ends when both enemies are defeated, or the character is defeated.

## Tech approach

Plain HTML, CSS, and JavaScript with no build step or dependencies, mobile-first at 390 × 844 and playable on desktop; it can be wrapped with Capacitor later.

**Files**

| File | Holds |
| --- | --- |
| `index.html` | One page with the screen root |
| `style.css` | Black, white, and blue theme; VT323 font (bundled, with a monospace fallback) |
| `data/*.js` | Races, occupations, weapons, armor, abilities, traits, enemies, events, as plain objects |
| `engine/state.js` | The game state and save / load |
| `engine/rules.js` | Luck, damage, overflow, fatigue, Rest and Sleep |
| `engine/combat.js` | The exchange loop, speed, Clank and Clash, prediction, conditions |
| `engine/trial.js` | Trial checks and lucky attempts |
| `ui/*.js` | Screens: title, creation, event, combat, travel, menu, character, inventory |

**Principles**

- One `state` object is the single source of truth; screens only read it and call engine functions.
- Engine functions are pure where possible (state in, state out), so rules can be unit-tested without the UI.
- The only randomness is in race and occupation offers, Prayer's TPT, Fortune openings, lucky dice, enemy feints (main move or feint at each pattern step), whether an enemy flinches or guards, whether a tell source works (and which option a tell rules out), which neutral caption it shows, where an enemy's counter aims, which way it goes in a Clash, and whether an attack misses by chance. All of it goes through one seeded random function so a run can be replayed.
- Autosave to local storage after every event and every exchange.
- A **Display** setting switches between the Text and Graphic versions of every screen.

## Game flow and screens

Travel is the hub: every event ends by returning to the travel diamond, and the next event starts the moment a direction is chosen.

&#91;embedded content: slice game loop · travel hub, three event types\]

| Screen | What it does | Mockup |
| --- | --- | --- |
| Title | New Game, Continue, Settings | — |
| Character creation | Pick one of four races, a lucky number, one of four Main occupations, a name; tapping an option shows its details, and tapping it again chooses it | — |
| Travel | Four directions with teasers; a blocked direction becomes Camp | Crossroads |
| Trial | Four attribute options (“Lucky only” when 4 or more short); Fortune opening if one appears; swipe down to leave | Gorge, Sealed Crypt |
| Combat | Diamond carousel, targeting, clues, Clash event, dice overlay | Werewolf, Barrow Knight |
| Camp | Rest or Sleep, results shown | — |
| Menu | Settings (incl. Display), Save Game, Journal, Map (the five places, with the long way round), Help, Quit to Title | Gorge (open) |
| Character | Attributes (stamina / total), Luck, traits, class, occupation; in combat, a plain line such as “Reading the werewolf: good” (good / fair / poor while a tell source is active, or “no tells”) | — |
| Inventory | Ready weapons, pack, armor slots, consumables | — |
| End | Victory or defeat summary, then Title | — |

Mockups: [screen mockups](https://claude.ai/artifact/2pZWKnuAzJGbU8ieVxSMaS). Screens marked — follow the same layout and style.

## Data model

All content is data, and the engine never hard-codes a race, enemy, or event. Attribute order everywhere is STR, AGI, WIS, FAI.

**Character**

```js
{
  name, raceId, luckyNumber,            // 1–4 (Explorer later: 1–2)
  attrs: {
    STR: { natural, class, stamina },   // total = natural + class + gear
    AGI: {...}, WIS: {...}, FAI: {...}
  },
  classId: 'fighter', classLevel: 1, abilities: ['planB'],
  mainOccupation: { id, level }, minorOccupations: [],
  traits: [{ id, kind: 'TPT'|'TNT'|'CPT'|'CNT'|'PPT'|'PNT', source, expires }],
  gear: { ready: [weaponId, weaponId, weaponId], armor: { head, body, hands, legs }, shield },
  pack: [{ itemId, qty }],
  racialReady: true, cooldowns: { abilityId: exchangesLeft }
}
```

**World state**

```js
{ eventId, facing: 'N', timeOfDay: 'Morning'|'Afternoon'|'Evening'|'Night',
  visited: { eventId: true }, eventFlags: { gorgeCrossed: true, cryptOpen: false },
  defeated: { werewolf: false, barrowKnight: false }, seed }
```

**Event**

```js
{ id, kind: 'travel'|'trial'|'combat'|'camp', name, art: 'gorge', text: [...],
  exits: { N: { to, teaser } | { camp: true, teaser }, E, S, W } }
```

**Trial option**

```js
{ dir: 'up'|'right'|'down'|'left', attr: 'FAI', label, requirement: 8,
  success: { text, flags, next }, failure: { text, damage } }
```

**Ability**

```js
{ id, name, speed: 'Drawn'|'Fair'|'Swift', drains: 'STR', cooldown: 2,
  target: 'head'|'left'|'right'|'legs'|'main'|null, effect: 'planB', upgradesTo: ['followUp'] }
// target 'main' = the main attack of the weapon in hand; null = no target (a buff or stance)
```

**Weapon and armor**

```js
{ id, name, reach: 'Close'|'Approach'|'Ranged', speed, tier: 'Light'|'Medium'|'Heavy',
  drains, hands: 1|2, trait, durability: 20,
  attacks: [ { id, name, target: 'head'|'left'|'right'|'legs', speed, damage: 0|-1, main: true } ] }
// a player weapon has four attacks, one per spot; the first (main) is on page 1
{ id, name, slot: 'head'|'body'|'hands'|'legs', weight: 'Light'|'Medium'|'Heavy', durability: 20 }
```

**Enemy**

```js
{ id, name, art, attrs: { STR, AGI, WIS, FAI }, weapons: [...], armor,
  resist: { STR: 0.5 }, weak: { FAI: 2 },   // damage multipliers
  damageBonus: 1,                           // added to every hit it lands
  feintChance: 0.45,                        // how often it feints instead of its main move
  hardHit: 3, flinchChance: 0.1,            // flinch (Block) after a hit this hard
  guardChance: 0.5,                         // Block when the player keeps striking one spot
  breaker: { id: 'pounce', name: 'Pounce', weapon: 'claws', target: 'legs', bonus: 1, cooldown: 3,
             chance: { base: 0.05, afterBlock: 0.3, afterTwoBlocks: 0.7 } },   // its block-breaker
  noRetreat: false,                         // true for a boss fight the player can't Retreat from
  neutralCaptions: ['The werewolf paces, watching you.', ...],   // never give the move away
  luck: 6, clashHabit: 0.9,                 // misses; how often it takes its usual Clash direction
  pattern: [ /* see Enemy patterns */ ] }
```

**Enemy pattern step** (read in order and looping; each step has a main move and feints)

```js
{ when: 'default' | 'afterBlocked' | 'below50',              // optional condition that jumps to this step
  variants: [                                                // [0] is the main move, the rest are feints
    { action: 'attack', weapon: 'claws', target: 'legs', clash: 'legs' },
    { action: 'attack', weapon: 'claws', target: 'left', clash: 'left' } ] }
// Tell sources live on traits, abilities, and items: { tell: 'reverse' | 'narrow' | 'exact' }
```

## Rules engine

These are the formulas and starting numbers to code. Everything is deterministic except the random sources named in the tech approach.

**Advantage without rolls.** Since nothing rolls, Advantage and Disadvantage change outcomes directly:

| Modifier | On an attack | On a Block |
| --- | --- | --- |
| Advantage | +50% damage (round up) | A Block also deals 1 damage back |
| Disadvantage | −50% damage (round down, minimum 1) | A Block only halves the damage |

**Numbers**

| Rule | Slice value |
| --- | --- |
| Starting class | Fighter Level 1 (guild entry is skipped in the slice): +1 STR fixed, +1 free (STR, since Fighter is pure) |
| Starting stamina | Equal to each attribute's total |
| Weapon damage | Light 1, Medium 2, Heavy 3, plus the weapon's attribute total ÷ 5 (STR for heavy and blunt, AGI for finesse and ranged), rounded down |
| Armor | Light 0, Medium −1, Heavy −2 to hits on its slot; minimum 1 damage |
| Resist / weak | Enemy multipliers on damage of that attribute (×0.5 or ×2), applied after armor |
| Overflow | Damage beyond an empty pool moves to the leftmost pool with stamina: STR, AGI, WIS, FAI |
| Empty stamina | While a pool is 0, each action using it lowers that attribute's Natural total by 1, until the next Sleep gives it back (Rest doesn't). The character sheet shows it, e.g. “AGI −2 (until you sleep)” |
| Defeat | All four pools at 0 |
| Luck | \|STR − AGI\| + \|WIS − FAI\| on Natural + Class, plus race modifier and unique gear; never below race starting Luck |
| Tells | None by default. Tells come only from a source: a trait (TPT, CPT, PPT), ability, or item whose data carries `tell: 'reverse' | 'narrow' | 'exact'` (`blocksTells` turns them off). The strongest source is used. Tells are always true: **reverse** rules out one spot (“It's avoiding your legs.”), **narrow** rules out two (“It's going for your head or your left side.”, or “It won't strike…” when the move isn't an attack), **exact** names the move. Slice sources: Focused (TPT from Pray) gives reverse tells for 3 exchanges; Dazed blocks all tells. No Fighter ability reads an opponent (Feint deceives; Bob and Weave predicts to dodge), so none is a source |
| Tell chance | Each exchange the source works with chance 8% + 87% × S(score ÷ 5), where score = (player's current WIS + FAI stamina) − (enemy's) + any `read` bonuses (an Enraged enemy −2) and S is a smooth S-curve from 0 to 1: a big lead works most exchanges, a big deficit only now and then, never always or never. A starting Human Fighter at full stamina (lead 7–8) works about 78–81% of exchanges. Night lowers the tell one step (exact → narrow → reverse → nothing). Rolled with the seeded random function |
| Reading label | With a working source: “good” if it works 70%+ of exchanges, “fair” 40%+, “poor” below; otherwise “no tells”, “no tells at Night”, or “blocked (Dazed)” |
| Block | Block asks no target: it stops every normal attack that exchange, from any direction (halved instead if the blocker is Off-Balance); attacks marked unblockable still get through. A Block that stops (or, Off-Balance, softens) an attack refills 10% of the total of the blocker's lowest bar (by share of its total), rounded up, at least 1, never above the total, even when Blocking several exchanges running. A Block when nothing came (the enemy didn't attack, or its block-breaker got through) still protects but refills nothing. Blocking uses WIS |
| Enemy Blocks | Work the same way: an enemy Block stops every attack the player makes that exchange, and refills 10% of its lowest bar only if it stopped one. It isn't attacking that exchange, so Pray gives two TPTs. Blocks come from pattern moves, a **flinch** (after the player lands a hard hit, with the enemy's flinch chance, never twice running), and a **guard** (when the player attacked the same spot in 2 of their last 3 exchanges, with the enemy's guard chance) |
| Block-breaker | Each enemy has one: a strong (+1 damage), unblockable attack with a 3-exchange cooldown. Werewolf: **Pounce** (claws → Legs, Swift). Knight: **Shield Bash** (shield → Left, Fair; hard, so it can Clank). Used on exchange 0, it is normally ready again on exchange 4; each exchange the player Blocks right after Blocking takes one more off (so two Blocks running make it ready on exchange 3), never below ready. When it is ready the enemy uses it 5% of the time, 30% after the player Blocked, 70% after two Blocks running (instead of its pattern step, which then resumes). The name tag shows “Pounce ready in 2”, or “Pounce ready” in red |
| Fortune opening | Seeded chance per exchange or trial: 5% + Luck%, capped at 50% (Explorer: always) |
| Lucky dice | 1 + 1 per 10 Luck, max 7: d20, d12, d10, d8, d6, d4, d4 |
| Lucky favor | The lucky number favors one attribute (1 Faith, 2 Strength, 3 Wisdom, 4 Agility). A lucky attempt with an action using it rolls one extra die, capped at 7: Pray (FAI), attacks and abilities (their attribute: sword, Plan B, Crusher STR; dagger AGI), Back off and Retreat (AGI), and trial options (their attribute). Items use no attribute, so never get it. Number 3 also lets Block be a lucky attempt: any lucky number and, if the Block stops an attack, it strikes back with the weapon's main attack times the critical multiplier (when in reach); none and it is the usual lucky failure (a free attack, then Off-Balance). An Explorer (not in the slice) picks the favored attribute at creation (`character.luckAttr`) |
| Lucky result | No lucky number: the enemy gets a free Basic Attack and you become Off-Balance. Each lucky number adds ×1 to the multiplier (1 = ×2, 2 = ×3) |
| Cooldowns | Swift 1 exchange, Fair 2, Drawn 3; Mastery and racial ability once per Rest |
| Pray | One random combat TPT (Focused, Emboldened, Steeled, Blessed, Nimble), or two if the enemy took no offensive action |
| Attacks | Every attack and ability has its own target; only Block asks where. Each player weapon has four attacks, one per spot (see Starting gear), each with its own speed and damage; weapons differ by speed and damage, not by which spots they reach. An attack uses the weapon's attribute. Out of reach (the dagger against the knight at Approach), a weapon's attacks show “can't reach” and can't be chosen; Plan B stays usable, so the player can switch back. Fighter abilities: Plan B (and Follow-up, Contingency, Exhauster) use the main attack of the weapon in hand (Sword → Right, Dagger → Left); Crusher (and Punisher, Devastater) comes down on the Head; Disrupt and Despoil hit the Right (the weapon hand); Bash hits the Legs and breaks a Block anywhere; Feint and Deceiver keep their own two-direction choice; Retaliate, Riposte, Press, Intimidate, and Against All Odds have no target of their own |
| Distance | Fights happen at one of three distances: Close, Approach, Far. A fight starts at the enemy's own range (werewolf Close, knight Approach). A weapon reaches its own reach and nearer: dagger, claws, and bite only at Close; sword, greatsword, and shield at Close or Approach; nothing in the slice reaches Far. An attack out of reach can't be chosen (“can't reach”), and an enemy attack out of reach misses. A heavy weapon (the greatsword) is awkward at Close: Disadvantage. The name tag's three boxes show the current distance |
| Shift range | The right button on the last carousel page. Tapping it offers the moves from here: **Close in** (one step nearer; at Far it says Approach) and **Back off** (one step farther); at Far, **Retreat** replaces Back off. A move takes the player's turn (Fair, uses AGI) and happens first, so the enemy's attack that exchange must reach the new distance. **Lucky Back off:** when a Fortune opening shows and the enemy's attack would still reach after the move, an armed Back off rolls the lucky dice: any lucky number and the player slips back unhurt; none and it is a normal move (no extra penalty). Moving draws no counter. Swipe down cancels |
| Chase | When the player is out of its reach, the enemy chases instead of its pattern step: with its chase chance (werewolf 65%, knight 60%) it closes one step and strikes in the same move, with its fastest weapon aimed at any spot (the werewolf's Pounce, when ready, doubles as the leap); otherwise it holds back for the exchange, on guard (a Block, so keeping your distance gives no free hits). Its pattern then resumes where it was |
| Keep away | The knight has the longer weapon and knows it: when the player is closer than its own range (stepped inside to Close), 60% of the time it steps back to Approach as it strikes. The step happens first, so a dagger can't reach it that exchange |
| Spring back | The werewolf uses distance too: at Close with Pounce ready, 15% of the time it leaps back to Approach, crouching, so it can Pounce back in next |
| Retreat | Only from Far (back off to get there; the chase makes that a race). It is free, unless the enemy has an attack that reaches Far: then that attack lands as a free hit (Block doesn't apply, it can't miss) unless a lucky attempt succeeds. The player goes back to the place they came from; the journey takes time like any journey (two parts of the day the long way round). Combat fatigue applies. It isn't a defeat (unless a free hit empties every pool). The enemy stays wounded (`world.wounded`) if the player comes back, until they Sleep; Sleeping lets it recover too (a Rest doesn't). An enemy marked `noRetreat: true` (for future bosses; neither slice enemy is) can't be Retreated from |
| Predictable | Repeating the same action at the same target two exchanges running (the same attack twice; Blocking is left out, its cost is the block-breaker): the enemy's next step is a counter, an attack with its fastest weapon and Advantage, aimed at random |
| Trial check | A clean pass, at no cost, if the attribute's current stamina ≥ the requirement. The gap always uses current stamina, so resting first can shrink it |
| Falling short | Short by 1–3: the player still gets through, but that stamina drops to 0 and they gain a TNT matched to the attribute (STR Winded: no Drawn actions; AGI Bruised: Disadvantage on attacks; WIS Dazed: no tells; FAI Shaken: Disadvantage in Clashes); cleared by Rest (Bruised by Sleep). Steeled ignores the TNT. The options show the cost before the player chooses |
| Lucky only | Short by 4 or more: the option says “Lucky only” (no dashed border) and can be chosen only as a lucky attempt, while a Fortune opening shows. Any lucky number: a clean pass. None: the player does **not** get through; that stamina drops to 0 and they are Injured in that attribute (a CNT, −2 to its total until treated: Sleeping at the Village treats it; Sleeping at a wild Camp does not; the status line shows “Injured (AGI) – sleep at the Village to treat”). The opening is then spent; the player can try another option, or leave (swipe down), rest, and come back. These are the only options that can block the player; the racial ability always passes. The trial text says when an option is Lucky only and that resting first can shrink the gap |
| Lucky attempt in a trial | Any lucky number is a clean pass; none counts as the real gap, the same as without the dice (met: clean; 1–3 short: through, with the TNT; Lucky only: not through, Injured). In combat, a lucky attempt with no lucky number still gives the enemy a free attack and leaves you Off-Balance |
| Combat fatigue | After a fight, each attribute's stamina drops by half the number of actions that used it, rounded up |
| Action attributes | Pray FAI, Attack = the weapon's attribute, Block WIS, abilities their listed attribute. An Item uses no attribute (no fatigue, and it never wears down an empty pool) unless that item says it does; the Item button stays on the left of the diamond |
| Rest | +50% of each total to stamina, clears Rest-cleared TNTs, resets Rest abilities, takes one part of the day |
| Sleep | Evening or Night only: full stamina, clears all TPTs and TNTs, resets everything, wakes in the Morning |
| Travel | Each journey takes one part of the day; the long way round the Gorge takes two |
| Durability | 20 for every item; −1 per Clank, Block, or hit taken; broken at 0 |
| Situational misses | An attack always misses when the attacker is Off-Balance, the target is out of reach (a Close weapon against a foe at Approach; in the slice the fighting distance is the enemy's range: werewolf Close, barrow knight Approach), or the target shifted position this exchange with a move at least as fast as the attack (the werewolf's sidestepping feint at step 3) |
| Miss chance | Attacker's (current AGI stamina + Luck) against the defender's: defender ahead → 3% + 1.2% per point; level → 3%; attacker ahead → 2%; Enraged +8%; never above 20%. Enemies use their own Luck (werewolf 6, barrow knight 6). A successful lucky attempt never misses; Fortune's Favor turns one miss per Rest into a hit |
| Off-Balance | One exchange: attacks miss, Blocks have Disadvantage |

## Combat resolution

Each exchange runs the same eight steps, in this order.

1. **Enemy commits.** Work out the possible steps: the current pattern step (or a step whose `when` condition is true), a counter if the player repeated themselves, a flinch after a hard hit, or a guard on a spot the player keeps striking. Pick one, then its main move or a feint, with the seeded random function. Its action, weapon, and target are fixed before the player chooses.
2. **Tells.** The caption is always one of the enemy's neutral captions (they don't depend on the move). If the player has a tell source, it works with the chance from the WIS + FAI comparison; Night lowers it a step; a working tell shows as a chip and a line in the narrative. Roll for a Fortune opening.
3. **Player chooses.** Action (Pray, one of the weapon's attacks, Block, Item, or an ability from the carousel). Every attack and ability has its own target; Block asks no target. Tapping the Fortune star, then tapping the action, attaches a lucky attempt when an opening is showing.
4. **Order by speed.** Basic Attacks use the weapon's speed and abilities their listed speed; Hindered and Speed advantage shift one tier. The slower side takes Disadvantage.
5. **Attacks meet.** Two attacks meet when their speeds are equal or one step apart (Swift and Fair, Fair and Drawn); Swift and Drawn never meet. When they meet: opposite labels (Left vs Right) Clank, so neither deals damage and both become Off-Balance, but only if both are hard weapons (blades, hafts, gauntlets, shields); if either is a natural weapon (claws, bites, fists, hand wraps) there is no interaction. The same label (Left vs Left, Head vs Head, Legs vs Legs) starts a Clash with any weapons. Head vs Legs, or a side vs a height, don't interact. In the slice the sword (Fair) meets claws (Swift), bites (Fair), and the greatsword (Drawn); the dagger (Swift) meets claws and bites but never the greatsword.
6. **Clash event**, if triggered. The enemy's Clash direction usually comes from the move it committed to (its Clash habit: werewolf 90%, barrow knight 94%); otherwise it goes one of the other three ways, by the seeded random function. No clue about the direction unless a tell source gives one (same rule and strengths, e.g. “In the Clash it won't go low, at your legs.”); the player picks a direction. The winner's attack lands with its normal damage (weapon, bonus attribute, Advantage or Disadvantage, armor, resist or weak, lucky multipliers, abilities such as Crusher, and traits such as Blessed), can't be Blocked, and can't miss; the loser's attack does not land. Then the winner gets Advantage on their next attack and the loser becomes Off-Balance. Same for the player and enemies.
7. **Resolve.** In speed order: Blocks covering the attacked target stop the hit; then an attack that isn't Blocked can miss (situational misses first, then the miss chance, rolled with the seeded random function; shown as "Your sword swings wide."); anything else deals damage (weapon tier + attribute bonus, then Advantage or Disadvantage, armor, resist or weak, overflow). A hit carrying a Stagger cancels a slower action that hasn't resolved. Apply TPTs, TNTs, and lucky multipliers or penalties.
8. **Clean up.** Tick cooldowns, clear one-exchange conditions (Off-Balance, Hindered), advance the enemy's pattern, autosave, and check for defeat.

After the fight, apply combat fatigue, durability loss, and rewards, then return to Travel.

## Slice content

Five events, two trials, two enemies, and one class are enough to exercise every system in the loop.

**Character creation**

- Four races offered at random from all nine, using the race table in *Core Rules*.
- Lucky number: the player picks 1 to 4; each favors an attribute (see Lucky favor).
- Four Main occupations offered at random from all 28. In the slice they are shown on the character sheet only; occupation abilities come later.
- Class: Fighter Level 1, starting with both Level 1 abilities, Plan B and Crusher (every class starts with both Base abilities; *Class Abilities* → Class system rules). There is no ability step.
- **Every choice is described before it is made.** Tapping an option highlights it and shows its details in the scene area above the buttons; tapping the highlighted option chooses it. Long details scroll (“▼ more”). The first option starts highlighted, so one tap on it chooses it.
  - Race: its four starting attributes, Luck and lucky dice, its racial ability in one line (and what it does in this slice), its strengths and weaknesses in plain words (attributes of 9 or more and 3 or less, and what they are for), and its permanent good and bad traits (their effects come later).
  - Lucky number: one line on what it favors, e.g. “Lucky number 2 — Strength: lucky Strength actions and trials roll one more die.” (and, for 3, that Block can be a lucky attempt), plus how lucky dice work and whether the attribute suits the chosen race. The buttons show the attribute (Faith, Strength, Wisdom, Agility).
  - Trade: its attribute, its Level 1 ability in one line from *Core Rules* → Occupations, marked “(coming later)”, and the specializations it unlocks at Level 3 (from *Class Abilities*), e.g. “Unlocks at Level 3: Gladiator (Fighter)”, or “no specialization yet”.
- **Racial ability, slice version:** in trials, it replaces the weakest option and succeeds automatically, then waits for a Rest. Racial abilities in combat come later.

**Starting gear**

| Item | Details |
| --- | --- |
| Sword | Approach, Medium, drains STR, sharp. Attacks: **Slash → Right** (main, Fair), Backhand → Left (Fair), Thrust → Head (Swift, 1 less damage), Low Cut → Legs (Fair) |
| Dagger | Close, Light (each hit 1 less than the sword's), drains AGI, sharp, throwable. Attacks, all Swift: **Stab → Left** (main), Slash → Right, Jab → Head (1 less again), Hamstring → Legs |
| Leather jerkin | Body, Light |
| Herbal draught × 3 | Item action (Fair): every bar +30% of that bar's total, rounded up (at least 1 each), never above the total; +0 only when every bar is full |

**World map**

| Event | Kind | N | E | S | W |
| --- | --- | --- | --- | --- | --- |
| Crossroads (start, Morning) | Travel hub | Village: “Smoke above the trees” | Hills: “A howl from the hills” | Gorge: “A rope bridge sways” | Camp: “West is a sheer drop” |
| Gorge | Trial | Crossroads | Camp | Sealed Crypt (after crossing): “Steps into the dark” | Camp |
| Sealed Crypt | Trial, then combat | Gorge (after crossing; before, Camp: “The bridge, uncrossed, far above”) | Hills, the long way round: “The long way round, by the river” (2 journeys) | Camp | Camp |
| Hills | Combat | Camp | Camp | Sealed Crypt, the long way round: “The long way round the gorge” (2 journeys) | Crossroads |
| Village | Camp (safe Sleep) | Camp | Camp | Crossroads | Camp |

**Going round a trial.** The player's position is on the map, so a trial they can't or won't pass never traps them. Every trial screen can be left (swipe down = back) to travel elsewhere. The Gorge has a longer detour: from the Hills, the long way round reaches the Sealed Crypt without crossing the bridge. It takes two journeys (two parts of the day) instead of one, and it passes through the Hills, so it may mean facing the werewolf first. The Map shows it as a dashed road. The Sealed Crypt has no way round (it is a sealed door), but the player can leave, rest, and come back: a Rest brings the racial ability back, and the racial ability always passes, so the slice can always be finished.

Trial options: meeting the requirement is a clean pass; 1–3 short still gets through, at the cost of that attribute's stamina and a TNT; 4 or more short is Lucky only (see “Falling short” and “Lucky only”).

**Trials**

| Trial | Up (FAI) | Right (STR) | Down (WIS) | Left (AGI) |
| --- | --- | --- | --- | --- |
| Gorge | Pray for passage, 8 | Brace the post, 10 | Study the knots, 7 | Dash across, 10 |
| Sealed Crypt | Pray over the seal, 8 | Force the door, 12 | Read the runes, 9 | Pick the lock, 9 |

Opening the crypt starts the Barrow Knight fight at once.

**Enemies**

Stamina, damage, armor, feint, Clash habit, flinch, guard, and block-breaker chances were tuned by simulating 1,200 fights per enemy for each simulated player, starting both at full stamina and after a typical trial (`node tests/balance.js`). Enemy damage was lowered first; the race tables are unchanged.

**Simulated players** (`tests/sim.js`), all a Human Fighter with Plan B and Crusher:

- **Attentive player:** knows only what is on screen. It doesn't know the patterns, but watches every exchange: what the enemy did (the attacks it sees, and Blocks it runs into), which move tended to follow which, and whether the enemy seems to repeat itself every few moves; it uses any tell, avoids repeating itself, and tries each choice in its head with the real rules. It watches the block-breaker's cooldown on the name tag: when it is ready it expects it more the more it has just Blocked, and it counts the cost of Blocking twice running. It makes its best choice about 75% of the time, otherwise its second or third. In a Clash it pushes where their attacks met, unless it has seen the enemy go another way.
- **New player:** doesn't know or study the patterns, and doesn't watch the block-breaker. It mostly attacks (the main attack half the time), Blocks about a quarter of the time, now and then prays, drinks a draught when a bar runs low, and tries an ability when its weapon can't reach.
- **Random buttons:** presses any button it can, mostly on the page in front of it (page 1, the attacks, 70% of the time; the last page, Pray, Item, Block, 20%; the abilities 10%).
- **After a typical trial:** the cheapest Gorge option without the racial ability (Study the knots, WIS 6 against 7): WIS at 0 and Dazed.
- **Fortune openings:** the attentive player takes one on an attack only when it can afford a failure (good odds, a critical that would finish the enemy while it has over a third of its stamina left, or plenty of stamina and at least 20% odds); the new player, about half the time when it is above half stamina.
- None of the simulated players Retreat. They do Shift range: the attentive player weighs it like any other move, the new player steps in when its weapon can't reach, and random buttons sometimes press it.
- For reference, an **expert** who knows every pattern and feint wins 100% against the werewolf and 91–97% against the knight (see Stalling below).

**Difficulty targets** (measured with the realistic players at both starts, prepared and walking in hurt): the attentive player wins 75–85%, about 1 win in 4 a scrape (under 20% of total stamina left), flawless wins (under 10% lost) under 1 in 20; the new player wins 35–55% (the Barrow Knight is the slice's boss: 25–45%); random buttons win 10–25%; fights last 10–20 exchanges. Deaths should still come from poor choices or poor preparation: the three strong draughts stay, and the enemies use distance and hit harder instead. Clashes can be set up by choosing an attack, but shouldn't be an easy win.

**Simulated results** (1,200 fights each; `node tests/balance.js 1200`), prepared (full stamina) / walking in hurt (after a typical trial). Measured at the start of Slice 2, with Crusher on the Slice 2 scaling formula (power 2 + 20% of Strength), the knight's light shield shove, the werewolf springing back more often, and the simulated players taking Fortune openings sensibly:

|  | Werewolf | Barrow Knight (boss) | Target |
| --- | --- | --- | --- |
| **Attentive player wins** | **86% / 85%** | **82% / 72%** | 75–85% |
| Attentive scrapes / flawless | 24% / 16% of wins; flawless 1% / 5% | flawless 3% / 5% | about 25%; under 5% |
| **New player wins** | **40% / 30%** | **37% / 25%** | 35–55% (knight 25–45%) |
| **Random buttons win** | **21% / 13%** | **24% / 17%** | 10–25% |
| Fight length (average) | attentive 20–21, new 20–21, random 13–15 exchanges | attentive 19–23, new 16–18, random 12–14 | 10–20 |

**Known shortfalls.** The werewolf's new player walking in hurt wins 30% (aim 35%) and its fights run about 20–21 exchanges; easing it pushed the attentive player to about 90%. The knight's attentive player walking in hurt wins 72% (aim 75%) and its fights run a little long; a softer knight (Faith 2 as well) gave 88% / 79% attentive, 43% / 30% new, but random buttons won 30% and flawless wins reached 6%. Crusher's lower damage at Level 1 (now no more than a sword swing) is the main reason fights got longer.

**Lucky favor check.** An attentive player who takes every Fortune opening (600 fights per case), with a lucky number that favors its sword (2, Strength) against ones that don't (1 Faith, 4 Agility), wins the same within noise: werewolf 81–83% / 76%, knight 73–76% / 67–69% (prepared / walking in hurt). The extra die doesn't move the difficulty. Taking every opening is a gamble, though: those players win less than ones who never take a lucky attempt (a failure gives the enemy a free attack and leaves you Off-Balance), so openings are worth taking when the stakes suit them, not always.

**Stalling.** Earlier, an expert could drag knight fights to about 41 exchanges by Blocking its slow, predictable swings. With the knight's stamina now lower, expert fights last about 11 exchanges. The cause (after it is Blocked the knight's usual move is a Block of its own) is still there, so it is worth watching if the knight gets tougher again.

|  | Werewolf | Barrow Knight |
| --- | --- | --- |
| STR / AGI / WIS / FAI | 7 / 5 / 2 / 2 | 5 / 3 / 2 / 3 |
| Damage bonus | +1 to every hit | +2 to every hit |
| Hits | Claws 3, Bite 4; Pounce 4 (unblockable) | Greatsword 6; Shield shove 1 (light, a fifth of the time on steps 1, 2 and 4); Shield Bash 5 (unblockable) |
| Block-breaker | Pounce: claws → Legs, Swift, +1, 3-exchange cooldown | Shield Bash: shield → Left, Fair, +1, 3-exchange cooldown |
| Block-breaker chance when ready | 5%; 30% after you Block; 70% after two Blocks running | same |
| Clash habit (goes its pattern's Clash direction) | 90% | 70% |
| Feint chance | 45% | 25% |
| Luck (for misses) | 6 | 6 |
| WIS + FAI (for tells) | 2 + 2 = 4 | 2 + 3 = 5 |
| Neutral captions | “The werewolf paces, watching you.” · “It circles, low and silent.” · “Its breath steams in the cold air.” · “It sways, claws flexing.” | “The knight stands still, blade ready.” · “Its visor gives nothing away.” · “Old armor creaks as it shifts its weight.” · “Dust drifts down around it.” |
| Flinch (a Block) | 10% after a hit of 3 or more | 10% after a hit of 3 or more |
| Guard (a Block) | 50% when you strike one spot in 2 of your last 3 turns | 20% when you strike one spot in 2 of your last 3 turns |
| Range (where its fights start) | Close | Approach |
| Chase (out of its reach, how often it closes in) | 65% (Pounce doubles as its leap) | 60% |
| Distance tactic | Spring back to Pounce: 25% (at Close, Pounce ready) | Keep away: 60% (steps back to Approach when you get inside) |
| Weapons | Claws (Swift, Light, drains AGI): Low Rake → Legs, Left Swipe → Left, Right Swipe → Right, Pounce → Legs; Bite (Fair, Medium, drains STR): Bite → Head, Leg Bite → Legs; both natural: they Clash but never Clank | Greatsword (Drawn, Heavy, drains STR): Overhead → Head, Sweeping Cut → Right, Low Sweep → Legs; Shield (Fair, Light, drains STR): Shield Bash → Left; both hard: they can Clank |
| Armor | None | Medium head, Light body and legs |
| Weak / resist | — | Weak to FAI (×2) |
| Line | “Grrrhh…” | “Turn back.” |

In simulated play the werewolf Blocks in about 1 exchange in 17, and the barrow knight in about 1 in 5 (its step 3 after it is Blocked is a Block). Clanks happen only against the knight (a sword against its greatsword or shield on opposite sides), about once every two fights.

**Enemy patterns** (steps loop in order; a `when` jumps to that step)

Every step has a **main** move and one or two **feints**. The enemy makes the main move unless it feints (45% of the time for the werewolf, 25% for the knight, split evenly between a step's feints). Nothing on screen gives the move away: a player relies on knowing the pattern, plus any tell a source gives (“It's avoiding your legs” at werewolf step 1 means the feint, Claws → Left). Moves marked **Block** stop every attack that exchange: Pray, use an Item, or Block yourself instead.

| Enemy | Step | Main move | Feints |
| --- | --- | --- | --- |
| Werewolf | 1 | Claws → Legs | Claws → Left |
| Werewolf | 2 (after it is Blocked) | Bite → Head | Claws → Right; **Block** |
| Werewolf | 3 | Claws → Right | Bite → Legs; Claws → Left, **sidestepping** (an attack no faster than its claws misses) |
| Werewolf | 4 (the trick) | Bite → Head | Claws → Legs |
| Werewolf | Below half stamina, once | Becomes Enraged: +1 damage, harder to read | — |
| Werewolf | Flinch (after a hard hit) | **Block** | Bite → Head |
| Werewolf | Guard (you keep striking one spot) | **Block** | Claws → Legs |
| Werewolf | Block-breaker (when ready, instead of its step) | **Pounce → Legs** (unblockable) | — |
| Barrow Knight | 1 | Greatsword → Head | Greatsword → Legs |
| Barrow Knight | 2 | Greatsword → Right | Greatsword → Legs |
| Barrow Knight | 3 (after it is Blocked) | **Block** | Greatsword → Legs (it strikes back low) |
| Barrow Knight | 4 (the trick) | Greatsword → Legs | Greatsword → Head |
| Barrow Knight | Flinch (after a hard hit) | **Block** | Greatsword → Head |
| Barrow Knight | Guard (you keep striking one spot) | **Block** | Greatsword → Head |
| Barrow Knight | Block-breaker (when ready, instead of its step) | **Shield Bash → Left** (unblockable) | — |
| Any enemy | Counter (after the player uses the same attack two exchanges running) | Fastest weapon with Advantage, aimed at random (never at a target the player has been Blocking) | — |

Both tricks are learnable: the werewolf's fourth step bites at the head where its claws usually go low, and the knight's fourth swing goes for the legs where its first comes down on the head. Nothing on screen marks them, so only counting the steps gives them away.

## Interface implementation

Build the screens to match the mockups exactly; this lists the parts and behaviors the mockups can't show.

**Layout (both versions)**

- The screen root is 390 × 844, scaled to fit the device, with safe-area padding at top and bottom.
- Top bar: compass (top left; facing letter outside combat), four stamina bars or `stamina/total` numbers in the order STR, AGI, WIS, FAI, and the menu (top right).
- Diamond: top button under the top bar, side buttons flush to the screen edges and centered between top and bottom, bottom button above the corner buttons.
- Corner buttons: character (bottom left), inventory (bottom right).
- Graphic version: the scene image fills the screen behind everything, drawn with `image-rendering: pixelated`; buttons sit on a dark backing. Text version: narrative above and below the side buttons, prompt between them.
- Four colors only: black, white, sky blue `#5BC8F5`, and red \`#E5383B\`. Light always comes from the upper left: white highlights on top and left edges, and the sky-blue shadow offset down and to the right (CSS `box-shadow: 3px 3px 0`). No text gets the shadow; only outlines, icons, and borders do. Red marks danger and heat: enemy names, enemy eyes, blood, fire, and damage numbers.

**Controls**

| Input | Mobile | Desktop |
| --- | --- | --- |
| Choose an option | A single tap (in character creation: tap to read an option, tap it again to choose). A touch that moves more than a few pixels is a swipe, not a tap, and taps are ignored for 0.3 seconds after the screen changes, so one tap never lands twice | Click, or press an arrow key / WASD |
| Page the carousel (combat) | Swipe left or right | Q / E or mouse wheel |
| Back or cancel | Swipe down | Backspace or Esc |
| Lucky attempt (when an opening shows) | Tap the glowing Fortune star to arm it, then tap the action | Click the star (or press L), then choose the action |
| Details (reserved) | Swipe up | — |

**Carousel:** page 1 (it opens first) is the weapon's four attacks, each on the side it hits: Thrust (up, Head), Backhand (left), Slash (right), Low Cut (down, Legs); with the dagger, Jab, Stab, Slash, Hamstring. The middle pages are the abilities, four at a time in learning order, each on the side it hits where that side is free. The **last** page, however many ability pages there are, is Pray (up), Item (left), Block (down), and Shift range on the right (see Shift range). The carousel wraps around both ways: past the last page is page 1, and back from page 1 is the last page, so from page 1 one swipe back reaches Pray / Item / Block and one swipe forward the abilities. The page dots show the wrap: a loop mark, then the last page's dot (a diamond) just left of page 1's dot, then the ability pages. Every attack button shows where it hits and its speed; out of reach it says “can't reach” and is greyed out. Spent abilities stay in place, grayed out, showing their reset. Block asks no target. A single tap chooses; a swipe is not a tap, and taps are ignored for 0.3 seconds after the screen changes (`TAP_GUARD_MS` in `ui/settings.js`), so a double tap does nothing extra.

**Feedback**

- Exchange results print as one or two short lines in the narrative (“Your sword bites its leg. −3 AGI.”), then the bars animate.
- A Clash opens a full-screen “CLASH” prompt with clues and the four directions.
- Lucky dice tumble in a row at the bottom of the scene, and a matching lucky number glows blue.
- The Fortune opening is a small glowing star beside the enemy name plus a hint line.

**Art:** reuse the mockup scenes (Gorge, Crypt, Crossroads, Werewolf, Barrow Knight) as 195 × 422 PNGs shown at 2×. The Village and Hills can reuse the Crossroads art until they have their own.

**The enemy in Graphic fights.** Each enemy is drawn as two layers: the fight background without the enemy (`<art>-bg@2x.png`) and the enemy alone on a transparent background (`<art>-sprite@2x.png`). `data/enemyArt.js` gives where the sprite sits on the 390 × 844 screen and its four zones (head, left, right, legs, as fractions of the sprite; left and right are the screen's, matching the Left and Right buttons). The combined pictures (`werewolf@2x.png`, `barrow-knight@2x.png`) stay for screens outside the fight. The Text display is unchanged.

- **The enemy is the target.** Tapping a part of the enemy strikes it there with the weapon's attack aimed at that spot. In a Clash the four zones are outlined in sky blue and tapping one chooses that direction. (Block asks no target, so it has no zone.)
- **Results land on the zones:** damage floats up in red from the zone hit, “MISS” where an attack missed, and a shield mark with a sky-blue flash where the enemy Blocked.
- **Tells show on the art as well as in the text:** a reverse tell dims its zone and labels it “safe”; a narrowing tell dims the two zones it rules out (an exact tell, the three).
- **The fight reacts:** a hit flashes the enemy white, then it recoils away from the zone hit. A Clank throws sparks where the weapons meet and shakes the scene. A Clash flashes the whole screen before the CLASH prompt; afterwards the winner's hit shows on the loser's zone. When the enemy hits the player, the screen edge on that side flashes red (top for head, left, right, bottom for legs) with the damage beside it; a player's Block flashes that edge sky blue with a shield. The sprite darkens as the enemy's stamina drops; an Enraged werewolf pulses red and shakes slightly; a defeated enemy sinks and fades out before the fight closes.
- **Effect rules:** every effect lasts about half a second or less; the house style keeps to black, white, sky blue, and red (full color may use warmer sparks); no shadow on text. **Settings → Motion → Reduce motion** turns off shakes, recoils, and the sink (the defeated enemy just fades); flashes and numbers stay. It starts on when the device asks for reduced motion.
- The fight engine reports each exchange's events (hit, miss, Block, Clank, Clash and its result, Enraged, victory, defeat; each with its zone) alongside the result lines; the effects only draw them and never change the rules.

## Build steps and how to check them

Build in five steps, and make every step end in something that can be opened and tried on a phone, so it can be checked without reading code.

| Step | Ask the tool to build | How to check it |
| --- | --- | --- |
| 1. Rules | A calculator page: pick a race and see its attributes, Luck, and number of lucky dice | Compare with the race table in *Core Rules*: a Halfling shows 12 Luck and 2 dice, a Dragon 4 Luck and 1 die, a Human 6 Luck and 1 die |
| 2. Combat | A practice fight against the werewolf, with a restart button | Its clues follow the pattern table: when its eyes drop to your legs, it usually attacks your legs (Blocking Legs stops the hit) but sometimes feints. A fight lasts a few minutes, not seconds and not forever |
| 3. Trials and travel | The Crossroads with working directions, plus the Gorge and Crypt trials | Every direction leads somewhere and West becomes Camp; the time of day changes with each journey; a failed trial drains the attribute that was tried |
| 4. Screens | Every screen styled like the mockups | Side by side with the mockups on a phone: buttons, corners, top bar, and colors match, and the Display setting switches Text and Graphic |
| 5. Full slice | The whole loop from the title screen: character creation, travel, trials (with Lucky only and the way round), fights, Camp, the end screen, and autosave | Tick every item in the done checklist below |

**At the end of every step, ask the tool:**

- “What did you build, what did you test, and did anything not match the spec?”
- “How do I open this on my phone?”

Then bring its answer, or a screenshot, back to the design chat to check against this spec. Something that just feels wrong (“the fight feels unfair”) is worth reporting too; it's either a bug or a number to tune.

## Done checklist and out of scope

Slice 1 is done when a new player can finish the loop on a phone without help, and every item below works.

- [ ] Create a character from four random races and four random occupations, with a lucky number, in four steps (race, lucky number, trade, name); every option is described before it is chosen (tap to read, tap again to choose); the Fighter starts with both Plan B and Crusher
- [ ] Starting Luck and dice count match the race table
- [ ] Travel from the Crossroads in all four directions, including Camp for the blocked West, with time advancing each journey
- [ ] Get through both trials both ways: a clean pass when the requirement is met, and falling 1–3 short (that stamina to 0, plus a TNT); an option 4 or more short says “Lucky only” and can be tried only with a lucky attempt (success: a clean pass; failure: not through, that stamina to 0, and Injured); Sleeping at the Village treats Injured, a wild Camp doesn't; a failed lucky attempt counts as the real gap; the racial ability replaces the weakest option and always passes
- [ ] Every trial screen can be left (swipe down); the long way round (Hills ↔ Sealed Crypt, two journeys) reaches the Crypt without crossing the Gorge and shows on the Map; the slice can always be finished, even when every Gorge option is Lucky only
- [ ] Fight the werewolf and the Barrow Knight using the exchange loop, with neutral captions (and tells when a source gives them)
- [ ] No tells by default: captions are neutral and don't give the move away; tells come only from a source (Focused from Pray gives reverse tells for 3 exchanges; Dazed blocks them); tells are always true and say what the enemy won't do; the WIS + FAI comparison sets how often a source works; Night lowers a tell one step; Clashes follow the same rule
- [ ] The character screen shows “Reading the <enemy>: …” in combat (good / fair / poor with a source, otherwise no tells)
- [ ] Enemies sometimes feint instead of their main move
- [ ] Every button commits on a single tap (no hold, no fill bar), in fights, trials, travel, creation, and menus; a touch that turns into a swipe is not a tap; taps are ignored for about 0.3 seconds after a screen changes, so one tap never lands twice
- [ ] Block always works: it asks no target and stops every normal attack that exchange; when it actually stops an attack it refills 10% of the lowest bar (by share), even several exchanges running, and when nothing came it refills nothing; enemy Blocks work the same way (they stop every attack you make that exchange, and refill only if they stopped one); Blocks have their own clues; both enemies Block more when you keep striking one spot
- [ ] Each enemy has a block-breaker (Pounce: Legs, Swift; Shield Bash: Left, Fair): strong, unblockable, 3-exchange cooldown (used on exchange 0, ready on 4; two Blocks running make it ready one exchange early, never below ready); more likely after you Block; its cooldown shows on the name tag (“Pounce ready in 2”, red when ready)
- [ ] A new Fighter carries three herbal draughts; each refills every bar by 30% of its total (rounded up, at least 1), never above the total
- [ ] Three distances (Close, Approach, Far), shown on the name tag; reach decides what can hit; the greatsword is awkward at Close. Shift range (last page, right) closes in or backs off a step, taking your turn; a lucky Back off (when its attack would still reach) slips away unhurt. Out of its reach the enemy chases (werewolf often, knight less) or holds back. Retreat only from Far: free unless the enemy can reach Far (then a free hit, or lucky to avoid it); back to the place you came from, taking a journey's time; not a defeat; the enemy stays wounded until you Sleep; an enemy can be marked “no retreat” (neither slice enemy is)
- [ ] Every attack and ability has its own target, shown on its button; each weapon covers all four spots, all on page 1, each on the side it hits; abilities on the middle pages; Pray, Item, Block, Shift range on the last page, one swipe back from page 1 (the carousel wraps, and the dots show it); out of reach shows “can't reach”
- [ ] Repeating the same attack two exchanges running draws a counter (Blocking twice running doesn't; its cost is the block-breaker coming round sooner)
- [ ] Clank, Clash, Block, Pray, Item, Plan B and Crusher, and cooldowns all behave as specified
- [ ] Overflow follows STR, AGI, WIS, FAI; defeat at all four pools empty
- [ ] A Fortune opening appears, a lucky attempt rolls the right dice, and both outcomes apply; a lucky attempt with an action using the lucky number's attribute (1 Faith, 2 Strength, 3 Wisdom, 4 Agility) rolls one more die (never past 7), in fights and trials; with 3, Block can be a lucky attempt and a lucky Block hits back
- [ ] Attacks can miss: always when Off-Balance, out of reach, or against a target that shifted first; otherwise by a small chance from AGI stamina + Luck (about 1 in 15, never above 1 in 5; Enraged misses more); a successful lucky attempt never misses; misses show in the result line
- [ ] Paying attention pays: an attentive player (only what is on screen, best choice about 75% of the time) wins about 75–85% of fights, about 1 win in 4 a scrape, flawless wins rarer than 1 in 20; a new player who doesn't know the patterns wins 35–55%; random buttons win 10–25%; fights last about 10–20 exchanges (at both starts, prepared and walking in hurt); Clashes can be set up but aren't an easy win
- [ ] Combat fatigue, Rest, and Sleep update stamina and traits correctly
- [ ] Menu, character sheet, and inventory open from their buttons
- [ ] The Display setting switches between Text and Graphic versions
- [ ] In Graphic fights the enemy is its own layer: tapping a part of the enemy attacks it there (and in a Clash the zones are outlined and pick the direction), results and tells shown on the zones, the fight reacts (flash, recoil, sparks, Clash flash, red edge when you're hit, darkening, Enraged pulse, sinking on defeat), and Reduce motion turns off shakes and recoils
- [ ] Autosave restores the run after the app is closed

**Design note for a later slice: camping is a risk outside safe places.** Resting or Sleeping somewhere unsafe (a wild Camp, not a town like the Village) should carry a small chance of theft (a draught or other pack item goes missing) or of being found by something nearby. It should be predictable and avoidable rather than random punishment: the risk is shown before choosing (“Camp here: exposed”), it rises at Night and near a live enemy, and the player can lower it (sleep in town, keep watch, a Shepherd's Keep Watch, a Mason's Stronghold). As with fights, a loss should follow from a choice the player could have made differently.

**Out of scope for Slice 1:** guild entry and other classes, specializations, occupation abilities and leveling, legacy, the map screen's contents, NPCs and affection, drinks and tolerance, racial abilities in combat, ranged combat (no slice weapon reaches Far), durability repair, and shops.
