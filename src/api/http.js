export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export async function getJson(url, { signal, method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(`Could not reach ${new URL(url, location.href).host}. Is it running?`, 0, err)
  }

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok) {
    // Backend errors: {error, details} for cards, {error} for decks. Scryfall: {details}.
    const message =
      (data && (data.details || (typeof data.error === 'string' && data.error))) ||
      `Request failed (${res.status})`
    throw new ApiError(message, res.status, data)
  }
  return data
}
