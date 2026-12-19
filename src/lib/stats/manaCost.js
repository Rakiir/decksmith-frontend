// Parses Scryfall mana cost strings ("{2}{W}{U/B}{X}") into what the mana base needs.

export const COLORS = ['W', 'U', 'B', 'R', 'G']
export const COLOR_NAMES = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless', S: 'Snow' }

/**
 * Returns:
 *  generic: number of generic mana (X counted as xValue each)
 *  pips: { W, U, B, R, G, C, S } counts of single-type pips ({C} colorless and {S} snow are their own types)
 *  hybrid: array of arrays of colors, one per hybrid pip ({W/U} -> ['W','U'])
 *  phyrexian: count of Phyrexian pips (payable with life, so not a hard requirement)
 *  twobrid: count of {2/W}-style pips (payable with 2 generic)
 *  x: number of X symbols
 *  manaValue: mana value with the given X
 */
export function parseManaCost(cost, { xValue = 0 } = {}) {
  const result = { generic: 0, pips: { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, S: 0 }, hybrid: [], phyrexian: 0, twobrid: 0, x: 0, manaValue: 0, unknown: [] }
  for (const sym of (cost || '').match(/\{[^}]+\}/g) || []) {
    const s = sym.slice(1, -1).toUpperCase()
    if (/^\d+$/.test(s)) {
      result.generic += Number(s)
      result.manaValue += Number(s)
    } else if (/^[XYZ]$/.test(s)) {
      result.x++
      result.generic += xValue
      result.manaValue += xValue
    } else if (/^[WUBRGCS]$/.test(s)) {
      result.pips[s]++
      result.manaValue++
    } else if (/\/P$/.test(s) || /^P\//.test(s)) {
      result.phyrexian++
      result.manaValue++
    } else if (/^2\/[WUBRG]$/.test(s)) {
      result.twobrid++
      result.manaValue += 2
    } else if (/^[WUBRGC]\/[WUBRG]$/.test(s)) {
      result.hybrid.push(s.split('/'))
      result.manaValue++
    } else {
      result.unknown.push(sym)
      result.manaValue++
    }
  }
  return result
}

/** Types of mana a cost strictly requires ({C} and {S} included). */
export const requiredTypes = (parsed) => Object.keys(parsed.pips).filter((k) => parsed.pips[k] > 0)
