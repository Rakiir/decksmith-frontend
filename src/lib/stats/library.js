// Turns a deck (entries { scryfall_id, quantity, board, tags? }) plus loaded cards
// into the library the statistics use. The commander board is kept out of the library.
import { hashString } from './random'
import { isLandCard, missingMetadata } from './cards'

export const LIBRARY_BOARDS = ['main']
export const COMMAND_ZONE_BOARDS = ['commander']

/** Tags on a deck entry, if the deck's tagging data provides any. */
export const entryTags = (entry) => (Array.isArray(entry?.tags) ? entry.tags.filter(Boolean) : [])

/**
 * Library summary:
 *  entries:   one element per distinct card in the library, with quantity
 *  physical:  one element per physical card (for simulation)
 *  size:      library size (sum of quantities)
 *  commanders: cards in the command zone (any number, so partners work)
 *  warnings:  cards with missing metadata
 */
export function buildLibrary(deck, cardsById, { mdfcAsLand = true } = {}) {
  const cards = deck?.cards || []
  const entries = []
  const warnings = []
  for (const e of cards) {
    if (!LIBRARY_BOARDS.includes(e.board) || e.quantity <= 0) continue
    const card = cardsById[e.scryfall_id] || null
    const missing = missingMetadata(card)
    if (missing.length) warnings.push({ scryfall_id: e.scryfall_id, name: card?.name || e.name || 'Unknown card', missing })
    entries.push({
      key: e.scryfall_id,
      card,
      name: card?.name || e.name || 'Unknown card',
      quantity: e.quantity,
      tags: entryTags(e),
      isLand: card ? isLandCard(card, { mdfcAsLand }) : false,
      missing,
    })
  }
  const physical = []
  entries.forEach((entry, index) => {
    for (let i = 0; i < entry.quantity; i++) physical.push({ key: entry.key, index, isLand: entry.isLand })
  })
  const commanders = cards
    .filter((e) => COMMAND_ZONE_BOARDS.includes(e.board))
    .map((e) => ({ key: e.scryfall_id, card: cardsById[e.scryfall_id] || null, quantity: e.quantity }))
  return {
    entries,
    physical,
    size: physical.length,
    landCount: physical.filter((c) => c.isLand).length,
    commanders,
    warnings,
    hash: deckContentHash(deck, { mdfcAsLand }),
  }
}

/** Hash of everything the statistics depend on, so cached results can be reused. */
export function deckContentHash(deck, options = {}) {
  const parts = (deck?.cards || []).map((e) => `${e.board}:${e.scryfall_id}:${e.quantity}:${entryTags(e).slice().sort().join('|')}`).sort()
  return hashString(JSON.stringify([parts, options])).toString(16)
}

/** Count physical cards in the library matching a predicate on the entry. */
export const countMatching = (library, predicate) => library.entries.reduce((n, e) => n + (predicate(e) ? e.quantity : 0), 0)
