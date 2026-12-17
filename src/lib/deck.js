// Pure helpers for deck contents. `cards` entries: { scryfall_id, quantity, board, name }.

export function addCard(cards, card, board = 'main', quantity = 1) {
  const existing = cards.find((c) => c.scryfall_id === card.id && c.board === board)
  if (existing) {
    return cards.map((c) => (c === existing ? { ...c, quantity: c.quantity + quantity } : c))
  }
  // DB primary key is (deck_id, scryfall_id): one row per printing, so moving
  // boards replaces the row rather than duplicating it.
  const others = cards.filter((c) => c.scryfall_id !== card.id)
  return [...others, { scryfall_id: card.id, name: card.name, quantity, board }]
}

export function setQuantity(cards, scryfallId, quantity) {
  if (quantity <= 0) return cards.filter((c) => c.scryfall_id !== scryfallId)
  return cards.map((c) => (c.scryfall_id === scryfallId ? { ...c, quantity } : c))
}

export function moveToBoard(cards, scryfallId, board) {
  return cards.map((c) => (c.scryfall_id === scryfallId ? { ...c, board } : c))
}

export function countBoard(cards, board) {
  return cards.filter((c) => c.board === board).reduce((n, c) => n + c.quantity, 0)
}

const TYPE_ORDER = [
  'Creature',
  'Planeswalker',
  'Battle',
  'Instant',
  'Sorcery',
  'Artifact',
  'Enchantment',
  'Land',
]

export function primaryType(card) {
  const line = card?.type_line || card?.card_faces?.[0]?.type_line || ''
  const front = line.split('//')[0]
  return TYPE_ORDER.find((t) => front.includes(t)) || 'Other'
}

/** Group deck entries by card type, in a stable order. */
export function groupByType(entries, cardsById) {
  const groups = new Map([...TYPE_ORDER, 'Other'].map((t) => [t, []]))
  for (const entry of entries) {
    groups.get(primaryType(cardsById[entry.scryfall_id])).push(entry)
  }
  for (const list of groups.values()) list.sort((a, b) => a.name.localeCompare(b.name))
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

const isBasic = (card) => /\bBasic\b/.test(card?.type_line || '')
const allowsAny = (card) => /A deck can have any number of cards named/i.test(card?.oracle_text || '')

/** Returns a list of human-readable problems with the main deck. */
export function validateDeck(deck, cardsById) {
  const problems = []
  const main = deck.cards.filter((c) => c.board === 'main')
  const total = countBoard(deck.cards, 'main')
  const byName = new Map()
  for (const e of main) byName.set(e.name, (byName.get(e.name) || 0) + e.quantity)

  if (deck.format === 'commander') {
    if (total !== 100) problems.push(`Commander decks need exactly 100 cards (have ${total}).`)
  } else if (total < 60) {
    problems.push(`Pauper decks need at least 60 cards (have ${total}).`)
  }
  const sideboard = countBoard(deck.cards, 'sideboard')
  if (deck.format === 'pauper' && sideboard > 15) {
    problems.push(`Sideboard has ${sideboard} cards (max 15).`)
  }

  const limit = deck.format === 'commander' ? 1 : 4
  for (const [name, qty] of byName) {
    const entry = main.find((e) => e.name === name)
    const card = cardsById[entry.scryfall_id]
    if (card && (isBasic(card) || allowsAny(card))) continue
    if (qty > limit) problems.push(`${name}: ${qty} copies (max ${limit}).`)
  }

  for (const e of main) {
    const legality = cardsById[e.scryfall_id]?.legalities?.[deck.format]
    if (legality && legality !== 'legal') {
      problems.push(`${e.name} is ${legality.replace('_', ' ')} in ${deck.format}.`)
    }
  }
  return problems
}
