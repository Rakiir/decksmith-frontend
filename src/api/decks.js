// Deck storage. With VITE_DECK_STORAGE=api (default) decks are saved through
// the backend's /api/decks endpoints; with `local` they stay in localStorage.
// Both stores share one async interface. A deck card is {scryfall_id, quantity, board}.
import { apiUrl } from './backend'
import { DECK_STORAGE } from './config'
import { getJson } from './http'

export const FORMATS = ['commander', 'pauper']
export const BOARDS = ['commander', 'main', 'sideboard', 'considering']
export const boardsFor = (format) => (format === 'commander' ? BOARDS : BOARDS.slice(1))

const toApiCards = (cards) =>
  cards.map(({ scryfall_id, quantity, board }) => ({ scryfall_id, quantity, board }))

const apiStore = {
  async listDecks() {
    return getJson(apiUrl('/decks'))
  },
  async getDeck(id) {
    return getJson(apiUrl(`/decks/${id}`))
  },
  async createDeck({ title, format, description, primer, cards = [] }) {
    return getJson(apiUrl('/decks'), {
      method: 'POST',
      body: { title, format, description, primer, cards: toApiCards(cards) },
    })
  },
  async updateDeck(id, changes) {
    return getJson(apiUrl(`/decks/${id}`), { method: 'PATCH', body: changes })
  },
  async setDeckCards(id, cards) {
    return getJson(apiUrl(`/decks/${id}/cards`), { method: 'PUT', body: { cards: toApiCards(cards) } })
  },
  async deleteDeck(id) {
    await getJson(apiUrl(`/decks/${id}`), { method: 'DELETE' })
  },
}

const KEY = 'decksmith.decks.v2'
const now = () => new Date().toISOString()
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}
const save = (decks) => localStorage.setItem(KEY, JSON.stringify(decks))
const cardCount = (d) =>
  d.cards.filter((c) => c.board === 'commander' || c.board === 'main').reduce((n, c) => n + c.quantity, 0)
const find = (decks, id) => {
  const i = decks.findIndex((d) => d.id === Number(id))
  if (i < 0) throw new Error(`Deck ${id} not found`)
  return i
}

const localStore = {
  async listDecks() {
    return load()
      .map(({ cards, ...d }) => ({ ...d, card_count: cardCount({ cards }) }))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  },
  async getDeck(id) {
    const decks = load()
    return decks[find(decks, id)]
  },
  async createDeck({ title, format, description = null, primer = null, cards = [] }) {
    const decks = load()
    const deck = {
      id: decks.reduce((max, d) => Math.max(max, d.id), 0) + 1,
      title,
      format,
      description,
      primer,
      created_at: now(),
      updated_at: now(),
      cards: toApiCards(cards),
    }
    save([...decks, deck])
    return deck
  },
  async updateDeck(id, changes) {
    const decks = load()
    const i = find(decks, id)
    decks[i] = { ...decks[i], ...changes, updated_at: now() }
    save(decks)
    return decks[i]
  },
  async setDeckCards(id, cards) {
    return localStore.updateDeck(id, { cards: toApiCards(cards) })
  },
  async deleteDeck(id) {
    save(load().filter((d) => d.id !== Number(id)))
  },
}

const store = DECK_STORAGE === 'local' ? localStore : apiStore

export const listDecks = () => store.listDecks()
export const getDeck = (id) => store.getDeck(id)
export const createDeck = (deck) => store.createDeck(deck)
export const updateDeck = (id, changes) => store.updateDeck(id, changes)
export const setDeckCards = (id, cards) => store.setDeckCards(id, cards)
export const deleteDeck = (id) => store.deleteDeck(id)
