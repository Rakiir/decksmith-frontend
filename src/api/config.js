const trimSlash = (url) => (url || '').replace(/\/+$/, '')

// Configure via .env (see .env.example). Empty means same origin.
export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL)
export const SCRYFALL_BASE_URL = trimSlash(
  import.meta.env.VITE_SCRYFALL_BASE_URL || 'https://api.scryfall.com',
)
// 'api' saves decks through the backend; 'local' keeps them in this browser.
export const DECK_STORAGE = import.meta.env.VITE_DECK_STORAGE === 'local' ? 'local' : 'api'
