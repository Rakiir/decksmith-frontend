import { Section, SortableTable, pct } from './common'

export default function TagSection({ tags, librarySize }) {
  return (
    <Section
      id="tags"
      title="Tags"
      intro="How often your tagged roles show up. A card with several tags counts toward each of them."
      tip="Odds are exact hypergeometric probabilities of drawing at least one card with the tag, in the opening seven and by turn four (11 cards seen)."
    >
      {tags.length === 0 ? (
        <p className="muted">No cards in this deck have tags yet. Tag odds will appear here once cards are tagged.</p>
      ) : (
        <SortableTable
          rows={tags}
          rowKey={(r) => r.tag}
          initialSort={{ key: 'count', dir: 'desc' }}
          columns={[
            { key: 'tag', label: 'Tag', value: (r) => r.tag, render: (r) => <span className="tag-chip">{r.tag}</span> },
            { key: 'count', label: 'Cards', numeric: true, value: (r) => r.count },
            { key: 'share', label: `% of ${librarySize}`, numeric: true, value: (r) => r.share, render: (r) => pct(r.share) },
            { key: 'opening', label: 'In opening 7', numeric: true, value: (r) => r.opening, render: (r) => pct(r.opening) },
            { key: 'byTurn', label: 'By turn 4', numeric: true, value: (r) => r.byTurn, render: (r) => pct(r.byTurn) },
          ]}
        />
      )}
    </Section>
  )
}
