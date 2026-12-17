// Parse pasted or uploaded deck lists into lines:
//   { name, quantity, board, set?, collector_number? }
// Supported:
//   - Plain text:  "4 Lightning Bolt", "4x Lightning Bolt", "Lightning Bolt"
//   - MTG Arena:   "4 Lightning Bolt (M11) 149" with "Commander" / "Deck" / "Sideboard" headers
//   - Moxfield:    Arena-style lines plus foil/etched markers (*F*, *E*), "SIDEBOARD:" headers,
//                  and the Moxfield CSV export ("Count","Name","Edition","Collector Number",...)

const HEADERS = [
  [/^(commanders?)$/, 'commander'],
  [/^(deck|main|mainboard|main deck|maindeck)$/, 'main'],
  [/^(sideboard|side|sb)$/, 'sideboard'],
  [/^(companion)$/, 'sideboard'],
  [/^(maybeboard|maybe|considering)$/, 'considering'],
]
const IGNORED_SECTIONS = /^(about|tokens?|attractions?|stickers?)$/

function headerBoard(line) {
  const h = line
    .replace(/^\/\/\s*/, '')
    .replace(/^#+\s*/, '')
    .replace(/:$/, '')
    .replace(/\s*\(\d+\)$/, '')
    .trim()
    .toLowerCase()
  for (const [re, board] of HEADERS) if (re.test(h)) return board
  if (IGNORED_SECTIONS.test(h)) return 'ignore'
  return null
}

const CARD_LINE = /^(?:(\d+)\s*x?\s+)?(.+?)(?:\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([^\s]+))?)?(?:\s+\*[A-Z]\*)*\s*$/i

export function parseLine(raw) {
  let line = raw.trim()
  if (!line) return null
  // "SB: 2 Pyroblast" (MTGO / older exports)
  let board = null
  const sb = line.match(/^SB:\s*(.+)$/i)
  if (sb) {
    board = 'sideboard'
    line = sb[1]
  }
  const m = line.match(CARD_LINE)
  if (!m) return null
  const name = m[2].replace(/\s+\*[A-Z]\*$/i, '').trim()
  if (!name) return null
  return {
    name,
    quantity: m[1] ? parseInt(m[1], 10) : 1,
    ...(board ? { board } : {}),
    ...(m[3] ? { set: m[3].toLowerCase() } : {}),
    ...(m[4] ? { collector_number: m[4] } : {}),
  }
}

function splitCsvRow(row) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < row.length; i++) {
    const ch = row[i]
    if (quoted) {
      if (ch === '"' && row[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

function parseCsv(lines) {
  const header = splitCsvRow(lines[0]).map((h) => h.toLowerCase())
  const col = (...names) => header.findIndex((h) => names.includes(h))
  const iCount = col('count', 'quantity', 'qty')
  const iName = col('name', 'card name', 'card')
  const iSet = col('edition', 'set', 'set code')
  const iNum = col('collector number', 'collector_number', 'number')
  const iBoard = col('board', 'section')
  const out = []
  for (const row of lines.slice(1)) {
    if (!row.trim()) continue
    const cells = splitCsvRow(row)
    const name = cells[iName]
    if (!name) continue
    const board = iBoard >= 0 ? headerBoard(cells[iBoard] || '') : null
    if (board === 'ignore') continue
    out.push({
      name,
      quantity: parseInt(cells[iCount], 10) || 1,
      board: board || 'main',
      ...(iSet >= 0 && cells[iSet] ? { set: cells[iSet].toLowerCase() } : {}),
      ...(iNum >= 0 && cells[iNum] ? { collector_number: cells[iNum] } : {}),
    })
  }
  return out
}

const looksLikeCsv = (first) => {
  const cells = splitCsvRow(first).map((c) => c.toLowerCase())
  return cells.length > 1 && cells.some((c) => ['count', 'quantity', 'qty'].includes(c)) && cells.includes('name')
}

/**
 * Parse a deck list. `format` decides what a bare blank line means: in Pauper
 * (Arena-style 60-card lists) cards after a blank line are the sideboard; in
 * Commander a blank line is ignored.
 * Returns { lines, errors } where errors lists lines that could not be read.
 */
export function parseDeckList(text, { format = 'pauper' } = {}) {
  const rows = (text || '').replace(/\r\n?/g, '\n').split('\n')
  const firstReal = rows.find((r) => r.trim())
  if (firstReal && looksLikeCsv(firstReal)) {
    return { lines: mergeLines(parseCsv(rows.filter((r) => r.trim()))), errors: [] }
  }

  const lines = []
  const errors = []
  let board = 'main'
  let sawHeader = false
  let sawCards = false

  for (const raw of rows) {
    const trimmed = raw.trim()
    if (!trimmed) {
      if (!sawHeader && sawCards && format === 'pauper') board = 'sideboard'
      continue
    }
    if (/^name\s+/i.test(trimmed) && !sawCards) continue // Arena "Name <deck name>"
    const header = headerBoard(trimmed)
    if (header) {
      board = header
      sawHeader = true
      continue
    }
    if (trimmed.startsWith('//') || trimmed.startsWith('#')) continue
    if (board === 'ignore') continue
    const parsed = parseLine(trimmed)
    if (!parsed) {
      errors.push(trimmed)
      continue
    }
    sawCards = true
    lines.push({ board, ...parsed })
  }
  return { lines: mergeLines(lines), errors }
}

/** Merge repeats of the same card (and printing) in the same board. */
export function mergeLines(lines) {
  const out = []
  for (const l of lines) {
    const key = (x) => `${x.board}|${x.name.toLowerCase()}|${x.set || ''}|${x.collector_number || ''}`
    const prev = out.find((o) => key(o) === key(l))
    if (prev) prev.quantity += l.quantity
    else out.push({ ...l })
  }
  return out
}

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase() || a.toLowerCase().startsWith(`${b.toLowerCase()} //`)

/** Turn resolved lines ({card, quantity, board}) plus the chosen commander into deck cards for the API. */
export function buildDeckCards({ format, resolved, commander }) {
  const cards = []
  const add = (scryfall_id, quantity, board) => {
    const prev = cards.find((c) => c.scryfall_id === scryfall_id && c.board === board)
    if (prev) prev.quantity += quantity
    else cards.push({ scryfall_id, quantity, board })
  }
  for (const { card, quantity, board } of resolved) {
    if (format !== 'commander' && board === 'commander') {
      add(card.id, quantity, 'main')
      continue
    }
    if (commander) {
      // The picked commander replaces any commander in the list, and isn't also in the 99.
      if (board === 'commander') continue
      if (board === 'main' && sameName(card.name, commander.name)) continue
    }
    add(card.id, quantity, board)
  }
  if (format === 'commander' && commander) add(commander.id, 1, 'commander')
  return cards
}
