// random.js — one job: the seeded dice. Every random draw in the game
// comes from here, in a fixed order, so the same seed plays the same run
// on any machine. No Math.random, no clock, no outside input.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small wrapper so call sites read like the game they play.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // Integer in [0, n).
    int(n) {
      return Math.floor(next() * n);
    },
    // True with probability p. Consumes exactly one draw either way.
    chance(p) {
      return next() < p;
    },
    // One element of an array, uniformly.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // Shuffle a copy in place order, Fisher-Yates, one draw per swap.
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
