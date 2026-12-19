import { useMemo, useState } from 'react'

export const pct = (p, digits = 1) => (p == null || Number.isNaN(p) ? '—' : `${(p * 100).toFixed(digits)}%`)
export const num = (n, digits = 2) => (n == null ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(digits))

/** Small "?" marker with an explanation shown on hover and keyboard focus. */
export function InfoTip({ text, label = 'More information' }) {
  return (
    <span className="info-tip" tabIndex={0} role="note" aria-label={`${label}: ${text}`} data-tip={text}>
      ?
    </span>
  )
}

export function Section({ id, title, intro, tip, children, actions }) {
  return (
    <section className="stats-section panel" aria-labelledby={`${id}-title`} id={id}>
      <div className="stats-section-head">
        <h2 id={`${id}-title`}>
          {title} {tip && <InfoTip text={tip} />}
        </h2>
        {actions}
      </div>
      {intro && <p className="muted small stats-intro">{intro}</p>}
      {children}
    </section>
  )
}

export function StatTile({ label, value, tip, detail }) {
  return (
    <div className="stat-tile">
      <div className="stat-label small muted">
        {label} {tip && <InfoTip text={tip} />}
      </div>
      <div className="stat-value">{value}</div>
      {detail && <div className="small muted">{detail}</div>}
    </div>
  )
}

/** Pass/fail with an icon and a word, so status is never shown by color alone. */
export function Status({ ok, okText = 'Sufficient', badText = 'Insufficient' }) {
  if (ok == null) return <span className="muted">—</span>
  return <span className={ok ? 'status ok' : 'status bad'}>{ok ? `✓ ${okText}` : `✗ ${badText}`}</span>
}

export function Warnings({ items, title = 'Some cards were left out' }) {
  if (!items?.length) return null
  return (
    <details className="stats-warnings small">
      <summary className="warning">
        ⚠ {title} ({items.length})
      </summary>
      <ul>
        {items.map((w, i) => (
          <li key={i}>
            <strong>{w.name}</strong>: {w.message}
          </li>
        ))}
      </ul>
    </details>
  )
}

/**
 * Vertical bar chart. data: [{ label, value, target?, highlight?, tip? }].
 * Targets are drawn as a marker line across the bar's column.
 */
export function BarChart({ data, format = (v) => v, ariaLabel, height = 180, xLabel, yLabel }) {
  const max = Math.max(1e-9, ...data.map((d) => Math.max(d.value, d.target ?? 0)))
  return (
    <figure className="bar-chart" aria-label={ariaLabel}>
      {yLabel && <figcaption className="small muted axis-y">{yLabel}</figcaption>}
      <div className="bar-chart-plot" style={{ height }}>
        {data.map((d) => (
          <div
            key={d.label}
            className="bar-col"
            tabIndex={0}
            data-tip={d.tip || `${d.label}: ${format(d.value)}`}
            aria-label={d.tip || `${d.label}: ${format(d.value)}`}
          >
            <span className="bar-value small">{format(d.value)}</span>
            <div className={d.highlight ? 'bar highlight' : 'bar'} style={{ height: `${(d.value / max) * 100}%` }} />
            {d.target != null && <div className="bar-target" style={{ bottom: `${(d.target / max) * 100}%` }} />}
          </div>
        ))}
      </div>
      <div className="bar-chart-labels">
        {data.map((d) => (
          <span key={d.label} className="small">
            {d.label}
          </span>
        ))}
      </div>
      {xLabel && <div className="small muted axis-x">{xLabel}</div>}
    </figure>
  )
}

/** Horizontal bars for shares (0..1), labelled with text. */
export function HorizontalBars({ rows, ariaLabel }) {
  const max = Math.max(1e-9, ...rows.map((r) => r.value))
  return (
    <div className="hbars" role="list" aria-label={ariaLabel}>
      {rows.map((r) => (
        <div key={r.label} className="hbar-row" role="listitem">
          <span className="hbar-label small">{r.label}</span>
          <span className="hbar-track">
            <span className="hbar" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="hbar-value small">{r.text}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * Sortable table. columns: [{ key, label, value(row), render?(row), tip?, numeric? }]
 */
export function SortableTable({ columns, rows, rowKey, initialSort, rowClass, caption }) {
  const [sort, setSort] = useState(initialSort || { key: columns[0].key, dir: 'asc' })
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key) || columns[0]
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = col.value(a)
      const y = col.value(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * factor
    })
  }, [rows, sort, columns])
  const toggle = (key) =>
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: columns.find((c) => c.key === key)?.numeric ? 'desc' : 'asc' },
    )
  return (
    <div className="table-wrap">
      <table className="stats-table">
        {caption && <caption className="small muted">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.numeric ? 'num' : ''} aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                {c.sortable === false ? (
                  c.label
                ) : (
                  <button className="th-sort" onClick={() => toggle(c.key)}>
                    {c.label}
                    {sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </button>
                )}
                {c.tip && <InfoTip text={c.tip} />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)} className={rowClass?.(r) || ''}>
              {columns.map((c) => (
                <td key={c.key} className={c.numeric ? 'num' : ''}>
                  {c.render ? c.render(r) : c.value(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
