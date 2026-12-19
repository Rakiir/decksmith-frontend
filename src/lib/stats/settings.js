// Statistics settings kept in this browser: the default target curve (app
// settings) and per-deck choices (target curve, mana source corrections, X values,
// expected costs). Nothing here changes the deck itself.
import { CURVE_BUCKETS } from './distribution'

const APP_KEY = 'decksmith.stats.settings.v1'
const deckKey = (id) => `decksmith.stats.deck.${id}.v1`

const read = (key, fallback) => {
  try {
    return { ...fallback, ...(JSON.parse(localStorage.getItem(key)) || {}) }
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or unavailable: settings last for this visit only.
  }
}

/** App-wide: { defaultTargetCurve: number[] | null, mdfcAsLand: boolean } */
export const APP_DEFAULTS = { defaultTargetCurve: null, mdfcAsLand: true }
export const loadAppStatsSettings = () => read(APP_KEY, APP_DEFAULTS)
export const saveAppStatsSettings = (s) => write(APP_KEY, s)

/** Per deck: { targetCurve: number[] | null, overrides: {id: category}, xValues: {id: n}, costOverrides: {id: cost} } */
export const DECK_DEFAULTS = { targetCurve: null, overrides: {}, xValues: {}, costOverrides: {} }
export const loadDeckStatsSettings = (id) => read(deckKey(id), DECK_DEFAULTS)
export const saveDeckStatsSettings = (id, s) => write(deckKey(id), s)

/** A target curve is an array with one count per curve bucket; anything else means "none". */
export function normalizeTargetCurve(curve) {
  if (!Array.isArray(curve) || curve.length !== CURVE_BUCKETS.length) return null
  const values = curve.map((v) => (v === '' || v == null ? 0 : Math.max(0, Math.round(Number(v)) || 0)))
  return values.some((v) => v > 0) ? values : null
}
