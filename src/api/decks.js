// Deck storage. The backend has no deck endpoints yet, so decks live in
// localStorage, shaped like the decksmith-db tables (decks + cards) so this
// module can later be swapped for API calls with the same async signatures.

const KEY = 'decksmith.decks.v1'
export const FORMATS = ['commander', 'pauper']
export const BOARDS = ['main', 'sideboard', 'considering']

const now = () => new Date().toISOString()
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}
const save = (decks) => localStorage.setItem(KEY, JSON.stringify(decks))
const nextId = (decks) => decks.reduce((max, d) => Math.max(max, d.id), 0) + 1

export async function listDecks() {
  return load().sort((a, b) => b.updated_at.localeCompare(a.updated_at))
}

export async function getDeck(id) {
  const deck = load().find((d) => d.id === Number(id))
  if (!deck) throw new Error(`Deck ${id} not found`)
  return deck
}

export async function createDeck({ title, format = 'commander', description = '', primer = '' }) {
  const decks = load()
  const deck = {
    id: nextId(decks),
    title: title?.trim() || 'Untitled deck',
    description,
    primer,
    format,
    created_at: now(),
    updated_at: now(),
    cards: [], // { scryfall_id, quantity, board, name }
  }
  save([...decks, deck])
  return deck
}

export async function updateDeck(id, changes) {
  const decks = load()
  const i = decks.findIndex((d) => d.id === Number(id))
  if (i < 0) throw new Error(`Deck ${id} not found`)
  const { id: _ignore, created_at: _c, ...rest } = changes
  decks[i] = { ...decks[i], ...rest, updated_at: now() }
  save(decks)
  return decks[i]
}

export async function deleteDeck(id) {
  save(load().filter((d) => d.id !== Number(id)))
}
