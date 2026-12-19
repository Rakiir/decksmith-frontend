import { describe, expect, it } from 'vitest'
import {
  cardsSeenByTurn,
  distribution,
  expectedMatches,
  hypergeometricPmf,
  logChoose,
  oddsByTurn,
  probAtLeast,
  probAtMost,
  probExactly,
  probNone,
  probOneOrMore,
} from './probability'

// Reference values below were computed independently with Python's exact
// integer math.comb: comb(K,k) * comb(N-K,n-k) / comb(N,n).
describe('hypergeometric', () => {
  it('matches known results', () => {
    expect(probOneOrMore(60, 4, 7)).toBeCloseTo(0.3994996257446656, 12)
    expect(probExactly(99, 37, 7, 3)).toBeCloseTo(0.2911564765070266, 12)
    expect(probAtLeast(99, 37, 7, 3)).toBeCloseTo(0.5246842417115791, 12)
    expect(probAtLeast(99, 37, 11, 4)).toBeCloseTo(0.648803708244988, 12)
    expect(probExactly(40, 17, 7, 2)).toBeCloseTo(0.24546084546084546, 12)
  })

  it('handles drawing zero, one and several matching cards', () => {
    expect(probNone(99, 1, 7)).toBeCloseTo(92 / 99, 12)
    expect(probExactly(99, 1, 7, 1)).toBeCloseTo(7 / 99, 12)
    expect(probExactly(10, 3, 3, 2)).toBeCloseTo((3 * 7) / 120, 12)
  })

  it('handles drawing all matching cards', () => {
    expect(probExactly(10, 3, 3, 3)).toBeCloseTo(1 / 120, 12)
    expect(probExactly(10, 3, 10, 3)).toBe(1)
  })

  it('handles no matching cards and all cards matching', () => {
    expect(probOneOrMore(99, 0, 7)).toBe(0)
    expect(probNone(99, 0, 7)).toBe(1)
    expect(probExactly(99, 99, 7, 7)).toBe(1)
    expect(probAtLeast(99, 99, 7, 1)).toBe(1)
  })

  it('caps draws at the library size', () => {
    expect(probExactly(5, 2, 10, 2)).toBe(1)
    expect(probAtLeast(5, 2, 10, 3)).toBe(0)
  })

  it('returns 0 for impossible outcomes', () => {
    expect(probExactly(99, 2, 7, 3)).toBe(0)
    expect(probExactly(10, 9, 3, 0)).toBe(0) // only 1 non-matching card, can't draw 3 non-matches
  })

  it('sums to 100% across all outcomes', () => {
    for (const [N, K, n] of [
      [99, 37, 7],
      [99, 1, 11],
      [60, 24, 7],
      [40, 17, 15],
      [250, 90, 30],
    ]) {
      expect(distribution(N, K, n).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
      expect(probAtMost(N, K, n, 2) + probAtLeast(N, K, n, 3)).toBeCloseTo(1, 12)
    }
  })

  it('is numerically stable for large libraries', () => {
    expect(Number.isFinite(logChoose(10000, 5000))).toBe(true)
    expect(distribution(10000, 4000, 60).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
    expect(hypergeometricPmf(10000, 4000, 60, 24)).toBeGreaterThan(0.09)
  })

  it('rejects invalid input', () => {
    expect(() => probExactly(10, 11, 3, 1)).toThrow(RangeError)
    expect(() => probExactly(10, -1, 3, 1)).toThrow(RangeError)
    expect(() => probExactly(10, 2.5, 3, 1)).toThrow(RangeError)
  })

  it('computes expected matches', () => {
    expect(expectedMatches(99, 37, 7)).toBeCloseTo(259 / 99, 12)
  })
})

describe('cards seen by turn', () => {
  it('uses the Commander multiplayer assumptions by default', () => {
    expect([0, 1, 2, 3, 4].map((t) => cardsSeenByTurn(t))).toEqual([7, 8, 9, 10, 11])
  })
  it('supports no draw on turn one and other hand sizes', () => {
    expect(cardsSeenByTurn(1, { drawOnTurnOne: false })).toBe(7)
    expect(cardsSeenByTurn(3, { handSize: 6 })).toBe(9)
  })
  it('gives singleton odds by turn', () => {
    const odds = oddsByTurn(99, 1)
    expect(odds.map((o) => o.cardsSeen)).toEqual([7, 8, 9, 10, 11])
    expect(odds[4].probability).toBeCloseTo(11 / 99, 12)
    expect(oddsByTurn(99, 2, { turns: [4], atLeast: 2 })[0].probability).toBeCloseTo(0.011337868480725627, 12)
  })
})
