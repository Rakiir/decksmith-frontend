import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCardByName } from '../api/cards'
import { getDeck, listDecks, setDeckCards, boardsFor } from '../api/decks'
import { addCard } from '../lib/deck'
import CardDetail from '../components/CardDetail'

// Shows the card picked in the top bar search (/search?name=...).
export default function CardSearch() {
  const [params] = useSearchParams()
  const name = params.get('name')
  const [card, setCard] = useState(null)
  const [error, setError] = useState(null)
  const [decks, setDecks] = useState([])
  const [deckId, setDeckId] = useState('')
  const [board, setBoard] = useState('main')
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    listDecks()
      .then((d) => {
        setDecks(d)
        if (d[0]) setDeckId(String(d[0].id))
      })
      .catch(() => setDecks([]))
  }, [])

  useEffect(() => {
    if (!name) return
    setError(null)
    setNotice(null)
    setCard(null)
    getCardByName(name, { fuzzy: true })
      .then(setCard)
      .catch((err) => setError(err.status === 404 ? `No card found for "${name}".` : err.message))
  }, [name])

  const deck = decks.find((d) => String(d.id) === deckId)
  const boards = deck ? boardsFor(deck.format) : []

  const addToDeck = async () => {
    if (!deck || !card) return
    setError(null)
    try {
      const full = await getDeck(deck.id)
      await setDeckCards(deck.id, addCard(full.cards, card, board))
      setNotice(`Added ${card.name} to ${deck.title}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  if (!name) return <p className="muted">Search for a card using the search bar above.</p>

  return (
    <section>
      {!card && !error && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      <CardDetail card={card}>
        {decks.length > 0 ? (
          <div className="add-to-deck">
            <select value={deckId} onChange={(e) => { setDeckId(e.target.value); setBoard('main') }} aria-label="Deck">
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.format})
                </option>
              ))}
            </select>
            <select value={board} onChange={(e) => setBoard(e.target.value)} aria-label="Board">
              {boards.map((b) => (
                <option key={b} value={b}>
                  {b[0].toUpperCase() + b.slice(1)}
                </option>
              ))}
            </select>
            <button onClick={addToDeck}>Add to deck</button>
            {notice && (
              <p className="small">
                {notice} <Link to={`/decks/${deckId}`}>Open deck</Link>
              </p>
            )}
          </div>
        ) : (
          <p className="small muted">
            <Link to="/create">Create a deck</Link> to add cards to it.
          </p>
        )}
      </CardDetail>
    </section>
  )
}
