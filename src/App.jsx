import { NavLink, Route, Routes } from 'react-router-dom'
import DeckList from './pages/DeckList'
import DeckEditor from './pages/DeckEditor'
import CardSearch from './pages/CardSearch'
import Login from './pages/Login'
import RequireAuth from './auth/RequireAuth'
import { useAuth } from './auth/AuthContext'

function UserMenu() {
  const { user, logout } = useAuth()
  if (!user) return null
  return (
    <div className="user-menu small">
      <span className="muted">{user.name}</span>
      <button type="button" className="ghost" onClick={logout}>
        Log out
      </button>
    </div>
  )
}

const protect = (element) => <RequireAuth>{element}</RequireAuth>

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
        <UserMenu />
      </header>
      <main>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={protect(<DeckList />)} />
          <Route path="/decks/:id" element={protect(<DeckEditor />)} />
          <Route path="/search" element={protect(<CardSearch />)} />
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
