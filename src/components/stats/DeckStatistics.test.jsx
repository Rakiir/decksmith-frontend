// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import DeckStatistics from './DeckStatistics'
import * as F from '../../lib/stats/fixtures'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const build = (landQty = 36) =>
  F.makeDeck([
    [F.wuCommander, 1, 'commander'],
    [F.plains, landQty],
    [F.island, 20],
    [F.counterspell, 1, 'main', ['Interaction', 'Counterspell']],
    [F.swords, 1, 'main', ['Interaction']],
    [F.absorb, 1],
    [F.azoriusSignet, 1, 'main', ['Ramp']],
    [F.steelOverseer, 1],
    [F.emeriaMdfc, 1],
  ])

const section = (name) => screen.getByRole('region', { name: new RegExp(name, 'i') })

describe('DeckStatistics', () => {
  it('shows every section', async () => {
    const { deck, cardsById } = build()
    render(<DeckStatistics deck={deck} cardsById={cardsById} />)
    for (const name of ['At a glance', 'Opening hand analysis', 'Card draw probabilities', 'Mana base analysis', 'Mana curve', 'Card types', 'Tags']) {
      expect(section(name)).toBeTruthy()
    }
    await waitFor(() => expect(within(section('Opening hand analysis')).getByText('100,000')).toBeTruthy(), { timeout: 10000 })
  })

  it('counts types and tags', () => {
    const { deck, cardsById } = build()
    render(<DeckStatistics deck={deck} cardsById={cardsById} />)
    const types = within(section('Card types'))
    const landRow = types.getAllByRole('row').find((r) => r.textContent.startsWith('Land'))
    expect(landRow.textContent).toContain('57') // 36 + 20 + MDFC
    const tags = within(section('Tags'))
    const interaction = tags.getAllByRole('row').find((r) => r.textContent.startsWith('Interaction'))
    expect(interaction.textContent).toMatch(/^Interaction2/)
  })

  it('updates when the deck changes', () => {
    const a = build(36)
    const { rerender } = render(<DeckStatistics deck={a.deck} cardsById={a.cardsById} />)
    expect(within(section('At a glance')).getByText('62 cards')).toBeTruthy()
    const b = build(30)
    rerender(<DeckStatistics deck={b.deck} cardsById={b.cardsById} />)
    expect(within(section('At a glance')).getByText('56 cards')).toBeTruthy()
    const curve = within(section('Mana curve'))
    expect(curve.getByLabelText(/Mana value 2: 3 cards/)).toBeTruthy() // Counterspell, Azorius Signet, Steel Overseer
  })

  it('updates probabilities when cards are picked', () => {
    const { deck, cardsById } = build()
    render(<DeckStatistics deck={deck} cardsById={cardsById} />)
    const draw = within(section('Card draw probabilities'))
    fireEvent.change(draw.getByLabelText('Search cards in this deck'), { target: { value: 'Counterspell' } })
    // 1 copy in a 62-card library: 7/62 in the opening hand, 11/62 by turn 4.
    expect(draw.getByText(`${((7 / 62) * 100).toFixed(1)}%`)).toBeTruthy()
    expect(draw.getByText(`${((11 / 62) * 100).toFixed(1)}%`)).toBeTruthy()
    fireEvent.change(draw.getByLabelText('Search cards in this deck'), { target: { value: 'Absorb' } })
    expect(draw.getByText(/At least one of these 2 cards/)).toBeTruthy()
  })

  it('flags insufficient colors', () => {
    const { deck, cardsById } = build()
    render(<DeckStatistics deck={deck} cardsById={cardsById} />)
    const mana = within(section('Mana base analysis'))
    const blue = mana.getAllByRole('row').find((r) => r.textContent.includes('Blue') && r.textContent.includes('Counterspell'))
    expect(blue.textContent).toContain('Insufficient') // 20 Islands vs 30 for {U}{U}
  })

  it('handles empty and incomplete decks', () => {
    render(<DeckStatistics deck={{ id: 9, format: 'commander', cards: [] }} cardsById={{}} />)
    expect(screen.getByText(/no main board cards yet/i)).toBeTruthy()
    cleanup()
    const { deck, cardsById } = build()
    deck.cards.push({ scryfall_id: 'unknown', quantity: 1, board: 'main' })
    render(<DeckStatistics deck={deck} cardsById={cardsById} />)
    expect(screen.getByText(/Some cards have incomplete data/)).toBeTruthy()
  })
})
