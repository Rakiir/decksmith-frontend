import { describe, expect, it } from 'vitest'
import { addCard, countBoard, groupByType, manaCurve, moveToBoard, setQuantity, validateDeck } from './deck'

const bolt = { id: 'b1', name: 'Lightning Bolt', type_line: 'Instant', cmc: 1, legalities: { commander: 'legal', pauper: 'legal' } }
const bear = { id: 'g1', name: 'Grizzly Bears', type_line: 'Creature — Bear', cmc: 2, legalities: { commander: 'legal', pauper: 'not_legal' } }
const forest = { id: 'f1', name: 'Forest', type_line: 'Basic Land — Forest', cmc: 0, legalities: { commander: 'legal', pauper: 'legal' } }
const byId = { b1: bolt, g1: bear, f1: forest }

describe('deck helpers', () => {
  it('adds, stacks, changes quantity and removes cards', () => {
    let cards = addCard([], bolt)
    cards = addCard(cards, bolt)
    expect(cards).toEqual([{ scryfall_id: 'b1', name: 'Lightning Bolt', quantity: 2, board: 'main' }])
    cards = setQuantity(cards, 'b1', 1)
    expect(countBoard(cards, 'main')).toBe(1)
    expect(setQuantity(cards, 'b1', 0)).toEqual([])
  })

  it('keeps one row per printing when adding to another board', () => {
    let cards = addCard([], bolt, 'main')
    cards = addCard(cards, bolt, 'sideboard')
    expect(cards).toHaveLength(1)
    expect(cards[0].board).toBe('sideboard')
    expect(moveToBoard(cards, 'b1', 'considering')[0].board).toBe('considering')
  })

  it('groups by type and builds a curve that skips lands', () => {
    const cards = [addCard([], bolt)[0], addCard([], bear)[0], { ...addCard([], forest)[0], quantity: 10 }]
    expect(groupByType(cards, byId).map(([t]) => t)).toEqual(['Creature', 'Instant', 'Land'])
    expect(manaCurve(cards, byId).slice(0, 3)).toEqual([0, 1, 1])
  })

  it('validates format rules', () => {
    const pauper = {
      format: 'pauper',
      cards: [
        { scryfall_id: 'b1', name: 'Lightning Bolt', quantity: 5, board: 'main' },
        { scryfall_id: 'g1', name: 'Grizzly Bears', quantity: 1, board: 'main' },
        { scryfall_id: 'f1', name: 'Forest', quantity: 54, board: 'main' },
      ],
    }
    expect(validateDeck(pauper, byId)).toEqual([
      'Lightning Bolt: 5 copies (max 4).',
      'Grizzly Bears is not legal in pauper.',
    ])
    const commander = { format: 'commander', cards: [{ scryfall_id: 'f1', name: 'Forest', quantity: 100, board: 'main' }] }
    expect(validateDeck(commander, byId)).toEqual([])
  })
})
