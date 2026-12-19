// Pure helpers for deck contents. Entries: { scryfall_id, quantity, board }.
// One entry per (card, board), matching the backend's cards table key.

const same = (e, id, board) => e.scryfall_id === id && e.board === board

export function addCard(cards, card, board = 'main', quantity = 1) {
  const id = card.id || card.scryfall_id
  if (cards.some((c) => same(c, id, board))) {
    return cards.map((c) => (same(c, id, board) ? { ...c, quantity: c.quantity + quantity } : c))
  }
  return [...cards, { scryfall_id: id, quantity, board }]
}

export function setQuantity(cards, id, board, quantity) {
  if (quantity <= 0) return cards.filter((c) => !same(c, id, board))
  return cards.map((c) => (same(c, id, board) ? { ...c, quantity } : c))
}

/** Move an entry to another board, merging with an existing entry there. */
export function moveToBoard(cards, id, fromBoard, toBoard) {
  if (fromBoard === toBoard) return cards
  const entry = cards.find((c) => same(c, id, fromBoard))
  if (!entry) return cards
  const rest = cards.filter((c) => c !== entry)
  return addCard(rest, { id }, toBoard, entry.quantity)
}

export function countBoard(cards, board) {
  return cards.filter((c) => c.board === board).reduce((n, c) => n + c.quantity, 0)
}

export const entryName = (entry, cardsById) => cardsById[entry.scryfall_id]?.name || entry.name || 'Loading…'

const TYPE_ORDER = ['Creature', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land']

export function primaryType(card) {
  const line = card?.type_line || card?.card_faces?.[0]?.type_line || ''
  const front = line.split('//')[0]
  return TYPE_ORDER.find((t) => front.includes(t)) || 'Other'
}

/** Group deck entries by card type, in a stable order. */
export function groupByType(entries, cardsById) {
  const groups = new Map([...TYPE_ORDER, 'Other'].map((t) => [t, []]))
  for (const entry of entries) groups.get(primaryType(cardsById[entry.scryfall_id])).push(entry)
  for (const list of groups.values()) {
    list.sort((a, b) => entryName(a, cardsById).localeCompare(entryName(b, cardsById)))
  }
  return [...groups].filter(([, list]) => list.length > 0)
}

export function manaCurve(entries, cardsById) {
  const curve = Array(8).fill(0) // 0..6, 7+
  for (const e of entries) {
    const card = cardsById[e.scryfall_id]
    if (!card || primaryType(card) === 'Land') continue
    curve[Math.min(7, Math.floor(card.cmc || 0))] += e.quantity
  }
  return curve
}

/** Card whose art represents the deck: the commander, else the priciest-looking non-land main card. */
export function coverCardId(deck, cardsById = {}) {
  const commander = deck.cards.find((c) => c.board === 'commander')
  if (commander) return commander.scryfall_id
  const main = deck.cards.filter((c) => c.board === 'main')
  const nonLand = main.filter((c) => !cardsById[c.scryfall_id] || primaryType(cardsById[c.scryfall_id]) !== 'Land')
  const pick = [...nonLand].sort(
    (a, b) => (cardsById[b.scryfall_id]?.cmc || 0) - (cardsById[a.scryfall_id]?.cmc || 0),
  )[0]
  return (pick || main[0] || deck.cards[0])?.scryfall_id || null
}

const isBasic = (card) => /\bBasic\b/.test(card?.type_line || '')
const allowsAny = (card) => /A deck can have any number of cards named/i.test(card?.oracle_text || '')

/** Returns a list of human-readable problems with the deck. */
export function validateDeck(deck, cardsById) {
  const problems = []
  const playing = deck.cards.filter((c) => c.board === 'main' || c.board === 'commander')
  const total = playing.reduce((n, c) => n + c.quantity, 0)

  if (deck.format === 'commander') {
    if (countBoard(deck.cards, 'commander') === 0) problems.push('No commander chosen.')
    if (total !== 100) problems.push(`Commander decks need exactly 100 cards (have ${total}).`)
  } else {
    if (total < 60) problems.push(`Pauper decks need at least 60 cards (have ${total}).`)
    const sideboard = countBoard(deck.cards, 'sideboard')
    if (sideboard > 15) problems.push(`Sideboard has ${sideboard} cards (max 15).`)
  }

  const limit = deck.format === 'commander' ? 1 : 4
  const byName = new Map()
  for (const e of playing) {
    const name = entryName(e, cardsById)
    const prev = byName.get(name) || { qty: 0, card: cardsById[e.scryfall_id] }
    byName.set(name, { ...prev, qty: prev.qty + e.quantity })
  }
  for (const [name, { qty, card }] of byName) {
    if (card && (isBasic(card) || allowsAny(card))) continue
    if (qty > limit) problems.push(`${name}: ${qty} copies (max ${limit}).`)
  }

  for (const e of playing) {
    const legality = cardsById[e.scryfall_id]?.legalities?.[deck.format]
    if (legality && legality !== 'legal') {
      problems.push(`${entryName(e, cardsById)} is ${legality.replace('_', ' ')} in ${deck.format}.`)
    }
  }
  return problems
}
