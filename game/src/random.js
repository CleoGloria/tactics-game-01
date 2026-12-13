// Seeded random generator (mulberry32) plus a tiny string-seed hash, so
// ?seed=anything gives the same battle, the same hit rolls and the same
// screenshot staging every time.

export function hashSeedText(text) {
  let h = 2166136261;
  for (let i = 0; i < String(text).length; i++) {
    h ^= String(text).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function createRandom(seed) {
  let a = (typeof seed === 'string' ? hashSeedText(seed) : seed | 0) || 1;
  const random = function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.int = (n) => Math.floor(random() * n);
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (percent) => random() * 100 < percent;
  return random;
}
