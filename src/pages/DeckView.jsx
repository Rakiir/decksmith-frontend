import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { cardImage, getCardByName, getCardsByIds } from '../api/cards'
import { autotagDeck, boardsFor, deleteDeck, getDeck, setDeckCards, tagCard, untagCard, updateDeck } from '../api/decks'
import { addCard, countBoard, entryName, groupByType, manaCurve, moveToBoard, setQuantity, validateDeck } from '../lib/deck'
import CardAutocomplete from '../components/CardAutocomplete'
import CardTagMenu from '../components/CardTagMenu'
import DeckStatistics from '../components/stats/DeckStatistics'

const label = (s) => s[0].toUpperCase() + s.slice(1)

// Deck page (/decks/:id). A first version of the editor; to be developed further.
export default function DeckView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [deck, setDeck] = useState(null)
  const [cardsById, setCardsById] = useState({})
  const [board, setBoard] = useState('main')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [adding, setAdding] = useState(false)
  const [cardsLoading, setCardsLoading] = useState(true)
  const [tagMenu, setTagMenu] = useState(null) // { x, y, scryfall_id }
  const [autotagging, setAutotagging] = useState(false)
  const [autotagNote, setAutotagNote] = useState(null)
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') === 'statistics' ? 'statistics' : 'cards'
  const setView = (v) => setSearchParams(v === 'cards' ? {} : { view: v }, { replace: true })

  useEffect(() => {
    setDeck(null)
    setLoadError(null)
    setCardsLoading(true)
    getDeck(id)
      .then(async (d) => {
        setDeck(d)
        const ids = d.cards.map((c) => c.scryfall_id)
        if (ids.length) {
          const found = await getCardsByIds(ids)
          setCardsById(found)
          const cmd = d.cards.find((c) => c.board === 'commander')
          if (cmd) setPreview(found[cmd.scryfall_id])
        }
      })
      .catch((err) => setLoadError(err.status === 404 ? 'This deck does not exist.' : err.message))
      .finally(() => setCardsLoading(false))
  }, [id])

  const saveCards = useCallback(
    async (cards) => {
      const before = deck
      setDeck({ ...deck, cards })
      setError(null)
      try {
        setDeck(await setDeckCards(id, cards))
      } catch (err) {
        setDeck(before)
        setError(err.message)
      }
    },
    [deck, id],
  )

  /** Tag cards from Scryfall Tagger tags. ids limits it to those cards; quiet skips the summary. */
  const runAutotag = useCallback(
    async (ids, { quiet = false } = {}) => {
      setAutotagging(true)
      if (!quiet) setAutotagNote(null)
      try {
        const { deck: tagged, added } = await autotagDeck(id, ids)
        setDeck(tagged)
        if (!quiet) {
          const parts = Object.entries(added).filter(([, n]) => n > 0)
          setAutotagNote(
            parts.length
              ? `Auto-tagged ${parts.map(([t, n]) => `${n} ${t}`).join(', ')}.`
              : 'Auto-tag found no new ramp, card draw, protection or removal cards.',
          )
        }
      } catch (err) {
        setAutotagNote(`Auto-tag failed: ${err.message}`)
      } finally {
        setAutotagging(false)
      }
    },
    [id],
  )

  // A deck just made on the create page is auto-tagged once it loads.
  const loaded = deck?.id
  useEffect(() => {
    if (!loaded || !location.state?.autotag) return
    navigate(location.pathname + location.search, { replace: true, state: null })
    runAutotag()
  }, [loaded, location, navigate, runAutotag])

  const saveFields = async (changes) => {
    setError(null)
    try {
      setDeck(await updateDeck(id, changes))
    } catch (err) {
      setError(err.message)
    }
  }

  const onAdd = async (name) => {
    setAdding(true)
    setError(null)
    try {
      const card = await getCardByName(name, { fuzzy: true })
      setCardsById((m) => ({ ...m, [card.id]: card }))
      await saveCards(addCard(deck.cards, card, board))
      setPreview(card)
      runAutotag([card.id], { quiet: true })
    } catch (err) {
      setError(err.status === 404 ? `No card found for "${name}".` : err.message)
    } finally {
      setAdding(false)
    }
  }

  const closeTagMenu = useCallback(() => setTagMenu(null), [])

  const openTagMenu = (e, entry) => {
    e.preventDefault()
    // A context menu opened from the keyboard has no pointer position, so use the row's.
    let { clientX: x, clientY: y } = e
    if (!x && !y) {
      const rect = e.currentTarget.getBoundingClientRect()
      x = rect.left + 24
      y = rect.bottom
    }
    setTagMenu({ x, y, scryfall_id: entry.scryfall_id })
  }

  const changeTags = async (action) => {
    setError(null)
    try {
      setDeck(await action())
    } catch (err) {
      setError(err.message)
    }
  }
  const onToggleTag = (sid, tag, checked) =>
    changeTags(() => (checked ? tagCard(id, sid, { tagId: tag.id }) : untagCard(id, sid, tag.id)))
  const onCreateTag = (sid, name) => changeTags(() => tagCard(id, sid, { name }))

  const onDelete = async () => {
    if (!window.confirm(`Delete "${deck.title}"? This can't be undone.`)) return
    try {
      await deleteDeck(id)
      navigate(`/decks/${deck.format}`)
    } catch (err) {
      setError(err.message)
    }
  }

  const entries = useMemo(() => (deck ? deck.cards.filter((c) => c.board === board) : []), [deck, board])
  const groups = useMemo(() => groupByType(entries, cardsById), [entries, cardsById])
  const curve = useMemo(() => manaCurve(entries, cardsById), [entries, cardsById])
  const problems = useMemo(() => (deck ? validateDeck(deck, cardsById) : []), [deck, cardsById])

  if (loadError) {
    return (
      <section>
        <p className="error">{loadError}</p>
        <Link to="/">Back to decks</Link>
      </section>
    )
  }
  if (!deck) return <p className="muted">Loading…</p>

  const boards = boardsFor(deck.format)
  const curveMax = Math.max(1, ...curve)

  return (
    <section className="deck-editor">
      <div className="deck-header">
        <input
          className="deck-title"
          value={deck.title}
          onChange={(e) => setDeck({ ...deck, title: e.target.value })}
          onBlur={(e) => saveFields({ title: e.target.value.trim() || 'Untitled deck' })}
          aria-label="Deck title"
        />
        <span className="badge">{deck.format}</span>
        <button className="danger ghost" onClick={onDelete}>
          Delete deck
        </button>
      </div>

      <div className="tabs view-tabs" role="tablist" aria-label="Deck views">
        {[
          ['cards', 'Cards'],
          ['statistics', 'Statistics'],
        ].map(([v, text]) => (
          <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'tab active' : 'tab'} onClick={() => setView(v)}>
            {text}
          </button>
        ))}
      </div>

      {view === 'statistics' ? (
        <DeckStatistics deck={deck} cardsById={cardsById} cardsLoading={cardsLoading} />
      ) : (
        <div className="editor-grid">
          <div className="editor-main">
            <div className="tag-bar">
              <p className="muted small">Right-click a card to tag it.</p>
              <button
                type="button"
                onClick={() => runAutotag()}
                disabled={autotagging || deck.cards.length === 0}
                title="Tag ramp, card draw, protection and removal cards from Scryfall's Tagger tags"
              >
                {autotagging ? 'Auto-tagging…' : 'Auto-tag'}
              </button>
              {autotagNote && <span className="small muted">{autotagNote}</span>}
            </div>
            <div className="add-card">
              <CardAutocomplete onSelect={onAdd} clearOnSelect placeholder={`Add a card to ${board}…`} />
              {adding && <span className="muted small">Adding…</span>}
            </div>
            {error && <p className="error">{error}</p>}

            <div className="tabs" role="tablist">
              {boards.map((b) => (
                <button key={b} role="tab" aria-selected={b === board} className={b === board ? 'tab active' : 'tab'} onClick={() => setBoard(b)}>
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
                  {list.map((e) => {
                    const name = entryName(e, cardsById)
                    return (
                      <li
                        key={`${e.scryfall_id}-${e.board}`}
                        className="deck-row"
                        onMouseEnter={() => cardsById[e.scryfall_id] && setPreview(cardsById[e.scryfall_id])}
                        onContextMenu={(ev) => openTagMenu(ev, e)}
                      >
                        <div className="qty">
                          <button aria-label={`Remove one ${name}`} onClick={() => saveCards(setQuantity(deck.cards, e.scryfall_id, e.board, e.quantity - 1))}>
                            −
                          </button>
                          <span>{e.quantity}</span>
                          <button aria-label={`Add one ${name}`} onClick={() => saveCards(setQuantity(deck.cards, e.scryfall_id, e.board, e.quantity + 1))}>
                            +
                          </button>
                        </div>
                        <span className="name" tabIndex={0} title="Right-click to tag">
                          {name}
                        </span>
                        {e.tags?.length > 0 && (
                          <span className="row-tags" aria-label={`Tags: ${e.tags.join(', ')}`}>
                            {e.tags.map((t) => (
                              <span key={t} className="tag-chip">
                                {t}
                              </span>
                            ))}
                          </span>
                        )}
                        <span className="mana small">{cardsById[e.scryfall_id]?.mana_cost}</span>
                        <select value={e.board} onChange={(ev) => saveCards(moveToBoard(deck.cards, e.scryfall_id, e.board, ev.target.value))} aria-label={`Move ${name}`}>
                          {boards.map((b) => (
                            <option key={b} value={b}>
                              {label(b)}
                            </option>
                          ))}
                        </select>
                        <button className="danger ghost" onClick={() => saveCards(setQuantity(deck.cards, e.scryfall_id, e.board, 0))}>
                          Remove
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          {tagMenu && (
            <CardTagMenu
              x={tagMenu.x}
              y={tagMenu.y}
              cardName={entryName({ scryfall_id: tagMenu.scryfall_id }, cardsById)}
              cardTags={deck.cards.find((c) => c.scryfall_id === tagMenu.scryfall_id)?.tags || []}
              deckTags={deck.tags || []}
              onToggle={(tag, checked) => onToggleTag(tagMenu.scryfall_id, tag, checked)}
              onCreate={(name) => onCreateTag(tagMenu.scryfall_id, name)}
              onClose={closeTagMenu}
            />
          )}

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
                <textarea rows={3} value={deck.description || ''} onChange={(e) => setDeck({ ...deck, description: e.target.value })} onBlur={(e) => saveFields({ description: e.target.value })} />
              </label>
              <label>
                Primer
                <textarea rows={6} value={deck.primer || ''} onChange={(e) => setDeck({ ...deck, primer: e.target.value })} onBlur={(e) => saveFields({ primer: e.target.value })} />
              </label>
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
