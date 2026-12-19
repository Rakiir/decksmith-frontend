// Deck storage. With VITE_DECK_STORAGE=api (default) decks are saved through
// the backend's /api/decks endpoints; with `local` they stay in localStorage.
// Both stores share one async interface. A deck card is {scryfall_id, quantity, board, tags},
// where tags is a list of tag names. Tags belong to one deck: deck.tags is
// [{id, name, card_count}], and a tag applies to a card in every board it is in.
import { suggestTags } from './autotag'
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
  async tagCard(id, scryfallId, { tagId, name }) {
    const base = `/decks/${id}/cards/${scryfallId}/tags`
    return tagId != null
      ? getJson(apiUrl(`${base}/${tagId}`), { method: 'PUT' })
      : getJson(apiUrl(base), { method: 'POST', body: { name } })
  },
  async untagCard(id, scryfallId, tagId) {
    return getJson(apiUrl(`/decks/${id}/cards/${scryfallId}/tags/${tagId}`), { method: 'DELETE' })
  },
  async deleteTag(id, tagId) {
    await getJson(apiUrl(`/decks/${id}/tags/${tagId}`), { method: 'DELETE' })
    return apiStore.getDeck(id)
  },
  async autotagDeck(id, scryfallIds) {
    return getJson(apiUrl(`/decks/${id}/autotag`), {
      method: 'POST',
      body: scryfallIds ? { scryfall_ids: scryfallIds } : {},
    })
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

// Local decks store tags as tags: [{id, name}] and card_tags: {scryfall_id: [tagId]}, and are
// returned in the same shape as the backend's.
export const cleanTagName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ')
const sameName = (a, b) => a.toLowerCase() === b.toLowerCase()

function withTags(deck) {
  const { card_tags: cardTags = {}, tags = [], ...rest } = deck
  const byId = new Map(tags.map((t) => [t.id, t]))
  const namesFor = (sid) =>
    (cardTags[sid] || []).map((tid) => byId.get(tid)?.name).filter(Boolean).sort((a, b) => a.localeCompare(b))
  return {
    ...rest,
    cards: rest.cards.map((c) => ({ ...c, tags: namesFor(c.scryfall_id) })),
    tags: [...tags]
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
      .map((t) => ({ ...t, card_count: Object.values(cardTags).filter((ids) => ids.includes(t.id)).length })),
  }
}

/** Drop tags of cards that are no longer in the deck. */
function pruneCardTags(deck) {
  const present = new Set(deck.cards.map((c) => c.scryfall_id))
  const cardTags = Object.fromEntries(
    Object.entries(deck.card_tags || {}).filter(([sid, ids]) => present.has(sid) && ids.length),
  )
  return { ...deck, card_tags: cardTags }
}

function editDeck(id, change) {
  const decks = load()
  const i = find(decks, id)
  decks[i] = { tags: [], card_tags: {}, ...change(decks[i]), updated_at: now() }
  save(decks)
  return withTags(decks[i])
}

const localStore = {
  async listDecks() {
    return load()
      .map(({ cards, tags, card_tags, ...d }) => ({ ...d, card_count: cardCount({ cards }) }))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  },
  async getDeck(id) {
    const decks = load()
    return withTags(decks[find(decks, id)])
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
      tags: [],
      card_tags: {},
    }
    save([...decks, deck])
    return withTags(deck)
  },
  async updateDeck(id, changes) {
    return editDeck(id, (d) => ({ ...d, ...changes }))
  },
  async setDeckCards(id, cards) {
    return editDeck(id, (d) => pruneCardTags({ ...d, cards: toApiCards(cards) }))
  },
  async tagCard(id, scryfallId, { tagId, name }) {
    return editDeck(id, (d) => {
      if (!d.cards.some((c) => c.scryfall_id === scryfallId)) throw new Error('That card is not in this deck.')
      let tags = d.tags || []
      let tag
      if (tagId != null) {
        tag = tags.find((t) => t.id === tagId)
        if (!tag) throw new Error('That tag is not in this deck.')
      } else {
        const clean = cleanTagName(name)
        if (!clean) throw new Error('Tag names cannot be empty.')
        tag = tags.find((t) => sameName(t.name, clean))
        if (!tag) {
          tag = { id: tags.reduce((max, t) => Math.max(max, t.id), 0) + 1, name: clean }
          tags = [...tags, tag]
        }
      }
      const cardTags = { ...(d.card_tags || {}) }
      const current = cardTags[scryfallId] || []
      cardTags[scryfallId] = current.includes(tag.id) ? current : [...current, tag.id]
      return { ...d, tags, card_tags: cardTags }
    })
  },
  async untagCard(id, scryfallId, tagId) {
    return editDeck(id, (d) => {
      const cardTags = { ...(d.card_tags || {}) }
      cardTags[scryfallId] = (cardTags[scryfallId] || []).filter((t) => t !== tagId)
      return pruneCardTags({ ...d, card_tags: cardTags })
    })
  },
  async autotagDeck(id, scryfallIds) {
    const before = load()[find(load(), id)]
    const inDeck = [...new Set(before.cards.map((c) => c.scryfall_id))]
    const targets = scryfallIds ? inDeck.filter((sid) => scryfallIds.includes(sid)) : inDeck
    const suggestions = await suggestTags(targets)
    const added = {}
    const deck = editDeck(id, (d) => {
      const present = new Set(d.cards.map((c) => c.scryfall_id))
      let tags = d.tags || []
      const cardTags = { ...(d.card_tags || {}) }
      for (const [name, sids] of Object.entries(suggestions)) {
        const hits = sids.filter((sid) => present.has(sid))
        if (!hits.length) continue
        let tag = tags.find((t) => sameName(t.name, name))
        if (!tag) {
          tag = { id: tags.reduce((max, t) => Math.max(max, t.id), 0) + 1, name }
          tags = [...tags, tag]
        }
        added[tag.name] = 0
        for (const sid of hits) {
          const current = cardTags[sid] || []
          if (!current.includes(tag.id)) {
            cardTags[sid] = [...current, tag.id]
            added[tag.name] += 1
          }
        }
      }
      return { ...d, tags, card_tags: cardTags }
    })
    return { deck, added }
  },
  async deleteTag(id, tagId) {
    return editDeck(id, (d) => {
      const cardTags = Object.fromEntries(
        Object.entries(d.card_tags || {}).map(([sid, ids]) => [sid, ids.filter((t) => t !== tagId)]),
      )
      return pruneCardTags({ ...d, tags: (d.tags || []).filter((t) => t.id !== tagId), card_tags: cardTags })
    })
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
/** Put a tag on a card: pass {tagId} for one of the deck's tags or {name} to use or create one. Returns the deck. */
export const tagCard = (id, scryfallId, tag) => store.tagCard(id, scryfallId, tag)
export const untagCard = (id, scryfallId, tagId) => store.untagCard(id, scryfallId, tagId)
export const deleteTag = (id, tagId) => store.deleteTag(id, tagId)
/**
 * Tag cards from their Scryfall Tagger tags (Ramp, Card draw, Protection, Removal). Pass ids
 * to tag only those cards, or nothing for the whole deck. Only adds tags.
 * Returns { deck, added: { [tag name]: cards newly tagged } }.
 */
export const autotagDeck = (id, scryfallIds) => store.autotagDeck(id, scryfallIds)
