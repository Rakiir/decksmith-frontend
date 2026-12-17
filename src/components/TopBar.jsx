import { Link, NavLink, useNavigate } from 'react-router-dom'
import CardAutocomplete from './CardAutocomplete'

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

export default function TopBar() {
  const navigate = useNavigate()
  return (
    <header className="topbar">
      <Link to="/" className="logo" aria-label="Decksmith home">
        <img src="/logo.svg" alt="Decksmith" />
      </Link>
      <div className="topbar-search">
        <CardAutocomplete
          clearOnSelect
          placeholder="Search cards…"
          onSelect={(name) => navigate(`/search?name=${encodeURIComponent(name)}`)}
        />
      </div>
      <nav className="topbar-nav">
        <NavLink to="/decks/commander">Commander</NavLink>
        <NavLink to="/decks/pauper">Pauper</NavLink>
        <NavLink to="/create" className="create-link">
          <span className="plus-circle" aria-hidden="true">+</span> Create new deck
        </NavLink>
        <NavLink to="/settings" className="icon-link" aria-label="Settings" data-tooltip="Settings">
          <GearIcon />
        </NavLink>
      </nav>
    </header>
  )
}
