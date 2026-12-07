// random.js — a small seeded random source. Every random thing in the game
// (world layout, planet detail, yields) draws from one of these so a seed
// always builds the same expanse, and the staged screenshots never drift.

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

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function rangeInt(rng, lo, hi) {
  return Math.floor(range(rng, lo, hi + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A stable per-site stream: the same site always draws the same craters,
// bands and cracks, frame after frame.
export function siteRng(seed) {
  return mulberry32((seed * 2654435761) >>> 0);
}
