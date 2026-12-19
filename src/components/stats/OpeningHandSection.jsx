import { useState } from 'react'
import { cardImage } from '../../api/cards'
import { useOpeningHandSimulation } from '../../hooks/useOpeningHandSimulation'
import { hashString } from '../../lib/stats/random'
import { BarChart, InfoTip, Section, StatTile, num, pct } from './common'

export const TRIAL_OPTIONS = [10000, 100000, 1000000]

export default function OpeningHandSection({ library }) {
  const [trials, setTrials] = useState(100000)
  const [run, setRun] = useState(0)
  const baseSeed = hashString(library.hash) || 1
  const seed = (baseSeed + run) >>> 0
  const sim = useOpeningHandSimulation(library, { trials, seed })
  const [showHands, setShowHands] = useState(false)
  const [bucket, setBucket] = useState(3)
  const r = sim.result

  return (
    <Section
      id="opening-hands"
      title="Opening hand analysis"
      intro={`We shuffle your ${library.size}-card library and draw seven cards, over and over, then count the lands in each hand. The commander is not in the library.`}
      tip="A Monte Carlo simulation: many random shuffles, each with an unbiased Fisher-Yates shuffle from a fixed seed, so the same deck and seed always give the same results."
      actions={
        <div className="section-actions">
          <label className="inline small">
            Simulations{' '}
            <select value={trials} onChange={(e) => setTrials(Number(e.target.value))}>
              {TRIAL_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t.toLocaleString()}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => setRun((n) => n + 1)} disabled={sim.status === 'running'}>
            Rerun
          </button>
        </div>
      }
    >
      {sim.status === 'empty' && <p className="muted">Add cards to the main board to simulate opening hands.</p>}
      {sim.status === 'error' && <p className="error">The simulation failed: {sim.error}</p>}
      {sim.status === 'running' && (
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(sim.progress * 100)}>
          <div style={{ width: `${sim.progress * 100}%` }} />
          <span className="small muted">
            Simulating {trials.toLocaleString()} hands… {Math.round(sim.progress * 100)}%
          </span>
        </div>
      )}
      {r && (
        <div className={sim.status === 'running' ? 'stale' : ''}>
          <div className="stat-tiles">
            <StatTile
              label="Keepable hands (2–5 lands)"
              value={pct(r.keepRate)}
              tip="Share of simulated seven-card hands with two to five lands, the keep range this page uses."
            />
            <StatTile label="Average lands in hand" value={num(r.averageLands)} />
            <StatTile label="Lands in library" value={`${r.landCount} of ${r.librarySize}`} />
            <StatTile
              label="Simulations"
              value={r.trials.toLocaleString()}
              detail={`Seed ${r.seed}`}
              tip="The seed fixes the random shuffles. Rerun picks a new seed."
            />
          </div>
          <BarChart
            ariaLabel="Share of opening hands by number of lands"
            data={r.percentages.map((p, k) => ({
              label: String(k),
              value: p,
              highlight: k >= r.keepRange[0] && k <= r.keepRange[1],
              tip: `${k} land${k === 1 ? '' : 's'}: ${pct(p, 2)} (${r.counts[k].toLocaleString()} hands)`,
            }))}
            format={(v) => pct(v)}
            xLabel="Lands in the opening seven"
          />
          <p className="small muted legend">
            <span className="swatch highlight" /> Keep range (2–5 lands) <span className="swatch" /> Outside the keep range
          </p>
          <button className="ghost" onClick={() => setShowHands((v) => !v)} aria-expanded={showHands}>
            {showHands ? 'Hide sample hands' : 'Show sample hands'}
          </button>
          {showHands && <SampleHands result={r} library={library} bucket={bucket} setBucket={setBucket} />}
        </div>
      )}
    </Section>
  )
}

function SampleHands({ result, library, bucket, setBucket }) {
  const hands = result.samples[bucket] || []
  return (
    <div className="sample-hands">
      <p className="small muted">
        Real hands from this simulation, picked at random among hands with the chosen land count.{' '}
        <InfoTip text="Each land count keeps a uniform random sample of the hands that had it (reservoir sampling), so these are actual simulated hands, not assembled examples." />
      </p>
      <div className="chip-row" role="group" aria-label="Lands in hand">
        {result.samples.map((s, k) => (
          <button key={k} className={k === bucket ? 'chip active' : 'chip'} onClick={() => setBucket(k)} disabled={s.length === 0}>
            {k} land{k === 1 ? '' : 's'}
          </button>
        ))}
      </div>
      {hands.length === 0 && <p className="muted small">No simulated hand had {bucket} lands.</p>}
      {hands.map((h) => (
        <div key={h.trial} className="sample-hand">
          <div className="small muted">Hand #{h.trial.toLocaleString()}</div>
          <ul className="hand-cards">
            {h.cards.map((i, pos) => {
              const physical = library.physical[i]
              const entry = library.entries[physical.index]
              const img = cardImage(entry.card, 'small')
              return (
                <li key={pos}>
                  {img ? <img src={img} alt="" loading="lazy" /> : <div className="card-image placeholder" />}
                  <span className="small">{entry.name}</span>
                  <span className={physical.isLand ? 'badge land' : 'badge'}>{physical.isLand ? 'Land' : 'Nonland'}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
