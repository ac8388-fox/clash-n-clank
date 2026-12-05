# 4 Option RPG – Build Spec Slice 2: The Road

Dec 4, 2026 · Anthony Crockett · Copied from the design doc in Claude; that doc is the source of truth until Slice 2 starts.

## Goal and scope

Slice 2 turns one encounter into a short journey: a new character levels from 1 to 3, picks a specialization, walks a bigger road with a working village, a bandit ambush and moral choices, and is treated by people according to how they have behaved.

**Slice 2 adds**

- Leveling to Level 3, with a specialization offer at Level 3
- Ability scaling from attributes, so abilities stay strong as characters grow
- Two new classes: **Rogue** (Agility, lucky) and **Cleric** (Faith), beside the Fighter
- Four hidden reputations (**Renown, Wise Guy, Doubted, Feared**) shaped by moral choices
- A bigger map: the Village (inn, smith, market, guild halls, four people), the Bandit Road, the Old Mill, the Chapel Ruins
- Four new enemy types and one group fight: the bandit ambush
- Coins, buying, selling and repairing gear

**Kept from Slice 1:** every combat rule as built (fixed-target attacks, Block, block-breakers, Retreat, misses, tells, Clank and Clash), trials, travel, Rest and Sleep, the three displays, and autosave.

**Waits for Slice 3, "The War":** a battlefield crossed fight after fight with no Rest, war trials (siege engines, scaling walls, mounting horses), elite enemies, Levels 4 and 5, and the other six classes.

**Added to Slice 1 after this spec was first drafted** (already built or being built; Slice 2 keeps them):

- **Tap to choose.** Testers disliked press-and-hold, so every button commits on a single tap. A tap that is part of a swipe is ignored, and taps are ignored for a moment after a screen changes so one tap never lands twice.
- **Distance.** Close, Approach and Far, with reach per weapon, Shift range (Close in, Back off, Retreat only from Far), enemies that chase, the knight's keep-away step and the werewolf's spring-back. Every new enemy below gets a reach and a chase chance.
- **Lucky number affinity.** 1 Faith, 2 Strength, 3 Wisdom, 4 Agility: lucky attempts with actions of that attribute roll one extra die (never past 7); number 3 also makes Block a lucky attempt. An Explorer picks which attribute its number favors.

## Leveling

A character earns experience (XP) from fights, trials, moral choices and quests, and levels up at the next Rest or Sleep after crossing a threshold. Level 3 is reachable in one careful run of the slice; all numbers are placeholders for playtesting.

| Source | XP |
| --- | --- |
| Win a fight | 10 per enemy |
| Win the bandit ambush | 30, plus 10 for the Captain |
| Pass a trial (any way) | 5 |
| Make a moral choice | 5 |
| Finish a quest | 15 |

| Level | XP needed | Attribute growth | Ability gained |
| --- | --- | --- | --- |
| 1 | 0 | Starting attributes | **Both** Level 1 Base abilities |
| 2 | 30 | +2 Primary, +2 to split between Primary and Secondary | 1 of 2 Minor abilities |
| 3 | 80 | +3 Primary, +3 to split | 1 of 2 Major abilities, **plus** the first upgrade of one Level 1 ability (player's choice) |

- **Leveling up happens out of combat.** Crossing a threshold shows "You feel ready to grow" on the status line; the level-up screen opens at the next Rest or Sleep.
- **Growth adds to the total and the current stamina alike**, so a level-up never refills a drained bar.
- **Both Level 1 abilities from the start.** At Level 3 the player chooses which one gets its first upgrade; the other upgrades at Level 5 (Slice 3).
- **Specialization at Level 3.** If the character's Main or a Minor occupation qualifies, the guild hall offers the specialization (Gladiator, Pugilist, Ninja, Swashbuckler, Prophet, Zealot). Specializing adds its Secondary attribute and switches the Level 3 pick to the specialization's list. Declining keeps the offer open.
- **Every choice is described before it is made:** abilities show their speed, target, damage at the current attributes, and a one-line effect; specializations show their Secondary and what changes.

**Test pacing, not final pacing.** These thresholds are fast on purpose so Level 3 can be tested in one run. In the full game a class level should take roughly **20–40 hours of play**, and characters grow between levels through other means: events, occupation levels, training and permanent items, all of which raise attribute totals, so abilities keep scaling without a class level. Build the XP thresholds as one data table with a **pacing setting** ("test" for this slice, "full" later), so changing the pace never touches the rules.

## Ability scaling

A damaging ability deals its own power plus a share of the character's attribute totals, and each upgrade raises that share and adds the Secondary attribute. Weapons already add 20% of their attribute, so a Base ability starts level with a weapon and pulls ahead with each upgrade.

    damage = power + p × Primary + s × Secondary   (rounded down)

| Ability tier | Primary share (p) | Secondary share (s) |
| --- | --- | --- |
| Base (Level 1) | 20% | 0% |
| First upgrade (Level 3) | 25% | 10% |
| Second upgrade (Level 5, Slice 3) | 30% | 15% |

**Worked examples** (power 2, the default for a "stronger attack"):

- Level 1 Fighter, STR 18, **Crusher**: 2 + 3.6 = **5**
- Level 3 Fighter, STR 30, **Punisher**: 2 + 7.5 + 3 (a base class's Secondary is its Primary) = **12**
- Level 3 Gladiator, STR 30 and WIS 20, **Punisher**: 2 + 7.5 + 2 = **11**

- Then the usual rules apply in order: Advantage or Disadvantage, armor, resist or weak, lucky multipliers. Abilities that multiply (Backstab's double damage) multiply this total.
- **Non-damage effects scale by level:** chances and durations (a TNT's hold, Rebuke's Fear) gain +5% chance or +1 exchange per class level, as each ability lists.
- Each ability's **power** lives in the class data (1 for light tricks, 2 for strong attacks, 3 for Masteries), so tuning never touches the formula.
- Enemies scale the same way with their own attributes, so higher-tier enemies later keep pace.

## New classes: Rogue and Cleric

Character creation offers three classes, Fighter, Rogue and Cleric, so each run can play very differently. Abilities come from *Class Abilities*; this slice uses Levels 1 to 3 and adds the targets and powers below.

| | Fighter | Rogue | Cleric |
| --- | --- | --- | --- |
| Attributes | STR / STR | AGI / AGI, +1 Luck per level | FAI / FAI |
| Plays like | Hits hard, switches weapons | Sets up tricks, strikes the unbalanced | Outlasts, blesses, turns the dead |
| Starting gear | Sword, dagger, light armor | Two daggers, light armor | Mace, holy symbol, medium armor |
| Level 1 (both) | Plan B; Crusher | Dirty Trick; Backstab | Blessing; Rebuke |
| Level 2 (pick 1) | Disrupt or Feint | Hide or Evade | Mend or Ward |
| Level 3 (pick 1) | Retaliate or Press | Poison Blade or Feign Death | Intercession or Hallowed Strike |
| Specializations | Gladiator, Pugilist | Ninja, Swashbuckler | Prophet, Zealot |

**Targets and powers for the new Level 1 abilities**

| Ability | Speed | Target | Power | Notes for this slice |
| --- | --- | --- | --- | --- |
| Dirty Trick | Swift | Legs (a trip) | 1 | Target is Off-Balance |
| Backstab | Swift | Left | 2 | Double damage against an Off-Balance or unaware target, so Dirty Trick then Backstab is the Rogue's combo; the first exchange of a fight the Rogue starts counts as unaware |
| Blessing | Fair | None | none | Gain a TPT of your choice (Pray's is random) |
| Rebuke | Fair | Head | 1 | Undead and spiritual enemies only (the Barrow Knight, ghouls): Fear for 2 exchanges; greyed out against others |

**New weapons** (four attacks each, one per spot, like the sword):

- **Mace** (STR, blunt): Smash → Head (Drawn), Hook → Left, Swing → Right, Knee Breaker → Legs (all Fair). Heavier hits, slower.
- **Two daggers** (AGI): the Slice 1 dagger's four attacks; the Rogue's Plan B equivalent is not needed, since both hands hold the same weapon.

**Decided:** this slice picks the class at character creation, and the guild halls in the Village handle level-ups and specialization offers. The full guild entry from *Core Rules* (20 Natural in the Primary, 20 interest, a final test) waits for a later slice.

## Reputation and moral choices

Every moral choice secretly belongs to one of four reputations, and the player's strongest reputation decides how people greet, price, trust and hire them. The game never names the reputations or labels the options; players only see people react.

| Reputation | Tone (design reference only) | The option type | How people treat you |
| --- | --- | --- | --- |
| **Renown** | Good, commanding, serious (Captain America, Thor) | Take it seriously and resolve it with honor | Trusted: honest quests, fair prices, guards wave you through. Shady doors stay closed |
| **Wise Guy** | Good, highly sarcastic (Iron Man, Spider-Man, a hint of Deadpool) | Make a joke about the situation | Liked: better rumors, small favors, a free drink. Serious people don't take you seriously |
| **Doubted** | Gets results, raises questions (Punisher, Thunderbolts, Deadpool) | Use questionable means | Watched: back-alley deals and secrets open up; guards follow you, some refuse help |
| **Feared** | Not trusted, still fights the bad guys (Suicide Squad, Watchmen, The Boys) | Use force or intimidation, whatever it takes | Given way: threats work and prices drop under pressure; some shops refuse you, allies are scarce |

The references set the tone for writing; the game's own text uses only original characters and lines.

**How a moral choice works**

1. A moral trial or conversation offers **2, 3 or 4** options, each tied to one reputation. The four reputations always *could* be the four options; a scene offers only the ones that fit.
2. **Positions are shuffled** every time, so players choose by what they would do, not by where the button sits. Option text never names the reputation.
3. Dark options are often **tempting**: faster, more loot, a lower requirement, or a fight avoided. Honorable options are often harder or costlier.
4. Options can still be checked by an attribute, like any trial option ("Talk him down" checks WIS); the reputation is separate from the check.

**Scoring**

- Each choice adds **+3** to its reputation. A choice that clearly fits two (a joke that also threatens) adds +2 and +1.
- Recent choices weigh more: every reputation loses **1 point at each Sleep** (never below 0), so a character can change.
- **Standing** = the highest score once any score reaches 6; before that the character is a **Stranger**. A tie goes to the most recent choice.
- The second-highest score flavors lines, for example Renown with Wise Guy second is "the charming hero", Feared with Doubted second is "the one they whisper about".
- The character sheet shows standing only in words people say ("Folk call you honest", "Folk lower their voices when you pass"), never as numbers.

**What each standing changes in this slice**

| | Renown | Wise Guy | Doubted | Feared | Stranger |
| --- | --- | --- | --- | --- | --- |
| Prices at the market and smith | Normal | Normal, one free draught per visit | +10%, but the fence buys stolen goods | −10% by pressure; the smith refuses repairs | Normal |
| Inn | Free Sleep after a finished quest | Best rumors | Watched; rumors cost a coin | Room costs double | Normal |
| Quests offered | The Elder's | The innkeeper's | The fence's | The watch captain's | The Elder's |
| Bandit ambush opening | Bandits challenge you to a duel | Bandits laugh, one leaves | Bandits offer a cut to look away | One bandit flees before the fight | Normal ambush |

## The world

The Village becomes the hub north of the Crossroads, with three new places around it: the Bandit Road, the Old Mill and the Chapel Ruins. The Slice 1 places (Hills, Gorge, Sealed Crypt, Camp) stay as built.

**Map** (new and changed rows; others as in Slice 1)

| Place | Kind | N | E | S | W |
| --- | --- | --- | --- | --- | --- |
| Crossroads | Travel hub | Village | Hills | Gorge | Camp |
| Village | Town | Bandit Road: "Wheel ruts and no travelers" | Old Mill: "A mill wheel that isn't turning" | Crossroads | Chapel Ruins: "A broken bell tower" |
| Bandit Road | Moral choice, then group fight | Camp: "The road runs on, beyond this slice" | Camp | Village | Camp |
| Old Mill | Moral trial | Camp | Camp | Hills: "A goat path down" | Village |
| Chapel Ruins | Moral trial, then fight (ghouls) | Camp | Village | Camp | Camp |
| Hills | Combat (werewolf) | Old Mill: "A goat path up" | Camp | Sealed Crypt, the long way round | Crossroads |

**Moral trials** (positions shuffled on screen; each option still checks an attribute like any trial)

| Trial | Renown | Wise Guy | Doubted | Feared |
| --- | --- | --- | --- | --- |
| **Old Mill**: the miller hoards grain while the village goes hungry; his hired man bars the door | Speak to him plainly about the hungry (WIS 10). He opens the stores | Ask if the rats pay him rent too (FAI 8). He laughs and sells at a fair price | Slip in at night and take what's needed (AGI 10). The village eats; you keep 15 coins | Go through the door and the hired man (STR 12, or fight the Hired Man). The miller gives in, terrified |
| **Chapel Ruins**: a grave robber trapped below the ghouls begs for rescue | Free him and hand him to the watch (STR 10) | Free him with a joke about his career choices (FAI 8), and let him go | Free him for a cut of his loot (AGI 9): +20 coins | Leave him as bait (WIS 9): the ghouls start the fight Off-Balance |
| **Bandit Road**: see the ambush under Enemies | | | | |

**The Village**

| Place | What it does | Cost (placeholder) |
| --- | --- | --- |
| Inn | Rest; Sleep (safe, treats Injured); rumors that hint at an enemy's habits ("The captain always opens high") | Rest 2, Sleep 5, rumor 1 |
| Smith | Repair durability; buy weapons and armor | Repair 1 per point; dagger 15, sword 25, mace 30, medium armor 40 |
| Market | Buy and sell supplies (sells back at half) | Herbal draught 8; Strong draught (20% of every bar) 15; Bandage (clears Bruised) 6; Smelling salts (clears Dazed) 6 |
| Guild halls | Fighter, Rogue and Cleric halls: level up, specialization offers, ability descriptions | Free |

**People** (each greets, prices and offers quests by the player's standing; lines are written fresh for every standing)

- **Elder Maren**: serious and proud; offers *Clear the Road* to Renown or a Stranger.
- **Tobin, the innkeeper**: always joking; offers *Quiet the Chapel* to a Wise Guy.
- **Sable, the fence**: knows everyone's secrets; offers the same quests to the Doubted, for more coin and fewer questions.
- **Captain Holt of the watch**: wants the road safe by any means; offers them to the Feared, asking for "an example".

**Coins:** a new character starts with 20. Bandits drop 5 to 10, the Captain 25, ghouls nothing; a werewolf pelt sells for 10. Quests pay 30.

## Enemies and the bandit ambush

Four new enemy types join the werewolf and the Barrow Knight, and the bandits meet the player as one group fight: four enemies in a row with no Rest between them. All numbers are placeholders for the simulator to tune.

| Enemy | Where | Stamina | Weapon (speed) | Block-breaker | Notes |
| --- | --- | --- | --- | --- | --- |
| Cutthroat | Bandit Road | 10 | Twin knives (Swift, AGI) | Sand in the Eyes: Head, Swift, also Dazed | Fast and tricky; feints often |
| Brute | Bandit Road; the Old Mill's hired man | 14 | Club (Drawn, STR) | Overhead Slam: Head, Drawn, +2 damage | Slow, heavy hits; light armor |
| Bandit Captain | Bandit Road, last | 18 | Sword and shield (Fair, STR) | Shield Rush: Left, Fair; hard, can Clank | Learns: guards the spot you hit most, like the knight |
| Ghoul | Chapel Ruins, two in a row | 11 | Claws and bite (Swift, AGI; natural) | Lunge: Legs, Swift | Undead: Rebuke works; weak to Faith damage (×2) |

**Group fight rules**

1. Enemies come **one after another**; the next steps in when the last falls. The name tag shows "2 of 4".
2. **No Rest or Sleep** until the group is beaten. Between enemies the player gets **one breather action**: use an item or Pray, with no enemy turn.
3. **Combat fatigue** is applied once, at the end of the whole group, for every action used.
4. **Retreat** leaves the whole ambush. Fallen bandits stay fallen; the rest regroup and recover at the next Sleep.
5. XP and coins are paid per enemy, plus the group bonus for finishing.

**The ambush opening: a moral choice** (positions shuffled; the option matching the player's standing costs 2 less)

| Reputation | Option | Check | Result |
| --- | --- | --- | --- |
| Renown | "Face me alone, Captain." | FAI 10 | A duel with the Captain only; if you win, the rest scatter |
| Wise Guy | "Does the toll come with a receipt?" | FAI 8 | The Cutthroat laughs and walks off: one fewer enemy |
| Doubted | Slip the Brute 10 coins to switch sides | WIS 10 | The Brute fights the Captain first; the Captain starts at half stamina |
| Feared | Drag the first one down and make an example of him | STR 12 | The Cutthroat flees; the Brute starts Feared for 2 exchanges |

Falling short follows the trial rules (through, with that bar at 0 and a TNT, and the full ambush); a Lucky-only option needs a lucky attempt. Choosing no option (holding Fight) starts the full ambush with no reputation change.

**Balance targets** (realistic simulated players, like Slice 1): single enemies as in Slice 1; the full ambush, attentive player wins 65–75% and new player 25–40%; the duel option about as hard as the knight.

## Build steps and Done checklist

Slice 2 is built in six steps, each saved to the main branch and checked on a phone before the next. Claude Code stops after each step.

| Step | Builds | Check on the phone |
| --- | --- | --- |
| 1 | XP, levels 1–3, attribute growth, the level-up screen, ability scaling | Gain XP, level up at a Rest, see Crusher's damage rise |
| 2 | Rogue and Cleric: abilities, targets, the mace and twin daggers, class choice at creation | Play one fight as each class; Dirty Trick then Backstab doubles damage |
| 3 | Reputation: scores, standing, shuffled options, moral trial screens | Make dark and honorable choices; the character sheet's wording changes |
| 4 | The Village, coins, inn, smith, market, guild halls, four people, quests, the new map | Buy, sell, repair; people greet you differently by standing |
| 5 | New enemies, the Old Mill and Chapel Ruins, the bandit ambush group fight | Clear the ambush with each opening option |
| 6 | Full loop, simulator re-tune, Done checklist | Play from the title screen to Level 3 twice, with different classes and standings |

**Done checklist**

- [ ] Earn XP from fights, trials, moral choices and quests; level up at a Rest or Sleep to Levels 2 and 3
- [ ] Every class starts with both Level 1 abilities; Level 2 and 3 picks are described before choosing; at Level 3 choose which Level 1 ability upgrades
- [ ] Ability damage follows the scaling table, and the button shows the current number
- [ ] A qualifying occupation brings a specialization offer at Level 3 in the guild hall
- [ ] Rogue and Cleric are playable from creation, each with four attacks per weapon and their Level 1–3 abilities
- [ ] Moral choices offer 2–4 options in shuffled positions; scores, decay at Sleep, and standing work as described; the game never names a reputation
- [ ] Each standing changes prices, the inn, quests and the ambush opening as in the table
- [ ] The Village works: inn, smith, market, guild halls, four people, two quests, coins
- [ ] The Old Mill and Chapel Ruins moral trials work with every option
- [ ] The bandit ambush runs four enemies in a row with one breather action between, no Rest, and Retreat leaves the whole group
- [ ] Cutthroat, Brute, Bandit Captain and Ghoul each have a pattern, feints and a block-breaker; Rebuke works on undead only
- [ ] Simulator targets hold for every enemy and for the full ambush
- [ ] All three displays, autosave and Continue still work

**Decisions**

- **New art in the current style: done.** Every new enemy (Cutthroat, Brute, Bandit Captain, Ghoul) and place (Village, Bandit Road, Old Mill, Chapel Ruins) has pictures in both the house and full-color styles, made the same way as the werewolf and the knight. They are in `assets/` as `<name>.png`, `<name>@2x.png`, `<name>-sprite@2x.png` and `<name>-bg@2x.png` (enemy art names: `cutthroat`, `brute`, `bandit-captain`, `ghoul`; places: `village`, `bandit-road`, `old-mill`, `chapel-ruins`), and the enemies' sprite boxes and hit zones are in `data/enemyArt.js`.
- **Class entry:** chosen at character creation in this slice (above).
