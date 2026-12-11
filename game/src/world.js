// world.js — one job: the seeded mountain pass. Nine connected regions,
// each a small ASCII room with a path across it, its feature on the path,
// and its help hidden where a walking player finds it. The world is built
// once from the seed; the return journey mutates it through one function.

import {
  MAP_W,
  MAP_H,
  PATH_ROW,
  REGION_NAMES,
  PLACEMENTS,
  FEATURES,
} from './config.js';
import { makeRng } from './random.js';

// Scatter marks that say what a region feels like without blocking the
// walk: pines low down, rocks high up, ice where the cold bites.
const SCATTER = {
  2: '^', // Pine Steps: pines
  3: 'o', // Old Shrine: fallen stones
  4: '^', // Waystone Camp: pines
  5: '~', // Ice Chimney: slick ice
  6: '~', // Frozen Falls: slick ice
  7: 'o', // Relic Vault: fallen stones
  8: 'o', // False Bell: fallen stones
  9: '^', // Summit: wind-bent pines
};

function blankGrid() {
  const grid = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      const edge = y === 0 || y === MAP_H - 1 || x === 0 || x === MAP_W - 1;
      row.push(edge ? '#' : '.');
    }
    grid.push(row);
  }
  return grid;
}

function buildRegion(id, rng) {
  const grid = blankGrid();
  // The path row stays open end to end; the exits sit on it.
  for (let x = 1; x < MAP_W - 1; x++) grid[PATH_ROW][x] = '.';
  if (id > 1) grid[PATH_ROW][0] = '<';
  if (id < 9) grid[PATH_ROW][MAP_W - 1] = '>';
  // Scatter eight marks off the path, never on a feature or placement.
  const mark = SCATTER[id] || 'o';
  const taken = new Set();
  for (const f of FEATURES[id] || []) taken.add(`${f.x},${f.y}`);
  for (const [r, x, y] of PLACEMENTS) if (r === id) taken.add(`${x},${y}`);
  taken.add('1,4');
  taken.add('28,4');
  let placed = 0;
  let guard = 0;
  while (placed < 8 && guard < 200) {
    guard++;
    const x = 1 + rng.int(MAP_W - 2);
    const y = 1 + rng.int(MAP_H - 2);
    if (y === PATH_ROW) continue;
    if (taken.has(`${x},${y}`)) continue;
    taken.add(`${x},${y}`);
    grid[y][x] = mark;
    placed++;
  }
  // Features, then placements, on top of the floor.
  for (const f of FEATURES[id] || []) grid[f.y][f.x] = f.tile;
  const items = [];
  for (const [r, x, y, kind] of PLACEMENTS) {
    if (r !== id) continue;
    grid[y][x] = kind === 'charm' ? '*' : '!';
    items.push({ x, y, kind, taken: false });
  }
  return {
    id,
    name: REGION_NAMES[id - 1],
    grid,
    items,
    features: FEATURES[id] || [],
  };
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const regions = {};
  for (let id = 1; id <= 9; id++) regions[id] = buildRegion(id, rng);
  return { seed, regions, rng, changed: false };
}

// The return journey changes the pass, visibly. Called once, the moment
// the bell is taken: the chimney's main path collapses under rockfall and
// only a low detour row stays open. The map the player already walked is
// not the map they walk back through.
export function applyReturnChanges(world) {
  if (world.changed) return;
  world.changed = true;
  const chimney = world.regions[5];
  for (let x = 10; x <= 14; x++) chimney.grid[PATH_ROW][x] = 'X';
  for (let x = 9; x <= 15; x++) {
    if (chimney.grid[6][x] === '~' || chimney.grid[6][x] === '^') chimney.grid[6][x] = '.';
  }
  chimney.grid[6][9] = '.';
  chimney.grid[6][15] = '.';
}

// One tile, as the player meets it. Out of bounds is a wall.
export function tileAt(world, regionId, x, y) {
  const region = world.regions[regionId];
  if (!region) return '#';
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return region.grid[y][x];
}

export function isWalkable(tile) {
  return tile !== '#' && tile !== 'X' && tile !== '^' && tile !== 'o';
}

export function findItem(world, regionId, x, y) {
  const region = world.regions[regionId];
  if (!region) return null;
  return region.items.find((it) => it.x === x && it.y === y && !it.taken) || null;
}

export function findFeature(world, regionId, x, y) {
  const region = world.regions[regionId];
  if (!region) return null;
  return region.features.find((f) => f.x === x && f.y === y) || null;
}

// Where the player arrives when they cross into a region.
export function enterSpawn(fromDirection) {
  if (fromDirection === 'west') return { x: 1, y: PATH_ROW };
  if (fromDirection === 'east') return { x: MAP_W - 2, y: PATH_ROW };
  return { x: 2, y: PATH_ROW };
}
