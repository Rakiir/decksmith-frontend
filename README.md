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

- **Login** with email/password or Google (`/login`). Every other page needs a logged-in user.

## Running with Docker

The whole app (Postgres, backend, this frontend) is built and run from the
[decksmith-backend](https://github.com/Rakiir/decksmith-backend) repo with `./build.sh` and
`./run.sh dev|prod`; check the three repos out side by side. This repo's `Dockerfile` has a `dev`
target (Vite with hot reload) and a `prod` target (nginx serving the build and proxying `/api` to the
backend, set by `BACKEND_URL`).

## Getting started without Docker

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
<<<<<<< HEAD
| `VITE_SCRYFALL_BASE_URL` | `https://api.scryfall.com` | Scryfall API used for full card objects. |
| `VITE_USE_POLLING` | `false` | Poll for file changes in dev (Docker Desktop bind mounts). |

The Google client ID is not a frontend setting: the app reads it from the backend's `/api/auth/config`.

## Login

`src/auth/AuthContext.jsx` loads the current user from `/api/auth/me` and exposes `login`, `register`,
`loginWithGoogle` and `logout` through `useAuth()`. Wrap a route in `<RequireAuth>` to send logged-out
users to `/login`; any API call answered with 401 logs the user out. The session is an HttpOnly cookie,
so the app must reach `/api` on its own origin (Vite proxy in dev, nginx in prod).
=======
| `VITE_DECK_STORAGE` | `api` | `api` saves decks through the backend, `local` keeps them in this browser. |
| `VITE_SCRYFALL_BASE_URL` | `https://api.scryfall.com` | Scryfall API used for batch card lookups. |
>>>>>>> origin/main

`VITE_*` values are baked in at build time.

## Backend

Uses decksmith-backend's card routes (`/api/card/*`, `/api/search/autocomplete`) and deck routes (`/api/decks`, `/api/decks/<id>/cards`).
Lookups of many cards at once (a pasted deck list, a deck's cards, gallery art) go straight to Scryfall's `/cards/collection`, which
takes 75 cards per request, because the backend has no batch endpoint.

Set `VITE_DECK_STORAGE=local` to keep decks in the browser instead, e.g. without a database.

## Layout

```
src/
<<<<<<< HEAD
  api/          config, backend + Scryfall clients, deck storage, auth
  auth/         AuthProvider/useAuth, RequireAuth, Google button
  components/   CardAutocomplete, CardDetail
  lib/deck.js   pure deck logic (add/move/quantity, grouping, curve, validation) + tests
  pages/        DeckList, DeckEditor, CardSearch, Login
=======
  api/              config, backend client, card lookups, deck storage (API or local)
  components/       TopBar, CardAutocomplete, CardDetail
  lib/deck.js       deck logic (add/move/quantity, grouping, curve, cover card, validation)
  lib/decklist.js   Moxfield / Arena / text / CSV deck list parsing
  lib/stats/        deck statistics engine (probability, simulation, mana base)
  components/stats/ Statistics tab sections
  data/             reference data (Karsten 2022 source table)
  workers/          Web Worker for the opening-hand simulation
  pages/            DeckGallery, CreateDeck, DeckView, CardSearch, Settings
>>>>>>> origin/main
```
