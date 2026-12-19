import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cardArt, getCardsByIds } from '../api/cards'
import { getDeck, listDecks } from '../api/decks'
import { coverCardId } from '../lib/deck'

const TITLES = { commander: 'Commander decks', pauper: 'Pauper decks' }

/** Grid of the user's decks in one format, each shown with card art and its name. */
export default function DeckGallery({ format }) {
  const [decks, setDecks] = useState(null)
  const [art, setArt] = useState({}) // deck id -> card
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setDecks(null)
    setError(null)
    ;(async () => {
      try {
        const all = (await listDecks()).filter((d) => d.format === format)
        if (cancelled) return
        setDecks(all)
        // The deck list has no cover card, so load each deck's cards to pick one.
        const full = await Promise.all(all.map((d) => getDeck(d.id).catch(() => null)))
        const covers = full.filter(Boolean).map((d) => [d.id, coverCardId(d)])
        const cards = await getCardsByIds(covers.map(([, id]) => id).filter(Boolean))
        if (!cancelled) setArt(Object.fromEntries(covers.map(([deckId, cardId]) => [deckId, cards[cardId]])))
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [format])

  return (
    <section>
      <div className="page-head">
        <h1>{TITLES[format]}</h1>
        <Link className="button" to={`/create?format=${format}`}>
          <span className="plus-circle" aria-hidden="true">+</span> Create new deck
        </Link>
      </div>
      {error && <p className="error">Couldn't load decks: {error}</p>}
      {!decks && !error && <p className="muted">Loading…</p>}
      {decks?.length === 0 && (
        <p className="muted">
          No {format} decks yet. <Link to={`/create?format=${format}`}>Create one</Link>.
        </p>
      )}
      <ul className="deck-gallery">
        {decks?.map((d) => {
          const cover = art[d.id]
          const img = cardArt(cover)
          return (
            <li key={d.id}>
              <Link to={`/decks/${d.id}`} className="deck-tile">
                <div className="deck-art">
                  {img ? <img src={img} alt={cover.name} loading="lazy" /> : <div className="deck-art-empty" />}
                </div>
                <div className="deck-tile-name">{d.title}</div>
                <div className="small muted">{d.card_count} cards</div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
