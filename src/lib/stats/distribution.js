// Mana curve, card type and tag distributions, with hypergeometric odds.
import { CARD_TYPES, cardTypes, isLandSpellMdfc, isSpellCard, manaValue } from './cards'
import { cardsSeenByTurn, probAtLeast, probExactly } from './probability'

export const CURVE_BUCKETS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+']
const bucketOf = (mv) => Math.min(10, Math.floor(mv))

/**
 * Spell curve of the library, counted by quantity.
 * Lands are left out. Land/spell MDFCs are counted at their spell face's mana value
 * (they are one card, shown in the curve as the spell they can be cast as).
 */
export function manaCurveStats(library) {
  const counts = new Array(CURVE_BUCKETS.length).fill(0)
  const values = []
  const missing = []
  let mdfcs = 0
  let xSpells = 0
  for (const e of library.entries) {
    if (!e.card) {
      missing.push(e.name)
      continue
    }
    if (!isSpellCard(e.card)) continue
    const mv = manaValue(e.card)
    if (mv == null) {
      missing.push(e.name)
      continue
    }
    if (isLandSpellMdfc(e.card)) mdfcs += e.quantity
    if (/\{X\}/.test(e.card.mana_cost || '')) xSpells += e.quantity
    counts[bucketOf(mv)] += e.quantity
    for (let i = 0; i < e.quantity; i++) values.push(mv)
  }
  values.sort((a, b) => a - b)
  const total = values.length
  const median = total === 0 ? null : total % 2 ? values[(total - 1) / 2] : (values[total / 2 - 1] + values[total / 2]) / 2
  const commanders = library.commanders.map((c) => ({ name: c.card?.name || 'Unknown commander', manaValue: c.card ? manaValue(c.card) : null }))
  return {
    buckets: CURVE_BUCKETS,
    counts,
    total,
    average: total ? values.reduce((a, b) => a + b, 0) / total : null,
    median,
    highest: total ? values[total - 1] : null,
    commanders,
    mdfcs,
    xSpells,
    missing,
  }
}

/** Odds of at least one of K matching cards in the opening hand and by a turn. */
export function openingAndTurnOdds(librarySize, matching, { byTurn = 4, ...seen } = {}) {
  if (librarySize === 0) return { opening: 0, byTurn: 0 }
  return {
    opening: probAtLeast(librarySize, matching, cardsSeenByTurn(0, seen), 1),
    byTurn: probAtLeast(librarySize, matching, cardsSeenByTurn(byTurn, seen), 1),
  }
}

/** Card type counts. A card counts once in every type it has (on any face). */
export function typeDistribution(library, seen = {}) {
  const counts = Object.fromEntries(CARD_TYPES.map((t) => [t, 0]))
  const missing = []
  for (const e of library.entries) {
    if (!e.card || e.missing.includes('type_line')) {
      missing.push(e.name)
      continue
    }
    for (const t of cardTypes(e.card)) counts[t] += e.quantity
  }
  return {
    rows: CARD_TYPES.map((type) => ({
      type,
      count: counts[type],
      share: library.size ? counts[type] / library.size : 0,
      ...openingAndTurnOdds(library.size, counts[type], seen),
    })),
    missing,
  }
}

/** Tag counts from the deck's tags. A card counts once for each of its tags. */
export function tagDistribution(library, seen = {}) {
  const counts = new Map()
  for (const e of library.entries) for (const tag of new Set(e.tags)) counts.set(tag, (counts.get(tag) || 0) + e.quantity)
  return [...counts].map(([tag, count]) => ({
    tag,
    count,
    share: library.size ? count / library.size : 0,
    ...openingAndTurnOdds(library.size, count, seen),
  }))
}

/** The three land questions shown on the dashboard, from plain random draws (no mulligans). */
export function landQuestions(library, seen = {}) {
  const N = library.size
  const K = library.landCount
  if (!N) return null
  const hand = cardsSeenByTurn(0, seen)
  const t4 = cardsSeenByTurn(4, seen)
  return {
    exactlyThreeInOpening: probExactly(N, K, hand, 3),
    atLeastThreeInOpening: probAtLeast(N, K, hand, 3),
    atLeastFourByTurnFour: probAtLeast(N, K, t4, 4),
    cardsByTurnFour: t4,
  }
}
