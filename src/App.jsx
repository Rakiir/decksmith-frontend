import { NavLink, Route, Routes } from 'react-router-dom'
import DeckList from './pages/DeckList'
import DeckEditor from './pages/DeckEditor'
import CardSearch from './pages/CardSearch'

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          Decksmith
        </NavLink>
        <nav>
          <NavLink to="/" end>
            Decks
          </NavLink>
          <NavLink to="/search">Card search</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<DeckList />} />
          <Route path="/decks/:id" element={<DeckEditor />} />
          <Route path="/search" element={<CardSearch />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="small muted">
        Card data and images from <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>. Not
        affiliated with Wizards of the Coast.
      </footer>
    </div>
  )
}
