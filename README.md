# Decksmith Frontend

React (Vite) deck builder for Magic: The Gathering, backed by
[decksmith-backend](https://github.com/Rakiir/decksmith-backend) and [Scryfall](https://scryfall.com/docs/api).

## Features

- **Top bar**: logo (replace `public/logo.svg`), card search with autocomplete, Commander, Pauper, (+) Create new deck, and a settings gear.
- **`/decks/commander`, `/decks/pauper`**: your decks in that format, each shown with card art (the commander, or the highest-cost non-land card) and its name.
- **`/create`**: format, deck name (required), commander search with autocomplete for Commander decks (added to the deck as its commander), and an optional deck list pasted or uploaded as a file. Lists in Moxfield (text or CSV), MTG Arena, or plain text format are read, cards are matched on Scryfall, and any it can't find are listed before the deck is created.
- **`/decks/<id>`**: first version of the deck page: add cards, commander / main / sideboard / considering boards, quantities, mana curve, format checks, description and primer.
- **`/decks/<id>?view=statistics`**: Statistics tab with opening-hand simulation, card draw odds, a Karsten-based mana base check, mana curve with target, and type and tag odds. Methodology: [docs/statistics/README.md](docs/statistics/README.md).
- **`/search?name=`**: card details from the top bar search, with "add to deck".
- **`/settings`**: placeholder.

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
| `VITE_DECK_STORAGE` | `api` | `api` saves decks through the backend, `local` keeps them in this browser. |
| `VITE_SCRYFALL_BASE_URL` | `https://api.scryfall.com` | Scryfall API used for batch card lookups. |

`VITE_*` values are baked in at build time.

## Backend

Uses decksmith-backend's card routes (`/api/card/*`, `/api/search/autocomplete`) and deck routes (`/api/decks`, `/api/decks/<id>/cards`).
Lookups of many cards at once (a pasted deck list, a deck's cards, gallery art) go straight to Scryfall's `/cards/collection`, which
takes 75 cards per request, because the backend has no batch endpoint.

Set `VITE_DECK_STORAGE=local` to keep decks in the browser instead, e.g. without a database.

## Layout

```
src/
  api/              config, backend client, card lookups, deck storage (API or local)
  components/       TopBar, CardAutocomplete, CardDetail
  lib/deck.js       deck logic (add/move/quantity, grouping, curve, cover card, validation)
  lib/decklist.js   Moxfield / Arena / text / CSV deck list parsing
  lib/stats/        deck statistics engine (probability, simulation, mana base)
  components/stats/ Statistics tab sections
  data/             reference data (Karsten 2022 source table)
  workers/          Web Worker for the opening-hand simulation
  pages/            DeckGallery, CreateDeck, DeckView, CardSearch, Settings
```
