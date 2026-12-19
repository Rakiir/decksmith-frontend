import { useAuth } from '../auth/AuthContext'
import { API_BASE_URL, DECK_STORAGE, SCRYFALL_BASE_URL } from '../api/config'
import StatisticsSettings from '../components/stats/StatisticsSettings'

export default function Settings() {
  const { user, logout } = useAuth()
  return (
    <section>
      <h1>Settings</h1>
      <div className="panel">
        <h3>Account</h3>
        <div className="account-row">
          <div>
            <div>{user?.name}</div>
            <div className="small muted">
              {user?.email}
              {user?.has_google && ' · Google sign-in linked'}
            </div>
          </div>
          <button type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
      <div className="panel small">
        <h3>Connection</h3>
        <p>Backend: {API_BASE_URL || `${location.origin} (same origin)`}</p>
        <p>Scryfall: {SCRYFALL_BASE_URL}</p>
        <p>Decks saved: {DECK_STORAGE === 'local' ? 'in this browser' : 'on the backend'}</p>
      </div>
      <StatisticsSettings />
    </section>
  )
}
