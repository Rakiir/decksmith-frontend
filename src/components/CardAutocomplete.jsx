import { useEffect, useId, useRef, useState } from 'react'
import { autocomplete } from '../api/backend'
import { useDebouncedValue } from '../hooks/useDebouncedValue'

/**
 * Text input with card-name suggestions from the backend autocomplete endpoint.
 * Calls onSelect(name) when a suggestion is chosen or Enter is pressed.
 * Pass clearOnSelect to empty the input afterwards (e.g. for quick-adding cards).
 */
export default function CardAutocomplete({ onSelect, placeholder = 'Search for a card…', autoFocus, clearOnSelect = false }) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const debounced = useDebouncedValue(query, 200)
  const listId = useId()
  const skipNext = useRef(false)

  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false
      return
    }
    if (debounced.trim().length < 2) {
      setSuggestions([])
      return
    }
    const controller = new AbortController()
    setLoading(true)
    autocomplete(debounced, { signal: controller.signal })
      .then((names) => {
        setSuggestions(names)
        setActive(-1)
        setOpen(true)
        setError(null)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError('Autocomplete is unavailable. Is the backend running?')
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [debounced])

  const choose = (name) => {
    if (!name?.trim()) return
    skipNext.current = true
    setQuery(clearOnSelect ? '' : name)
    setOpen(false)
    setSuggestions([])
    onSelect(name)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(active >= 0 ? suggestions[active] : open && suggestions[0] ? suggestions[0] : query)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="autocomplete">
      <input
        type="search"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        value={query}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {loading && <span className="autocomplete-spinner" aria-hidden="true" />}
      {open && suggestions.length > 0 && (
        <ul className="autocomplete-list" id={listId} role="listbox">
          {suggestions.map((name, i) => (
            <li
              key={name}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(name)
              }}
              onMouseEnter={() => setActive(i)}
            >
              {name}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
