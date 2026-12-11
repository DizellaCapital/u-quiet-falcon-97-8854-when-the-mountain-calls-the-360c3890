// main.js — one job: boot the game and own the screen. In a browser it
// binds the keyboard and paints one <pre>; with ?shot= it plays a recorded
// run instead, so a screenshot shows a real game state, never a mock.

import { newGame } from './encounters.js';
import { applyKey } from './input.js';
import { render } from './render.js';
import { SHOTS } from './shots.js';
import { SEED_DEFAULT } from './config.js';

function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(q.get('seed') || '', 10);
  return {
    seed: Number.isFinite(seed) ? seed : SEED_DEFAULT,
    shot: q.get('shot') || '',
  };
}

function paint(state) {
  const screen = document.getElementById('screen');
  if (screen) screen.textContent = render(state);
}

export function boot() {
  const { seed, shot } = readParams();
  let state = newGame(seed);
  const script = shot ? SHOTS[shot] : null;
  if (script) {
    // A recorded run: the same keys a player would press, in order, through
    // the same applyKey every key on the keyboard goes through. Nothing is
    // staged: the state on screen is the state those keys produced.
    for (const key of script.keys) state = applyKey(state, key);
    paint(state);
    document.title = `When the Mountain Calls — shot: ${shot}`;
    return state;
  }
  paint(state);
  window.addEventListener('keydown', (event) => {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
    if (keys.includes(event.key)) event.preventDefault();
    state = applyKey(state, event.key);
    paint(state);
  });
  return state;
}

boot();
