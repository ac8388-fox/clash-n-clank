# 4 Option RPG – Core Rules

Oct 29, 2026 · @Anthony Crockett

## World and design principles

The game is a text-first, four-option RPG for mobile (playable on desktop) in a world built on Christian symbolism with a magic overlay. Class abilities live in the companion doc, *4 Option RPG – Class Abilities*.

- **Four choices everywhere:** four races offered at creation, four occupations offered, four directional options, and eventually four variants per race.
- **One Almighty God.** Lesser spiritual beings exist beneath Him, some loyal and some fallen, in the spirit of C.S. Lewis, Brian Godawa, and Michael Heiser. Miracles are prayers God answers, not spells a character owns.
- **Giant-kin enemies** (the Nephilim idea) appear under a name still to be created.
- **Information, not certainty:** attributes and traits improve the clues a player gets, never the correctness of their choice. The single exception is the Prophet's Foretell miracle.
- **Enemies follow learnable patterns, with feints:** each enemy runs through a pattern of moves in order. At every step it usually makes the step's main move, but sometimes feints: it makes a different move instead. Enemies give no tells by default; the narrative describes them in neutral words that don't reveal the next move, so a player relies on knowing the pattern. Tells come only from a source (see **Tells**) and usually say what the enemy won't do. Enemies also Block: some pattern moves are Blocks, an enemy may flinch and Block after it was just hit hard, and it Blocks more readily when the player keeps striking one spot. A Block, the player's or an enemy's, stops every normal attack that exchange and steadies the blocker's lowest bar a little. Every enemy has a block-breaker, a strong unblockable attack on a cooldown, so Blocking is no safe stall. Repeating the same attack two exchanges running draws a counter. Rare titled elites adapt to the player further.

## Attributes, stamina, and Luck

Four attributes (STR, AGI, WIS, FAI) double as stamina, and Luck is calculated from how lopsided they are.

| Direction | Attribute | Trial option | Combat action |
| --- | --- | --- | --- |
| Up | Faith (FAI) | Faith option | Pray |
| Right | Strength (STR) | Strength option | Attack |
| Down | Wisdom (WIS) | Wisdom option | Block |
| Left | Agility (AGI) | Agility option | Item |

The Item button sits on the left, but using an item costs no Agility (or any attribute) unless that item says it does.

**Attribute layers**

| Layer | Source | Counts for Luck | Pair caps apply |
| --- | --- | --- | --- |
| Natural | Race (fixed 24 points), events, permanent items such as a book or rare tonic | Yes | Yes |
| Class | Class level growth | Yes | No |
| Gear | Equipped items | No (unique "lucky" gear adds Luck directly) | No |
| Temporary | Potions, brews, abilities | No | No |

- **Effective** attributes = all layers combined; they set what a character can do now, and they are what stamina draws from.
- **Pair caps:** Natural STR + AGI ≤ 100, and Natural WIS + FAI ≤ 100.

**Stamina**

- Attributes are stamina. Fights drain them by scale and length, settled by the game, never managed swipe by swipe; single-action events can charge per action.
- **Exhausted:** all class and occupation abilities are unusable until any stamina returns. Returning stamina restores only abilities that don't need Rest, Sleep, or Prayer to reset.

**Damage and fatigue** (there is no health pool)

- **Trials and events:** the gap is measured against the attribute's current stamina. Meeting the requirement is a clean pass. Falling a little short (1–3) still gets the player through, but exhausts the attribute attempted (its stamina drops to 0) and leaves a TNT. Falling 4 or more short is **Lucky only**: the option can be tried only as a lucky attempt. Any lucky number is a clean pass; none means the player does not get through, the attribute drops to 0, and they gain a CNT (Injured). These are the only options that can block the player; the racial ability always passes. Since the gap uses current stamina, resting first can shrink it. A trial screen can always be left, and the world never traps the player behind one: there is a way round, or a chance to rest and return.
- **Combat damage:** every weapon and ability carries an attribute, and its hits drain the target's stamina in that attribute, applied as the hits land. If that stamina is already 0, or a hit is bigger than what remains, the excess goes to the leftmost pool that still has stamina, in the order STR, AGI, WIS, FAI, so Faith is always the last to fall. A character is defeated when all four stamina pools reach 0.
- **Combat fatigue:** combat actions cost nothing in the moment. After the fight, stamina drops in proportion to the attributes the character actually used (a mostly-Faith fight drains Faith), on top of any damage taken.
- **Empty stamina:** stamina is the current pool out of the attribute's total (12/36 means 12 stamina of a 36 total). While an attribute's stamina sits at 0, each action using it lowers that total by 1, and the stamina stays at 0. Lost points come off the Natural layer, so Luck recalculates (never below the race floor), and they come back at the next Sleep (not a Rest); the character sheet shows them, e.g. “AGI −2 (until you sleep)”. Using an item costs no attribute unless that item says it does. Stamina refills through Rest, Sleep, Prayer, and items; the total only grows back through events, class levels, and permanent items. Choices after a fight (Rest, Sleep, Prayer, items) matter most.

**Keeping every ability useful**

- **Predictable:** using the same action at the same target two exchanges in a row lets the enemy read your rhythm: its next move is a counter, a fast attack with Advantage aimed where you aren't guarding.
- **Cooldowns:** most abilities recover after one or two exchanges, so none can be used every exchange.
- **Resistances and weaknesses:** enemies resist or are weak to particular attributes (armored soldiers resist STR, spirits resist steel but break under FAI, constructs ignore WIS, beasts are weak to AGI).
- **Fatigue:** a fight fought with one attribute drains that attribute afterward, so spreading actions out keeps a character healthy.

**Luck**

- Luck = |STR − AGI| + |WIS − FAI|, using Natural + Class attributes at full value (never current stamina).
- Plus racial modifiers (Human +6, Dragon −10), unique gear, and the lucky classes (Rogue, Bard, Jester, Explorer).
- Luck never falls below the race's starting Luck.

**Lucky attempts** (the only rolls in the game)

Abilities and combat never roll. Luck adds an optional gamble: when a Fortune opening appears, the player can attach a roll to an action for a Critical, at the risk of a penalty.

- **Fortune openings:** a glowing star and a hint in the scene ("He slips on the wet stone"). They appear more often with higher Luck. The Explorer always has one.
- **Gambling:** tap the glowing Fortune star to arm it, then tap the action (on desktop, click the star or press L, then choose). Without an opening there is no star to arm.
- **Lucky number:** chosen at character creation, 1 to 4 (Explorer: 1 or 2). Each number favors one attribute: **1 Faith, 2 Strength, 3 Wisdom, 4 Agility**. A lucky attempt with any action that uses that attribute rolls one extra lucky die (never past the 7-die maximum): Pray, attacks, abilities, Back off, Retreat, and trial options alike, including future ones. Number 3 also lets Block be a lucky attempt: a lucky Block that stops an attack also hits back. An Explorer, whose number is only 1 or 2, picks which attribute its number favors at creation.
- **Dice:** 1, plus 1 per 10 Luck, to a maximum of 7. Each added die is smaller.

| Dice | Most classes | Explorer |
| --- | --- | --- |
| 1 | d20 (5%) | d20 (5%) |
| 2 | + d12 (13%) | + d12 (13%) |
| 3 | + d10 (22%) | + d10 (22%) |
| 4 | + d8 (31%) | + d8 (31%) |
| 5 | + d6 (43%) | + d6 (43%) |
| 6 | + d4 (57%) | + d4 (57%) |
| 7 (max, Luck 60+) | + d4 (68%) | + coin (79%) |

Percentages are the chance of rolling at least one lucky number.

| Lucky dice rolled | Outcome |
| --- | --- |
| None | The enemy counters and you gain a TNT; in a trial, it counts as if no dice were rolled: a clean pass if the requirement is met, otherwise falling short by the real gap (1–3 short: through, with a TNT; a Lucky-only option, 4+ short: not through, and Injured) |
| 1 | Critical ×2 |
| 2 | Critical ×3 |
| 3 or more | ×4, and so on |

## Races

Nine races each start with 24 Natural points, one racial ability, one permanent positive trait, and one permanent negative trait; four are offered at character creation.

| Race | STR | AGI | WIS | FAI | Luck | Ability | Positive | Negative | Drink tolerance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Halfling | 3 | 12 | 3 | 6 | 12 | Lucky Escape | Pathfinder | Traditionalist | High |
| Goblin | 5 | 12 | 6 | 1 | 12 | Scavenge | Tenacious | Impulsive | Moderate |
| Dwarf | 10 | 6 | 6 | 2 | 8 | Bedrock | Stout | Stubborn | High |
| Elf | 4 | 6 | 4 | 10 | 8 | Elven Grace | Lightfooted | Arrogant | Low |
| Gnome | 3 | 6 | 10 | 5 | 8 | Invent | Precise | Perfectionist | Low |
| Beastborn | 12 | 7 | 2 | 3 | 6 | Beast Fusion | Resilient | Alienated | Varies |
| Human | 6 | 6 | 6 | 6 | 6 (+6 fixed) | Resourceful | Curious | Mortal | Moderate |
| Dragon | 7 | 3 | 12 | 2 | 4 (−10 modifier) | Word of Power | Keen Senses | Greedy | Moderate |
| Ent | 4 | 2 | 8 | 10 | 4 | Entangling Roots | Ancient | Slow | High |

**Racial abilities**

| Race | Ability | In and out of battle |
| --- | --- | --- |
| Human | Resourceful | Use an ordinary item, or a different attribute than normal, to solve a problem it wasn't meant for |
| Dwarf | Bedrock | Become unbreakable for one exchange or one hazard: reduced damage, can't be moved, knocked Off-Balance, or Staggered; hold a ceiling, withstand a flood, anchor a rope |
| Elf | Elven Grace | Act with fluid precision, avoiding a stumble, hazard, or misstep |
| Halfling | Lucky Escape | When an attack or hazard would hit, a chance to slip free entirely |
| Goblin | Scavenge | Grab a usable item mid-fight; turn up extra supplies and overlooked valuables outside it |
| Gnome | Invent | Rig a quick device in battle (trip line, smoke pouch, makeshift shield); build tools for locks, gaps, repairs, and puzzles |
| Beastborn | Beast Fusion | Outside battle, merge with a beast carcass to gain its attributes, traits, or skills, which then apply everywhere |
| Dragon | Word of Power | An ancient word: halt, humble, or scatter weaker creatures; open sealed doors, command old constructs, speak with ancient beings; scales with WIS against the target's WIS or FAI |
| Ent | Entangling Roots | Bind a target so it can't move or change position |

**Rules**

- In trials, the racial ability replaces the character's weakest option for that trial (by effective attributes against the trial's requirements). In combat, it sits in the ability carousel.
- It resets through Rest, Sleep, an item, or a separate ability.
- Ancient (Ent) resists poison, disease, aging, and spiritual effects. Slow (Ent) acts later in fast situations and struggles in timed trials.
- Drink tolerance also shifts with size, habit, traits, and Beast Fusion. Drinks run Buzzed, Tipsy, Drunk, then Blackout.

## Traits

Traits come in three durations, each with a positive and a negative form.

| Duration | Positive | Negative | Removed by |
| --- | --- | --- | --- |
| Temporary | TPT | TNT | Sleep; some also clear with Rest or Prayer, as listed below |
| Chronic | CPT | CNT | Items, abilities, or events that name what they remove |
| Permanent | PPT | PNT | Not removable |

**Injury ladder**

| Severity | Trait | Type | Effect | Removed by |
| --- | --- | --- | --- | --- |
| Light | Bruised | TNT | Disadvantage on attacks with the bruised limb | Sleep |
| Moderate | Injured | CNT | Weakens one attribute or limb | Herbalist, Physician, items, events, or Sleeping somewhere safe such as the Village (not a wild Camp) |
| Severe | Maimed | CNT | Seriously weakens a limb or attribute | Physician's Surgery, or a specific item or event |

**Trait list**

| Trait | Type | Effect | Removed by |
| --- | --- | --- | --- |
| Focused | TPT | Reverse tells (what the enemy won't do) for 3 exchanges | After 3 exchanges, or Sleep |
| Emboldened | TPT | Immune to Fear; Advantage on the next attack | Used, or Sleep |
| Steeled | TPT | The next TNT you would gain is ignored | Used, or Sleep |
| Blessed | TPT | The next hit you take deals 25% less damage | Used, or Sleep |
| Nimble | TPT | Speed advantage on your next position change | Used, or Sleep |
| Well-Fed | TPT | Stamina drains 25% slower | Sleep |
| Winded | TNT | Can't use Drawn actions | Rest |
| Dazed | TNT | No tells at all | Rest |
| Shaken | TNT | Disadvantage in Clashes | Rest or Prayer |
| Hungover | TNT | Disadvantage on Wisdom actions | Rest |
| Fatigued | TNT | Abilities that reset through Rest don't reset | Sleep only |
| Bleeding | TNT | Lose stamina each exchange | Treatment (Herbalist, Physician, bandages), not Rest |
| Sick | CNT | Lose stamina each day; slower recovery | Physician, Herbalist remedies, or items |
| Defiled | CNT | Pray grants no TPT | Prayer at a holy site, Consecrate, or a Cleric |
| Seasoned | CPT | One extra clue against an enemy type you have beaten many times | Rarely lost; only by named events |
| Favored | CPT | A town or guild trusts you: better prices and quicker help | Lost by betraying that town or guild |

**Existing combat TNTs that clear early**

- Fear and Enraged clear with Rest or Prayer.
- Blinded clears with Rest.
- Bruised clears with Sleep, or with Rest plus a remedy.
- Poisoned clears with an antidote or Herbalist's Remedy, or runs its course.
- Burning clears when put out (water, rolling, smothering).

## Occupations

Each character has one Main occupation, chosen at creation from four offered, and up to four Minor occupations picked up through opportunities in play. Occupations level from 0 to 100, and either a Main or a Minor can satisfy a specialization requirement.

| Level | Main occupation gains | Minor slot gains |
| --- | --- | --- |
| 1 | Minor ability | Minor ability |
| 25 | Major ability 1 | — |
| 50 | Major ability 2 | Minor ability upgrade |
| 75 | Major ability 1 upgrade | — |
| 100 | Major ability 2 upgrade and Mastery | Minor ability mastery |

Level 25 abilities work out of combat; Level 50 abilities are mostly out of combat but can carry into battle.

| Occupation | Attr | Minor | Level 25 | Level 50 |
| --- | --- | --- | --- | --- |
| Knight | STR | Rally: steady allies; command respect | Oath of Service: lodging, nobles, protection | Challenge: force a one-on-one duel |
| Mercenary | STR | Size Up: judge a foe; negotiate contracts | Contract: find and negotiate paid work | Hired Blades: NPC fighters join a battle |
| Blacksmith | STR | Mend: restore gear durability | Forge: craft weapons and armor | Temper: permanently improve gear |
| Miner | STR | Stonesense: weak walls, hidden passages | Excavate: tunnels, ore, buried ways | Undermine: trigger a prepared collapse |
| Woodcutter | STR | Fell: chop through doors and shields | Timber: rafts, bridges, shelters | Deadfall: log traps along routes |
| Porter | STR | Heavy Load: carry more; haul allies out | Pack Train: no heavy-carry penalties | Haul: move or hurl massive objects |
| Mason | STR | Fortify: reinforce; raise quick cover | Stonework: build and repair for pay | Stronghold: fortified camp for Rest and Sleep |
| Hunter | AGI | Track: follow trails; read movement | Field Dress: food, hides, carcasses | Stalk: open fights with an ambush |
| Thief | AGI | Pilfer: lift items; snatch mid-fight | Bypass: locks and simple traps | Case: learn a site's guards and exits |
| Courier | AGI | Shortcut: faster routes; quick repositioning | Dispatch: paid deliveries, official access | Outrun: escape or chase down |
| Sailor | AGI | Sea Legs: balance; resist Off-Balance | Navigate: sail, read sea and stars | Ropework: climb, swing, bind |
| Acrobat | AGI | Tumble: leap and climb; evade | Perform: coin, attention, distraction | Ascend: take the high ground |
| Angler | AGI | Cast Line: snag objects; trip foes | Catch: food and rare fish | Net: entangle an opponent |
| Rider | AGI | Mounted: ride; mounted charges | Break: tame and train mounts | Horsemanship: trick riding, mounted evasion |
| Scholar | WIS | Study: research; identify enemy types | Research: libraries, lore, recipes | Expertise: Advantage against a studied foe |
| Merchant | WIS | Barter: better prices; bribes | Trade Route: buy low, sell high | Patronage: fund shops and caravans |
| Alchemist | WIS | Brew: potions; volatile mixtures | Distill: reagents, purify, identify | Concoct: weapon coatings that apply TNTs |
| Scribe | WIS | Decipher: codes and old documents | Counterfeit: passes, letters, seals | Chronicle: spread your reputation |
| Cartographer | WIS | Chart: map routes; read terrain | Survey: make and sell maps | Wayfinding: never lost; find hidden places |
| Physician | WIS | Treat: heal; stabilize a downed ally | Diagnose: diseases, poisons, CNTs | Surgery: remove injury CNTs, including Maim |
| Jeweler | WIS | Appraise: value; armor weak points | Cut: jewelry for trade or affection | Inlay: unique gear, including Luck items |
| Barkeep | FAI | Round on Me: brew drinks; win affection | Hearth: tavern room, rumors, income | Brewmaster: stronger, longer brews |
| Shepherd | FAI | Herd: drive creatures; push foes | Husbandry: raise and heal animals | Keep Watch: no ambushes during Rest or Sleep |
| Acolyte | FAI | Bless: minor blessing; small boost | Sanctuary: refuge at holy places | Consecrate: hallowed ground hinders the fallen |
| Gravedigger | FAI | Last Rites: lay the dead to rest | Exhume: clues and items from graves | Preserve: bodies, food, and carcasses |
| Pilgrim | FAI | Steadfast: less fatigue; holy shelter | Pilgrimage: blessings at holy sites | Fast: go without food; gain a TPT in battle |
| Herbalist | FAI | Forage: herbs and remedies; quick poultice | Remedy: cure TNTs and common poisons | Cultivate: grow rare herbs |
| Augur | FAI | Discern: truth, danger, spiritual presence, deception | Counsel: comfort NPCs and earn trust | Vision: dreams reveal coming danger |

**Legacy (a dead character's occupation)**

- The inherited occupation becomes the new Main and starts at 10% of the predecessor's level.
- **Family Name:** NPCs and guilds tied to it recognize the lineage.
- **Mentored:** double occupation experience until reaching half the predecessor's level.
- **Inherited Trait:** one random CPT the predecessor acquired (skipped if none).
- **Inherited Technique** (predecessor 25+): one Major ability they unlocked, at reduced strength until its normal level.
- **Heirloom Mastery** (predecessor 100): a legacy-only Mastery variant, and the player chooses the Inherited Technique and CPT instead of rolling them.

## Class entry

A character joins a base class by reaching 20 Natural points in its primary attribute and earning 20 interest points at that class's guild, then passing a final test.

| Guild interaction | Interest |
| --- | --- |
| Visit the guild | +1 |
| Ask two questions | +1 |
| Buy class gear (at outsider prices) | +1 |
| Do a menial task | +2 |
| Complete a class event or meaningful interaction | +2 |
| Assist a guild member (the final test) | Grants entry |

- Every town has four class guilds. The player sees interest grow through how the guild treats them, not as a number.
- **Rogue guild:** the player hears it exists but must search for the entrance; asking the wrong person raises suspicion, and rogues trust no one easily.
- **Explorer:** needs 20 Luck instead of a primary attribute and must specialize at Level 3.
- **Specializations** unlock at class Level 3 or later and need a qualifying occupation (Main or Minor). Once offered, an offer stays open unless the player does something to lose it.

## Gear

A weapon sets the speed, reach, and damage of a Basic Attack; armor protects the four targets an attack can strike; abilities keep their own listed speed.

**Weapons**

Damage tiers are placeholders for playtesting: Light 4, Medium 6, Heavy 9. Heavy and blunt weapons add STR ÷ 5 to damage; finesse and ranged weapons add AGI ÷ 5.

| Weapon | Reach | Speed | Damage | Drains | Hands | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Hand wraps | Close | Swift | Light | AGI | Both | Pugilist only; can't Clank |
| Gauntlets | Close | Swift | Light | STR | Both | Can Clank; double as hand armor |
| Dagger | Close | Swift | Light | AGI | One | Sharp; throwable |
| Short blade | Close | Swift | Medium | AGI | One | Sharp; finesse (AGI) |
| Sword | Approach | Fair | Medium | STR | One | Sharp; no wrong-reach penalty at Close |
| Axe | Approach | Fair | Medium | STR | One | Sharp; wears down shields twice as fast |
| Mace | Approach | Fair | Medium | WIS | One | Blunt; Bruises on a hit |
| Spear | Approach | Fair | Medium | AGI | Two | Long: a free attack on anyone closing from Ranged |
| Greatsword | Approach | Drawn | Heavy | STR | Two | Sharp; Off-Balance on a hit |
| Warhammer | Approach | Drawn | Heavy | STR | Two | Blunt; breaks Braced |
| Sling | Ranged | Swift | Light | WIS | One | Blunt; Bruises; stone ammo |
| Throwing knives | Ranged | Swift | Light | AGI | One | Sharp; limited count |
| Bow | Ranged | Fair | Medium | AGI | Two | Arrows; finesse (AGI) |
| Crossbow | Ranged | Drawn | Heavy | STR | Two | Bolts; ignores light armor |

Only blessed or holy weapons drain FAI. Abilities drain by their nature: physical blows STR, quick or precise strikes AGI, mental effects and deception WIS, holy and spiritual effects FAI; anything unclear uses the class's primary.

**Gauntlet variants:** cestus (Light), brass knuckles (Light, Bruises), spiked gauntlets (Medium, Bleeding on a hit), weighted gauntlets (Medium, Off-Balance on a Head hit).

**Wrong reach:** a weapon used from a position it doesn't suit gives the attack a Speed disadvantage. Melee weapons can't attack from Ranged unless thrown.

**Ready weapons:** up to three ready weapons (two at hand or belt, one on the back). Plan B and its upgrades switch between them; reaching anything in the pack takes an Item action.

**Armor**

Armor has four slots that match the attack targets.

| Slot | Protects | Notes |
| --- | --- | --- |
| Head | Head attacks | Heavy helms cost one clue per exchange |
| Body | Left and Right attacks | The most protective slot |
| Hands | Disarms, Bruised hands, Wrench | Gauntlets fill this slot |
| Legs | Leg attacks | Heavy leg armor slows climbing and swimming |

| Weight | Damage reduction | Drawback |
| --- | --- | --- |
| Light | −1 | None |
| Medium | −2 | None |
| Heavy | −3 | Two or more Heavy pieces give position changes a Speed disadvantage; full Heavy can't swim |

**Shields**

| Shield | Hands | Effect |
| --- | --- | --- |
| Buckler | One | A correct Block also gains Speed advantage |
| Round shield | One | Can hold a Guard on one direction |
| Tower shield | One | Can Guard two directions; you are Hindered when changing position |

**Durability, bonuses, and unique gear**

- Every item has durability. It wears with Clanks, Blocks, and hits; at 0 the item is broken until repaired (Blacksmith's Mend and Temper, Engineer's Field Repair). Saboteur's Sunder can break it outright.
- Ordinary gear may carry one effective-attribute bonus from +1 to +5. It never grants Luck.
- **Unique gear** (a named, lucky, or favorite item, including Jeweler's Inlay work) can grant Luck directly. A character can benefit from at most two unique items at a time.

## Combat

Combat is simultaneous action with pauses: time stops, the player reads the enemy and chooses, then both sides act at once, ordered by speed.

**The exchange**

1. Time pauses. The narrative describes the enemy in neutral words that don't give its next move away; a player with a tell source may also get a tell.

**Tells:** by default the enemy gives no tells. Tells come only from a source: an ability, a trait (TPT, CPT, PPT), or an item. Tells are always true, and usually say what the enemy **won't** do, so the guessing comes from what they leave out:

| Source strength | What the tell says | Example |
| --- | --- | --- |
| Reverse (weak) | Rules out one option | "It's avoiding your legs." |
| Narrow (stronger) | Rules out two: two options left | "It's going for your head or your left side." |
| Exact (very strong) | Names the move | "It's going for your legs." |

- **How often a source works:** compare the player's current WIS + FAI stamina with the enemy's. A big lead means the source works most exchanges, a big deficit only now and then; never always and never never. An Enraged enemy is harder to read.
- **Night** lowers a tell one step: exact becomes narrow, narrow becomes reverse, and reverse becomes nothing.
- If a character has several sources, the strongest is used. **Dazed** blocks all tells.
- A player who has learned an enemy's pattern can combine it with a reverse tell to make a good guess (if the pattern says legs or left, and the tell says "It's avoiding your legs," it's going left).
- The character screen shows how well the character is reading the enemy right now: good, fair, or poor (how often their source works), or no tells.
2. The player picks an action (Pray, one of the weapon's attacks, Block, Item, or an ability). Every attack and ability has its own target (Head, Left, Right, or Legs, always from the player's perspective): each weapon has four attacks, one per spot, differing in speed and damage, and the button says where it hits. Block asks no target.
3. Both actions resolve, faster first. A faster attack can stop a slower one only if it carries a trait, such as a Stagger; the slower action takes a disadvantage.

**Block:** stops every normal attack that exchange, from any direction; attacks and abilities marked unblockable still get through. A Block that actually stops an attack steadies the blocker: it refills 10% of the total of their lowest bar (by share of its total), rounded up, at least 1, even when Blocking several exchanges running. A Block when nothing came still protects but refills nothing. Enemy Blocks work the same way.

**Block-breaker:** every enemy has one strong, unblockable attack with a cooldown (3 exchanges in the slice: used on exchange 0, it is ready again on exchange 4). Each exchange the player Blocks right after Blocking takes one more exchange off its cooldown (never below ready), and the enemy is more likely to use it when it is ready and the player has been Blocking. Its cooldown shows on the enemy's name tag. Blocking doesn't draw a counter; the block-breaker is its cost.

**Distance and Shift range:** fights happen at Close, Approach, or Far. A weapon reaches its own range and nearer; out of reach, an attack can't be made, and an enemy's misses. Heavy weapons are awkward at Close (Disadvantage). Shift range (the last carousel page) closes in or backs off one step and takes the player's turn; it happens first, so the enemy's attack must reach the new distance. When a Fortune opening shows and the enemy's attack would still reach, Back off can be a lucky attempt: any lucky number and the player slips back unhurt. When the player is out of its reach, an enemy chases (closes a step and strikes) or holds back, by how quick it is.

**Retreat:** only from Far range. It is free, unless the enemy has an attack that reaches Far; then that attack lands as the player goes unless a lucky attempt succeeds. The player goes back to the place they came from (the journey takes time like any journey). It isn't a defeat. The enemy stays wounded if the player comes back, until the player Sleeps; Sleeping lets it recover too. Some enemies (bosses) allow no retreat.

**Pray:** gain one random combat TPT, or two if the enemy didn't attack or use an offensive item or ability that exchange.

**Speed:** Drawn (slow) → Fair (normal) → Swift (fast).

**Positions:** Close (fists, daggers), Approach (most melee), Ranged (bows, thrown weapons). Each weapon has a reach it suits.

**When attacks meet** (player's perspective)

Two attacks meet when their speeds are equal or one step apart (Swift and Fair, or Fair and Drawn). Swift and Drawn never meet: both simply resolve by speed.

| Player | Enemy | Result |
| --- | --- | --- |
| Left | Right, or Right / Left | Clank, if both are hard weapons: no damage; both gain a fitting TNT. If either is a natural weapon: no interaction |
| Left | Left, or Right / Right | Clash event (any weapons) |
| Head | Head, or Legs / Legs | Clash event (any weapons) |
| Head | Legs, or a height against a side | No interaction; both resolve by speed |

**Only hard weapons Clank.** A Clank is metal meeting metal: blades, hafts, gauntlets, and shields can Clank. Natural weapons (claws, bites, fists, hand wraps) never Clank, so a Pugilist without gauntlets can't Clank. Clashes work with natural weapons too.

**Misses:** an attack that isn't Blocked, evaded, Clanked, or Clashed can still miss. It works the same way for the player and for enemies, and every miss shows in the result line ("Your sword swings wide.").

- **Situational misses** (always, no chance involved): attacking while Off-Balance; attacking out of reach (a Close weapon such as a dagger can't reach a foe at Approach); attacking a target that shifted position this exchange before the attack landed (its move was as fast as the attack or faster).
- **Miss chance:** compare the attacker's current AGI stamina + Luck with the defender's. When the defender's total is higher, the attacker misses 3% of the time plus 1.2% for each point of difference; when they are level, 3%; when the attacker's total is higher, 2%. Enraged attackers add 8%. A miss chance is never more than 20%, so a typical attack misses about 1 time in 15 and never more than about 1 time in 5.
- A successful lucky attempt never misses. Fortune's Favor (Bard) turns one miss into a hit, once per Rest.
- Misses roll through the same seeded random function as everything else, so a fight can be replayed.

**Clash event:** the enemy has already chosen a direction: usually the one its pattern gives that move, but not always (each enemy has a habit; otherwise it goes one of the other three ways). The player gets no clue about the direction unless a tell source gives one (the same rule as other tells: "In the Clash it won't go low, at your legs."), and picks a direction. The winner's attack lands with its normal damage (weapon, bonus attribute, armor, traits and abilities that change damage, and all the usual rules), draining the loser's stamina the usual way; it can't miss, because they won the Clash. The loser's attack does not land. The winner also gets Advantage on their next attack, and the loser gains a TNT (Off-Balance). It works the same way for the player and for enemies. Blocks and evades use the same prediction.

**Conditions and states**

| Term | Type | Effect |
| --- | --- | --- |
| Advantage / Disadvantage | Modifier | Better or worse chance of success |
| Speed advantage / disadvantage | Modifier | Next action counts one tier faster or slower |
| Hindered | TNT | Next action one speed tier slower |
| Off-Balance | TNT | Attacks miss; Disadvantage on Blocks; no counters |
| Stagger | Instant | Cancels an action in progress; breaks Braced, Guard, and Readied |
| Braced | State or TPT | Reduced damage; resists movement and Off-Balance; broken by a Stagger |
| Bedrock | State | Unbreakable Braced (Dwarf) |
| Readied | Stance | Counter if attacked; Advantage on the next attack if not |
| Guard | Defense | A defense lasting beyond one exchange; broken by Bash |
| Grappled | State | Neither fighter can move or use two-handed or reach weapons; break free by Blocking and predicting correctly |
| Fear | TNT | Disadvantage against its source; may hesitate |
| Enraged | TPT + TNT | More damage, less accuracy |
| Ensnared | TNT | Can't change position; Disadvantage on Agility actions |
| Exhausted | State | All class and occupation abilities unusable until stamina returns |

## Travel

The world is traveled event to event: after every event the player picks North, East, South, or West, and the next event begins immediately. There is no empty walking, so every tap leads somewhere that matters.

- **The travel diamond:** Up is North, Right is East, Down is South, Left is West, matching the map. The compass then shows the direction just traveled.
- **Every direction has a teaser:** one line hinting at what lies that way ("Smoke rises above the trees," "A howl from the hills," "The river road"). Places already visited are named.
- **No dead options:** a direction that can't be traveled (a sheer cliff, the sea) is replaced by **Camp**, which leads to Rest or Sleep.
- **Time:** each journey takes one part of the day: Morning, Afternoon, Evening, Night. Four journeys make a day, and Night travel is more dangerous unless the character Sleeps.
- **Fortune openings** can appear while traveling: a hidden path, a shortcut, or a lucky find.
- **The map** (tap the compass) shows visited events and the paths between them.

## Interface

The screen is a tall vertical diamond of four choices under a text-and-pixel-art scene, styled in white on black with a blue offset glow. See the [screen mockups](https://claude.ai/artifact/2pZWKnuAzJGbU8ieVxSMaS).

**Layout**

- **Top left:** a compass showing facing (N, E, S, W) outside combat; tap it for the map.
- **Top bar:** current / total stamina for STR, AGI, WIS, and FAI.
- **Top right:** menu: Settings, Save Game, Journal, Map, Help, and Quit to Title, dropping down over a dimmed screen.
- **Middle:** the scene, with the enemy's name, range, and clues.
- **Bottom:** the diamond carousel, with page dots; character management in the bottom-left corner and inventory in the bottom-right. Enemy scenes show a one-line gaze caption above the enemy's head ("Its eyes drop to your legs.").

**Controls**

| Input | Mobile | Desktop |
| --- | --- | --- |
| Choose an action, ability, or target | A single tap (a touch that turns into a swipe doesn't count; taps right after the screen changes are ignored) | Click, or press an arrow key |
| Page the carousel | Swipe left or right | Mouse wheel or Q / E |
| Back or cancel | Swipe down | Backspace or Esc |
| Details (reserved) | Swipe up | — |

**Carousel**

- Page 1 (it opens first) is the weapon's four attacks, each on the side it hits (Head up, Left left, Right right, Legs down). Every combat-usable ability (class, racial, occupation) fills the middle pages, four at a time, each on the side it hits where free. The last page, however many ability pages there are, is Pray (up), Item (left), Block (down), and Shift range (right).
- The carousel wraps around both ways, so the last page sits right behind page 1: one swipe back from page 1 reaches Pray, Item, and Block; one swipe forward reaches the abilities. The page dots show the wrap.
- New abilities are added to the next open slot; outside combat, the player can rearrange them.
- Spent abilities stay in place, grayed out with their reset condition, so positions never shift.
- A choice commits on a single tap. To guard against mistakes, a touch that turns into a swipe isn't a tap, and taps are ignored for about 0.3 seconds after the screen changes, so one tap never lands twice; swipe down backs out. For a lucky attempt, tap the glowing Fortune star to arm it, then tap the action.

**Style:** four colors only: black background, white text and pixel graphics, light always falls from the upper left, so white highlights sit on top and left edges and a sky blue (#5BC8F5) shadow falls to the lower right of outlines, icons, and objects (never text), and red for danger and heat: enemy names and eyes, blood, fire, torches, and the setting sun. The map is the one place with more detail, in the spirit of old DOS and roguelike maps.

## Parked for later

These are deliberately deferred, not forgotten.

- [ ] A name for the giant-kin enemies
- [ ] The map screen behind the compass
- [ ] The NPC affection system (drinks, gifts, Counsel, Family Name)
- [ ] Drink Strength values and tolerance thresholds
- [ ] Racial subtypes and mixed heritage (four variants per race)
- [ ] Trials that test Natural attributes only
- [ ] How Ent's Slow interacts with the speed tiers
- [ ] Legacy perks for the Gear and Trait legacy options
- [ ] Power limits for Jeweler's Inlay (Luck gear) and Knight's Challenge
- [ ] Unarmed and gauntlet damage values, set in playtesting
- [ ] What a swipe up shows (ability or enemy details)
- [ ] Rethinking the Faith base class name (Cleric is a placeholder)
