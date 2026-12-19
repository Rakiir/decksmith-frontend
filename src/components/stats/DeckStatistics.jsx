import { useEffect, useMemo, useState } from 'react'
import { buildLibrary } from '../../lib/stats/library'
import { landQuestions, manaCurveStats, tagDistribution, typeDistribution } from '../../lib/stats/distribution'
import { analyzeManaBase } from '../../lib/stats/manaBase'
import { loadAppStatsSettings, loadDeckStatsSettings, saveDeckStatsSettings } from '../../lib/stats/settings'
import { Warnings } from './common'
import SummarySection from './SummarySection'
import OpeningHandSection from './OpeningHandSection'
import CardDrawSection from './CardDrawSection'
import ManaBaseSection from './ManaBaseSection'
import ManaCurveSection from './ManaCurveSection'
import TypeSection from './TypeSection'
import TagSection from './TagSection'

const NAV = [
  ['opening-hands', 'Opening hands'],
  ['card-draw', 'Card draw'],
  ['mana-base', 'Mana base'],
  ['mana-curve', 'Mana curve'],
  ['card-types', 'Types'],
  ['tags', 'Tags'],
]

/**
 * Statistics tab of the deck page. Everything is derived from the deck and the
 * card data the deck page already loaded; exact calculations rerun on every deck
 * change, the simulation runs in a worker and is cached by deck content.
 */
export default function DeckStatistics({ deck, cardsById, cardsLoading }) {
  const app = useMemo(() => loadAppStatsSettings(), [])
  const [settings, setSettings] = useState(() => loadDeckStatsSettings(deck.id))
  useEffect(() => setSettings(loadDeckStatsSettings(deck.id)), [deck.id])
  const updateSettings = (next) => {
    setSettings(next)
    saveDeckStatsSettings(deck.id, next)
  }

  const library = useMemo(() => buildLibrary(deck, cardsById, { mdfcAsLand: app.mdfcAsLand }), [deck, cardsById, app.mdfcAsLand])
  const questions = useMemo(() => landQuestions(library), [library])
  const curve = useMemo(() => manaCurveStats(library), [library])
  const types = useMemo(() => typeDistribution(library), [library])
  const tags = useMemo(() => tagDistribution(library), [library])
  const manaBase = useMemo(() => analyzeManaBase(library, settings), [library, settings])

  if (cardsLoading) return <p className="muted">Loading card data…</p>

  const commanders = library.commanders.length
  const assumptions = [
    `Library: the ${library.size} cards on the main board.${deck.format === 'commander' ? ` The commander${commanders > 1 ? 's are' : ' is'} not in the library.` : ''}`,
    'Opening hand: 7 cards. You draw on turn one (multiplayer Commander), so 8 cards are seen by turn 1 and 11 by turn 4.',
    'Probabilities are exact (hypergeometric) for random draws, with no mulligans, except the opening hand simulation.',
    'The opening hand simulation treats hands with 2 to 5 lands as keeps. This is a simplification, not a full mulligan model.',
    app.mdfcAsLand
      ? 'Land/spell double-faced cards count as lands in land counts, and as one card everywhere.'
      : 'Land/spell double-faced cards count as spells in land counts.',
  ]
  if (deck.format === 'commander' && library.size !== 99)
    assumptions.push(`This library has ${library.size} cards, not 99; probabilities use the actual size. Karsten's source numbers are for 99 cards.`)

  const libraryWarnings = library.warnings.map((w) => ({
    name: w.name,
    message: `missing ${w.missing.join(', ')}; left out of the calculations that need it.`,
  }))

  return (
    <div className="deck-stats">
      <nav className="stats-nav small" aria-label="Statistics sections">
        {NAV.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          >
            {label}
          </a>
        ))}
      </nav>
      {library.size === 0 && <p className="muted">This deck has no main board cards yet. Add cards to see statistics.</p>}
      <Warnings items={libraryWarnings} title="Some cards have incomplete data" />
      <SummarySection library={library} questions={questions} assumptions={assumptions} />
      <OpeningHandSection library={library} />
      <CardDrawSection library={library} />
      <ManaBaseSection analysis={manaBase} format={deck.format} settings={settings} onSettingsChange={updateSettings} />
      <ManaCurveSection
        curve={curve}
        targetCurve={settings.targetCurve}
        defaultTargetCurve={app.defaultTargetCurve}
        onTargetChange={(targetCurve) => updateSettings({ ...settings, targetCurve })}
      />
      <TypeSection types={types} librarySize={library.size} />
      <TagSection tags={tags} librarySize={library.size} />
    </div>
  )
}
