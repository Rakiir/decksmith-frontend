import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCardByName } from '../api/scryfall'
import { listDecks, updateDeck } from '../api/decks'
import { addCard } from '../lib/deck'
import CardAutocomplete from '../components/CardAutocomplete'
import CardDetail from '../components/CardDetail'

export default function CardSearch() {
  const [card, setCard] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [decks, setDecks] = useState([])
  const [deckId, setDeckId] = useState('')
  const [notice, setNotice] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    listDecks().then((d) => {
      setDecks(d)
      if (d[0]) setDeckId(String(d[0].id))
    })
  }, [])

  const lookup = async (name) => {
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      setCard(await getCardByName(name, { fuzzy: true }))
    } catch (err) {
      setCard(null)
      setError(err.status === 404 ? `No card found for "${name}".` : err.message)
    } finally {
      setLoading(false)
    }
  }

  const addToDeck = async () => {
    const deck = decks.find((d) => String(d.id) === deckId)
    if (!deck || !card) return
    const updated = await updateDeck(deck.id, { cards: addCard(deck.cards, card) })
    setDecks((ds) => ds.map((d) => (d.id === updated.id ? updated : d)))
    setNotice(`Added ${card.name} to ${deck.title}.`)
  }

  return (
    <section>
      <h1>Card search</h1>
      <CardAutocomplete onSelect={lookup} autoFocus />
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      <CardDetail card={card}>
        {decks.length > 0 ? (
          <div className="add-to-deck">
            <select value={deckId} onChange={(e) => setDeckId(e.target.value)} aria-label="Deck">
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <button onClick={addToDeck}>Add to deck</button>
            {notice && (
              <p className="small">
                {notice} <a href={`/decks/${deckId}`} onClick={(e) => { e.preventDefault(); navigate(`/decks/${deckId}`) }}>Open deck</a>
              </p>
            )}
          </div>
        ) : (
          <p className="small muted">Create a deck to add cards to it.</p>
        )}
      </CardDetail>
    </section>
  )
}
