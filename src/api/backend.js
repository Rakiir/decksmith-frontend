// Client for decksmith-backend (Flask).
import { API_BASE_URL } from './config'
import { getJson } from './http'

export const apiUrl = (path) => `${API_BASE_URL}/api${path}`
const enc = encodeURIComponent

/** GET /api/search/autocomplete?q= -> string[] of card names */
export async function autocomplete(query, { signal } = {}) {
  if (!query || query.trim().length < 2) return []
  const data = await getJson(apiUrl(`/search/autocomplete?q=${enc(query)}`), { signal })
  return Array.isArray(data) ? data : []
}

export const lookupCardFuzzy = (name, opts) => getJson(apiUrl(`/card/fuzzy/${enc(name)}`), opts)
export const lookupCardExact = (name, opts) => getJson(apiUrl(`/card/exact/${enc(name)}`), opts)
export const lookupCardBySet = (set, number, opts) =>
  getJson(apiUrl(`/card/code/${enc(set)}/${enc(number)}`), opts)
