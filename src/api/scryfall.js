// Direct Scryfall client for full card objects (images, ids, legalities).
// Scryfall allows browser (CORS) requests; keep under ~10 req/s.
import { SCRYFALL_BASE_URL } from './config'
import { getJson } from './http'

const cache = new Map() // scryfall id -> card

function remember(card) {
  if (card && card.id) cache.set(card.id, card)
  return card
}

export const getCachedCard = (id) => cache.get(id)

export async function getCardByName(name, { fuzzy = false, signal } = {}) {
  const param = fuzzy ? 'fuzzy' : 'exact'
  const url = `${SCRYFALL_BASE_URL}/cards/named?${param}=${encodeURIComponent(name)}`
  return remember(await getJson(url, { signal }))
}

export async function getCardById(id, { signal } = {}) {
  if (cache.has(id)) return cache.get(id)
  return remember(await getJson(`${SCRYFALL_BASE_URL}/cards/${id}`, { signal }))
}

/** Fetch many cards by id via /cards/collection (75 per request). */
export async function getCardsByIds(ids, { signal } = {}) {
  const missing = [...new Set(ids)].filter((id) => !cache.has(id))
  for (let i = 0; i < missing.length; i += 75) {
    const identifiers = missing.slice(i, i + 75).map((id) => ({ id }))
    const res = await getJson(`${SCRYFALL_BASE_URL}/cards/collection`, {
      method: 'POST',
      body: { identifiers },
      signal,
    })
    ;(res?.data || []).forEach(remember)
  }
  return Object.fromEntries(ids.filter((id) => cache.has(id)).map((id) => [id, cache.get(id)]))
}

/** All printings of a card, newest first. */
export async function getPrintings(card, { signal } = {}) {
  if (!card?.prints_search_uri) return [card]
  const res = await getJson(card.prints_search_uri, { signal })
  return (res?.data || []).map(remember)
}

export function cardImage(card, size = 'normal') {
  if (!card) return null
  if (card.image_uris) return card.image_uris[size]
  return card.card_faces?.[0]?.image_uris?.[size] || null
}
