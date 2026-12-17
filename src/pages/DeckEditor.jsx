import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BOARDS, FORMATS, getDeck, updateDeck } from '../api/decks'
import { cardImage, getCardByName, getCardsByIds } from '../api/scryfall'
import {
  addCard,
  countBoard,
  groupByType,
  manaCurve,
  moveToBoard,
  setQuantity,
  validateDeck,
} from '../lib/deck'
import CardAutocomplete from '../components/CardAutocomplete'

const label = (s) => s[0].toUpperCase() + s.slice(1)

export default function DeckEditor() {
  const { id } = useParams()
  const [deck, setDeck] = useState(null)
  const [cardsById, setCardsById] = useState({})
  const [board, setBoard] = useState('main')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    getDeck(id)
      .then(async (d) => {
        setDeck(d)
        const ids = d.cards.map((c) => c.scryfall_id)
        if (ids.length) setCardsById(await getCardsByIds(ids))
      })
      .catch((err) => setError(err.message))
  }, [id])

  const save = useCallback(
    async (changes) => {
      setDeck((d) => ({ ...d, ...changes }))
      const saved = await updateDeck(id, changes)
      setDeck(saved)
    },
    [id],
  )

  const onAdd = async (name) => {
    setAdding(true)
    setError(null)
    try {
      const card = await getCardByName(name, { fuzzy: true })
      setCardsById((m) => ({ ...m, [card.id]: card }))
      await save({ cards: addCard(deck.cards, card, board) })
      setPreview(card)
    } catch (err) {
      setError(err.status === 404 ? `No card found for "${name}".` : err.message)
    } finally {
      setAdding(false)
    }
  }

  const entries = useMemo(() => (deck ? deck.cards.filter((c) => c.board === board) : []), [deck, board])
  const groups = useMemo(() => groupByType(entries, cardsById), [entries, cardsById])
  const curve = useMemo(() => manaCurve(entries, cardsById), [entries, cardsById])
  const problems = useMemo(() => (deck ? validateDeck(deck, cardsById) : []), [deck, cardsById])

  if (error && !deck) {
    return (
      <section>
        <p className="error">{error}</p>
        <Link to="/">Back to decks</Link>
      </section>
    )
  }
  if (!deck) return <p className="muted">Loading…</p>

  const curveMax = Math.max(1, ...curve)

  return (
    <section className="deck-editor">
      <div className="deck-header">
        <input
          className="deck-title"
          value={deck.title}
          onChange={(e) => setDeck({ ...deck, title: e.target.value })}
          onBlur={(e) => save({ title: e.target.value.trim() || 'Untitled deck' })}
          aria-label="Deck title"
        />
        <select value={deck.format} onChange={(e) => save({ format: e.target.value })} aria-label="Format">
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {label(f)}
            </option>
          ))}
        </select>
      </div>

      <div className="editor-grid">
        <div className="editor-main">
          <div className="add-card">
            <CardAutocomplete onSelect={onAdd} clearOnSelect placeholder={`Add a card to ${board}…`} />
            {adding && <span className="muted small">Adding…</span>}
          </div>
          {error && <p className="error">{error}</p>}

          <div className="tabs" role="tablist">
            {BOARDS.map((b) => (
              <button
                key={b}
                role="tab"
                aria-selected={b === board}
                className={b === board ? 'tab active' : 'tab'}
                onClick={() => setBoard(b)}
              >
                {label(b)} <span className="muted">({countBoard(deck.cards, b)})</span>
              </button>
            ))}
          </div>

          {groups.length === 0 && <p className="muted">No cards in {board} yet.</p>}
          {groups.map(([type, list]) => (
            <div key={type} className="type-group">
              <h3>
                {type} <span className="muted">({list.reduce((n, e) => n + e.quantity, 0)})</span>
              </h3>
              <ul>
                {list.map((e) => (
                  <li
                    key={e.scryfall_id}
                    className="deck-row"
                    onMouseEnter={() => cardsById[e.scryfall_id] && setPreview(cardsById[e.scryfall_id])}
                  >
                    <div className="qty">
                      <button aria-label={`Remove one ${e.name}`} onClick={() => save({ cards: setQuantity(deck.cards, e.scryfall_id, e.quantity - 1) })}>
                        −
                      </button>
                      <span>{e.quantity}</span>
                      <button aria-label={`Add one ${e.name}`} onClick={() => save({ cards: setQuantity(deck.cards, e.scryfall_id, e.quantity + 1) })}>
                        +
                      </button>
                    </div>
                    <span className="name">{e.name}</span>
                    <span className="mana small">{cardsById[e.scryfall_id]?.mana_cost}</span>
                    <select
                      value={e.board}
                      onChange={(ev) => save({ cards: moveToBoard(deck.cards, e.scryfall_id, ev.target.value) })}
                      aria-label={`Move ${e.name}`}
                    >
                      {BOARDS.map((b) => (
                        <option key={b} value={b}>
                          {label(b)}
                        </option>
                      ))}
                    </select>
                    <button className="danger ghost" onClick={() => save({ cards: setQuantity(deck.cards, e.scryfall_id, 0) })}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <aside className="editor-side">
          {preview && cardImage(preview) && <img className="card-image" src={cardImage(preview)} alt={preview.name} />}

          <div className="panel">
            <h3>Mana curve ({board})</h3>
            <div className="curve">
              {curve.map((n, i) => (
                <div key={i} className="curve-col" title={`${n} cards`}>
                  <div className="curve-bar" style={{ height: `${(n / curveMax) * 100}%` }} />
                  <span className="small">{i === 7 ? '7+' : i}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h3>Deck check</h3>
            {problems.length === 0 ? (
              <p className="legal small">Looks legal for {deck.format}.</p>
            ) : (
              <ul className="problems small">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel">
            <label>
              Description
              <textarea
                rows={3}
                value={deck.description || ''}
                onChange={(e) => setDeck({ ...deck, description: e.target.value })}
                onBlur={(e) => save({ description: e.target.value })}
              />
            </label>
            <label>
              Primer
              <textarea
                rows={6}
                value={deck.primer || ''}
                onChange={(e) => setDeck({ ...deck, primer: e.target.value })}
                onBlur={(e) => save({ primer: e.target.value })}
              />
            </label>
          </div>
        </aside>
      </div>
    </section>
  )
}
