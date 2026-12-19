import { describe, expect, it } from 'vitest'
import { simulateOpeningHands } from './montecarlo'
import { fisherYates, mulberry32 } from './random'
import { distribution } from './probability'

const deck = (lands, size) => Array.from({ length: size }, (_, i) => ({ key: `c${i}`, isLand: i < lands }))

describe('random', () => {
  it('is reproducible from a seed', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(mulberry32(1)()).not.toEqual(mulberry32(2)())
  })

  it('shuffles without bias', () => {
    // Position 0 after a shuffle of 5 elements must be uniform: chi-square test.
    const rng = mulberry32(7)
    const counts = [0, 0, 0, 0, 0]
    const trials = 50000
    for (let t = 0; t < trials; t++) counts[fisherYates([0, 1, 2, 3, 4], rng)[0]]++
    const expected = trials / 5
    const chi = counts.reduce((s, c) => s + (c - expected) ** 2 / expected, 0)
    expect(chi).toBeLessThan(18.47) // p = 0.001 with 4 degrees of freedom
  })

  it('keeps every card exactly once', () => {
    const arr = fisherYates(
      Array.from({ length: 99 }, (_, i) => i),
      mulberry32(3),
    )
    expect([...arr].sort((a, b) => a - b)).toEqual(Array.from({ length: 99 }, (_, i) => i))
  })
})

describe('opening hand simulation', () => {
  it('agrees with the exact distribution', () => {
    const result = simulateOpeningHands(deck(37, 99), { trials: 100000, seed: 11 })
    const exact = distribution(99, 37, 7)
    result.percentages.forEach((p, k) => expect(Math.abs(p - exact[k])).toBeLessThan(0.006))
    expect(result.averageLands).toBeCloseTo((7 * 37) / 99, 1)
    expect(result.counts.reduce((a, b) => a + b, 0)).toBe(100000)
  })

  it('reports the 2-5 land keep rate', () => {
    const r = simulateOpeningHands(deck(37, 99), { trials: 20000, seed: 5 })
    expect(r.keepRate).toBeCloseTo(r.counts.slice(2, 6).reduce((a, b) => a + b, 0) / 20000, 12)
  })

  it('is reproducible with the same seed', () => {
    const a = simulateOpeningHands(deck(36, 99), { trials: 5000, seed: 9 })
    const b = simulateOpeningHands(deck(36, 99), { trials: 5000, seed: 9 })
    expect(a.counts).toEqual(b.counts)
    expect(a.samples).toEqual(b.samples)
  })

  it('keeps real simulated hands as samples', () => {
    const lib = deck(37, 99)
    const r = simulateOpeningHands(lib, { trials: 2000, seed: 2 })
    r.samples.forEach((hands, lands) => {
      for (const h of hands) {
        expect(h.cards).toHaveLength(7)
        expect(new Set(h.cards).size).toBe(7)
        expect(h.cards.filter((i) => lib[i].isLand)).toHaveLength(lands)
      }
    })
  })

  it('works for other deck sizes, including libraries smaller than a hand', () => {
    const r = simulateOpeningHands(deck(24, 60), { trials: 1000, seed: 1 })
    expect(r.librarySize).toBe(60)
    const tiny = simulateOpeningHands(deck(2, 4), { trials: 10, seed: 1 })
    expect(tiny.handSize).toBe(4)
    expect(tiny.counts[2]).toBe(10)
  })

  it('returns the requested number of trials, 7-card hands, and no card beyond its quantity', () => {
    // 4 copies of a card (key "bolt") plus 95 singletons
    const lib = [...Array.from({ length: 4 }, () => ({ key: 'bolt', isLand: false })), ...deck(36, 95)]
    const r = simulateOpeningHands(lib, { trials: 3000, seed: 4, samplesPerBucket: 50 })
    expect(r.trials).toBe(3000)
    expect(r.counts.reduce((a, b) => a + b, 0)).toBe(3000)
    for (const h of r.samples.flat()) {
      expect(h.cards).toHaveLength(7)
      const perKey = {}
      for (const i of h.cards) perKey[lib[i].key] = (perKey[lib[i].key] || 0) + 1
      expect(perKey.bolt || 0).toBeLessThanOrEqual(4)
      for (const [k, n] of Object.entries(perKey)) if (k !== 'bolt') expect(n).toBe(1)
    }
  })

  it('converges toward the exact probabilities as trials increase', () => {
    const exact = distribution(99, 37, 7)
    const error = (trials) => {
      const r = simulateOpeningHands(deck(37, 99), { trials, seed: 123 })
      return Math.max(...r.percentages.map((p, k) => Math.abs(p - exact[k])))
    }
    const small = error(1000)
    const large = error(200000)
    expect(large).toBeLessThan(small)
    expect(large).toBeLessThan(0.004)
  })
})
