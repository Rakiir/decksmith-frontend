import { useState } from 'react'
import { normalizeTargetCurve } from '../../lib/stats/settings'
import { BarChart, InfoTip, Section, StatTile, num } from './common'

export default function ManaCurveSection({ curve, targetCurve, defaultTargetCurve, onTargetChange }) {
  const [editing, setEditing] = useState(false)
  const editable = targetCurve || defaultTargetCurve
  // A curve of all zeros means "no target", so nothing misleading is drawn.
  const target = normalizeTargetCurve(editable)
  const setBucket = (i, value) => {
    const next = [...(editable || new Array(curve.buckets.length).fill(0))]
    next[i] = value === '' ? 0 : Math.max(0, Math.round(Number(value)) || 0)
    onTargetChange(next)
  }

  return (
    <Section
      id="mana-curve"
      title="Mana curve"
      intro="How many nonland spells you have at each mana value, counting every copy. Lands and your commander are left out of the bars."
      tip="X counts as 0, as the rules do in the library. A land/spell double-faced card appears at its spell's mana value. Split cards use their combined mana value."
      actions={
        <div className="section-actions">
          <button onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            {editing ? 'Done' : target ? 'Edit targets' : 'Set targets'}
          </button>
        </div>
      }
    >
      {curve.total === 0 ? (
        <p className="muted">No nonland spells in the library yet.</p>
      ) : (
        <>
          <BarChart
            ariaLabel="Number of spells at each mana value"
            data={curve.buckets.map((label, i) => ({
              label,
              value: curve.counts[i],
              target: target ? target[i] : undefined,
              highlight: true,
              tip: `Mana value ${label}: ${curve.counts[i]} card${curve.counts[i] === 1 ? '' : 's'}${target ? `, target ${target[i]}` : ''}`,
            }))}
            xLabel="Mana value"
          />
          <p className="small muted legend">
            <span className="swatch highlight" /> Cards in the deck
            {target && (
              <>
                {' '}
                <span className="swatch target" /> Target count {targetCurve ? '(this deck)' : '(app default)'}
              </>
            )}
            {!target && ' · No target curve set. Set one here or a default in Settings.'}
          </p>
        </>
      )}

      {editing && (
        <div className="target-editor">
          <p className="small muted">
            Target number of cards at each mana value. There is no single right Commander curve, so these are yours to choose.{' '}
            <InfoTip text="The target is a card count per mana value, drawn as a marker on each bar. It is saved in this browser for this deck." />
          </p>
          <div className="target-inputs">
            {curve.buckets.map((label, i) => (
              <label key={label} className="small">
                {label}
                <input type="number" min={0} value={editable ? editable[i] : ''} onChange={(e) => setBucket(i, e.target.value)} />
              </label>
            ))}
          </div>
          <div className="section-actions">
            <button onClick={() => onTargetChange(null)} disabled={!targetCurve}>
              {defaultTargetCurve ? 'Reset to default' : 'Clear targets'}
            </button>
          </div>
        </div>
      )}

      <div className="stat-tiles">
        <StatTile label="Average mana value" value={num(curve.average)} tip="Mean over every nonland card in the library, counting each copy." />
        <StatTile label="Median mana value" value={num(curve.median, 1)} />
        <StatTile label="Highest mana value" value={curve.highest ?? '—'} />
        <StatTile label="Nonland spells" value={curve.total} />
        {curve.commanders.map((c) => (
          <StatTile key={c.name} label="Commander" value={c.manaValue ?? '—'} detail={c.name} tip="Shown separately; not part of the library curve." />
        ))}
      </div>
      {(curve.xSpells > 0 || curve.mdfcs > 0 || curve.missing.length > 0) && (
        <ul className="small muted explain">
          {curve.xSpells > 0 && <li>{curve.xSpells} X spell(s) counted with X = 0.</li>}
          {curve.mdfcs > 0 && <li>{curve.mdfcs} land/spell double-faced card(s) counted at their spell's mana value.</li>}
          {curve.missing.length > 0 && <li className="warning">⚠ Left out for missing card data: {curve.missing.join(', ')}.</li>}
        </ul>
      )}
    </Section>
  )
}
