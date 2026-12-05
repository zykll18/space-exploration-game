// Starlight Survey — a small seeded random source, so one seed always builds the same
// sector: the same planets, the same asteroids, the same starfield. Screenshots and
// replays stay reproducible, and the game never reads the clock to place anything.
export function createRandom(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  // mulberry32: four integer ops, a full period, good enough for a sector.
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // A value that drifts smoothly: for nebula placement and planet wobble.
    angle() {
      return next() * Math.PI * 2;
    },
  };
}
