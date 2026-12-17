import { cardImage } from '../api/scryfall'

function Faces({ card }) {
  const faces = card.card_faces && !card.oracle_text ? card.card_faces : [card]
  return faces.map((f, i) => (
    <div className="card-face" key={i}>
      <h3>
        {f.name} <span className="mana">{f.mana_cost}</span>
      </h3>
      <p className="type-line">{f.type_line}</p>
      {f.oracle_text && <p className="oracle">{f.oracle_text}</p>}
      {f.power != null && (
        <p className="pt">
          {f.power}/{f.toughness}
        </p>
      )}
      {f.loyalty != null && <p className="pt">Loyalty {f.loyalty}</p>}
    </div>
  ))
}

export default function CardDetail({ card, children }) {
  if (!card) return null
  const img = cardImage(card, 'normal')
  return (
    <article className="card-detail">
      {img ? <img src={img} alt={card.name} className="card-image" /> : <div className="card-image placeholder" />}
      <div className="card-info">
        <Faces card={card} />
        <p className="small muted">
          {card.set_name} ({card.set.toUpperCase()}) #{card.collector_number} · {card.rarity}
          {card.prices?.usd && <> · ${card.prices.usd}</>}
        </p>
        <p className="small">
          Commander: <Legal value={card.legalities?.commander} /> · Pauper:{' '}
          <Legal value={card.legalities?.pauper} />
        </p>
        <p className="small">
          <a href={card.scryfall_uri} target="_blank" rel="noreferrer">
            View on Scryfall
          </a>
        </p>
        {children}
      </div>
    </article>
  )
}

function Legal({ value }) {
  if (!value) return <span className="muted">?</span>
  return <span className={value === 'legal' ? 'legal' : 'not-legal'}>{value.replace('_', ' ')}</span>
}
