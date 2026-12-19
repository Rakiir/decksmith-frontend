import { InfoTip, Section, StatTile, pct } from './common'

export default function SummarySection({ library, questions, assumptions }) {
  return (
    <Section
      id="stats-summary"
      title="At a glance"
      intro="Plain random draws from your library, with no mulligans. The opening hand analysis below filters hands differently, so its numbers are kept apart."
    >
      <div className="stat-tiles">
        <StatTile
          label="Library"
          value={`${library.size} cards`}
          detail={`${library.landCount} lands`}
          tip="Main board cards only. The commander and the sideboard and considering boards are not in the library."
        />
        <StatTile
          label="Exactly 3 lands in opening seven"
          value={pct(questions?.exactlyThreeInOpening)}
          tip="Probability the seven-card hand has three lands, no more and no fewer."
        />
        <StatTile
          label="At least 3 lands in opening seven"
          value={pct(questions?.atLeastThreeInOpening)}
          tip="Probability the seven-card hand has three or more lands."
        />
        <StatTile
          label="At least 4 lands by turn 4"
          value={pct(questions?.atLeastFourByTurnFour)}
          tip={`Probability of having seen four or more lands among the first ${questions?.cardsByTurnFour ?? 11} cards (seven in hand plus a draw on each of turns 1 to 4).`}
        />
      </div>
      <details className="assumptions small">
        <summary>
          Assumptions used on this page <InfoTip text="These apply to every probability below unless a section says otherwise." />
        </summary>
        <ul>
          {assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </details>
    </Section>
  )
}
