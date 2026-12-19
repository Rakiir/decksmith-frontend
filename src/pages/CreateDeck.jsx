import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { cardImage, getCardByName, isLegendaryCommander, resolveDeckLines } from '../api/cards'
import { createDeck, FORMATS } from '../api/decks'
import { buildDeckCards, parseDeckList } from '../lib/decklist'
import CardAutocomplete from '../components/CardAutocomplete'

const label = (s) => s[0].toUpperCase() + s.slice(1)
export default function CreateDeck() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const [format, setFormat] = useState(FORMATS.includes(params.get('format')) ? params.get('format') : 'commander')
  const [title, setTitle] = useState('')
  const [listText, setListText] = useState('')
  const [fileName, setFileName] = useState(null)
  const [commander, setCommander] = useState(null)
  const [commanderError, setCommanderError] = useState(null)
  const [unresolved, setUnresolved] = useState(null) // lines Scryfall couldn't find, awaiting confirmation
  const [pending, setPending] = useState(null) // resolved lines held while confirming
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const parsed = useMemo(() => parseDeckList(listText, { format }), [listText, format])
  const counts = useMemo(() => {
    const c = {}
    for (const l of parsed.lines) c[l.board] = (c[l.board] || 0) + l.quantity
    return c
  }, [parsed])

  const resetConfirm = () => {
    setUnresolved(null)
    setPending(null)
  }

  const pickCommander = async (name) => {
    setCommanderError(null)
    try {
      setCommander(await getCardByName(name, { fuzzy: true }))
    } catch (err) {
      setCommander(null)
      setCommanderError(err.status === 404 ? `No card named "${name}".` : err.message)
    }
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setListText(await file.text())
    setFileName(file.name)
    if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim())
    resetConfirm()
    e.target.value = ''
  }

  const save = async (resolved) => {
    const cards = buildDeckCards({ format, resolved, commander: format === 'commander' ? commander : null })
    const deck = await createDeck({ title: title.trim(), format, cards })
    // The deck page tags the new deck's cards from their Scryfall Tagger tags.
    navigate(`/decks/${deck.id}`, { state: { autotag: true } })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Deck name is required.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (pending) {
        await save(pending)
        return
      }
      const { resolved, unresolved: missing } = parsed.lines.length
        ? await resolveDeckLines(parsed.lines)
        : { resolved: [], unresolved: [] }
      if (missing.length) {
        setPending(resolved)
        setUnresolved(missing)
        return
      }
      await save(resolved)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="create-deck">
      <h1>Create new deck</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Format
          <select
            value={format}
            onChange={(e) => {
              setFormat(e.target.value)
              resetConfirm()
            }}
          >
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {label(f)}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>
            Deck name <span className="required">*</span>
          </span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Krenko Goblins" />
        </label>

        {format === 'commander' && (
          <div className="field">
            <span className="field-label">Commander</span>
            {commander ? (
              <div className="commander-pick">
                {cardImage(commander, 'small') && <img src={cardImage(commander, 'small')} alt={commander.name} />}
                <div>
                  <strong>{commander.name}</strong>
                  <div className="small muted">{commander.type_line}</div>
                  {!isLegendaryCommander(commander) && (
                    <div className="small warning">This card usually can't be a commander.</div>
                  )}
                  <button type="button" className="ghost small" onClick={() => { setCommander(null); resetConfirm() }}>
                    Change
                  </button>
                </div>
              </div>
            ) : (
              <CardAutocomplete onSelect={(n) => { pickCommander(n); resetConfirm() }} placeholder="Search for your commander…" />
            )}
            {commanderError && <p className="error small">{commanderError}</p>}
            <p className="small muted">Optional. Your commander is added to the deck automatically.</p>
          </div>
        )}

        <label>
          <span>
            Deck list <span className="muted">(optional)</span>
          </span>
          <textarea
            rows={12}
            value={listText}
            onChange={(e) => {
              setListText(e.target.value)
              setFileName(null)
              resetConfirm()
            }}
            placeholder={'Paste a Moxfield, MTG Arena, or text list, e.g.\n\n1 Sol Ring (C21) 263\n4x Lightning Bolt\nCounterspell'}
            spellCheck={false}
          />
        </label>
        <div className="upload-row">
          <input ref={fileInput} type="file" accept=".txt,.csv,.dec,.dek,text/plain,text/csv" onChange={onFile} hidden />
          <button type="button" onClick={() => fileInput.current?.click()}>
            Upload deck file
          </button>
          {fileName && <span className="small muted">Loaded {fileName}</span>}
        </div>

        {parsed.lines.length > 0 && (
          <p className="small muted">
            Read {Object.entries(counts).map(([b, n]) => `${n} ${b}`).join(', ')}.
            {format === 'commander' && commander && counts.commander ? ' The commander you picked replaces the one in the list.' : ''}
          </p>
        )}
        {parsed.errors.length > 0 && (
          <p className="small warning">
            Couldn't read {parsed.errors.length} line{parsed.errors.length > 1 ? 's' : ''}: {parsed.errors.slice(0, 5).join('; ')}
            {parsed.errors.length > 5 ? '…' : ''}
          </p>
        )}

        {unresolved && (
          <div className="panel warning-panel">
            <p>
              Scryfall couldn't find {unresolved.length} card{unresolved.length > 1 ? 's' : ''}:
            </p>
            <ul className="small">
              {unresolved.map((l, i) => (
                <li key={i}>
                  {l.quantity} {l.name}
                  {l.set ? ` (${l.set.toUpperCase()})` : ''}
                </li>
              ))}
            </ul>
            <p className="small">Fix the list above, or create the deck without them.</p>
          </div>
        )}

        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Creating…' : unresolved ? 'Create deck without these cards' : 'Create deck'}
        </button>
      </form>
    </section>
  )
}
