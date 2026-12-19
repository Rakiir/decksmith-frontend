// Reads what the statistics need from Scryfall card objects, face by face.
// Works with the card objects the deck page already loads; adds no new card model.

export const CARD_TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle']

/** Faces of a card: card_faces when present, else the card itself. */
export function faces(card) {
  if (!card) return []
  return card.card_faces?.length ? card.card_faces : [card]
}

/** Card types on any face (a card counts once per type). */
export function cardTypes(card) {
  const found = new Set()
  const lines = card?.card_faces?.length ? card.card_faces.map((f) => f.type_line || '') : [card?.type_line || '']
  for (const line of lines) {
    const main = line.split('—')[0]
    for (const t of CARD_TYPES) if (new RegExp(`\\b${t}\\b`).test(main)) found.add(t)
  }
  return [...found]
}

const frontTypeLine = (card) => (card?.card_faces?.[0]?.type_line || card?.type_line || '').split(' // ')[0]

/** Double-faced card with a land on one face and a spell on the other (Zendikar Rising style). */
export function isLandSpellMdfc(card) {
  if (card?.layout !== 'modal_dfc' || card.card_faces?.length !== 2) return false
  const land = card.card_faces.map((f) => /\bLand\b/.test(f.type_line || ''))
  return land[0] !== land[1]
}

/** MDFC whose faces are both lands (Pathways). */
export const isPathway = (card) => card?.layout === 'modal_dfc' && card.card_faces?.every((f) => /\bLand\b/.test(f.type_line || ''))

/**
 * Whether a card counts as a land in land counts (opening hands, land odds).
 * A land/spell MDFC counts as a land when mdfcAsLand is set (default), because it
 * can always be played as one; it is still one card, never a land plus a spell.
 */
export function isLandCard(card, { mdfcAsLand = true } = {}) {
  if (!card) return false
  if (isLandSpellMdfc(card)) return mdfcAsLand
  return /\bLand\b/.test(frontTypeLine(card))
}

/** True when the card is cast as a spell (has a nonland face). */
export function isSpellCard(card) {
  if (!card) return false
  if (isLandSpellMdfc(card)) return true
  return !/\bLand\b/.test(frontTypeLine(card))
}

export const oracleText = (card) => [card?.oracle_text, ...(card?.card_faces || []).map((f) => f.oracle_text)].filter(Boolean).join('\n')

/** The face that is cast as a spell: front face, or the spell face of a land/spell MDFC. */
export function spellFace(card) {
  if (!card) return null
  if (isLandSpellMdfc(card)) return card.card_faces.find((f) => !/\bLand\b/.test(f.type_line || ''))
  if (card.mana_cost != null && card.mana_cost !== '') return card
  return card.card_faces?.[0] || card
}

/**
 * Mana cost used for the mana base: the spell face's printed cost.
 * Split, adventure and flip cards list both halves in card.mana_cost; we analyse
 * the first half's own cost, since each half is cast on its own.
 */
export function printedManaCost(card) {
  if (!card) return null
  if (card.layout === 'split' || card.layout === 'adventure' || card.layout === 'flip') return card.card_faces?.[0]?.mana_cost ?? card.mana_cost ?? null
  const face = spellFace(card)
  return face?.mana_cost ?? card.mana_cost ?? null
}

/**
 * Mana value used for the curve. Scryfall's cmc already treats X as 0 and uses
 * the front face for double-faced cards; split cards use the combined value, as the rules do.
 * Land/spell MDFCs with a land front use the spell face's cost.
 */
export function manaValue(card) {
  if (!card) return null
  if (isLandSpellMdfc(card) && /\bLand\b/.test(card.card_faces[0].type_line || '')) {
    return manaValueOfCost(spellFace(card).mana_cost)
  }
  if (typeof card.cmc === 'number') return card.cmc
  return null
}

/** Mana value of a mana cost string, X = 0. */
export function manaValueOfCost(cost) {
  let mv = 0
  for (const sym of (cost || '').match(/\{[^}]+\}/g) || []) {
    const s = sym.slice(1, -1)
    if (/^\d+$/.test(s)) mv += Number(s)
    else if (/^[XYZ]$/.test(s)) continue
    else if (/^2\//.test(s)) mv += 2
    else mv += 1
  }
  return mv
}

/** What metadata is missing for which analysis. Empty list means the card is fine. */
export function missingMetadata(card) {
  if (!card) return ['card']
  const missing = []
  if (!card.type_line && !card.card_faces?.some((f) => f.type_line)) missing.push('type_line')
  if (manaValue(card) == null) missing.push('cmc')
  if (isSpellCard(card) && printedManaCost(card) == null) missing.push('mana_cost')
  return missing
}
