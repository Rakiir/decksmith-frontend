import { describe, expect, it } from 'vitest'
import { addCard, countBoard, coverCardId, groupByType, manaCurve, moveToBoard, setQuantity, validateDeck } from './deck'

const bolt = { id: 'b1', name: 'Lightning Bolt', type_line: 'Instant', cmc: 1, legalities: { commander: 'legal', pauper: 'legal' } }
const bear = { id: 'g1', name: 'Grizzly Bears', type_line: 'Creature — Bear', cmc: 2, legalities: { commander: 'legal', pauper: 'not_legal' } }
const forest = { id: 'f1', name: 'Forest', type_line: 'Basic Land — Forest', cmc: 0, legalities: { commander: 'legal', pauper: 'legal' } }
const krenko = { id: 'k1', name: 'Krenko, Mob Boss', type_line: 'Legendary Creature — Goblin', cmc: 4, legalities: { commander: 'legal' } }
const byId = { b1: bolt, g1: bear, f1: forest, k1: krenko }

describe('deck helpers', () => {
  it('adds, stacks, changes quantity and removes cards per board', () => {
    let cards = addCard([], bolt)
    cards = addCard(cards, bolt)
    expect(cards).toEqual([{ scryfall_id: 'b1', quantity: 2, board: 'main' }])
    cards = addCard(cards, bolt, 'sideboard')
    expect(cards).toHaveLength(2)
    cards = setQuantity(cards, 'b1', 'main', 1)
    expect(countBoard(cards, 'main')).toBe(1)
    expect(setQuantity(cards, 'b1', 'main', 0)).toEqual([{ scryfall_id: 'b1', quantity: 1, board: 'sideboard' }])
  })

  it('moves between boards and merges with an existing entry', () => {
    const cards = [
      { scryfall_id: 'b1', quantity: 2, board: 'main' },
      { scryfall_id: 'b1', quantity: 1, board: 'sideboard' },
    ]
    expect(moveToBoard(cards, 'b1', 'main', 'sideboard')).toEqual([{ scryfall_id: 'b1', quantity: 3, board: 'sideboard' }])
  })

  it('groups by type, builds a curve that skips lands, and picks a cover card', () => {
    const cards = [addCard([], bolt)[0], addCard([], bear)[0], { ...addCard([], forest)[0], quantity: 10 }]
    expect(groupByType(cards, byId).map(([t]) => t)).toEqual(['Creature', 'Instant', 'Land'])
    expect(manaCurve(cards, byId).slice(0, 3)).toEqual([0, 1, 1])
    expect(coverCardId({ cards }, byId)).toBe('g1')
    expect(coverCardId({ cards: [...cards, { scryfall_id: 'k1', quantity: 1, board: 'commander' }] }, byId)).toBe('k1')
  })

  it('validates format rules', () => {
    const pauper = {
      format: 'pauper',
      cards: [
        { scryfall_id: 'b1', quantity: 5, board: 'main' },
        { scryfall_id: 'g1', quantity: 1, board: 'main' },
        { scryfall_id: 'f1', quantity: 54, board: 'main' },
      ],
    }
    expect(validateDeck(pauper, byId)).toEqual(['Lightning Bolt: 5 copies (max 4).', 'Grizzly Bears is not legal in pauper.'])
    const commander = {
      format: 'commander',
      cards: [
        { scryfall_id: 'k1', quantity: 1, board: 'commander' },
        { scryfall_id: 'f1', quantity: 99, board: 'main' },
      ],
    }
    expect(validateDeck(commander, byId)).toEqual([])
    expect(validateDeck({ ...commander, cards: commander.cards.slice(1) }, byId)[0]).toBe('No commander chosen.')
  })
})
