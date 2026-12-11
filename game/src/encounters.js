// encounters.js — one job: what happens when the adventurer acts. Moving,
// meeting the mountain's people and beasts, spending gear, taking the bell,
// and dying. Every cost the panels promise is charged here, and nowhere else.

import {
  HP_MAX,
  TURN_LIMIT,
  QUEST_NAME,
  CLUE_TEXT,
  BELL_TAKEN_TEXT,
  RETURN_BANNER,
  LEDGE,
  FALLS,
  SENTINEL,
  WHITEOUT,
  GUST_EVERY,
  GUST_HP,
  DECOY_HP,
  CHARM_HEAL,
  BANDAGE_HEAL,
  TRADE_MAX,
  GEAR_NAMES,
  ITEM_NAMES,
} from './config.js';
import { buildWorld, tileAt, isWalkable, findItem, findFeature, enterSpawn, applyReturnChanges } from './world.js';

export function newGame(seed) {
  const world = buildWorld(seed);
  const s = {
    seed,
    world,
    region: 1,
    x: 2,
    y: 4,
    hp: HP_MAX,
    maxHp: HP_MAX,
    turns: 0,
    gear: new Set(['torch']),
    items: { oil: 0, bandage: 0, rations: 0 },
    charms: 0,
    clue: false,
    questDone: false,
    phase: 'out',
    flags: {
      ledgeDone: false,
      ledgeBurned: false,
      ledgeCracked: false,
      fallsDone: false,
      fallsThawed: false,
      sentinelAwake: false,
      sentinelDone: false,
      whiteoutDone: false,
      whiteoutChoice: '',
      trades: 0,
      decoyRings: 0,
      shrineSeen: false,
      cairnSeen: false,
      fireSeen: false,
    },
    visited: new Set([1]),
    foes: 0,
    menu: null,
    banner: null,
    log: [`The pass waits. ${QUEST_NAME} — find it, then come home.`],
    outcome: null,
    endKind: null,
    lastHarm: '',
    gustClock: 0,
  };
  return s;
}

export function say(s, line) {
  s.log.push(line);
  if (s.log.length > 4) s.log.shift();
}

function spendTurns(s, n) {
  s.turns += n;
  if (s.phase === 'back') gustTick(s);
  checkEnd(s);
}

// On the way back the wind comes every second turn and takes its bite,
// unless the feet are shod in greaves or crampons. The blocked-gust line
// rotates so the log reads like a journey, not a stuck key.
const GUST_HELD_LINES = [
  'The gust breaks on your shod feet.',
  'The wind howls past, harmless against your tread.',
  'Snow stings your face, but your footing holds.',
];
function gustTick(s) {
  s.gustClock += 1;
  if (s.gustClock < GUST_EVERY) return;
  s.gustClock = 0;
  if (s.gear.has('greaves') || s.gear.has('crampons')) {
    say(s, s.world.rng.pick(GUST_HELD_LINES));
    return;
  }
  s.hp -= GUST_HP;
  s.lastHarm = 'the freezing gust';
  say(s, `The gust bites (−${GUST_HP} HP).`);
}

export function checkEnd(s) {
  if (s.outcome) return;
  if (s.hp <= 0) {
    s.hp = 0;
    s.outcome = 'THE MOUNTAIN KEEPS YOU';
    s.endKind = 'death';
    say(s, `Slain by ${s.lastHarm || 'the mountain'}.`);
  } else if (s.turns > TURN_LIMIT) {
    s.outcome = 'THE LIGHT FAILS';
    s.endKind = 'death';
    s.lastHarm = 'the long dark';
    say(s, `Out of turns — ${TURN_LIMIT} spent on the pass.`);
  }
}

function crossEast(s) {
  s.region += 1;
  const spawn = enterSpawn('west');
  s.x = spawn.x;
  s.y = spawn.y;
  s.visited.add(s.region);
  spendTurns(s, 1);
}

function crossWest(s) {
  s.region -= 1;
  const spawn = enterSpawn('east');
  s.x = spawn.x;
  s.y = spawn.y;
  s.visited.add(s.region);
  spendTurns(s, 1);
}

// What the tile under the next step does. Returns true when the step lands.
function stepOnto(s, tile, nx, ny) {
  const item = findItem(s.world, s.region, nx, ny);
  if (item) {
    item.taken = true;
    if (item.kind === 'charm') {
      s.charms += 1;
      s.maxHp += CHARM_HEAL;
      s.hp = Math.min(s.maxHp, s.hp + CHARM_HEAL);
      say(s, `Pilgrim Charm (${s.charms}/3) — the mountain steadies you (+1 HP).`);
    } else if (GEAR_NAMES[item.kind]) {
      s.gear.add(item.kind);
      say(s, `Found: ${GEAR_NAMES[item.kind]}.`);
    } else {
      s.items[item.kind] = (s.items[item.kind] || 0) + 1;
      say(s, `Found: ${ITEM_NAMES[item.kind]}.`);
    }
  }
  const feature = findFeature(s.world, s.region, nx, ny);
  if (feature) {
    if (feature.id === 'shrine' && !s.flags.shrineSeen) {
      s.flags.shrineSeen = true;
      s.clue = true;
      say(s, `Old Shrine — ${CLUE_TEXT}`);
    } else if (feature.id === 'campfire' && !s.flags.fireSeen) {
      s.flags.fireSeen = true;
      say(s, 'A dead campfire. Someone waited out a storm here once.');
    } else if (feature.id === 'cairn' && !s.flags.cairnSeen) {
      s.flags.cairnSeen = true;
      s.maxHp += CHARM_HEAL;
      s.hp = Math.min(s.maxHp, s.hp + CHARM_HEAL);
      say(s, 'Summit Cairn — the mountain steadies you (+1 max HP). The whole pass lies below you, nine regions deep.');
    } else if (feature.id === 'bell') {
      takeBell(s);
    }
  }
  return true;
}

function takeBell(s) {
  if (s.questDone) return;
  s.questDone = true;
  s.phase = 'back';
  s.banner = RETURN_BANNER;
  applyReturnChanges(s.world);
  say(s, BELL_TAKEN_TEXT);
}

// One step in a direction. Menus and endings freeze movement; walls cost
// nothing; exits may open an encounter instead of letting the player pass.
export function step(s, dx, dy) {
  if (s.menu || s.outcome) return;
  const nx = s.x + dx;
  const ny = s.y + dy;
  const tile = tileAt(s.world, s.region, nx, ny);
  if (tile === '>') {
    if (s.region === 4 && !s.flags.ledgeDone) return openLedge(s);
    if (s.region === 6 && !s.flags.fallsDone) return openFalls(s);
    s.x = nx;
    s.y = ny;
    crossEast(s);
    return;
  }
  if (tile === '<') {
    if (s.region === 6 && s.phase === 'back' && !s.flags.whiteoutDone) {
      return openWhiteout(s);
    }
    if (s.region === 7 && s.phase === 'back' && s.flags.sentinelAwake && !s.flags.sentinelDone) {
      return openSentinel(s);
    }
    let extra = 0;
    if (s.region === 5 && s.phase === 'back' && s.flags.ledgeCracked) extra = 1;
    if (s.region === 7 && s.phase === 'back' && s.flags.fallsThawed) extra = 1;
    s.x = nx;
    s.y = ny;
    crossWest(s);
    if (extra > 0) {
      say(s, 'The changed pass is slow underfoot (+1 turn).');
      spendTurns(s, extra);
    }
    return;
  }
  if (!isWalkable(tile)) {
    say(s, tile === '^' ? 'A pine blocks the way.' : tile === 'o' ? 'A boulder blocks the way.' : 'The way is shut.');
    return;
  }
  s.x = nx;
  s.y = ny;
  spendTurns(s, 1);
  if (s.outcome) return;
  stepOnto(s, tile, nx, ny);
  const feature = findFeature(s.world, s.region, nx, ny);
  if (!s.outcome && feature && feature.id === 'marisol') openMarisol(s);
  if (!s.outcome && feature && feature.id === 'decoy') openDecoy(s);
  if (!s.outcome && feature && feature.id === 'home' && s.questDone) winRun(s);
  checkEnd(s);
}

function winRun(s) {
  s.outcome = 'THE BELL RINGS AGAIN';
  s.endKind = 'win';
  say(s, `Home, with the bell — ${s.turns} turns, ${s.foes} foe beaten, ${s.charms}/3 charms.`);
}

// ---- menus: every choice names its price before it is paid ----

function openMenu(s, id, title, lines, options) {
  s.menu = { id, title, lines, options };
}

export function choose(s, key) {
  if (!s.menu || s.outcome) return;
  const opt = s.menu.options.find((o) => o.key === key);
  if (!opt) return;
  opt.run(s);
  if (s.outcome) {
    s.menu = null;
    return;
  }
  if (!opt.keep) s.menu = null;
  checkEnd(s);
}

function crossAfter(s, turns, hp, harm) {
  if (hp > 0) {
    s.hp -= hp;
    s.lastHarm = harm;
  }
  spendTurns(s, turns);
}

function openLedge(s) {
  const opts = [];
  opts.push({
    key: '1',
    label: `${LEDGE.FIGHT.label} — ${LEDGE.FIGHT.turns} turns, ${LEDGE.FIGHT.hp} HP`,
    run(st) {
      say(st, `You meet the hound head-on (${LEDGE.FIGHT.hp} HP, ${LEDGE.FIGHT.turns} turns).`);
      st.foes += 1;
      crossAfter(st, LEDGE.FIGHT.turns, LEDGE.FIGHT.hp, 'the Rime Hound');
      if (!st.outcome) {
        st.flags.ledgeDone = true;
        crossEast(st);
      }
    },
  });
  if (s.items.oil > 0) {
    opts.push({
      key: '2',
      label: `${LEDGE.BURN.label} — ${LEDGE.BURN.turns} turn, wakes the Sentinel`,
      run(st) {
        st.items.oil -= 1;
        st.flags.ledgeBurned = true;
        st.flags.sentinelAwake = true;
        say(st, 'The brazier roars. The hound flees — but something wakes in the chimney.');
        crossAfter(st, LEDGE.BURN.turns, 0, '');
        if (!st.outcome) {
          st.flags.ledgeDone = true;
          crossEast(st);
        }
      },
    });
  }
  opts.push({
    key: '3',
    label: `${LEDGE.EDGE.label} — ${LEDGE.EDGE.turns} turns, 1-in-4 fall (−${LEDGE.EDGE.fallHp} HP)${s.gear.has('rope') ? ', Rope makes it safe' : ''}`,
    run(st) {
      if (st.gear.has('rope')) {
        say(st, 'Rope & Pitons hold you to the wall. No risk at all.');
        crossAfter(st, LEDGE.EDGE.turns, 0, '');
      } else if (st.world.rng.chance(LEDGE.EDGE.fallChance)) {
        say(st, `Your foot slips on the ice (−${LEDGE.EDGE.fallHp} HP).`);
        crossAfter(st, LEDGE.EDGE.turns, LEDGE.EDGE.fallHp, 'the long fall');
      } else {
        say(st, 'You edge along the wall, heart loud, feet sure.');
        crossAfter(st, LEDGE.EDGE.turns, 0, '');
      }
      if (!st.outcome) {
        st.flags.ledgeDone = true;
        crossEast(st);
      }
    },
  });
  opts.push({
    key: '4',
    label: `${LEDGE.WAIT.label} — ${LEDGE.WAIT.turns} turns, free kill, the ledge cracks`,
    run(st) {
      say(st, 'You wait out the gust cycle. The hound stiffens in the cold — one clean blow.');
      st.foes += 1;
      st.flags.ledgeCracked = true;
      crossAfter(st, LEDGE.WAIT.turns, 0, '');
      if (!st.outcome) {
        st.flags.ledgeDone = true;
        crossEast(st);
      }
    },
  });
  if (s.items.bandage > 0) {
    opts.push({
      key: '5',
      label: `${LEDGE.BANDAGE.label} — ${LEDGE.BANDAGE.turns} turn, +${LEDGE.BANDAGE.heal} HP`,
      keep: true,
      run(st) {
        st.items.bandage -= 1;
        st.hp = Math.min(st.maxHp, st.hp + LEDGE.BANDAGE.heal);
        say(st, `Bandaged (+${LEDGE.BANDAGE.heal} HP). The hound watches you work.`);
        spendTurns(st, LEDGE.BANDAGE.turns);
      },
    });
  }
  opts.push({
    key: '6',
    label: 'STEP BACK — 0 turns, the hound keeps its ledge',
    run(st) {
      say(st, 'You step back. The hound keeps its ledge — for now.');
    },
  });
  openMenu(
    s,
    'ledge',
    'CHILLVANE LEDGE — a Rime Hound (HP 8) holds the one-tile crossing',
    ['The hound paces the choke-point. Every way past it costs something.'],
    opts,
  );
}

function openFalls(s) {
  const opts = [];
  opts.push({
    key: '1',
    label: `${FALLS.DASH.label} — ${FALLS.DASH.turns} turns, 1-in-3 crack (−${FALLS.DASH.crackHp} HP)${s.gear.has('crampons') ? ', Crampons make it safe' : ''}`,
    run(st) {
      if (st.gear.has('crampons')) {
        say(st, 'Crampons bite the ice. You cross like it is a road.');
        crossAfter(st, FALLS.DASH.turns, 0, '');
      } else if (st.world.rng.chance(FALLS.DASH.crackChance)) {
        say(st, `The ice cracks under you (−${FALLS.DASH.crackHp} HP).`);
        crossAfter(st, FALLS.DASH.turns, FALLS.DASH.crackHp, 'the frozen falls');
      } else {
        say(st, 'You dash across, light as snowfall.');
        crossAfter(st, FALLS.DASH.turns, 0, '');
      }
      if (!st.outcome) {
        st.flags.fallsDone = true;
        crossEast(st);
      }
    },
  });
  if (s.gear.has('rope')) {
    opts.push({
      key: '2',
      label: `${FALLS.ROPE.label} — ${FALLS.ROPE.turns} turn, 0 HP`,
      run(st) {
        say(st, 'Rope & Pitons span the falls. A calm, cold crossing.');
        crossAfter(st, FALLS.ROPE.turns, 0, '');
        if (!st.outcome) {
          st.flags.fallsDone = true;
          crossEast(st);
        }
      },
    });
  }
  if (s.gear.has('greaves')) {
    opts.push({
      key: '3',
      label: `${FALLS.SMASH.label} — ${FALLS.SMASH.turns} turns, 0 HP`,
      run(st) {
        say(st, 'Iron Greaves smash a foothold path through the ice.');
        crossAfter(st, FALLS.SMASH.turns, 0, '');
        if (!st.outcome) {
          st.flags.fallsDone = true;
          crossEast(st);
        }
      },
    });
  }
  opts.push({
    key: '4',
    label: `${FALLS.THAW.label} — ${FALLS.THAW.turns} turns, the way back costs +1 turn`,
    run(st) {
      say(st, 'You wait for the thaw. The ice thins — and stays thin for the way back.');
      st.flags.fallsThawed = true;
      crossAfter(st, FALLS.THAW.turns, 0, '');
      if (!st.outcome) {
        st.flags.fallsDone = true;
        crossEast(st);
      }
    },
  });
  opts.push({
    key: '5',
    label: 'STEP BACK — 0 turns, the falls keep their ice',
    run(st) {
      say(st, 'You step back from the falls. The ice keeps its secret.');
    },
  });
  openMenu(
    s,
    'falls',
    'THE FROZEN FALLS — thin ice over black water, the only way to the Vault',
    ['The crossing groans under its own weight. Choose how you pay for it.'],
    opts,
  );
}

function openSentinel(s) {
  openMenu(
    s,
    'sentinel',
    'THE CRAG SENTINEL — woken by your brazier, it blocks the way home',
    ['Stone grinds on stone. It remembers the fire.'],
    [
      {
        key: '1',
        label: `${SENTINEL.FIGHT.label} — ${SENTINEL.FIGHT.turns} turns, ${SENTINEL.FIGHT.hp} HP`,
        run(st) {
          say(st, `You break the Sentinel at its knee (${SENTINEL.FIGHT.hp} HP).`);
          st.foes += 1;
          st.flags.sentinelDone = true;
          crossAfter(st, SENTINEL.FIGHT.turns, SENTINEL.FIGHT.hp, 'the Crag Sentinel');
          if (!st.outcome) crossWest(st);
        },
      },
      {
        key: '2',
        label: `${SENTINEL.DETOUR.label} — ${SENTINEL.DETOUR.turns} turns, 0 HP`,
        run(st) {
          say(st, 'You give the Sentinel the wide berth it is owed.');
          st.flags.sentinelDone = true;
          crossAfter(st, SENTINEL.DETOUR.turns, 0, '');
          if (!st.outcome) crossWest(st);
        },
      },
    ],
  );
}

function openWhiteout(s) {
  const opts = [];
  opts.push({
    key: '1',
    label: `${WHITEOUT.SHELTER.label} — ${WHITEOUT.SHELTER.turns} turns, 0 HP`,
    run(st) {
      say(st, 'You huddle behind the rockfall while the whiteout screams past.');
      st.flags.whiteoutChoice = 'SHELTER';
      crossAfter(st, WHITEOUT.SHELTER.turns, 0, '');
      if (!st.outcome) {
        st.flags.whiteoutDone = true;
        crossWest(st);
      }
    },
  });
  opts.push({
    key: '2',
    label: `${WHITEOUT.PUSH.label} — ${WHITEOUT.PUSH.turns} turns, 1-in-3 slip (−${WHITEOUT.PUSH.slipHp} HP)${s.gear.has('crampons') ? ', Crampons make it safe' : ''}`,
    run(st) {
      st.flags.whiteoutChoice = 'PUSH THROUGH';
      if (st.gear.has('crampons')) {
        say(st, 'Crampons bite through the whiteout. You cross like it is a road.');
        crossAfter(st, WHITEOUT.PUSH.turns, 0, '');
      } else if (st.world.rng.chance(WHITEOUT.PUSH.slipChance)) {
        say(st, `The wind throws you against the rock (−${WHITEOUT.PUSH.slipHp} HP).`);
        crossAfter(st, WHITEOUT.PUSH.turns, WHITEOUT.PUSH.slipHp, 'the whiteout');
      } else {
        say(st, 'You push through the whiteout, head down, feet sure.');
        crossAfter(st, WHITEOUT.PUSH.turns, 0, '');
      }
      if (!st.outcome) {
        st.flags.whiteoutDone = true;
        crossWest(st);
      }
    },
  });
  if (s.items.rations > 0) {
    opts.push({
      key: '3',
      label: `${WHITEOUT.BURN.label} — ${WHITEOUT.BURN.turns} turn, −1 Ration, 0 HP`,
      run(st) {
        st.items.rations -= 1;
        st.flags.whiteoutChoice = 'BURN RATION';
        say(st, 'You burn a ration for warmth and walk the gap on steady legs.');
        crossAfter(st, WHITEOUT.BURN.turns, 0, '');
        if (!st.outcome) {
          st.flags.whiteoutDone = true;
          crossWest(st);
        }
      },
    });
  }
  if (s.gear.has('rope')) {
    opts.push({
      key: '4',
      label: `${WHITEOUT.ROPE.label} — ${WHITEOUT.ROPE.turns} turn, 0 HP`,
      run(st) {
        st.flags.whiteoutChoice = 'OLD ROPE';
        say(st, 'The old rope, still pegged from the way up, guides you through blind.');
        crossAfter(st, WHITEOUT.ROPE.turns, 0, '');
        if (!st.outcome) {
          st.flags.whiteoutDone = true;
          crossWest(st);
        }
      },
    });
  }
  opts.push({
    key: '5',
    label: 'STEP BACK — 0 turns, the whiteout keeps the pass',
    run(st) {
      say(st, 'You step back from the whiteout. The pass waits, blind and white.');
    },
  });
  openMenu(
    s,
    'whiteout',
    'THE WHITEOUT — the storm takes the pass on the way home',
    ['Snow erases the path behind the rockfall. Choose how you pay to cross it.'],
    opts,
  );
}

function openMarisol(s) {
  const opts = [];
  if (s.items.rations > 0 && s.flags.trades < TRADE_MAX) {
    opts.push({
      key: '1',
      label: `TRADE 1 Ration for 1 Bandage (${s.flags.trades}/${TRADE_MAX} trades used)`,
      keep: true,
      run(st) {
        st.items.rations -= 1;
        st.items.bandage += 1;
        st.flags.trades += 1;
        say(st, '"Fair trade, climber. The mountain feeds those who share."');
      },
    });
  }
  opts.push({
    key: '2',
    label: 'ASK ABOUT THE BELL — she knows this pass',
    keep: true,
    run(st) {
      st.clue = true;
      say(st, '"The bell? The vault beyond the falls — Region 7. Region 8 holds only a mockery."');
    },
  });
  opts.push({
    key: '3',
    label: 'LEAVE — the pass is waiting',
    run(st) {
      say(st, '"Mind the ice, climber." Marisol turns back to her map.');
    },
  });
  openMenu(
    s,
    'marisol',
    'MARISOL, THE STRANDED CARTOGRAPHER — Waystone Camp',
    ['Her ankle is bound, her map is open, her pack is lighter than yours.'],
    opts,
  );
}

function openDecoy(s) {
  openMenu(
    s,
    'decoy',
    'THE FALSE BELL — it hangs here, bright and wrong',
    ['It looks exactly like the bell you want. The mountain is laughing.'],
    [
      {
        key: '1',
        label: `RING IT — 1 turn, −${DECOY_HP} HP, and the mountain answers`,
        keep: true,
        run(st) {
          st.flags.decoyRings += 1;
          st.hp -= DECOY_HP;
          st.lastHarm = 'the hollow bell';
          say(st, `HOLLOW MOCKERY — the false bell bites (−${DECOY_HP} HP).`);
          spendTurns(st, 1);
        },
      },
      {
        key: '2',
        label: 'LEAVE IT — a wise climber walks on',
        run(st) {
          say(st, 'You leave the false bell hanging. It rings once, spitefully, behind you.');
        },
      },
    ],
  );
}

// ---- small acts: bandage and waiting, the same in play and in shots ----

export function useBandage(s) {
  if (s.menu || s.outcome) return;
  if (s.items.bandage <= 0) {
    say(s, 'No BANDAGE to use.');
    return;
  }
  if (s.hp >= s.maxHp) {
    say(s, 'You are already hale — no bandage needed.');
    return;
  }
  s.items.bandage -= 1;
  s.hp = Math.min(s.maxHp, s.hp + BANDAGE_HEAL);
  say(s, `Bandaged (+${BANDAGE_HEAL} HP).`);
  spendTurns(s, 1);
}

export function waitTurn(s) {
  if (s.menu || s.outcome) return;
  say(s, 'You wait one turn, breath steady.');
  spendTurns(s, 1);
}
