// Reference data for the mana base analysis, kept apart from the calculation code
// so it can be updated on its own. Bump `version` when any value changes.
//
// Source: Frank Karsten, "How Many Sources Do You Need to Consistently Cast Your
// Spells? A 2022 Update" (ChannelFireball / TCGplayer, 2022), 99-card deck column.
// https://strategy.channelfireball.com/home/how-many-sources-do-you-need-to-consistently-cast-your-spells-a-2022-update/
//
// Only patterns the article gives a number for are listed. Nothing is interpolated:
// costs outside the table are mapped to the nearest listed row by `nearestPattern`
// in manaBase.js, and the UI says so.

export const KARSTEN_2022 = {
  version: 'karsten-2022-99.1',
  title: 'How Many Sources Do You Need to Consistently Cast Your Spells? A 2022 Update',
  author: 'Frank Karsten',
  url: 'https://strategy.channelfireball.com/home/how-many-sources-do-you-need-to-consistently-cast-your-spells-a-2022-update/',
  deckSize: 99,
  landsAssumed: 41,

  /** Colored sources needed in a 99-card deck. Key: generic amount + one C per colored pip. */
  sources99: {
    C: 19,
    '1C': 19,
    '2C': 18,
    '3C': 16,
    '4C': 15,
    '5C': 14,
    CC: 30,
    '1CC': 28,
    '2CC': 26,
    '3CC': 23,
    '4CC': 22,
    '5CC': 20,
    CCC: 36,
    '1CCC': 33,
    '2CCC': 30,
    '3CCC': 28,
    '4CCC': 26,
    CCCC: 39,
    '1CCCC': 36,
  },

  /** Required consistency by mana value (turn): P(enough colored sources | enough lands). */
  consistency: { 1: 0.9, 2: 0.91, 3: 0.92, 4: 0.93, 5: 0.94, 6: 0.95, 7: 0.96 },

  /** Extra sources per color for gold cards. */
  goldAdjustment: 1,

  /** Partial-source weights and the lowest spell mana value each source helps. */
  weights: {
    land: { weight: 1, minSpellMv: 1 },
    fetch: { weight: 1, minSpellMv: 1 },
    pathwayTwoColor: { weight: 1, minSpellMv: 1 },
    pathwayMultiColor: { weight: 0.67, minSpellMv: 1 },
    mdfc: { weight: 0.8, minSpellMv: 1 },
    mdfcMythic: { weight: 1, minSpellMv: 1 },
    dork: { weight: 0.5, minSpellMv: 2 },
    rock: { weight: 0.75, minSpellMv: 3 },
    ramp2: { weight: 0.75, minSpellMv: 3 },
    ramp3: { weight: 0.5, minSpellMv: 5 },
    treasure: { weight: 0.25, minSpellMv: 3 }, // per Treasure
    // Sources whose colors depend on opponents (Exotic Orchard, Fellwar Stone). Conservative
    // values, used when opponents' colors are unknown.
    opponentLand: { weight: 0.75, minSpellMv: 1 },
    opponentRock: { weight: 0.5, minSpellMv: 3 },
  },
}

export const consistencyFor = (mv, table = KARSTEN_2022) => table.consistency[Math.min(7, Math.max(1, mv))]
