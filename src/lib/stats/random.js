// Seeded random numbers and an unbiased shuffle, so simulations can be repeated.

/** mulberry32: small, fast 32-bit PRNG. Returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Uniform integer in [0, n). */
export const randomInt = (rng, n) => Math.floor(rng() * n)

/**
 * Fisher-Yates shuffle, in place. With `count`, only the first `count` positions
 * are shuffled (a partial Fisher-Yates): those positions are then a uniformly
 * random draw without replacement, which is all an opening hand needs.
 */
export function fisherYates(array, rng, count = array.length) {
  const stop = Math.min(count, array.length - 1)
  for (let i = 0; i < stop; i++) {
    const j = i + randomInt(rng, array.length - i)
    const tmp = array[i]
    array[i] = array[j]
    array[j] = tmp
  }
  return array
}

/** Stable 32-bit FNV-1a hash of a string, used for deck hashes and default seeds. */
export function hashString(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
