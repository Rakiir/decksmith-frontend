import { useState } from 'react'
import { COLOR_NAMES } from '../../lib/stats/manaCost'
import { SOURCE_CATEGORIES } from '../../lib/stats/manaSources'
import { InfoTip, Section, SortableTable, StatTile, Status, Warnings, num, pct } from './common'

const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G', 'C', 'S']
const typeName = (types) => types.map((t) => COLOR_NAMES[t] || t).join(' or ')
const pipLabel = (r) => (r.types.length > 1 ? `${r.pips}× ${typeName(r.types)}` : `${r.pips}× ${COLOR_NAMES[r.types[0]]}`)

function requirementTip(r) {
  const parts = [
    `Cost pattern ${r.pattern}: Karsten's 99-card table asks for ${r.tableSources} sources to cast it on turn ${r.turn} with ${pct(r.consistency, 0)} consistency, given you have hit your land drops.`,
  ]
  if (r.goldAdjustment) parts.push(`+${r.goldAdjustment} because it is a gold card.`)
  if (r.types.length > 1) parts.push(`Counts sources that make any of: ${typeName(r.types)}.`)
  if (r.turn === 1) parts.push('Turn-one spells only count lands that enter untapped.')
  if (r.note) parts.push(r.note)
  return parts.join(' ')
}

export default function ManaBaseSection({ analysis, format, settings, onSettingsChange }) {
  const [editing, setEditing] = useState(null)
  if (format !== 'commander') {
    return (
      <Section id="mana-base" title="Mana base analysis">
        <p className="muted">This analysis uses Frank Karsten's 99-card (Commander) numbers, so it is only shown for Commander decks for now.</p>
      </Section>
    )
  }
  const { colors, counts, spells, sources, warnings, table } = analysis
  const setOverride = (key, category) => onSettingsChange({ ...settings, overrides: { ...settings.overrides, [key]: category } })
  const setX = (key, value) => onSettingsChange({ ...settings, xValues: { ...settings.xValues, [key]: Math.max(0, Number(value) || 0) } })
  const setCost = (key, value) => {
    const costOverrides = { ...settings.costOverrides }
    if (value.trim()) costOverrides[key] = value.trim()
    else delete costOverrides[key]
    onSettingsChange({ ...settings, costOverrides })
  }

  const rows = spells
    .filter((s) => !s.skipped)
    .map((s) => ({
      ...s,
      colorKey:
        s.requirements
          .map((r) => r.types.join(''))
          .sort()
          .join(' ') || 'zz',
    }))

  return (
    <Section
      id="mana-base"
      title="Mana base analysis"
      intro="Do you have enough sources of each color to cast your spells on curve? Required source counts come from Frank Karsten's 2022 study (99-card column). Mana rocks, dorks and ramp count partially, following his guidelines."
      tip="Karsten simulated millions of games to find how many sources of a color make a spell castable on the turn equal to its mana value, 90% of the time for one-drops up to 96% for seven-drops, counting only games where you hit your land drops. The keep rule here (keep seven cards with 2–5 lands) is this app's simplification, not his London mulligan model."
    >
      <div className="table-wrap">
        <table className="stats-table">
          <thead>
            <tr>
              <th>Color</th>
              <th className="num">
                Available <InfoTip text="Weighted sources that help cast this color's most demanding spell, at that spell's mana value." />
              </th>
              <th className="num">
                Required <InfoTip text="Sources Karsten's table asks for, for the most demanding spell of this color in the deck." />
              </th>
              <th>Status</th>
              <th>Most demanding spell</th>
              <th className="num">
                All sources <InfoTip text="Every weighted source of this color, including rocks and ramp that only help later turns." />
              </th>
              <th className="num">Lands</th>
              <th className="num">
                Untapped T1 <InfoTip text="Lands of this color that enter untapped, so they can cast a one-drop on turn one." />
              </th>
            </tr>
          </thead>
          <tbody>
            {colors.map((c) => (
              <tr key={c.type} className={c.met === false ? 'problem' : ''}>
                <td>
                  <span className={`pip pip-${c.type}`} aria-hidden="true" /> {COLOR_NAMES[c.type]}
                </td>
                <td className="num">{num(c.available)}</td>
                <td className="num">{c.required ?? '—'}</td>
                <td>{c.required == null ? <span className="muted small">No spells need it</span> : <Status ok={c.met} />}</td>
                <td className="small">{c.binding ? `${c.binding.name} (${c.binding.pattern})` : '—'}</td>
                <td className="num">{num(c.weightedTotal)}</td>
                <td className="num">{c.landSources}</td>
                <td className="num">{num(c.untappedTurnOne)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="stat-tiles">
        <StatTile label="Lands" value={counts.lands} />
        <StatTile label="Mana rocks" value={counts.rocks} tip={`Count as ${table.weights.rock.weight} of a source, for spells of mana value 3 or more.`} />
        <StatTile
          label="Mana dorks"
          value={counts.dorks}
          tip={`Count as ${table.weights.dork.weight} of a source, for spells of mana value 2 or more, and only if your lands can cast them on curve.`}
        />
        <StatTile
          label="Ramp spells"
          value={counts.rampSpells}
          tip={`Two-mana ramp counts ${table.weights.ramp2.weight} (spells of 3+), three-mana ramp ${table.weights.ramp3.weight} (spells of 5+).`}
        />
        <StatTile label="Untapped lands for turn 1" value={counts.untappedTurnOne} />
        <StatTile label="Multicolor sources" value={counts.multicolor} tip="Cards that can make two or more of your deck's colors." />
      </div>

      <h3>Spell requirements</h3>
      <SortableTable
        rows={rows}
        rowKey={(r) => r.key}
        initialSort={{ key: 'mv', dir: 'asc' }}
        rowClass={(r) => (r.met ? '' : 'problem')}
        columns={[
          { key: 'name', label: 'Card', value: (r) => r.name },
          {
            key: 'mv',
            label: 'MV',
            numeric: true,
            value: (r) => r.manaValue,
            render: (r) => (
              <>
                {r.manaValue}
                {r.notes.length > 0 && <InfoTip text={r.notes.join(' ')} />}
              </>
            ),
          },
          {
            key: 'color',
            label: 'Colors needed',
            value: (r) => r.colorKey,
            render: (r) => (r.requirements.length ? r.requirements.map((q) => <div key={q.label}>{pipLabel(q)}</div>) : <span className="muted">None</span>),
          },
          {
            key: 'required',
            label: 'Required',
            numeric: true,
            value: (r) => Math.max(0, ...r.requirements.map((q) => q.required)),
            render: (r) =>
              r.requirements.map((q) => (
                <div key={q.label}>
                  {q.required} <InfoTip text={requirementTip(q)} label="Why" />
                </div>
              )),
          },
          {
            key: 'available',
            label: 'Available',
            numeric: true,
            value: (r) => (r.requirements.length ? Math.min(...r.requirements.map((q) => q.available)) : null),
            render: (r) => r.requirements.map((q) => <div key={q.label}>{num(q.available)}</div>),
          },
          {
            key: 'met',
            label: 'Met',
            value: (r) => (r.met ? 1 : 0),
            render: (r) =>
              r.requirements.length ? (
                r.requirements.map((q) => (
                  <div key={q.label}>
                    <Status ok={q.met} okText="Yes" badText="No" />
                  </div>
                ))
              ) : (
                <span className="muted">—</span>
              ),
          },
          {
            key: 'cost',
            label: 'Cost used',
            sortable: false,
            value: (r) => r.cost,
            render: (r) =>
              editing === r.key ? (
                <span className="cost-edit">
                  {/\{X\}/.test(r.cost) && (
                    <label className="inline small">
                      X = <input type="number" min={0} max={20} value={settings.xValues[r.key] ?? 0} onChange={(e) => setX(r.key, e.target.value)} />
                    </label>
                  )}
                  <input
                    className="small"
                    defaultValue={settings.costOverrides[r.key] || ''}
                    placeholder="Expected cost, e.g. {1}{G}{G}"
                    onBlur={(e) => setCost(r.key, e.target.value)}
                    aria-label={`Expected cost for ${r.name}`}
                  />
                  <button className="ghost small" onClick={() => setEditing(null)}>
                    Done
                  </button>
                </span>
              ) : (
                <button className="ghost small mana" onClick={() => setEditing(r.key)} title="Set X or an expected cost (convoke, delve, cost reducers)">
                  {r.cost || '—'} ✎
                </button>
              ),
          },
        ]}
      />

      <details className="sources-details">
        <summary>
          Mana sources ({sources.filter((s) => s.weight > 0).length} counted){' '}
          <InfoTip text="How each card was classified. Pick a different category to correct it; your choice is saved in this browser." />
        </summary>
        <SortableTable
          rows={sources.filter((s) => s.category !== 'none' || s.overridden || s.uncertain || s.auto !== 'none')}
          rowKey={(s) => s.key}
          initialSort={{ key: 'weight', dir: 'desc' }}
          columns={[
            {
              key: 'name',
              label: 'Card',
              value: (s) => s.name,
              render: (s) => (
                <>
                  {s.name}
                  {s.quantity > 1 ? ` ×${s.quantity}` : ''}
                </>
              ),
            },
            {
              key: 'category',
              label: 'Counts as',
              value: (s) => s.category,
              render: (s) => (
                <select
                  value={settings.overrides[s.key] || 'auto'}
                  onChange={(e) => setOverride(s.key, e.target.value)}
                  aria-label={`Classification for ${s.name}`}
                >
                  <option value="auto">Auto: {SOURCE_CATEGORIES[s.auto]}</option>
                  {Object.entries(SOURCE_CATEGORIES).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              ),
            },
            {
              key: 'colors',
              label: 'Makes',
              value: (s) => s.colors.join(''),
              render: (s) => s.colors.filter((c) => COLOR_ORDER.includes(c)).map((c) => <span key={c} className={`pip pip-${c}`} title={COLOR_NAMES[c]} />),
            },
            { key: 'weight', label: 'Weight', numeric: true, value: (s) => s.weight, render: (s) => num(s.weight) },
            {
              key: 'from',
              label: 'Helps spells of MV',
              numeric: true,
              value: (s) => (s.weight ? s.minSpellMv : null),
              render: (s) => (s.weight ? `${Math.max(s.minSpellMv, s.isLand ? 1 : s.sourceMv + 1)}+` : '—'),
            },
            {
              key: 'untapped',
              label: 'Turn 1',
              value: (s) => (s.isLand && s.untapped ? 1 : 0),
              render: (s) => (s.isLand ? (s.untapped ? 'Untapped' : 'Tapped') : '—'),
            },
            {
              key: 'reason',
              label: 'Why',
              sortable: false,
              value: (s) => s.reason,
              render: (s) => (
                <span className="small">
                  {s.uncertain && '⚠ '}
                  {s.reason}
                </span>
              ),
            },
          ]}
        />
      </details>
      <Warnings items={warnings} />
      <p className="small muted">
        Source requirements: Frank Karsten,{' '}
        <a href={table.url} target="_blank" rel="noreferrer">
          “{table.title}”
        </a>{' '}
        (99-card column, data version {table.version}).
      </p>
    </Section>
  )
}
