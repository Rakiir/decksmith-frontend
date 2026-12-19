// Card data. Single lookups go through the backend; batch lookups (a whole
// deck, or a pasted deck list) use Scryfall's /cards/collection directly,
// because the backend has no batch endpoint and it keeps us to one request
// per 75 cards instead of one per card.
import { lookupCardExact, lookupCardFuzzy } from './backend'
import { SCRYFALL_BASE_URL } from './config'
import { getJson } from './http'

const cache = new Map() // scryfall id -> card

/** Backend cards carry `scryfall_id`, Scryfall's carry `id`. Give every card both. */
export function normalizeCard(card) {
  if (!card) return card
  const id = card.scryfall_id || card.id
  return { ...card, id, scryfall_id: id }
}

function remember(card) {
  const c = normalizeCard(card)
  if (c?.id) cache.set(c.id, c)
  return c
}

export const getCachedCard = (id) => cache.get(id)

export async function getCardByName(name, { fuzzy = false, signal } = {}) {
  const lookup = fuzzy ? lookupCardFuzzy : lookupCardExact
  return remember(await lookup(name, { signal }))
}

async function collection(identifiers, signal) {
  const found = []
  const notFound = []
  for (let i = 0; i < identifiers.length; i += 75) {
    const res = await getJson(`${SCRYFALL_BASE_URL}/cards/collection`, {
      method: 'POST',
      body: { identifiers: identifiers.slice(i, i + 75) },
      signal,
    })
    found.push(...(res?.data || []).map(remember))
    notFound.push(...(res?.not_found || []))
    if (i + 75 < identifiers.length) await new Promise((r) => setTimeout(r, 100))
  }
  return { found, notFound }
}

/** Fetch many cards by Scryfall id. Returns { [id]: card }. */
export async function getCardsByIds(ids, { signal } = {}) {
  const missing = [...new Set(ids)].filter((id) => !cache.has(id))
  if (missing.length) await collection(missing.map((id) => ({ id })), signal)
  return Object.fromEntries(ids.filter((id) => cache.has(id)).map((id) => [id, cache.get(id)]))
}

const norm = (s) => (s || '').toLowerCase().trim()

function identifierFor(line) {
  if (line.set && line.collector_number) return { set: line.set, collector_number: line.collector_number }
  if (line.set) return { name: line.name, set: line.set }
  return { name: line.name }
}

function matches(card, line) {
  const id = identifierFor(line)
  if (id.collector_number) {
    return norm(card.set) === norm(id.set) && norm(card.collector_number) === norm(id.collector_number)
  }
  const names = [card.name, ...(card.card_faces || []).map((f) => f.name)].map(norm)
  const nameOk = names.includes(norm(id.name)) || norm(card.name).startsWith(`${norm(id.name)} //`)
  return nameOk && (!id.set || norm(card.set) === norm(id.set))
}

/**
 * Resolve parsed deck list lines ({name, quantity, board, set?, collector_number?})
 * to cards. Returns { resolved: [{...line, card}], unresolved: [line] }.
 */
export async function resolveDeckLines(lines, { signal } = {}) {
  const { found } = await collection(lines.map(identifierFor), signal)
  const resolved = []
  const unresolved = []
  for (const line of lines) {
    let card = found.find((c) => matches(c, line))
    if (!card && line.set) card = found.find((c) => matches(c, { name: line.name }))
    if (card) resolved.push({ ...line, card })
    else unresolved.push(line)
  }
  return { resolved, unresolved }
}

export function cardImage(card, size = 'normal') {
  if (!card) return null
  if (card.image_uris?.[size]) return card.image_uris[size]
  return card.card_faces?.[0]?.image_uris?.[size] || null
}

export const cardArt = (card) => cardImage(card, 'art_crop')

export function isLegendaryCommander(card) {
  const type = card?.type_line || card?.card_faces?.[0]?.type_line || ''
  const text = card?.oracle_text || card?.card_faces?.map((f) => f.oracle_text).join('\n') || ''
  return (/Legendary/.test(type) && /Creature/.test(type)) || /can be your commander/i.test(text)
}
