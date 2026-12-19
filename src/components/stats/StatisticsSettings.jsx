import { useState } from 'react'
import { CURVE_BUCKETS } from '../../lib/stats/distribution'
import { loadAppStatsSettings, normalizeTargetCurve, saveAppStatsSettings } from '../../lib/stats/settings'

/** App-wide statistics settings: default target curve and MDFC land counting. */
export default function StatisticsSettings() {
  const [settings, setSettings] = useState(loadAppStatsSettings)
  const update = (next) => {
    setSettings(next)
    saveAppStatsSettings(next)
  }
  const curve = settings.defaultTargetCurve || new Array(CURVE_BUCKETS.length).fill('')
  const setBucket = (i, value) => {
    const next = [...curve]
    next[i] = value
    update({ ...settings, defaultTargetCurve: normalizeTargetCurve(next) ? next.map((v) => Math.max(0, Math.round(Number(v)) || 0)) : null })
  }

  return (
    <div className="panel small">
      <h3>Deck statistics</h3>
      <p className="muted">
        Default target mana curve: how many nonland cards you aim for at each mana value. Decks without their own targets use this. Leave it empty to show no
        target.
      </p>
      <div className="target-inputs">
        {CURVE_BUCKETS.map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min={0}
              value={curve[i]}
              onChange={(e) => setBucket(i, e.target.value)}
              aria-label={`Default target for mana value ${label}`}
            />
          </label>
        ))}
      </div>
      <button onClick={() => update({ ...settings, defaultTargetCurve: null })} disabled={!settings.defaultTargetCurve}>
        Clear default curve
      </button>
      <label className="inline" style={{ marginTop: '0.75rem' }}>
        <input type="checkbox" checked={settings.mdfcAsLand} onChange={(e) => update({ ...settings, mdfcAsLand: e.target.checked })} /> Count land/spell
        double-faced cards as lands in land counts
      </label>
    </div>
  )
}
