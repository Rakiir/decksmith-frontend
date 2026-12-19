import { describe, expect, it } from 'vitest'
import * as F from './fixtures'
import { buildLibrary, deckContentHash } from './library'
import { landQuestions, manaCurveStats, tagDistribution, typeDistribution } from './distribution'
import { probAtLeast, probExactly } from './probability'

const sample = () =>
  F.makeDeck([
    [F.commander, 1, 'commander'],
    [F.plains, 30],
    [F.emeriaMdfc, 1, 'main', ['Finisher']],
    [F.counterspell, 1, 'main', ['Interaction', 'Counterspell']],
    [F.swords, 2, 'main', ['Interaction']],
    [F.steelOverseer, 1],
    [F.fireball, 1],
    [F.solRing, 1, 'main', ['Ramp']],
    [F.island, 3, 'sideboard'],
  ])

describe('library', () => {
  it('keeps commanders and other boards out of the library', () => {
    const { deck, cardsById } = sample()
    const lib = buildLibrary(deck, cardsById)
    expect(lib.size).toBe(37)
    expect(lib.commanders).toHaveLength(1)
    expect(lib.landCount).toBe(31) // MDFC counts as a land by default
    expect(buildLibrary(deck, cardsById, { mdfcAsLand: false }).landCount).toBe(30)
  })
  it('changes its hash when the deck changes', () => {
    const { deck } = sample()
    const before = deckContentHash(deck)
    expect(deckContentHash({ cards: [...deck.cards].reverse() })).toBe(before)
    expect(deckContentHash({ cards: deck.cards.map((c, i) => (i === 1 ? { ...c, quantity: 29 } : c)) })).not.toBe(before)
  })
  it('handles an empty deck', () => {
    const lib = buildLibrary({ cards: [] }, {})
    expect(lib.size).toBe(0)
    expect(landQuestions(lib)).toBeNull()
    expect(manaCurveStats(lib).average).toBeNull()
    expect(typeDistribution(lib).rows.every((r) => r.count === 0 && r.opening === 0)).toBe(true)
  })
})

describe('mana curve', () => {
  it('counts spells by quantity, skips lands, uses X = 0 and shows the commander apart', () => {
    const { deck, cardsById } = sample()
    const c = manaCurveStats(buildLibrary(deck, cardsById))
    // Swords x2 (1), Fireball (1, X=0), Sol Ring (1), Counterspell (2), Overseer (2), Emeria's Call (7)
    expect(c.counts.slice(0, 8)).toEqual([0, 4, 2, 0, 0, 0, 0, 1])
    expect(c.total).toBe(7)
    expect(c.average).toBeCloseTo((4 + 4 + 7) / 7, 12)
    expect(c.median).toBe(1)
    expect(c.highest).toBe(7)
    expect(c.commanders).toEqual([{ name: 'Raffine, Scheming Seer', manaValue: 3 }])
    expect(c.mdfcs).toBe(1)
    expect(c.xSpells).toBe(1)
  })
  it('puts mana value 10 and up in one bucket', () => {
    const big = { id: 'big', name: 'Big', type_line: 'Creature', cmc: 15, mana_cost: '{15}' }
    const { deck, cardsById } = F.makeDeck([[big, 1]])
    expect(manaCurveStats(buildLibrary(deck, cardsById)).counts[10]).toBe(1)
  })
})

describe('type and tag distribution', () => {
  it('counts a card once in each of its types, including MDFC faces', () => {
    const { deck, cardsById } = sample()
    const lib = buildLibrary(deck, cardsById)
    const rows = Object.fromEntries(typeDistribution(lib).rows.map((r) => [r.type, r]))
    expect(rows.Land.count).toBe(31)
    expect(rows.Sorcery.count).toBe(2) // Fireball + Emeria's Call
    expect(rows.Artifact.count).toBe(2) // Sol Ring + Steel Overseer
    expect(rows.Creature.count).toBe(1) // Steel Overseer
    expect(rows.Instant.count).toBe(3)
    expect(rows.Instant.share).toBeCloseTo(3 / 37, 12)
    expect(rows.Instant.opening).toBeCloseTo(probAtLeast(37, 3, 7, 1), 12)
    expect(rows.Instant.byTurn).toBeCloseTo(probAtLeast(37, 3, 11, 1), 12)
  })
  it('counts tags per card, with overlapping tags', () => {
    const { deck, cardsById } = sample()
    const tags = Object.fromEntries(tagDistribution(buildLibrary(deck, cardsById)).map((t) => [t.tag, t]))
    expect(tags.Interaction.count).toBe(3)
    expect(tags.Counterspell.count).toBe(1)
    expect(tags.Ramp.opening).toBeCloseTo(7 / 37, 12)
  })
})

describe('land questions', () => {
  it('keeps exactly, at least and by-turn-four questions apart', () => {
    const { deck, cardsById } = F.makeDeck([
      [F.plains, 37],
      [F.swords, 62],
    ])
    const q = landQuestions(buildLibrary(deck, cardsById))
    expect(q.exactlyThreeInOpening).toBeCloseTo(probExactly(99, 37, 7, 3), 12)
    expect(q.atLeastThreeInOpening).toBeCloseTo(0.5246842417115791, 12)
    expect(q.atLeastFourByTurnFour).toBeCloseTo(0.648803708244988, 12)
  })
})
