// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BOLT = 'e3285e6b-3e79-4d7c-bf96-d920f973b80d'
const RING = '4cbc6901-6a4a-4d0a-83ea-7eefa3b35021'

let api
beforeEach(async () => {
  vi.stubEnv('VITE_DECK_STORAGE', 'local')
  vi.resetModules()
  api = await import('./decks')
})
afterEach(() => {
  vi.unstubAllEnvs()
  localStorage.clear()
})

const tagsOf = (deck, sid) => deck.cards.filter((c) => c.scryfall_id === sid).map((c) => c.tags)

describe('local deck tags', () => {
  it('tags cards per deck, in every board, and drops tags of removed cards', async () => {
    const deck = await api.createDeck({
      title: 'Burn',
      format: 'pauper',
      cards: [
        { scryfall_id: BOLT, quantity: 4, board: 'main' },
        { scryfall_id: BOLT, quantity: 1, board: 'sideboard' },
        { scryfall_id: RING, quantity: 1, board: 'main' },
      ],
    })
    const other = await api.createDeck({ title: 'Other', format: 'pauper', cards: [{ scryfall_id: BOLT, quantity: 1, board: 'main' }] })
    expect(deck.tags).toEqual([])

    let d = await api.tagCard(deck.id, BOLT, { name: ' Removal ' })
    d = await api.tagCard(deck.id, BOLT, { name: 'removal' }) // same tag, any case
    expect(d.tags).toEqual([{ id: 1, name: 'Removal', card_count: 1 }])
    d = await api.tagCard(deck.id, RING, { name: 'Ramp' })
    d = await api.tagCard(deck.id, BOLT, { tagId: 2 })
    expect(tagsOf(d, BOLT)).toEqual([['Ramp', 'Removal'], ['Ramp', 'Removal']])
    expect((await api.getDeck(other.id)).tags).toEqual([])

    d = await api.untagCard(deck.id, BOLT, 2)
    expect(tagsOf(d, BOLT)[0]).toEqual(['Removal'])

    // Saving a card list keeps tags of cards still in the deck and drops the rest.
    d = await api.setDeckCards(deck.id, [{ scryfall_id: BOLT, quantity: 4, board: 'main', tags: ['ignored'] }])
    expect(d.cards).toEqual([{ scryfall_id: BOLT, quantity: 4, board: 'main', tags: ['Removal'] }])
    expect(d.tags.map((t) => [t.name, t.card_count])).toEqual([['Ramp', 0], ['Removal', 1]])

    d = await api.deleteTag(deck.id, 1)
    expect(d.tags.map((t) => t.name)).toEqual(['Ramp'])
    expect(d.cards[0].tags).toEqual([])

    await expect(api.tagCard(deck.id, RING, { name: 'Ramp' })).rejects.toThrow()
    await expect(api.tagCard(deck.id, BOLT, { name: '  ' })).rejects.toThrow()
  })
})
