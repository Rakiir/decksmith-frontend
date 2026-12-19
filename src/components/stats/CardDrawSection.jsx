import { useId, useMemo, useState } from 'react'
import { cardImage } from '../../api/cards'
import { cardsSeenByTurn, probAtLeast } from '../../lib/stats/probability'
import { InfoTip, Section, pct } from './common'

const TURNS = [0, 1, 2, 3, 4]
const turnLabel = (t) => (t === 0 ? 'Opening 7' : `Turn ${t}`)

export default function CardDrawSection({ library }) {
  const [selected, setSelected] = useState([])
  const [query, setQuery] = useState('')
  const listId = useId()
  const N = library.size
  const byName = useMemo(() => new Map(library.entries.map((e) => [e.name.toLowerCase(), e])), [library])
  const chosen = selected.map((key) => library.entries.find((e) => e.key === key)).filter(Boolean)
  const groupCopies = chosen.reduce((n, e) => n + e.quantity, 0)

  const add = (name) => {
    const entry = byName.get(name.trim().toLowerCase())
    if (entry && !selected.includes(entry.key)) setSelected((s) => [...s, entry.key])
    if (entry) setQuery('')
  }
  const remove = (key) => setSelected((s) => s.filter((k) => k !== key))
  const odds = (K, atLeast = 1) => TURNS.map((t) => (N ? probAtLeast(N, K, cardsSeenByTurn(t), atLeast) : 0))

  return (
    <Section
      id="card-draw"
      title="Card draw probabilities"
      intro="Pick cards from your deck to see how likely you are to have drawn them. Turn counts assume you draw a card on turn one, as in multiplayer Commander: 7 cards in the opening hand, 8 by turn 1, up to 11 by turn 4."
      tip="Exact odds from the hypergeometric distribution: drawing from a shuffled library without putting cards back. P(X ≥ k) adds up the chances of drawing exactly k, k+1, … copies."
    >
      <form
        className="card-pick"
        onSubmit={(e) => {
          e.preventDefault()
          add(query)
        }}
      >
        <input
          type="search"
          list={listId}
          value={query}
          placeholder="Search cards in this deck…"
          aria-label="Search cards in this deck"
          onChange={(e) => {
            setQuery(e.target.value)
            if (byName.has(e.target.value.trim().toLowerCase())) add(e.target.value)
          }}
        />
        <datalist id={listId}>
          {library.entries.map((e) => (
            <option key={e.key} value={e.name} />
          ))}
        </datalist>
        <button type="submit">Add</button>
      </form>

      {chosen.length === 0 ? (
        <p className="muted small">No cards picked yet.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Card</th>
                  <th className="num">Copies</th>
                  {TURNS.map((t) => (
                    <th key={t} className="num">
                      {turnLabel(t)}
                    </th>
                  ))}
                  <th className="num">
                    2+ copies by turn 4{' '}
                    <InfoTip text="Probability of having drawn at least two copies within the first 11 cards. Only shown for cards with more than one copy." />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {chosen.map((e) => {
                  const img = cardImage(e.card, 'small')
                  return (
                    <tr key={e.key}>
                      <td>
                        <span className="card-cell">
                          {img && <img src={img} alt="" loading="lazy" />}
                          {e.name}
                        </span>
                      </td>
                      <td className="num">{e.quantity}</td>
                      {odds(e.quantity).map((p, i) => (
                        <td key={i} className="num">
                          {pct(p)}
                        </td>
                      ))}
                      <td className="num">
                        {e.quantity > 1 ? pct(N ? probAtLeast(N, e.quantity, cardsSeenByTurn(4), 2) : 0) : <span className="muted">1 copy</span>}
                      </td>
                      <td>
                        <button className="ghost small" onClick={() => remove(e.key)} aria-label={`Remove ${e.name}`}>
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {chosen.length > 1 && (
                  <tr className="group-row">
                    <td>
                      At least one of these {chosen.length} cards{' '}
                      <InfoTip text="Treats every picked card as one group: the chance of drawing any one or more of them. This is higher than the chance for any single card." />
                    </td>
                    <td className="num">{groupCopies}</td>
                    {odds(groupCopies).map((p, i) => (
                      <td key={i} className="num">
                        {pct(p)}
                      </td>
                    ))}
                    <td />
                    <td />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <ul className="small muted explain">
            <li>
              <strong>A particular card</strong>: each row on its own.
            </li>
            <li>
              <strong>At least one card from a group</strong>: the last row, when two or more cards are picked.
            </li>
            <li>
              <strong>Several copies of a card</strong>: the “2+ copies” column, for cards you run more than once.
            </li>
          </ul>
        </>
      )}
    </Section>
  )
}
