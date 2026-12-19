// Monte Carlo opening-hand simulation. Pure: runs in a Web Worker or in tests.
import { fisherYates, mulberry32 } from './random'

/**
 * library: array of { key, isLand } with one element per physical card.
 * Returns land-count histogram, averages and sample hands (indexes into library).
 * Every trial reshuffles the library with an unbiased partial Fisher-Yates and
 * takes the top handSize cards.
 */
export function simulateOpeningHands(library, { trials = 100000, seed = 1, handSize = 7, keepMin = 2, keepMax = 5, samplesPerBucket = 3, onProgress } = {}) {
  const size = library.length
  const hand = Math.min(handSize, size)
  const rng = mulberry32(seed)
  const order = Array.from({ length: size }, (_, i) => i)
  const isLand = Uint8Array.from(library, (c) => (c.isLand ? 1 : 0))
  const counts = new Array(hand + 1).fill(0)
  const samples = Array.from({ length: hand + 1 }, () => [])
  const seen = new Array(hand + 1).fill(0)
  let landTotal = 0
  const step = Math.max(1, Math.floor(trials / 20))

  for (let t = 0; t < trials; t++) {
    fisherYates(order, rng, hand)
    let lands = 0
    for (let i = 0; i < hand; i++) lands += isLand[order[i]]
    counts[lands]++
    landTotal += lands
    // Reservoir sampling keeps a uniform random selection of real simulated hands per land count.
    const n = ++seen[lands]
    if (samples[lands].length < samplesPerBucket) samples[lands].push({ trial: t + 1, cards: order.slice(0, hand) })
    else {
      const j = Math.floor(rng() * n)
      if (j < samplesPerBucket) samples[lands][j] = { trial: t + 1, cards: order.slice(0, hand) }
    }
    if (onProgress && (t + 1) % step === 0) onProgress((t + 1) / trials)
  }

  let keep = 0
  for (let k = keepMin; k <= Math.min(keepMax, hand); k++) keep += counts[k]
  return {
    trials,
    seed,
    handSize: hand,
    librarySize: size,
    landCount: isLand.reduce((a, b) => a + b, 0),
    counts,
    percentages: counts.map((c) => (trials ? c / trials : 0)),
    keepRange: [keepMin, keepMax],
    keepRate: trials ? keep / trials : 0,
    averageLands: trials ? landTotal / trials : 0,
    samples,
  }
}
