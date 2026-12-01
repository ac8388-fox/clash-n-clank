// The 28 occupations from "Core Rules" → Occupations.
// In Slice 1 they are shown on the character sheet only.
// minor / minorText: the Level 1 (Minor) ability and what it does, in one line
// (Core Rules → Occupations). Occupation abilities come later in the slice.

export const OCCUPATIONS = [
  { id: 'knight',       name: 'Knight',       attr: 'STR', minor: 'Rally', minorText: 'steady allies; command respect' },
  { id: 'mercenary',    name: 'Mercenary',    attr: 'STR', minor: 'Size Up', minorText: 'judge a foe; negotiate contracts' },
  { id: 'blacksmith',   name: 'Blacksmith',   attr: 'STR', minor: 'Mend', minorText: 'restore gear durability' },
  { id: 'miner',        name: 'Miner',        attr: 'STR', minor: 'Stonesense', minorText: 'weak walls, hidden passages' },
  { id: 'woodcutter',   name: 'Woodcutter',   attr: 'STR', minor: 'Fell', minorText: 'chop through doors and shields' },
  { id: 'porter',       name: 'Porter',       attr: 'STR', minor: 'Heavy Load', minorText: 'carry more; haul allies out' },
  { id: 'mason',        name: 'Mason',        attr: 'STR', minor: 'Fortify', minorText: 'reinforce; raise quick cover' },
  { id: 'hunter',       name: 'Hunter',       attr: 'AGI', minor: 'Track', minorText: 'follow trails; read movement' },
  { id: 'thief',        name: 'Thief',        attr: 'AGI', minor: 'Pilfer', minorText: 'lift items; snatch mid-fight' },
  { id: 'courier',      name: 'Courier',      attr: 'AGI', minor: 'Shortcut', minorText: 'faster routes; quick repositioning' },
  { id: 'sailor',       name: 'Sailor',       attr: 'AGI', minor: 'Sea Legs', minorText: 'balance; resist Off-Balance' },
  { id: 'acrobat',      name: 'Acrobat',      attr: 'AGI', minor: 'Tumble', minorText: 'leap and climb; evade' },
  { id: 'angler',       name: 'Angler',       attr: 'AGI', minor: 'Cast Line', minorText: 'snag objects; trip foes' },
  { id: 'rider',        name: 'Rider',        attr: 'AGI', minor: 'Mounted', minorText: 'ride; mounted charges' },
  { id: 'scholar',      name: 'Scholar',      attr: 'WIS', minor: 'Study', minorText: 'research; identify enemy types' },
  { id: 'merchant',     name: 'Merchant',     attr: 'WIS', minor: 'Barter', minorText: 'better prices; bribes' },
  { id: 'alchemist',    name: 'Alchemist',    attr: 'WIS', minor: 'Brew', minorText: 'potions; volatile mixtures' },
  { id: 'scribe',       name: 'Scribe',       attr: 'WIS', minor: 'Decipher', minorText: 'codes and old documents' },
  { id: 'cartographer', name: 'Cartographer', attr: 'WIS', minor: 'Chart', minorText: 'map routes; read terrain' },
  { id: 'physician',    name: 'Physician',    attr: 'WIS', minor: 'Treat', minorText: 'heal; stabilize a downed ally' },
  { id: 'jeweler',      name: 'Jeweler',      attr: 'WIS', minor: 'Appraise', minorText: 'value; armor weak points' },
  { id: 'barkeep',      name: 'Barkeep',      attr: 'FAI', minor: 'Round on Me', minorText: 'brew drinks; win affection' },
  { id: 'shepherd',     name: 'Shepherd',     attr: 'FAI', minor: 'Herd', minorText: 'drive creatures; push foes' },
  { id: 'acolyte',      name: 'Acolyte',      attr: 'FAI', minor: 'Bless', minorText: 'minor blessing; small boost' },
  { id: 'gravedigger',  name: 'Gravedigger',  attr: 'FAI', minor: 'Last Rites', minorText: 'lay the dead to rest' },
  { id: 'pilgrim',      name: 'Pilgrim',      attr: 'FAI', minor: 'Steadfast', minorText: 'less fatigue; holy shelter' },
  { id: 'herbalist',    name: 'Herbalist',    attr: 'FAI', minor: 'Forage', minorText: 'herbs and remedies; quick poultice' },
  { id: 'augur',        name: 'Augur',        attr: 'FAI', minor: 'Discern', minorText: 'truth, danger, spiritual presence, deception' },
];
