# Decksmith Frontend

React (Vite) deck builder for Magic: The Gathering, backed by
[decksmith-backend](https://github.com/Rakiir/decksmith-backend) and [Scryfall](https://scryfall.com/docs/api).

## Features

- **Card search** with type-ahead autocomplete (`/api/search/autocomplete` on the backend), full card details, legality, and "add to deck".
- **Deck list**: create (Commander or Pauper), open, and delete decks.
- **Deck editor**: quick-add cards with autocomplete, main / sideboard / considering boards, quantity controls, cards grouped by type, card image preview, mana curve, format checks (deck size, copy limits, Scryfall legality), description and primer.

## Getting started

```bash
npm install
cp .env.example .env   # optional, defaults work for local dev
npm run dev            # http://localhost:5173
```

Start the backend on `127.0.0.1:8080` (`uv run decksmith-backend`). In dev, Vite proxies `/api` to it, so no CORS setup is needed.

Other scripts: `npm run build`, `npm run preview`, `npm test`.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | *(empty: same origin)* | Base URL of the backend, e.g. `https://localhost` behind Caddy. |
| `VITE_DEV_PROXY_TARGET` | `http://127.0.0.1:8080` | Where `npm run dev` proxies `/api` when the base URL is empty. |
| `VITE_SCRYFALL_BASE_URL` | `https://api.scryfall.com` | Scryfall API used for full card objects. |

`VITE_*` values are baked in at build time.

## Notes on the current backend

- Full card data (ids, images, legalities) is fetched from Scryfall directly, because the backend's `/api/card/*` routes return at most the name and set. Clients for those routes live in `src/api/backend.js` for when they return full card JSON.
- The backend has no deck endpoints yet, so decks are stored in `localStorage` by `src/api/decks.js`, shaped like the `decks` and `cards` tables in decksmith-db. Swap that module's functions for API calls once deck routes exist.

## Layout

```
src/
  api/          config, backend + Scryfall clients, deck storage
  components/   CardAutocomplete, CardDetail
  lib/deck.js   pure deck logic (add/move/quantity, grouping, curve, validation) + tests
  pages/        DeckList, DeckEditor, CardSearch
```
