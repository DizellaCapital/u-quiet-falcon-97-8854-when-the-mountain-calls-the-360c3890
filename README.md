# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/DizellaCapital/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/DizellaCapital/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII. One adventurer, `@`,
crosses a seeded mountain pass of nine connected regions, one keyboard turn
at a time. Seed **20261211** sets one quest: **Recover the Sunken Bell**.

## How it plays

- **Move** with arrow keys or WASD. Every step costs one turn; the run
  allows 600 turns. **B** uses a bandage, **.** waits one turn.
- **The quest:** the bell sleeps in the Relic Vault (Region 7). The true
  clue waits at the Old Shrine (Region 3); the bell in Region 8 is a hollow
  mockery that bites anyone who rings it.
- **Three ordinary encounters, each a real choice:** the Chillvane Ledge
  (a Rime Hound holds the one-tile crossing — fight, burn, edge, wait,
  bandage, or step back), the Frozen Falls (dash, rope, smash, or thaw),
  and the Whiteout on the way home (shelter, push through, burn a ration,
  follow the old rope, or step back). Every choice names its price in
  turns, health, or gear before you pay it. The Whiteout is new in v3:
  the return journey now has an encounter of its own, not just weather.
- **Gear opens the way:** Rope & Pitons, Iron Greaves, and Crampons each
  change what a crossing costs — Crampons steady both the Falls dash and
  the Whiteout push, Rope steadies the Ledge edge and the Whiteout. Oil,
  bandages, and rations are spent, not kept.
- **A friend on the pass:** Marisol, a stranded cartographer at Waystone
  Camp (Region 4), trades rations for bandages and knows where the bell is.
- **The pass changes behind you:** take the bell and the chimney collapses
  under rockfall, the wind comes every second turn, a whiteout takes the
  pass at the Falls, and the Crag Sentinel wakes if you burned the brazier.
  The way home is not the way out.
- **The Summit repays a detour:** the cairn at the top of the pass (Region
  9) steadies the climber for +1 max health, once.
- **Death ends the run**, and the run reports its outcome: turns, health,
  foes beaten, charms found, the whiteout survived, trades made, regions seen.

Three optional Pilgrim Charms hide off the path (Regions 2, 6, 8). Each one
steadies the climber for +1 max health.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/` is plain static files. Recorded
runs live behind `?shot=` — `cover`, `encounter`, `return`, `end`, and a
`death` run used for testing — all driven through the same keys a player
presses, from the same seed, so every replay is identical. The four shipped
screenshots in `screenshots/` are real renders of the game's own code, taken
in headless Chrome at 1280×720; the first by name is the cover.

## Source layout

- `game/src/config.js` — every number the game balances on
- `game/src/random.js` — the seeded dice (mulberry32)
- `game/src/world.js` — the nine-region pass, and how the return changes it
- `game/src/encounters.js` — movement, menus, costs, and endings
- `game/src/render.js` — the one text frame the judge sees
- `game/src/shots.js` — the recorded runs
- `game/src/input.js` — what a key does
- `game/src/main.js` — boot and paint
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` and writes
  the dossier with the vendored make.fun library

## Credits

ASCII only, no external art, no libraries. An original roguelike, written
for the [make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
by @dizellacapital.
