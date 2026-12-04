// Seeded RNG (mulberry32) and the visual streams that hang off it. The simulation
// never touches the built-in nondeterministic random source: every stream is
// created from an explicit seed, so a fixed seed always draws the same stars,
// dust and craters.
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A named stream: same seed + same name always gives the same sequence. */
export function streamFor(seed, name) {
  let h = seed >>> 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (Math.imul(h, 31) + name.charCodeAt(i)) | 0;
  }
  return createRng(h);
}
