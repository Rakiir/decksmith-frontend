// Exact probability helpers for drawing from a library without replacement.
// Nothing here knows about Commander: every function takes the library size,
// the number of matching cards and the number of cards drawn as arguments.

const logFactCache = [0]

/** ln(n!) computed by summing logs and cached, exact enough for any deck size. */
export function logFactorial(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`logFactorial needs a non-negative integer, got ${n}`)
  for (let i = logFactCache.length; i <= n; i++) logFactCache[i] = logFactCache[i - 1] + Math.log(i)
  return logFactCache[n]
}

/** ln C(n, k). Returns -Infinity when C(n, k) is 0. Working in logs avoids overflow. */
export function logChoose(n, k) {
  if (k < 0 || k > n || n < 0) return -Infinity
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k)
}

function check(N, K, n) {
  for (const [name, v] of Object.entries({ N, K, n })) {
    if (!Number.isInteger(v) || v < 0) throw new RangeError(`${name} must be a non-negative integer, got ${v}`)
  }
  if (K > N) throw new RangeError(`K (${K}) cannot exceed the library size N (${N})`)
}

/**
 * P(X = k) for the hypergeometric distribution:
 * C(K,k) * C(N-K, n-k) / C(N, n).
 * N: library size, K: matching cards in the library, n: cards drawn, k: matches drawn.
 * Drawing more cards than the library holds draws the whole library (n is capped at N).
 */
export function hypergeometricPmf(N, K, n, k) {
  check(N, K, n)
  const draws = Math.min(n, N)
  if (!Number.isInteger(k) || k < 0 || k > K || k > draws || draws - k > N - K) return 0
  return Math.exp(logChoose(K, k) + logChoose(N - K, draws - k) - logChoose(N, draws))
}

/** Probability of drawing exactly k matching cards. */
export const probExactly = hypergeometricPmf

/** P(X >= k): sum of P(X = i) for i from k to min(K, n). */
export function probAtLeast(N, K, n, k) {
  check(N, K, n)
  if (k <= 0) return 1
  const draws = Math.min(n, N)
  let p = 0
  for (let i = k; i <= Math.min(K, draws); i++) p += hypergeometricPmf(N, K, draws, i)
  return Math.min(1, p)
}

/** P(X <= k). */
export function probAtMost(N, K, n, k) {
  check(N, K, n)
  if (k < 0) return 0
  let p = 0
  for (let i = 0; i <= Math.min(k, K, n); i++) p += hypergeometricPmf(N, K, n, i)
  return Math.min(1, p)
}

/** Probability of drawing none of the matching cards. */
export const probNone = (N, K, n) => hypergeometricPmf(N, K, n, 0)

/** Probability of drawing one or more of the matching cards. */
export const probOneOrMore = (N, K, n) => probAtLeast(N, K, n, 1)

/** The whole distribution [P(X=0), P(X=1), ...]. */
export function distribution(N, K, n) {
  check(N, K, n)
  const max = Math.min(K, n, N)
  return Array.from({ length: max + 1 }, (_, k) => hypergeometricPmf(N, K, n, k))
}

/** Expected number of matching cards drawn: n * K / N. */
export const expectedMatches = (N, K, n) => (N === 0 ? 0 : (Math.min(n, N) * K) / N)

/**
 * Cards seen by the given turn. Turn 0 is the opening hand.
 * With drawOnTurnOne (multiplayer Commander), turn t has seen handSize + t cards;
 * without it (on the play in 1v1), handSize + t - 1.
 */
export function cardsSeenByTurn(turn, { handSize = 7, drawOnTurnOne = true } = {}) {
  if (turn <= 0) return handSize
  return handSize + (drawOnTurnOne ? turn : turn - 1)
}

/** Opening-hand and by-turn odds of seeing at least `atLeast` of K matching cards. */
export function oddsByTurn(N, K, { turns = [0, 1, 2, 3, 4], atLeast = 1, ...seen } = {}) {
  return turns.map((turn) => {
    const n = cardsSeenByTurn(turn, seen)
    return { turn, cardsSeen: n, probability: probAtLeast(N, K, n, atLeast) }
  })
}
