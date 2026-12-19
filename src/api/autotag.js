// Auto-tagging from Scryfall Tagger ("oracle") tags. The backend does this for decks saved
// through the API (POST /api/decks/:id/autotag); this copy serves local-storage decks and
// mirrors the backend's rules.
import { getCardsByIds } from './cards'
import { SCRYFALL_BASE_URL } from './config'
import { ApiError, getJson } from './http'

/** Deck tag name -> Scryfall search for cards with that role. */
export const AUTO_TAGS = {
  Ramp: 'otag:ramp',
  'Card draw': 'otag:draw',
  Protection: '(otag:protects-permanent or otag:protects-creature)',
  Removal: 'otag:removal',
}

const SEARCH_CHUNK = 20
const pause = () => new Promise((r) => setTimeout(r, 100))

export const oracleId = (card) => card?.oracle_id || card?.card_faces?.find((f) => f.oracle_id)?.oracle_id || null

async function search(query) {
  const cards = []
  let url = `${SCRYFALL_BASE_URL}/cards/search?${new URLSearchParams({ q: query, unique: 'cards' })}`
  while (url) {
    let res
    try {
      res = await getJson(url)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) break // no matches
      throw err
    }
    cards.push(...(res?.data || []))
    url = res?.has_more ? res.next_page : null
    await pause()
  }
  return cards
}

/** Returns { [tag name]: [scryfall_id, ...] } for the given printings. */
export async function suggestTags(scryfallIds) {
  const ids = [...new Set(scryfallIds)]
  if (!ids.length) return {}
  const cards = await getCardsByIds(ids)
  const byOracle = new Map()
  for (const id of ids) {
    const oid = oracleId(cards[id])
    if (oid) byOracle.set(oid, [...(byOracle.get(oid) || []), id])
  }
  const oracleIds = [...byOracle.keys()]
  const result = {}
  for (const [tag, query] of Object.entries(AUTO_TAGS)) {
    const matched = new Set()
    for (let i = 0; i < oracleIds.length; i += SEARCH_CHUNK) {
      const clause = oracleIds.slice(i, i + SEARCH_CHUNK).map((o) => `oracleid:${o}`).join(' or ')
      for (const card of await search(`${query} (${clause})`)) {
        for (const id of byOracle.get(oracleId(card)) || []) matched.add(id)
      }
    }
    if (matched.size) result[tag] = [...matched]
  }
  return result
}
