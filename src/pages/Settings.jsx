import { API_BASE_URL, DECK_STORAGE, SCRYFALL_BASE_URL } from '../api/config'
import StatisticsSettings from '../components/stats/StatisticsSettings'

// Placeholder settings page; account settings arrive with login.
export default function Settings() {
  return (
    <section>
      <h1>Settings</h1>
      <p className="muted">Account settings will appear here once login is added.</p>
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
