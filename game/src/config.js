// config.js — one job: every number and name the game balances on.
// Nothing here reads the network, the clock, or the DOM. All values are
// fixed so a seeded run plays the same way every time it is loaded.

export const SEED_DEFAULT = 20261211;
export const HP_MAX = 20;
export const TURN_LIMIT = 600;

export const MAP_W = 30;
export const MAP_H = 9;
export const PATH_ROW = 4;

export const REGION_NAMES = [
  'Base Camp',
  'Pine Steps',
  'Old Shrine',
  'Waystone Camp',
  'Ice Chimney',
  'Frozen Falls',
  'Relic Vault',
  'False Bell',
  'Summit',
];

export const QUEST_NAME = 'RECOVER THE SUNKEN BELL';
export const QUEST_TARGET_REGION = 7;
export const CLUE_TEXT =
  'THE BELL SLEEPS IN THE VAULT BEYOND THE FALLS — REGION 7. ' +
  'THE BELL IN REGION 8 IS A HOLLOW MOCKERY.';
export const BELL_TAKEN_TEXT = 'THE BELL IS YOURS — THE PASS HAS CHANGED. GO HOME.';
export const RETURN_BANNER = '>>> THE PASS HAS CHANGED — ROCKFALL BLOCKS THE CHIMNEY <<<';

// What each ledge choice costs. HP is damage, turns are turns, items are
// consumed. A choice that needs gear lists it; without the gear it is hidden.
export const LEDGE = {
  HOUND_HP: 8,
  PLAYER_ATK: 5,
  FIGHT: { turns: 3, hp: 6, label: 'FIGHT the hound' },
  BURN: { turns: 1, hp: 0, needs: 'oil', label: 'BURN the brazier (Oil Flask)' },
  EDGE: { turns: 2, hp: 0, fallChance: 0.25, fallHp: 4, label: 'EDGE along the wall' },
  WAIT: { turns: 3, hp: 0, label: 'WAIT for the gust cycle' },
  BANDAGE: { turns: 1, hp: 0, heal: 6, needs: 'bandage', label: 'BANDAGE up first' },
};

// What each falls choice costs. The crossing is the second ordinary
// encounter: same shape as the ledge, different prices, different gear.
export const FALLS = {
  DASH: { turns: 2, hp: 0, crackChance: 1 / 3, crackHp: 3, label: 'DASH across the thin ice' },
  ROPE: { turns: 1, hp: 0, needs: 'rope', label: 'ROPE across (Rope & Pitons)' },
  SMASH: { turns: 2, hp: 0, needs: 'greaves', label: 'SMASH a path (Iron Greaves)' },
  THAW: { turns: 4, hp: 0, label: 'WAIT for the thaw' },
};

export const SENTINEL = {
  FIGHT: { turns: 2, hp: 4, label: 'FIGHT the Sentinel' },
  DETOUR: { turns: 4, hp: 0, label: 'DETOUR around it' },
};

// The whiteout on the way home: the third ordinary encounter, met only
// on the return through the chimney. Same shape as ledge and falls —
// every choice names its price before it is paid.
export const WHITEOUT = {
  SHELTER: { turns: 3, hp: 0, label: 'SHELTER behind the rockfall' },
  PUSH: { turns: 2, hp: 0, slipChance: 1 / 3, slipHp: 3, label: 'PUSH THROUGH the gap' },
  BURN: { turns: 1, hp: 0, needs: 'rations', label: 'BURN A RATION for warmth' },
  ROPE: { turns: 1, hp: 0, needs: 'rope', label: 'FOLLOW THE OLD ROPE' },
};

// The return journey bites every other turn unless the feet are shod.
export const GUST_EVERY = 2;
export const GUST_HP = 1;
export const DECOY_HP = 4;
export const CHARM_HEAL = 1;
export const BANDAGE_HEAL = 6;
export const TRADE_MAX = 2;

// Gear and items. Gear is permanent once found; items are counted and spent.
// The starting kit is a torch and nothing else: everything that opens a way
// must be found in the pass, which is what makes gear shape decisions.
export const START_GEAR = ['Torch'];
export const GEAR_NAMES = {
  torch: 'Torch',
  rope: 'Rope & Pitons',
  greaves: 'Iron Greaves',
  crampons: 'Crampons',
};
export const ITEM_NAMES = {
  oil: 'Oil Flask',
  bandage: 'Bandage',
  rations: 'Rations',
};

// Where the pass hides its help. Each entry is [region, x, y, kind].
// Kinds: oil, bandage, rations, rope, greaves, crampons, charm.
export const PLACEMENTS = [
  [2, 15, 4, 'oil'],
  [2, 24, 4, 'bandage'],
  [2, 8, 2, 'charm'],
  [3, 18, 4, 'rope'],
  [3, 24, 4, 'rations'],
  [4, 20, 4, 'greaves'],
  [5, 15, 4, 'crampons'],
  [5, 22, 4, 'rations'],
  [6, 8, 6, 'charm'],
  [8, 8, 2, 'charm'],
];

// Fixed features. Each region's feature tile sits on the path row so the
// player meets it by walking, never by hunting for a hidden square.
export const FEATURES = {
  1: [{ x: 3, y: 4, tile: 'H', id: 'home' }],
  3: [{ x: 15, y: 4, tile: 'S', id: 'shrine' }],
  4: [
    { x: 15, y: 4, tile: 'M', id: 'marisol' },
    { x: 16, y: 3, tile: 'f', id: 'campfire' },
  ],
  5: [{ x: 16, y: 3, tile: 'C', id: 'chimney' }],
  7: [{ x: 15, y: 4, tile: 'B', id: 'bell' }],
  8: [{ x: 15, y: 4, tile: 'D', id: 'decoy' }],
  9: [{ x: 15, y: 4, tile: 'A', id: 'cairn' }],
};
