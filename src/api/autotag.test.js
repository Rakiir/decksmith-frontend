// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AUTO_TAGS, oracleId, suggestTags } from './autotag'

const RING = '4cbc6901-6a4a-4d0a-83ea-7eefa3b35021'
const BOLT = 'e3285e6b-3e79-4d7c-bf96-d920f973b80d'
const cards = {
  [RING]: { id: RING, oracle_id: 'o-ring' },
  [BOLT]: { id: BOLT, card_faces: [{ oracle_id: 'o-bolt' }] },
}
const roles = { 'o-ring': 'otag:ramp', 'o-bolt': 'otag:removal' }

afterEach(() => vi.unstubAllGlobals())

const json = (status, body) => new Response(JSON.stringify(body), { status })

describe('suggestTags', () => {
  it('reads oracle ids from faces', () => {
    expect(oracleId({ card_faces: [{}, { oracle_id: 'x' }] })).toBe('x')
    expect(oracleId(undefined)).toBe(null)
  })

  it('searches each tag among the deck cards and maps hits back to printings', async () => {
    const queries = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        if (url.endsWith('/cards/collection')) {
          const { identifiers } = JSON.parse(init.body)
          return json(200, { data: identifiers.map(({ id }) => cards[id]), not_found: [] })
        }
        const q = new URL(url).searchParams.get('q')
        queries.push(q)
        const hits = Object.entries(roles)
          .filter(([oid, tag]) => q.includes(`oracleid:${oid}`) && q.includes(tag))
          .map(([oid]) => ({ id: 'any', oracle_id: oid }))
        return hits.length ? json(200, { data: hits, has_more: false }) : json(404, { details: 'No cards found' })
      }),
    )
    expect(await suggestTags([RING, BOLT])).toEqual({ Ramp: [RING], Removal: [BOLT] })
    expect(queries).toHaveLength(Object.keys(AUTO_TAGS).length)
  })
})
