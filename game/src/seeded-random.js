// Deterministic random numbers for FROST DRIFT. Every star, planet jitter and
// asteroid field comes from one seed, so a given seed always builds the same
// Pale Expanse and every screenshot scene replays identically.

/** Mulberry32: a tiny, fast seeded generator with a full 32-bit period. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [min, max], both ends included. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One element of `items`, chosen by the generator. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** True with probability `p` (0..1). */
    chance(p) {
      return next() < p;
    },
    /** A random angle in radians, for spins and scatter. */
    angle() {
      return next() * Math.PI * 2;
    },
    /** A shuffled copy of `items` (the original is left alone). */
    shuffled(items) {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
  };
}
