// Client for decksmith-backend (Flask).
import { API_BASE_URL } from './config'
import { getJson } from './http'

const api = (path) => `${API_BASE_URL}/api${path}`
const enc = encodeURIComponent

/** GET /api/search/autocomplete?q= -> string[] of card names */
export async function autocomplete(query, { signal } = {}) {
  if (!query || query.trim().length < 2) return []
  const data = await getJson(api(`/search/autocomplete?q=${enc(query)}`), { signal })
  return Array.isArray(data) ? data : []
}

// The backend's card lookup routes. They currently return { name, set } at most,
// so the UI uses Scryfall directly for full card data (see scryfall.js).
export const lookupCardFuzzy = (name, opts) => getJson(api(`/card/fuzzy/${enc(name)}`), opts)
export const lookupCardExact = (name, opts) => getJson(api(`/card/exact/${enc(name)}`), opts)
export const lookupCardBySet = (set, number, opts) =>
  getJson(api(`/card/code/${enc(set)}/${enc(number)}`), opts)
