// input.js — one job: what a key does. The same table drives the keyboard
// in the browser and the scripted shots in QA, so a screenshot shows exactly
// what a player would see after those keys. Restart (R) only works once a
// run has ended, and only on the end screen.

import { newGame, step, choose, useBandage, waitTurn } from './encounters.js';

const MOVES = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  W: [0, -1],
  S: [0, 1],
  A: [-1, 0],
  D: [1, 0],
};

// Apply one key to a game state. Returns a fresh state on restart, the same
// state otherwise. Pure enough for node: no DOM, no clock, no network.
export function applyKey(s, key) {
  if (s.outcome && (key === 'r' || key === 'R')) return newGame(s.seed);
  if (s.outcome) return s;
  if (s.menu) {
    // A menu eats digits only; movement keys are ignored until a choice lands.
    if (key >= '1' && key <= '6') choose(s, key);
    return s;
  }
  if (MOVES[key]) {
    const [dx, dy] = MOVES[key];
    step(s, dx, dy);
    return s;
  }
  if (key === 'b' || key === 'B') {
    useBandage(s);
    return s;
  }
  if (key === '.') {
    waitTurn(s);
    return s;
  }
  return s;
}
