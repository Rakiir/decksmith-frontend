const trimSlash = (url) => (url || '').replace(/\/+$/, '')

// Configure via .env (see .env.example). Empty means same origin.
export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL)
export const SCRYFALL_BASE_URL = trimSlash(
  import.meta.env.VITE_SCRYFALL_BASE_URL || 'https://api.scryfall.com',
)
