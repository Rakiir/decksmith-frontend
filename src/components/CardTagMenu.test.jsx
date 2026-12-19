// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import CardTagMenu from './CardTagMenu'

afterEach(cleanup)

const deckTags = [
  { id: 1, name: 'Ramp' },
  { id: 2, name: 'Removal' },
]

const setup = (props = {}) => {
  const handlers = { onToggle: vi.fn(), onCreate: vi.fn(), onClose: vi.fn() }
  render(<CardTagMenu x={10} y={10} cardName="Sol Ring" cardTags={['Ramp']} deckTags={deckTags} {...handlers} {...props} />)
  return handlers
}

describe('CardTagMenu', () => {
  it('shows the deck tags with the card tags checked', () => {
    setup()
    expect(screen.getByRole('menuitemcheckbox', { name: /Ramp/ }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('menuitemcheckbox', { name: /Removal/ }).getAttribute('aria-checked')).toBe('false')
  })

  it('toggles an existing tag', () => {
    const { onToggle } = setup()
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /Removal/ }))
    expect(onToggle).toHaveBeenCalledWith(deckTags[1], true)
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /Ramp/ }))
    expect(onToggle).toHaveBeenCalledWith(deckTags[0], false)
  })

  it('creates a new tag and closes', () => {
    const { onCreate, onClose } = setup()
    fireEvent.change(screen.getByLabelText('New tag name'), { target: { value: '  Card   draw ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    expect(onCreate).toHaveBeenCalledWith('Card draw')
    expect(onClose).toHaveBeenCalled()
  })

  it('reuses a tag when the new name matches one, ignoring case', () => {
    const { onCreate, onToggle } = setup()
    fireEvent.change(screen.getByLabelText('New tag name'), { target: { value: 'removal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onCreate).not.toHaveBeenCalled()
    expect(onToggle).toHaveBeenCalledWith(deckTags[1], true)
  })

  it('says when the deck has no tags, and closes on Escape or an outside click', () => {
    const { onClose } = setup({ deckTags: [], cardTags: [] })
    expect(screen.getByText('This deck has no tags yet.')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.mouseDown(document.body)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
