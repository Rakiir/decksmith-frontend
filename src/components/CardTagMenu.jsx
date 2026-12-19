import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cleanTagName } from '../api/decks'

const MENU_MARGIN = 8

/**
 * Right-click menu for one deck card. Lists the deck's tags as checkboxes (click to add or
 * remove) and has a field to create a new tag and put it on the card.
 *
 * Props: x, y (viewport position), cardName, cardTags (names on this card), deckTags
 * ([{id, name}]), onToggle(tag, checked), onCreate(name), onClose().
 */
export default function CardTagMenu({ x, y, cardName, cardTags, deckTags, onToggle, onCreate, onClose }) {
  const ref = useRef(null)
  const inputRef = useRef(null)
  const [name, setName] = useState('')
  const [pos, setPos] = useState({ left: x, top: y })
  const has = new Set(cardTags.map((t) => t.toLowerCase()))
  const clean = cleanTagName(name)
  const existing = clean && deckTags.find((t) => t.name.toLowerCase() === clean.toLowerCase())

  // Keep the menu inside the window.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    setPos({
      left: Math.max(MENU_MARGIN, Math.min(x, window.innerWidth - width - MENU_MARGIN)),
      top: Math.max(MENU_MARGIN, Math.min(y, window.innerHeight - height - MENU_MARGIN)),
    })
  }, [x, y, deckTags.length])

  useEffect(() => {
    const first = ref.current?.querySelector('[role="menuitemcheckbox"]') || inputRef.current
    first?.focus()
  }, [])

  useEffect(() => {
    const onPointer = (e) => {
      if (!ref.current?.contains(e.target)) onClose()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onClose)
    window.addEventListener('scroll', onClose, true)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  // Arrow keys move between the menu's items.
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const items = [...ref.current.querySelectorAll('[role="menuitemcheckbox"], input')]
    const i = items.indexOf(document.activeElement)
    const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]
    next?.focus()
    e.preventDefault()
  }

  const submit = (e) => {
    e.preventDefault()
    if (!clean) return
    if (existing) {
      if (!has.has(existing.name.toLowerCase())) onToggle(existing, true)
    } else {
      onCreate(clean)
    }
    onClose()
  }

  return (
    <div
      ref={ref}
      className="context-menu"
      role="menu"
      aria-label={`Tags for ${cardName}`}
      style={{ left: pos.left, top: pos.top }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="context-menu-title small muted">Tags for {cardName}</div>
      {deckTags.length === 0 ? (
        <p className="context-menu-empty small muted">This deck has no tags yet.</p>
      ) : (
        <ul className="context-menu-list">
          {deckTags.map((tag) => {
            const checked = has.has(tag.name.toLowerCase())
            return (
              <li key={tag.id}>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={checked}
                  className={checked ? 'context-menu-item checked' : 'context-menu-item'}
                  onClick={() => onToggle(tag, !checked)}
                >
                  <span className="check" aria-hidden="true">{checked ? '✓' : ''}</span>
                  <span className="tag-chip">{tag.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form className="context-menu-new" onSubmit={submit}>
        <input
          ref={inputRef}
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          placeholder="New tag…"
          aria-label="New tag name"
        />
        <button type="submit" disabled={!clean}>
          {existing ? 'Add' : 'Create'}
        </button>
      </form>
    </div>
  )
}
