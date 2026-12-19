import { Navigate, Route, Routes } from 'react-router-dom'
import TopBar from './components/TopBar'
import DeckGallery from './pages/DeckGallery'
import DeckView from './pages/DeckView'
import CreateDeck from './pages/CreateDeck'
import CardSearch from './pages/CardSearch'
import Settings from './pages/Settings'
import Login from './pages/Login'
import RequireAuth from './auth/RequireAuth'

const protect = (element) => <RequireAuth>{element}</RequireAuth>

export default function App() {
  return (
    <div className="app">
      <TopBar />
      <main>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/decks/commander" replace />} />
          <Route path="/decks/commander" element={protect(<DeckGallery key="commander" format="commander" />)} />
          <Route path="/decks/pauper" element={protect(<DeckGallery key="pauper" format="pauper" />)} />
          <Route path="/decks/:id" element={protect(<DeckView />)} />
          <Route path="/create" element={protect(<CreateDeck />)} />
          <Route path="/search" element={protect(<CardSearch />)} />
          <Route path="/settings" element={protect(<Settings />)} />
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
