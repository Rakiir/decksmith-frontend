import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createDeck, deleteDeck, FORMATS, listDecks } from '../api/decks'
import { countBoard } from '../lib/deck'

export default function DeckList() {
  const [decks, setDecks] = useState([])
  const [title, setTitle] = useState('')
  const [format, setFormat] = useState('commander')
  const navigate = useNavigate()

  useEffect(() => {
    listDecks().then(setDecks)
  }, [])

  const onCreate = async (e) => {
    e.preventDefault()
    const deck = await createDeck({ title, format })
    navigate(`/decks/${deck.id}`)
  }

  const onDelete = async (deck) => {
    if (!window.confirm(`Delete "${deck.title}"?`)) return
    await deleteDeck(deck.id)
    setDecks(await listDecks())
  }

  return (
    <section>
      <h1>My decks</h1>
      <form className="new-deck" onSubmit={onCreate}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New deck name" aria-label="New deck name" />
        <select value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Format">
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f[0].toUpperCase() + f.slice(1)}
            </option>
          ))}
        </select>
        <button type="submit">Create deck</button>
      </form>

      {decks.length === 0 ? (
        <p className="muted">No decks yet. Create one above to get started.</p>
      ) : (
        <ul className="deck-list">
          {decks.map((d) => (
            <li key={d.id}>
              <Link to={`/decks/${d.id}`} className="deck-link">
                <strong>{d.title}</strong>
                <span className="badge">{d.format}</span>
                <span className="muted small">
                  {countBoard(d.cards, 'main')} cards · updated {new Date(d.updated_at).toLocaleDateString()}
                </span>
              </Link>
              <button className="danger ghost" onClick={() => onDelete(d)} aria-label={`Delete ${d.title}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
