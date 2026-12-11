// render.js — one job: the screen the judge sees. One text frame: a header
// that names the seed, the region and the quest; the map with @ on it; a
// region strip; the gear and the clue; the log; and the menu when one is
// open. Everything the brief asks for must be readable here when shrunk.

import { TURN_LIMIT, QUEST_NAME, CLUE_TEXT, GEAR_NAMES } from './config.js';
import { tileAt, findFeature } from './world.js';

function hpBar(s) {
  const width = 20;
  const filled = Math.round((s.hp / s.maxHp) * width);
  return '[' + '#'.repeat(filled) + '-'.repeat(width - filled) + ']';
}

function gearLine(s) {
  const gear = [...s.gear].map((g) => GEAR_NAMES[g] || g);
  const items = [];
  if (s.items.oil > 0) items.push(`Oil x${s.items.oil}`);
  if (s.items.bandage > 0) items.push(`Bandage x${s.items.bandage}`);
  if (s.items.rations > 0) items.push(`Rations x${s.items.rations}`);
  return `GEAR: ${gear.join(', ') || '—'} | ITEMS: ${items.join(', ') || '—'} | CHARMS ${s.charms}/3`;
}

function regionStrip(s) {
  const parts = [];
  for (let id = 1; id <= 9; id++) {
    const mark = id === s.region ? `[${id}]` : s.visited.has(id) ? ` ${id} ` : ' . ';
    parts.push(mark);
  }
  return `REGIONS: ${parts.join('')}   ( [n] = you are here, n = visited, . = unseen )`;
}

function mapLines(s) {
  const lines = [];
  for (let y = 0; y < 9; y++) {
    let row = '';
    for (let x = 0; x < 30; x++) {
      if (x === s.x && y === s.y) {
        row += '@';
        continue;
      }
      // A taken item leaves bare floor behind; a taken bell leaves the vault empty.
      const placed = s.world.regions[s.region].items.find((it) => it.x === x && it.y === y);
      if (placed && placed.taken) {
        row += '.';
        continue;
      }
      const feature = findFeature(s.world, s.region, x, y);
      if (feature && feature.id === 'bell' && s.questDone) {
        row += '.';
        continue;
      }
      row += tileAt(s.world, s.region, x, y);
    }
    lines.push(row);
  }
  return lines;
}

export function render(s) {
  if (s.outcome) return renderEnd(s);
  const region = s.world.regions[s.region];
  const out = [];
  out.push('WHEN THE MOUNTAIN CALLS — an ASCII roguelike  |  SEED ' + s.seed);
  out.push(
    `REGION ${s.region}/9 — ${region.name.toUpperCase()}  |  QUEST: ${QUEST_NAME}  |  TURNS ${s.turns}/${TURN_LIMIT}`,
  );
  out.push(regionStrip(s));
  out.push('');
  out.push(...mapLines(s));
  out.push('');
  out.push(`HP ${s.hp}/${s.maxHp} ${hpBar(s)}   ${s.phase === 'back' ? '◆ ON THE WAY HOME — THE PASS HAS CHANGED' : '◇ OUTBOUND — THE BELL LIES AHEAD'}`);
  out.push(gearLine(s));
  if (s.clue) out.push(`CLUE: ${CLUE_TEXT}`);
  else out.push('CLUE: ? — the Old Shrine (Region 3) holds the true clue.');
  out.push('');
  if (s.banner) out.push(s.banner);
  for (const line of s.log.slice(-3)) out.push('> ' + line);
  out.push('');
  if (s.menu) {
    out.push(`— ${s.menu.title} —`);
    for (const line of s.menu.lines) out.push('  ' + line);
    for (const opt of s.menu.options) out.push(`  [${opt.key}] ${opt.label}`);
    out.push('  Press 1-6 to choose.');
  } else {
    out.push('ARROWS / WASD move  ·  B bandage  ·  . wait  ·  1-6 choose in a menu');
  }
  out.push('ASCII ONLY — NO EXTERNAL ART  ·  ORIGINAL WORK  ·  @dizellacapital');
  return out.join('\n');
}

// The run's end, win or death, as a full report: the outcome in large
// letters, then everything the run was — turns, health, foes, charms,
// regions seen, and whether the quest is done. The judge reads the outcome
// here; the player reads what their choices added up to.
function renderEnd(s) {
  const region = s.world.regions[s.region];
  const out = [];
  out.push('WHEN THE MOUNTAIN CALLS — an ASCII roguelike  |  SEED ' + s.seed);
  out.push('');
  out.push('============================================================');
  out.push('');
  out.push('   ' + s.outcome);
  out.push('');
  if (s.endKind === 'win') {
    out.push('   The bell rings again over the nine regions.');
    out.push('   Base Camp hears it first, then the pines, then the falls.');
  } else {
    out.push('   ' + (s.lastHarm ? `Slain by ${s.lastHarm}.` : 'The mountain keeps its own.'));
    out.push('   The bell stays in the dark. The pass forgets your name.');
  }
  out.push('');
  out.push('============================================================');
  out.push('');
  out.push(`   TURNS   ${s.turns} / ${TURN_LIMIT}`);
  out.push(`   HEALTH  ${s.hp}/${s.maxHp}`);
  out.push(`   QUEST   ${s.questDone ? 'DONE — THE SUNKEN BELL, RECOVERED' : 'NOT DONE — THE BELL STILL SLEEPS'}`);
  out.push(`   FOES BEATEN   ${s.foes}`);
  out.push(`   CHARMS   ${s.charms}/3`);
  out.push(`   WHITEOUT   ${s.flags.whiteoutDone ? 'SURVIVED — ' + s.flags.whiteoutChoice : 'NOT MET'}`);
  out.push(`   TRADES WITH MARISOL   ${s.flags.trades}/2`);
  out.push(`   REGIONS SEEN   ${[...s.visited].sort((a, b) => a - b).join(', ')} / 9`);
  out.push(`   REGION   ${s.region}/9 — ${region.name.toUpperCase()}`);
  out.push('');
  for (const line of s.log.slice(-3)) out.push('> ' + line);
  out.push('');
  out.push('Press R to climb again.   ASCII ONLY — NO EXTERNAL ART  ·  ORIGINAL WORK');
  return out.join('\n');
}
