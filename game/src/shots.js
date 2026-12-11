// shots.js — one job: the recorded runs. Each shot is a run-length script
// of the same keys a player presses, traced from the seeded maps by hand
// and verified in node: the same applyKey every keyboard press goes
// through, so the screen a screenshot takes is a real game state.
//
// Notation: d/a/w/s + count = that many steps right/left/up/down;
// 1-6 = a menu choice; b = bandage; . = wait one turn.
// Shots shipped in shots.json: cover, encounter, return, end.
// death is QA-only: it proves the run can end badly, on purpose.

function expand(script) {
  const keys = [];
  const re = /([wasd])(\d+)|([1-6b.])/g;
  let m;
  while ((m = re.exec(script)) !== null) {
    if (m[1]) {
      for (let i = 0; i < Number(m[2]); i++) keys.push(m[1]);
    } else {
      keys.push(m[3]);
    }
  }
  return keys;
}

const COVER = 'd27 d7 w2 s2 d7';
const TO_LEDGE = 'd9 d5 d14 d3 d6 d5 d14 1 3 d5 d9';
const ENCOUNTER = `${COVER} ${TO_LEDGE}`;
const TO_BELL_BURN = '2 d14 d7 d7 d7 s2 w2 d20 d1 2 d14';
const TO_BELL_WAIT = '4 d14 d7 d7 d7 s2 w2 d20 d1 1 d14';
const HOME_DETOUR = 'a13 s2 a6 w2 a8 a1';
// Home straight: the return crosses Marisol's tile in Region 4, which
// reopens her menu — the script answers it with LEAVE (3) and walks on.
const HOME_STRAIGHT = 'a13 3 a14 a1 a27 a1 a27 a1 a25';

export const SHOTS = {
  cover: {
    note: 'Region 2, Pine Steps — Oil Flask in hand, first charm found (turn 45, HP 21/21).',
    keys: expand(COVER),
  },
  encounter: {
    note: 'Chillvane Ledge — the Rime Hound menu, all six choices priced (turn 114, HP 21/21).',
    keys: expand(ENCOUNTER),
  },
  return: {
    note: 'Region 6 on the way home — THE WHITEOUT menu, 5 priced choices (turn 238).',
    keys: expand(`${ENCOUNTER} ${TO_BELL_BURN} a14 a1 2 a27 a1`),
  },
  end: {
    note: 'The full win — WAIT at the ledge, DASH at the falls, SHELTER in the whiteout, home with the bell (turn 382, HP 22/22).',
    keys: expand(`${ENCOUNTER} ${TO_BELL_WAIT} a14 a1 a27 a1 1 ${HOME_DETOUR} ${HOME_STRAIGHT}`),
  },
  death: {
    note: 'QA only — the false bell rung four times. The mountain keeps you (turn 256).',
    keys: expand(`${COVER} d9 d5 d14 d3 d6 d5 d14 3 d5 d9 1 d14 d7 d7 d28 1 d14 a14 a1 d1 d28 d7 w2 s2 d7 1 1 1 1`),
  },
  summit: {
    note: 'QA only — detour past the vault to the Summit Cairn, the blessing (+1 max HP).',
    keys: expand(`${ENCOUNTER} ${TO_BELL_WAIT} d14 d14 2 d14 d14`),
  },
  'whiteout-rope': {
    note: 'QA only — the full win via FOLLOW THE OLD ROPE in the whiteout (1 turn).',
    keys: expand(`${ENCOUNTER} ${TO_BELL_WAIT} a14 a1 a27 a1 4 ${HOME_DETOUR} ${HOME_STRAIGHT}`),
  },
  'whiteout-push': {
    note: 'QA only — the full win via PUSH THROUGH in the whiteout (Crampons make it safe).',
    keys: expand(`${ENCOUNTER} ${TO_BELL_WAIT} a14 a1 a27 a1 2 ${HOME_DETOUR} ${HOME_STRAIGHT}`),
  },
};

// The four shipped shots, in the order shots.json names them. The cover is
// first by name, as the gate requires. Every shot replays from a fresh
// seeded state, so two runs of the same shot print the same screen.
export const SHOT_NAMES = ['cover', 'encounter', 'return', 'end'];
export const SHIPPED_SHOTS = SHOT_NAMES.map((name) => ({ name, ...SHOTS[name] }));
