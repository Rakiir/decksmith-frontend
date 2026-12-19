# Deck statistics: methodology

The **Statistics** tab on the deck page (`/decks/<id>?view=statistics`) analyses the deck's
actual cards and quantities. This document explains every number on it.

Code layout:

| Path | What it does |
|---|---|
| `src/lib/stats/probability.js` | Hypergeometric distribution, cards seen by turn |
| `src/lib/stats/random.js` | Seeded PRNG (mulberry32), Fisher-Yates shuffle, hashing |
| `src/lib/stats/montecarlo.js` | Opening-hand Monte Carlo simulation |
| `src/workers/simulation.worker.js` | Runs the simulation off the main thread |
| `src/lib/stats/library.js` | Builds the library from the deck (commander excluded), content hash |
| `src/lib/stats/cards.js` | Reads types, faces, mana values from Scryfall card objects |
| `src/lib/stats/manaCost.js` | Parses mana costs |
| `src/lib/stats/manaSources.js` | Classifies mana sources and their weights |
| `src/lib/stats/manaBase.js` | Karsten-based requirement analysis |
| `src/data/karsten2022.js` | Karsten's 99-card reference data (versioned, separate from logic) |
| `src/lib/stats/distribution.js` | Mana curve, card types, tags, dashboard land questions |
| `src/lib/stats/settings.js` | Target curves and manual corrections saved in the browser |
| `src/components/stats/` | Presentation only |

No calculation function hardcodes a deck size: library size, matching cards, cards drawn and
required matches are always arguments.

## The library

The library is the **main board**. The `commander` board (one commander, partners, or any
other number of command-zone cards) is excluded, as are the sideboard and considering boards.
Probabilities use the real library size, so a 98-card library (partners) or a deck that is not
exactly 100 cards is handled as it is. Each copy of a card is one card in the library.

Cards whose Scryfall data is missing (no card, no type line, no mana value, no mana cost) are
listed in a warning and left out only of the calculations that need the missing field.

## Hypergeometric distribution

Drawing from a shuffled library without putting cards back follows the hypergeometric distribution:

```
P(X = k) = C(K, k) × C(N − K, n − k) / C(N, n)
```

* `N` library size, `K` matching cards in the library, `n` cards drawn, `k` matching cards drawn.
* `P(X ≥ k)` is the sum of `P(X = i)` for `i = k … min(K, n)`.
* "None" is `P(X = 0)`, "one or more" is `P(X ≥ 1)`.

Binomial coefficients are computed as `exp(ln C(K,k) + ln C(N−K,n−k) − ln C(N,n))` with cached
`ln n!` values, so nothing overflows for any deck size. Drawing more cards than the library
holds draws the whole library.

These are exact probabilities of **random draws with no mulligans**. They are kept separate
from the opening-hand simulation, which filters hands. The dashboard shows three different land questions:

1. exactly three lands in the opening seven,
2. at least three lands in the opening seven,
3. at least four lands among the cards seen by turn four.

## Commander draw assumptions

Multiplayer Commander: the player draws on turn one.

| Event | Cards seen |
|---|---|
| Opening hand | 7 |
| Turn 1 | 8 |
| Turn 2 | 9 |
| Turn 3 | 10 |
| Turn 4 | 11 |

`cardsSeenByTurn(turn, { handSize, drawOnTurnOne })` supports other hand sizes and no draw on turn one.

## Monte Carlo opening hands

For each trial the simulation shuffles the library with a partial **Fisher-Yates** shuffle
(the first seven positions, which gives a uniformly random seven-card draw without
replacement) and counts the lands. It runs 10,000, 100,000 (default) or 1,000,000 trials.

* **Seeded**: mulberry32 PRNG. The default seed comes from the deck content hash, so the same deck
  gives the same result. *Rerun* moves to the next seed. The seed is shown.
* **Sample hands**: for each land count, reservoir sampling keeps a uniform random selection of
  the actual simulated hands, so the hands shown are real simulated hands.
* **Keep range**: hands with 2–5 lands are highlighted as keepable. This is the app's simple rule,
  not a mulligan model.
* **Off the main thread**: runs in a Web Worker, debounced by 300 ms. Results are cached by deck
  content hash, trial count and seed.

Tests check that the simulation agrees with the exact hypergeometric distribution and moves
closer to it as the trial count grows.

## Mana base: Karsten's colored source requirements

Source requirements and the counting rules are **Frank Karsten's**, from
[“How Many Sources Do You Need to Consistently Cast Your Spells? A 2022 Update”](https://strategy.channelfireball.com/home/how-many-sources-do-you-need-to-consistently-cast-your-spells-a-2022-update/)
(ChannelFireball / TCGplayer, 2022), 99-card column. The data lives in `src/data/karsten2022.js`
with a version string.

> The original article could not be reached while this was built. The values were taken from a
> secondary copy of the 99-card table and checked against other sites that quote some of the
> same figures. Check them against the article before relying on them, and bump `version` if any change.

| Cost | Sources | Cost | Sources | Cost | Sources |
|---|---|---|---|---|---|
| C | 19 | CC | 30 | CCC | 36 |
| 1C | 19 | 1CC | 28 | 1CCC | 33 |
| 2C | 18 | 2CC | 26 | 2CCC | 30 |
| 3C | 16 | 3CC | 23 | 3CCC | 28 |
| 4C | 15 | 4CC | 22 | 4CCC | 26 |
| 5C | 14 | 5CC | 20 | CCCC | 39 |
| | | | | 1CCCC | 36 |

Karsten's model: a spell of mana value M is castable on turn M when the probability of having
enough sources of its color, **given that you hit your land drops**, reaches 90% (MV 1), 91%,
92%, 93%, 94%, 95%, up to 96% (MV 7+). His numbers come from simulations that include the
London mulligan.

**This app does not run Karsten's simulation or his mulligan model.** It uses his published
table as reference data. The app's own simplified keep rule (keep a seven-card hand with
2–5 lands) applies only to the opening-hand simulation and is not his methodology.

### How a spell is checked

1. The cost is the spell face's printed cost, unless an expected cost has been set by hand
   (convoke, delve, cost reducers, alternative costs). For X spells, X is 0 unless set by hand.
2. For each color (and `{C}` colorless and `{S}` snow, as their own types): the number of pips of
   that color and the rest of the mana value as generic give the table row. For example, `{2}{U}{U}` is 2CC = 26.
3. **Gold cards**: each color is checked on its own, with the other colors' pips as generic, and
   needs **+1** source. The colors are then checked together: all colored pips as one color, +1,
   against sources that make any of those colors.
4. **Hybrid** pips can be paid with either color, so they are checked against sources of either color.
   Phyrexian pips and `{2/C}` pips can be paid without colored mana and are not color requirements.
5. Costs the table does not list are mapped to the nearest listed row with the same number of pips
   (6C uses 5C, 6CC uses 5CC, 5CCC uses 4CCC, 2CCCC uses 1CCCC). This errs on the safe side, because
   cheaper rows need more sources. Five or more pips of one color are beyond the table and use the
   CCCC figure as a minimum. Both cases are flagged in the tooltip. Nothing is interpolated.
6. The requirement is met when weighted available sources ≥ required sources.

The per-color summary shows each color's most demanding spell. The library size is not adjusted
for decks that are not 99 cards, because the table is the 99-card column. The analysis is shown for
Commander decks only.

### Partial source weights

| Source | Weight | Counts toward spells of |
|---|---|---|
| Land that makes the color | 1.00 | any MV; turn one only if it enters untapped |
| Fetch land that can find the color | 1.00 | any MV |
| Pathway or Fabled Passage-style fetch, two-color deck | 1.00 | any MV |
| Same, three or more colors | 0.67 | any MV |
| Land/spell MDFC (non-mythic / mythic) | 0.80 / 1.00 | any MV |
| Mana dork | 0.50 | MV 2+; only if the lands can cast it on curve |
| Mana rock | 0.75 | MV 3+ |
| Two-mana ramp spell | 0.75 | MV 3+ |
| Three-mana ramp spell | 0.50 | MV 5+ |
| One-shot Treasure maker | 0.25 per Treasure | MV 3+ |
| Opponent-dependent land / rock (Exotic Orchard, Fellwar Stone) | 0.75 / 0.50 | conservative, since opponents' colors are unknown |

In addition, a nonland source only helps spells whose mana value is higher than its own, and a
source counts once per requirement even if it makes several of the colors.

### Classifying sources

Classification uses Scryfall's `produced_mana` field and the rules text:

* **Lands**: colors from `produced_mana`, else from "Add {…}" text and basic land types.
  *Enters tapped* text makes a land tapped. Shock lands ("you may pay 2 life") and fast lands
  count as untapped. Lands that enter tapped *unless* something is true (check lands) are
  conditional and are not counted for turn-one spells.
* **Fetch lands**: "search your library for a Plains or Island card" counts for the basic land
  types named. "A basic land card" (Fabled Passage, Evolving Wilds) counts for every deck color with the Pathway weight.
* **Pathways and land/spell MDFCs** are recognised from the card layout and faces.
* **Rocks and dorks**: noncreature artifacts and creatures with a `{T}: Add` ability.
* **Ramp**: instants and sorceries that put a land from the library onto the battlefield (mana value 2 or 3).
* **Treasure**: one-shot Treasure creation (instants, sorceries, "When … enters" triggers). Repeating
  Treasure makers are not counted automatically.

Anything uncertain is marked with ⚠. Every card's classification can be changed by hand in the
*Mana sources* table. Corrections, X values and expected costs are saved in the browser per deck.

## Mana curve

* Nonland spells only, counted by quantity, in buckets 0–9 and 10+.
* The commander is not in the curve. Its mana value is shown separately.
* Mana value is Scryfall's `cmc`, which counts X as 0. Split cards use their combined mana value.
* A land/spell MDFC is in the curve at its spell face's mana value. In land counts it counts as a
  land (this can be turned off in Settings). It is always one card.
* Average and median use every copy.
* The **target curve** is a card count per mana value, drawn as a dashed marker. It is per deck,
  with an optional default in Settings. With no target set, nothing is drawn.

## Card types

Types come from the type line of every face. A card counts once in each type it has: an artifact
creature is one artifact and one creature, and an MDFC counts in the types of both faces. Shares are
of the library and can add up to more than 100%. Odds are the hypergeometric probability of at
least one card of the type in the opening seven and by turn four (11 cards).

## Tags

Tags are read from deck cards (`tags: string[]` on a deck card entry). A card counts once toward
each of its tags, so tag counts overlap. Odds are computed like card types.

Decksmith does not have a card tagging feature yet, so this section stays empty until cards carry tags.

## Known limitations

* No mulligans in the exact probabilities. The simulation uses a simple 2–5 land keep rule.
* Karsten's numbers are reproduced as reference data, not recomputed. Only the 99-card column is included.
* Source classification reads rules text and can be wrong on unusual cards. Use the manual corrections.
* Conditional mana (e.g. "spend this mana only to cast creature spells") is counted as a normal source and marked ⚠.
* Split, adventure and flip cards are checked using the first half's cost.
* Cost reducers, convoke and delve are only accounted for when an expected cost is set by hand.
* Settings are stored in the browser, not on the backend.
