import { describe, expect, it } from 'vitest'
import * as F from './fixtures'
import { buildLibrary } from './library'
import { analyzeManaBase, lookupRequirement, spellRequirements, weightedSources } from './manaBase'
import { parseManaCost } from './manaCost'
import { classifyCard, landEntry } from './manaSources'
import { KARSTEN_2022 } from '../../data/karsten2022'

const WU = ['W', 'U']

describe('mana source classification', () => {
  it('basic lands', () => {
    expect(classifyCard(F.plains)).toMatchObject({ category: 'land', colors: ['W'], untapped: true })
  })
  it('dual lands, including shock lands as untapped', () => {
    expect(classifyCard(F.hallowedFountain)).toMatchObject({ category: 'land', colors: WU, untapped: true })
  })
  it('tap lands', () => {
    expect(classifyCard(F.azoriusChancery)).toMatchObject({ category: 'land', colors: WU, untapped: false })
  })
  it('conditional lands are not untapped for turn one', () => {
    expect(landEntry(F.glacialFortress.oracle_text)).toBe('conditional')
    expect(classifyCard(F.glacialFortress)).toMatchObject({ category: 'land', untapped: false, uncertain: true })
  })
  it('fetch lands find the colors of the types they name', () => {
    expect(classifyCard(F.floodedStrand, { deckColors: ['W', 'U', 'B'] })).toMatchObject({ category: 'fetch', colors: WU, untapped: true })
  })
  it('Fabled Passage finds any deck color and is grouped with Pathways', () => {
    expect(classifyCard(F.fabledPassage, { deckColors: ['W', 'U', 'B'] })).toMatchObject({ category: 'pathway', colors: ['W', 'U', 'B'], untapped: false })
  })
  it('Pathways make each face color', () => {
    expect(classifyCard(F.pathway)).toMatchObject({ category: 'pathway', colors: WU })
  })
  it('multiple-color sources', () => {
    expect(classifyCard(F.commandTower).colors).toEqual(['W', 'U', 'B', 'R', 'G'])
  })
  it('opponent-dependent lands are marked for conservative weighting', () => {
    expect(classifyCard(F.exoticOrchard)).toMatchObject({ category: 'opponentLand', uncertain: true })
  })
  it('mana rocks', () => {
    expect(classifyCard(F.azoriusSignet)).toMatchObject({ category: 'rock', colors: WU })
    expect(classifyCard(F.solRing)).toMatchObject({ category: 'rock', colors: ['C'] })
  })
  it('mana dorks', () => {
    expect(classifyCard(F.llanowarElves)).toMatchObject({ category: 'dork', colors: ['G'] })
  })
  it('ramp spells by mana value', () => {
    expect(classifyCard(F.rampantGrowth, { deckColors: ['G', 'U'] })).toMatchObject({ category: 'ramp2', colors: ['G', 'U'] })
    expect(classifyCard(F.cultivate, { deckColors: ['G'] })).toMatchObject({ category: 'ramp3', colors: ['G'] })
  })
  it('one-shot Treasure makers, but not repeating ones', () => {
    expect(classifyCard(F.unexpectedWindfall)).toMatchObject({ category: 'treasure', treasures: 2 })
    expect(classifyCard(F.smothering).category).toBe('none')
  })
  it('MDFCs', () => {
    expect(classifyCard(F.emeriaMdfc)).toMatchObject({ category: 'mdfc', colors: ['W'], mythic: true, untapped: true })
  })
  it('cards that do not make mana', () => {
    expect(classifyCard(F.counterspell).category).toBe('none')
    expect(classifyCard(F.steelOverseer).category).toBe('none')
  })
})

describe('mana costs', () => {
  it('parses colored, generic, X, hybrid, colorless and snow symbols', () => {
    const p = parseManaCost('{X}{2}{W}{W/U}{C}{S}{G/P}{2/R}', { xValue: 3 })
    expect(p.generic).toBe(5)
    expect(p.pips).toMatchObject({ W: 1, C: 1, S: 1, U: 0 })
    expect(p.hybrid).toEqual([['W', 'U']])
    expect(p.phyrexian).toBe(1)
    expect(p.twobrid).toBe(1)
    expect(p.manaValue).toBe(3 + 2 + 1 + 1 + 1 + 1 + 1 + 2)
  })
})

describe('Karsten requirements', () => {
  it('reads listed rows exactly', () => {
    expect(lookupRequirement(0, 1)).toMatchObject({ pattern: 'C', sources: 19, exact: true })
    expect(lookupRequirement(2, 2)).toMatchObject({ pattern: '2CC', sources: 26, exact: true })
    expect(lookupRequirement(4, 3)).toMatchObject({ pattern: '4CCC', sources: 26 })
    expect(lookupRequirement(5, 2)).toMatchObject({ pattern: '5CC', sources: 20 })
  })
  it('maps costs outside the table to the nearest listed row without interpolating', () => {
    expect(lookupRequirement(6, 1)).toMatchObject({ pattern: '5C', sources: 14, exact: false })
    expect(lookupRequirement(4, 4)).toMatchObject({ pattern: '1CCCC', exact: false })
  })
  it('has every pattern the spec lists', () => {
    for (const k of ['C', '1C', '2C', '3C', '4C', '5C', 'CC', '1CC', '2CC', '3CC', '4CC', 'CCC', '1CCC', '2CCC', '3CCC', 'CCCC', '1CCCC', '4CCC', '5CC']) {
      expect(KARSTEN_2022.sources99[k]).toBeGreaterThan(0)
    }
  })
})

const wuDeck = (extra = []) =>
  F.makeDeck([
    [F.wuCommander, 1, 'commander'],
    [F.plains, 14],
    [F.island, 14],
    [F.hallowedFountain, 1],
    [F.azoriusChancery, 1],
    [F.azoriusSignet, 1],
    [F.counterspell, 1],
    [F.swords, 1],
    [F.absorb, 1],
    [F.hybridSpell, 1],
    ...extra,
  ])

describe('mana base analysis', () => {
  it('turn-one spells count only untapped lands', () => {
    const { deck, cardsById } = wuDeck()
    const result = analyzeManaBase(buildLibrary(deck, cardsById))
    const swords = result.spells.find((s) => s.name === 'Swords to Plowshares').requirements[0]
    // 14 Plains + shock land; the tapped Guildgate and the Signet do not count on turn one.
    expect(swords).toMatchObject({ pattern: 'C', required: 19, available: 15, met: false })
    expect(result.counts.untappedTurnOne).toBe(29)
  })

  it('rocks count from mana value three and tapped lands from turn two', () => {
    const { deck, cardsById } = wuDeck()
    const { sources } = analyzeManaBase(buildLibrary(deck, cardsById))
    expect(weightedSources(sources, ['U'], 2)).toBe(16) // 14 Island + shock + Guildgate
    expect(weightedSources(sources, ['U'], 3)).toBe(16.75) // + Signet at 0.75
  })

  it('gold spells add one source per color and check the combined colors', () => {
    const { deck, cardsById } = wuDeck()
    const absorb = analyzeManaBase(buildLibrary(deck, cardsById)).spells.find((s) => s.name === 'Absorb')
    const byLabel = Object.fromEntries(absorb.requirements.map((r) => [r.label, r]))
    expect(byLabel.W).toMatchObject({ pattern: '2C', required: 19 })
    expect(byLabel.U).toMatchObject({ pattern: '1CC', required: 29 })
    expect(byLabel.WU).toMatchObject({ pattern: 'CCC', required: 37, available: 30.75 })
  })

  it('hybrid pips can be paid with either color', () => {
    const { deck, cardsById } = wuDeck()
    const hybrid = analyzeManaBase(buildLibrary(deck, cardsById)).spells.find((s) => s.name === 'Hybrid Test Spell')
    expect(hybrid.requirements).toHaveLength(1)
    expect(hybrid.requirements[0]).toMatchObject({ types: ['U', 'W'], pattern: '1C', required: 19, available: 30, met: true })
  })

  it('colorless requirements are their own type', () => {
    const { deck, cardsById } = wuDeck([
      [F.thoughtKnot, 1],
      [F.solRing, 1],
    ])
    const result = analyzeManaBase(buildLibrary(deck, cardsById))
    const tks = result.spells.find((s) => s.name === 'Thought-Knot Seer').requirements[0]
    expect(tks.types).toEqual(['C'])
    expect(tks.available).toBe(0.75) // Sol Ring
    expect(result.colors.map((c) => c.type)).toContain('C')
  })

  it('uses X values and expected costs set by hand', () => {
    const r = spellRequirements(F.fireball, [], { xValues: { fireball: 4 } }, 'fireball')
    expect(r.manaValue).toBe(5)
    expect(r.requirements[0].pattern).toBe('4C')
    const convoke = spellRequirements(F.absorb, [], { costOverrides: { absorb: '{U}' } }, 'absorb')
    expect(convoke.requirements[0].pattern).toBe('C')
  })

  it('counts dorks only when the deck can cast them', () => {
    const few = F.makeDeck([
      [F.forest, 5],
      [F.llanowarElves, 1],
      [F.island, 30],
    ])
    expect(analyzeManaBase(buildLibrary(few.deck, few.cardsById)).sources.find((s) => s.category === 'dork').weight).toBe(0)
    const many = F.makeDeck([
      [F.forest, 30],
      [F.llanowarElves, 1],
    ])
    expect(analyzeManaBase(buildLibrary(many.deck, many.cardsById)).sources.find((s) => s.category === 'dork').weight).toBe(0.5)
  })

  it('weights MDFCs and Pathways by deck colors', () => {
    const three = F.makeDeck([
      [F.commander, 1, 'commander'],
      [F.pathway, 1],
      [F.emeriaMdfc, 1],
    ])
    const s3 = analyzeManaBase(buildLibrary(three.deck, three.cardsById)).sources
    expect(s3.find((s) => s.category === 'pathway').weight).toBe(0.67)
    expect(s3.find((s) => s.category === 'mdfc').weight).toBe(1) // mythic
    const two = F.makeDeck([
      [F.wuCommander, 1, 'commander'],
      [F.pathway, 1],
    ])
    expect(analyzeManaBase(buildLibrary(two.deck, two.cardsById)).sources[0].weight).toBe(1)
  })

  it('applies manual corrections', () => {
    const { deck, cardsById } = wuDeck([[F.smothering, 1]])
    const result = analyzeManaBase(buildLibrary(deck, cardsById), { overrides: { tithe: 'treasure', signet: 'none' } })
    expect(result.sources.find((s) => s.key === 'tithe')).toMatchObject({ category: 'treasure', weight: 0.25, overridden: true })
    expect(result.sources.find((s) => s.key === 'signet').weight).toBe(0)
  })

  it('warns about cards with missing data instead of treating them as normal', () => {
    const { deck, cardsById } = wuDeck()
    deck.cards.push({ scryfall_id: 'missing', quantity: 1, board: 'main' })
    const result = analyzeManaBase(buildLibrary(deck, cardsById))
    expect(result.warnings.some((w) => /missing/i.test(w.message))).toBe(true)
  })
})
