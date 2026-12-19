import { describe, expect, it } from 'vitest'
import { parseDeckList, parseLine } from './decklist'

describe('parseLine', () => {
  it('reads plain, x-suffixed and Arena/Moxfield lines', () => {
    expect(parseLine('4 Lightning Bolt')).toEqual({ name: 'Lightning Bolt', quantity: 4 })
    expect(parseLine('4x Lightning Bolt')).toEqual({ name: 'Lightning Bolt', quantity: 4 })
    expect(parseLine('Sol Ring')).toEqual({ name: 'Sol Ring', quantity: 1 })
    expect(parseLine('1 Sol Ring (C21) 263')).toEqual({ name: 'Sol Ring', quantity: 1, set: 'c21', collector_number: '263' })
    expect(parseLine('1 Sol Ring (C21) 263 *F*')).toEqual({ name: 'Sol Ring', quantity: 1, set: 'c21', collector_number: '263' })
    expect(parseLine('1 Fire // Ice (MH2) 290')).toEqual({ name: 'Fire // Ice', quantity: 1, set: 'mh2', collector_number: '290' })
    expect(parseLine('SB: 2 Pyroblast')).toEqual({ name: 'Pyroblast', quantity: 2, board: 'sideboard' })
  })
})

describe('parseDeckList', () => {
  it('reads an Arena export with sections', () => {
    const text = `Commander\n1 Atraxa, Praetors' Voice (2X2) 190\n\nDeck\n1 Sol Ring (C21) 263\n1 Forest (NEO) 292\n\nSideboard\n1 Swords to Plowshares (STA) 10`
    const { lines, errors } = parseDeckList(text, { format: 'commander' })
    expect(errors).toEqual([])
    expect(lines.map((l) => [l.board, l.name])).toEqual([
      ['commander', "Atraxa, Praetors' Voice"],
      ['main', 'Sol Ring'],
      ['main', 'Forest'],
      ['sideboard', 'Swords to Plowshares'],
    ])
  })

  it('treats cards after a blank line as sideboard in pauper lists without headers', () => {
    const { lines } = parseDeckList('4 Lightning Bolt\n4 Kor Skyfisher\n\n2 Pyroblast', { format: 'pauper' })
    expect(lines.map((l) => l.board)).toEqual(['main', 'main', 'sideboard'])
  })

  it('ignores blank lines in commander lists without headers and merges repeats', () => {
    const { lines } = parseDeckList('1 Sol Ring\n\n1 Arcane Signet\n1 sol ring', { format: 'commander' })
    expect(lines).toEqual([
      { board: 'main', name: 'Sol Ring', quantity: 2 },
      { board: 'main', name: 'Arcane Signet', quantity: 1 },
    ])
  })

  it('reads Moxfield headers and skips comments', () => {
    const text = `// Commander\n1 Krenko, Mob Boss\n// Mainboard\n1 Goblin Matron\nSIDEBOARD:\n1 Shock\nMAYBEBOARD:\n1 Goblin Lackey`
    const { lines } = parseDeckList(text, { format: 'commander' })
    expect(lines.map((l) => l.board)).toEqual(['commander', 'main', 'sideboard', 'considering'])
  })

  it('reads a Moxfield CSV export', () => {
    const csv = `"Count","Tradelist Count","Name","Edition","Condition","Language","Foil","Tags","Last Modified","Collector Number"\n"4","0","Lightning Bolt","m11","Near Mint","English","","","2024-01-01","149"\n"2","0","Fire // Ice","mh2","Near Mint","English","foil","","2024-01-01","290"`
    const { lines } = parseDeckList(csv)
    expect(lines).toEqual([
      { name: 'Lightning Bolt', quantity: 4, board: 'main', set: 'm11', collector_number: '149' },
      { name: 'Fire // Ice', quantity: 2, board: 'main', set: 'mh2', collector_number: '290' },
    ])
  })
})

import { buildDeckCards } from './decklist'

describe('buildDeckCards', () => {
  const krenko = { id: 'k1', name: 'Krenko, Mob Boss' }
  const atraxa = { id: 'a1', name: "Atraxa, Praetors' Voice" }
  const ring = { id: 'r1', name: 'Sol Ring' }

  it('adds the picked commander, replacing a listed one and removing it from the main deck', () => {
    const resolved = [
      { card: atraxa, quantity: 1, board: 'commander' },
      { card: krenko, quantity: 1, board: 'main' },
      { card: ring, quantity: 1, board: 'main' },
    ]
    expect(buildDeckCards({ format: 'commander', resolved, commander: krenko })).toEqual([
      { scryfall_id: 'r1', quantity: 1, board: 'main' },
      { scryfall_id: 'k1', quantity: 1, board: 'commander' },
    ])
  })

  it('keeps a listed commander when none is picked, and moves it to main for pauper', () => {
    const resolved = [{ card: atraxa, quantity: 1, board: 'commander' }]
    expect(buildDeckCards({ format: 'commander', resolved, commander: null })[0].board).toBe('commander')
    expect(buildDeckCards({ format: 'pauper', resolved, commander: null })[0].board).toBe('main')
  })
})
