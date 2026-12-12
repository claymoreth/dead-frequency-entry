// rng.js — deterministic seeded random number generation for DEAD FREQUENCY.
// Every random decision in a run flows through one mulberry32 generator so a
// seed fully reproduces a run (map layout, shuffles, enemy intents, crits).

// makeRng(seed) -> function returning floats in [0, 1).
// The seed is coerced to an unsigned 32-bit integer; string seeds are hashed
// so a seed typed into a menu or passed in a URL still works.
export function makeRng(seed) {
  let state = hashSeedToUint32(seed);
  const rng = function nextRandomFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.seed = seed;
  rng.getState = function getRngState() {
    return state >>> 0;
  };
  return rng;
}

function hashSeedToUint32(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    // Mix the number a little so nearby seeds (timestamps) diverge fast.
    let h = Math.floor(Math.abs(seed)) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x21f0aaad);
    h ^= h >>> 15;
    return h >>> 0;
  }
  const text = String(seed == null ? 'dead-frequency' : seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// rngInt(rng, min, max) -> integer in [min, max], both ends inclusive.
export function rngInt(rng, min, max) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// rngPick(rng, array) -> one random element, or undefined for an empty array.
export function rngPick(rng, array) {
  if (!array || array.length === 0) return undefined;
  return array[Math.floor(rng() * array.length)];
}

// rngShuffle(rng, array) -> Fisher-Yates shuffle in place; returns the array
// so callers can use it inline either way.
export function rngShuffle(rng, array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = array[i];
    array[i] = array[j];
    array[j] = tmp;
  }
  return array;
}

// rngChance(rng, probability) -> boolean. Probability is 0..1; values above 1
// are read as percents (25 means 25%) so data files can use either style.
export function rngChance(rng, probability) {
  let p = Number(probability) || 0;
  if (p > 1) p /= 100;
  if (p <= 0) return false;
  if (p >= 1) return true;
  return rng() < p;
}

// Weighted choice: entries are objects, weightOf(entry) returns its weight.
// Falls back to a uniform pick when every weight is zero or missing.
export function rngWeightedPick(rng, entries, weightOf) {
  if (!entries || entries.length === 0) return undefined;
  let total = 0;
  const weights = entries.map((entry) => {
    const w = Math.max(0, Number(weightOf(entry)) || 0);
    total += w;
    return w;
  });
  if (total <= 0) return rngPick(rng, entries);
  let roll = rng() * total;
  for (let i = 0; i < entries.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return entries[i];
  }
  return entries[entries.length - 1];
}
