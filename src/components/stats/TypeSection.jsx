import { HorizontalBars, Section, SortableTable, pct } from './common'

export default function TypeSection({ types, librarySize }) {
  return (
    <Section
      id="card-types"
      title="Card types"
      intro="Cards by type line. An artifact creature counts as both an artifact and a creature, so the shares can add up to more than 100%."
      tip="Odds are exact hypergeometric probabilities of having at least one card of the type: in the opening seven, and by turn four (11 cards seen)."
    >
      <HorizontalBars
        ariaLabel="Share of the library by card type"
        rows={types.rows.map((r) => ({ label: r.type, value: r.share, text: `${r.count} · ${pct(r.share)}` }))}
      />
      <SortableTable
        rows={types.rows}
        rowKey={(r) => r.type}
        initialSort={{ key: 'count', dir: 'desc' }}
        columns={[
          { key: 'type', label: 'Type', value: (r) => r.type },
          { key: 'count', label: 'Cards', numeric: true, value: (r) => r.count },
          { key: 'share', label: `% of ${librarySize}`, numeric: true, value: (r) => r.share, render: (r) => pct(r.share) },
          {
            key: 'opening',
            label: 'In opening 7',
            numeric: true,
            value: (r) => r.opening,
            render: (r) => pct(r.opening),
            tip: 'Chance of at least one in the opening seven.',
          },
          {
            key: 'byTurn',
            label: 'By turn 4',
            numeric: true,
            value: (r) => r.byTurn,
            render: (r) => pct(r.byTurn),
            tip: 'Chance of at least one among the first 11 cards.',
          },
        ]}
      />
      {types.missing.length > 0 && <p className="small warning">⚠ Left out for missing type data: {types.missing.join(', ')}.</p>}
    </Section>
  )
}
