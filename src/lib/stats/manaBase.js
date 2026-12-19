// Karsten-based mana base analysis: compares each spell's colored requirements
// against the deck's weighted sources.
import { KARSTEN_2022, consistencyFor } from '../../data/karsten2022'
import { COLORS, parseManaCost } from './manaCost'
import { isSpellCard, printedManaCost } from './cards'
import { classifyCard, isLandSource, sourceWeight } from './manaSources'

/**
 * Table row for a cost with `pips` colored pips of one kind and `generic` other mana.
 * Returns { pattern, sources, exact, note }. Rows the article does not list are
 * mapped to the nearest listed row and flagged; nothing is interpolated.
 */
export function lookupRequirement(generic, pips, table = KARSTEN_2022) {
  if (pips <= 0) return null
  const key = (g, p) => `${g > 0 ? g : ''}${'C'.repeat(p)}`
  const exact = key(generic, pips)
  if (table.sources99[exact] != null) return { pattern: exact, sources: table.sources99[exact], exact: true, note: null }
  const maxGeneric = { 1: 5, 2: 5, 3: 4, 4: 1 }[pips]
  if (maxGeneric != null && generic > maxGeneric) {
    const row = key(maxGeneric, pips)
    return {
      pattern: row,
      sources: table.sources99[row],
      exact: false,
      note: `${exact} is not in Karsten's table; using ${row}, the closest listed cost with the same pips. Cheaper rows need more sources, so this errs on the safe side.`,
    }
  }
  const row = 'CCCC'
  return {
    pattern: row,
    sources: table.sources99[row],
    exact: false,
    beyondTable: true,
    note: `${exact} needs more colored pips than Karsten's table covers; showing the ${row} figure as a minimum.`,
  }
}

const DEFAULT_SETTINGS = { overrides: {}, xValues: {}, costOverrides: {} }

/** Deck colors: the commanders' color identity, else the colors the spells use. */
export function deckColorsOf(library) {
  const fromCommanders = new Set(library.commanders.flatMap((c) => c.card?.color_identity || []))
  if (fromCommanders.size) return COLORS.filter((c) => fromCommanders.has(c))
  const used = new Set(library.entries.flatMap((e) => e.card?.color_identity || []))
  return COLORS.filter((c) => used.has(c))
}

/** Classify every library card as a mana source, applying manual overrides. */
export function classifySources(library, settings = DEFAULT_SETTINGS) {
  const deckColors = deckColorsOf(library)
  const overrides = settings.overrides || {}
  const sources = library.entries.map((entry) => {
    const auto = classifyCard(entry.card, { deckColors })
    const override = overrides[entry.key]
    let source = auto
    if (override && override !== 'auto') {
      const colors = auto.colors.length ? auto.colors : override === 'none' ? [] : [...deckColors]
      source = {
        ...auto,
        category: override,
        colors,
        treasures: auto.treasures || 1,
        untapped: isLandSource(override) ? auto.untapped || auto.category === 'none' : false,
        uncertain: false,
        reason: 'Set by hand.',
        overridden: true,
      }
    }
    const { weight, minSpellMv } = sourceWeight(source, { deckColorCount: deckColors.length })
    return {
      ...source,
      key: entry.key,
      name: entry.name,
      card: entry.card,
      quantity: entry.quantity,
      auto: auto.category,
      weight,
      minSpellMv,
      sourceMv: entry.card?.cmc ?? 0,
      isLand: isLandSource(source.category),
    }
  })
  // Mana dorks count only if the deck can cast them on curve from its lands.
  for (const s of sources) {
    if (s.category !== 'dork' || s.weight === 0) continue
    const req = spellRequirements(
      s.card,
      sources.filter((x) => x.isLand),
      settings,
    )
    if (req.requirements.some((r) => !r.met)) {
      s.weight = 0
      s.reason = 'Mana dork the lands cannot consistently cast on curve, so it is not counted.'
    }
  }
  return { deckColors, sources }
}

const produces = (source, type) => (type === 'S' ? source.snow : source.colors.includes(type))

/**
 * Weighted sources that help cast a spell of mana value `mv`, for any of `types`.
 * Each source counts once even if it makes several of the types.
 * Turn-one spells count only lands that enter untapped.
 */
export function weightedSources(sources, types, mv) {
  let total = 0
  for (const s of sources) {
    if (s.weight <= 0 || !types.some((t) => produces(s, t))) continue
    if (mv < s.minSpellMv) continue
    if (!s.isLand && s.sourceMv >= mv) continue
    if (mv <= 1 && !(s.isLand && s.untapped)) continue
    total += s.weight * s.quantity
  }
  return Math.round(total * 100) / 100
}

/** Requirements for one card. Returns { cost, manaValue, requirements, notes, skipped }. */
export function spellRequirements(card, sources, settings = DEFAULT_SETTINGS, key = card?.id) {
  const cost = settings.costOverrides?.[key] || printedManaCost(card)
  if (cost == null) return { cost: null, manaValue: null, requirements: [], notes: ['No mana cost data; left out of the mana base analysis.'], skipped: true }
  const parsed = parseManaCost(cost, { xValue: settings.xValues?.[key] ?? 0 })
  const mv = parsed.manaValue
  const notes = []
  if (parsed.x) notes.push(`X counted as ${settings.xValues?.[key] ?? 0}.`)
  if (parsed.phyrexian) notes.push('Phyrexian mana can be paid with life, so it is not a color requirement.')
  if (parsed.twobrid) notes.push('{2/C} symbols can be paid with two generic mana, so they are not a color requirement.')
  if (settings.costOverrides?.[key]) notes.push(`Using the expected cost ${cost} set by hand instead of the printed cost.`)

  const colored = COLORS.filter((c) => parsed.pips[c] > 0)
  const gold = colored.length > 1
  const requirements = []
  const add = (types, pips, label, extra) => {
    const row = lookupRequirement(mv - pips, pips)
    const required = row.sources + extra
    const available = weightedSources(sources, types, mv)
    requirements.push({
      types,
      label,
      pips,
      pattern: row.pattern,
      tableSources: row.sources,
      required,
      available,
      met: available >= required,
      exact: row.exact,
      note: row.note,
      goldAdjustment: extra,
      turn: Math.max(1, mv),
      consistency: consistencyFor(mv),
    })
  }
  for (const t of ['W', 'U', 'B', 'R', 'G', 'C', 'S']) {
    if (parsed.pips[t] > 0) add([t], parsed.pips[t], t, gold && COLORS.includes(t) ? KARSTEN_2022.goldAdjustment : 0)
  }
  if (gold) {
    const pips = colored.reduce((n, c) => n + parsed.pips[c], 0)
    add(colored, pips, colored.join(''), KARSTEN_2022.goldAdjustment)
  }
  // Hybrid pips: each can be paid with either color, so count sources of either.
  const hybridGroups = new Map()
  for (const pair of parsed.hybrid) {
    const k = [...pair].sort().join('/')
    hybridGroups.set(k, (hybridGroups.get(k) || 0) + 1)
  }
  for (const [k, n] of hybridGroups) add(k.split('/'), n, k, 0)
  return { cost, manaValue: mv, requirements, notes, skipped: false }
}

/** Whole-deck analysis for the Mana Base section. */
export function analyzeManaBase(library, settings = DEFAULT_SETTINGS) {
  const { deckColors, sources } = classifySources(library, settings)
  const spells = []
  const warnings = []
  for (const entry of library.entries) {
    if (!entry.card || !isSpellCard(entry.card)) continue
    const result = spellRequirements(entry.card, sources, settings, entry.key)
    if (result.skipped) warnings.push({ name: entry.name, message: result.notes[0] })
    spells.push({ key: entry.key, name: entry.name, card: entry.card, quantity: entry.quantity, ...result, met: result.requirements.every((r) => r.met) })
  }
  for (const entry of library.entries)
    if (!entry.card) warnings.push({ name: entry.name, message: 'Card data is missing; left out of the mana base analysis.' })

  const types = [
    ...deckColors,
    ...(spells.some((s) => s.requirements.some((r) => r.types.length === 1 && r.types[0] === 'C')) ? ['C'] : []),
    ...(spells.some((s) => s.requirements.some((r) => r.types[0] === 'S')) ? ['S'] : []),
  ]
  const colors = types.map((type) => {
    let binding = null
    for (const s of spells)
      for (const r of s.requirements)
        if (r.types.length === 1 && r.types[0] === type && (!binding || r.required > binding.req.required)) binding = { spell: s, req: r }
    const landSources = sources.filter((s) => s.isLand && produces(s, type)).reduce((n, s) => n + s.quantity, 0)
    return {
      type,
      required: binding?.req.required ?? null,
      available: binding ? binding.req.available : weightedSources(sources, [type], 7),
      weightedTotal: weightedSources(sources, [type], 99),
      landSources,
      untappedTurnOne: weightedSources(sources, [type], 1),
      binding: binding ? { name: binding.spell.name, pattern: binding.req.pattern, manaValue: binding.spell.manaValue } : null,
      met: binding ? binding.req.met : null,
    }
  })

  const count = (cats) => sources.filter((s) => cats.includes(s.category)).reduce((n, s) => n + s.quantity, 0)
  const colorsOf = (s) => s.colors.filter((c) => deckColors.includes(c))
  return {
    table: KARSTEN_2022,
    deckColors,
    colors,
    spells,
    sources,
    warnings,
    counts: {
      lands: library.landCount,
      rocks: count(['rock', 'opponentRock']),
      dorks: count(['dork']),
      rampSpells: count(['ramp2', 'ramp3']),
      treasureMakers: count(['treasure']),
      untappedTurnOne: sources.filter((s) => s.isLand && s.untapped && s.weight > 0 && colorsOf(s).length).reduce((n, s) => n + s.quantity, 0),
      multicolor: sources.filter((s) => s.weight > 0 && colorsOf(s).length > 1).reduce((n, s) => n + s.quantity, 0),
    },
  }
}
