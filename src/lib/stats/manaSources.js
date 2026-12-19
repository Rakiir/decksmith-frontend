// Decides which cards in a deck make mana, which colors, and how much each counts
// toward Karsten's source requirements. Classification reads Scryfall's
// produced_mana field and the rules text; anything it cannot place is left out
// and can be corrected by hand (see SOURCE_CATEGORIES and overrides).
import { KARSTEN_2022 } from '../../data/karsten2022'
import { COLORS } from './manaCost'
import { cardTypes, isLandSpellMdfc, isPathway, manaValue, oracleText } from './cards'

export const SOURCE_CATEGORIES = {
  land: 'Land',
  fetch: 'Fetch land',
  pathway: 'Pathway / Fabled Passage',
  mdfc: 'Land/spell MDFC',
  opponentLand: 'Land (opponent-dependent)',
  rock: 'Mana rock',
  opponentRock: 'Mana rock (opponent-dependent)',
  dork: 'Mana dork',
  ramp2: 'Two-mana ramp spell',
  ramp3: 'Three-mana ramp spell',
  treasure: 'One-shot Treasure maker',
  none: 'Not a mana source',
}

const BASIC_TYPES = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' }
const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const TAP_FOR_MANA = /\{T\}(?:,[^:]*)?:\s*Add\b/i
const OPPONENT_COLORS = /opponent controls? could produce/i

const landFace = (card) => (isLandSpellMdfc(card) ? card.card_faces.find((f) => /\bLand\b/.test(f.type_line || '')) : card)

/** Colors in "Add {G}", "Add {W} or {U}", "one mana of any color" etc., plus basic land types. */
export function colorsFromText(text, typeLine = '') {
  const colors = new Set()
  for (const m of text.matchAll(/Add ([^.]*)/gi)) {
    if (/any color|any type/i.test(m[1])) COLORS.forEach((c) => colors.add(c))
    for (const sym of m[1].match(/\{[WUBRGC]\}/g) || []) colors.add(sym[1])
  }
  for (const [type, color] of Object.entries(BASIC_TYPES)) if (new RegExp(`\\b${type}\\b`).test(typeLine)) colors.add(color)
  return [...colors]
}

function producedColors(card, face = card) {
  const fromField = face === card ? card.produced_mana : null
  const list = fromField?.length ? fromField : colorsFromText(face.oracle_text || oracleText(card), face.type_line || card.type_line || '')
  return [...new Set(list.filter((c) => COLORS.includes(c) || c === 'C'))]
}

/** Colors a "search your library for ..." effect can find. `null` when it finds no land. */
export function fetchableColors(text, deckColors) {
  const m = text.match(
    /search your library for ([^.]*?)(?:cards?)\b[^.]*?(?:put (?:it|them|that card|those cards) onto the battlefield|put one onto the battlefield)/i,
  )
  if (!m) return null
  const what = m[1]
  if (!/land|Plains|Island|Swamp|Mountain|Forest/i.test(what)) return null
  const named = Object.entries(BASIC_TYPES)
    .filter(([t]) => new RegExp(`\\b${t}\\b`).test(what))
    .map(([, c]) => c)
  if (named.length) return { colors: named, anyBasic: false }
  return { colors: [...deckColors], anyBasic: true }
}

/**
 * How a land enters: 'untapped', 'tapped' or 'conditional'.
 * Shock lands ("you may pay 2 life") and fast lands ("two or fewer other lands")
 * count as untapped; check lands and other "unless" lands are conditional and are
 * not counted for turn-one spells.
 */
export function landEntry(text) {
  if (!/enters(?: the battlefield)? tapped/i.test(text)) return 'untapped'
  if (/you may pay \d+ life|two or fewer other lands/i.test(text)) return 'untapped'
  if (/unless|if you control|if you don't control/i.test(text)) return 'conditional'
  return 'tapped'
}

function treasureCount(text) {
  const m = text.match(/create (a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:tapped )?Treasure tokens?/i)
  if (!m) return 0
  return NUMBER_WORDS[m[1].toLowerCase()] ?? Number(m[1])
}

/** Treasures made once: by an instant or sorcery, or by a "When ... enters" trigger. */
function isOneShotTreasure(text, types) {
  const sentence = (text.split(/\n|(?<=\.)\s+/).find((s) => /Treasure/.test(s)) || '').trim()
  if (/whenever|at the beginning/i.test(sentence)) return false
  return types.includes('Instant') || types.includes('Sorcery') || /^When\b/i.test(sentence)
}

/**
 * Automatic classification of one card.
 * Returns { category, colors, snow, untapped, treasures, uncertain, reason }.
 * colors uses W U B R G and C (colorless); snow is true for snow mana sources.
 */
export function classifyCard(card, { deckColors = COLORS } = {}) {
  const none = (reason, uncertain = false) => ({ category: 'none', colors: [], snow: false, untapped: false, treasures: 0, uncertain, reason })
  if (!card) return none('Card data is missing.', true)
  const types = cardTypes(card)
  const text = oracleText(card)
  const snow = /\bSnow\b/.test(card.type_line || '')
  const deckSet = new Set(deckColors)

  if (types.includes('Land')) {
    const face = landFace(card)
    const faceText = face.oracle_text || text
    if (isPathway(card)) {
      const colors = [...new Set(card.card_faces.flatMap((f) => colorsFromText(f.oracle_text || '', f.type_line || '')))]
      return { category: 'pathway', colors, snow, untapped: true, treasures: 0, uncertain: false, reason: 'Pathway: one of its colors each time you play it.' }
    }
    if (isLandSpellMdfc(card)) {
      const colors = producedColors(card, face)
      return {
        category: 'mdfc',
        colors,
        snow,
        untapped: landEntry(faceText) === 'untapped',
        treasures: 0,
        uncertain: false,
        mythic: card.rarity === 'mythic',
        reason: 'Land/spell modal double-faced card.',
      }
    }
    if (OPPONENT_COLORS.test(faceText)) {
      return {
        category: 'opponentLand',
        colors: [...COLORS],
        snow,
        untapped: landEntry(faceText) === 'untapped',
        treasures: 0,
        uncertain: true,
        reason: 'Colors depend on opponents, so it is weighted conservatively.',
      }
    }
    const fetch = fetchableColors(faceText, deckSet)
    const own = producedColors(card)
    if (fetch && !own.some((c) => c !== 'C')) {
      const entry = /onto the battlefield tapped/i.test(faceText) ? 'tapped' : 'untapped'
      if (fetch.anyBasic) {
        return {
          category: 'pathway',
          colors: fetch.colors,
          snow,
          untapped: entry === 'untapped',
          treasures: 0,
          uncertain: false,
          reason: 'Finds any basic land (Fabled Passage style).',
        }
      }
      return {
        category: 'fetch',
        colors: fetch.colors,
        snow,
        untapped: entry === 'untapped',
        treasures: 0,
        uncertain: false,
        reason: 'Fetch land: finds a land of these types.',
      }
    }
    if (!own.length) return none('This land makes no mana by itself.')
    const entry = landEntry(faceText)
    const conditional = /\{T\}[^:]*:\s*Add[^.]*\.\s*(?:Activate|Spend) (?:only|this mana only)/i.test(faceText)
    return {
      category: 'land',
      colors: own,
      snow,
      untapped: entry === 'untapped',
      treasures: 0,
      uncertain: conditional || entry === 'conditional',
      reason: entry === 'conditional' ? 'Enters tapped unless a condition is met; not counted for turn-one spells.' : 'Land.',
    }
  }

  const mv = manaValue(card) ?? 0
  const isPermanent = !types.includes('Instant') && !types.includes('Sorcery')
  if (isPermanent && TAP_FOR_MANA.test(text)) {
    const colors = producedColors(card)
    if (OPPONENT_COLORS.test(text)) {
      return {
        category: 'opponentRock',
        colors: [...COLORS],
        snow,
        untapped: false,
        treasures: 0,
        uncertain: true,
        reason: 'Colors depend on opponents, so it is weighted conservatively.',
      }
    }
    if (types.includes('Creature'))
      return { category: 'dork', colors, snow, untapped: false, treasures: 0, uncertain: false, reason: 'Creature that taps for mana (fragile).' }
    if (types.includes('Artifact'))
      return { category: 'rock', colors, snow, untapped: false, treasures: 0, uncertain: false, reason: 'Artifact that taps for mana.' }
    return {
      category: 'none',
      colors,
      snow,
      untapped: false,
      treasures: 0,
      uncertain: true,
      reason: 'Taps for mana but is not a land, rock or dork; mark it by hand if it should count.',
    }
  }

  const fetch = fetchableColors(text, deckSet)
  if (fetch && !isPermanent) {
    if (mv <= 2)
      return {
        category: 'ramp2',
        colors: fetch.colors,
        snow,
        untapped: false,
        treasures: 0,
        uncertain: false,
        reason: 'Two-mana spell that puts a land onto the battlefield.',
      }
    if (mv === 3)
      return {
        category: 'ramp3',
        colors: fetch.colors,
        snow,
        untapped: false,
        treasures: 0,
        uncertain: false,
        reason: 'Three-mana spell that puts a land onto the battlefield.',
      }
    return none('Ramp spells above three mana do not count as sources.')
  }

  const treasures = treasureCount(text)
  if (treasures > 0) {
    if (isOneShotTreasure(text, types)) {
      return {
        category: 'treasure',
        colors: [...COLORS],
        snow: false,
        untapped: false,
        treasures,
        uncertain: false,
        reason: `Makes ${treasures} Treasure once.`,
      }
    }
    return none('Makes Treasures repeatedly or conditionally; mark it by hand if it should count.', true)
  }
  return none('Does not make mana.')
}

/** Weight and earliest spell mana value for a classified source in this deck. */
export function sourceWeight(source, { deckColorCount = 2, table = KARSTEN_2022 } = {}) {
  const w = table.weights
  switch (source.category) {
    case 'land':
    case 'fetch':
      return w.land
    case 'pathway':
      return deckColorCount <= 2 ? w.pathwayTwoColor : w.pathwayMultiColor
    case 'mdfc':
      return source.mythic ? w.mdfcMythic : w.mdfc
    case 'treasure':
      return { weight: w.treasure.weight * (source.treasures || 1), minSpellMv: w.treasure.minSpellMv }
    case 'none':
      return { weight: 0, minSpellMv: Infinity }
    default:
      return w[source.category] || { weight: 0, minSpellMv: Infinity }
  }
}

export const isLandSource = (category) => ['land', 'fetch', 'pathway', 'mdfc', 'opponentLand'].includes(category)
