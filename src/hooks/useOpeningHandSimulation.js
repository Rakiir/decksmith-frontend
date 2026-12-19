import { useEffect, useRef, useState } from 'react'
import { simulateOpeningHands } from '../lib/stats/montecarlo'

// Results are cached by deck content hash, trial count and seed, so revisiting
// the tab or re-rendering never reruns a simulation that already finished.
const cache = new Map()
const MAX_CACHE = 20

function remember(key, result) {
  cache.set(key, result)
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value)
}

function startWorker() {
  if (typeof Worker === 'undefined') return null
  try {
    return new Worker(new URL('../workers/simulation.worker.js', import.meta.url), { type: 'module' })
  } catch {
    return null
  }
}

/**
 * Runs the simulation for a library in a Web Worker (or, where workers are not
 * available, after a short timeout on the main thread). Debounced so a burst of
 * deck edits starts one run. Returns { status, progress, result, error }.
 */
export function useOpeningHandSimulation(library, { trials, seed, debounceMs = 300 }) {
  const key = library ? `${library.hash}:${trials}:${seed}` : null
  const [state, setState] = useState(() =>
    key && cache.has(key) ? { status: 'done', progress: 1, result: cache.get(key), error: null } : { status: 'idle', progress: 0, result: null, error: null },
  )
  const runId = useRef(0)

  useEffect(() => {
    if (!library || library.size === 0) {
      setState({ status: 'empty', progress: 0, result: null, error: null })
      return
    }
    if (cache.has(key)) {
      setState({ status: 'done', progress: 1, result: cache.get(key), error: null })
      return
    }
    const id = ++runId.current
    setState((s) => ({ ...s, status: 'running', progress: 0, error: null }))
    const payload = library.physical.map((c) => ({ key: c.key, isLand: c.isLand }))
    const options = { trials, seed }
    let worker = null
    let fallback = null

    const finish = (result) => {
      if (id !== runId.current) return
      remember(key, result)
      setState({ status: 'done', progress: 1, result, error: null })
    }
    const fail = (message) => id === runId.current && setState({ status: 'error', progress: 0, result: null, error: message })

    const timer = setTimeout(() => {
      worker = startWorker()
      if (worker) {
        worker.onmessage = ({ data }) => {
          if (data.id !== id) return
          if (data.type === 'progress') setState((s) => (id === runId.current ? { ...s, progress: data.progress } : s))
          else if (data.type === 'result') finish(data.result)
          else fail(data.message)
        }
        worker.onerror = (e) => fail(e.message || 'The simulation stopped unexpectedly.')
        worker.postMessage({ id, library: payload, options })
      } else {
        fallback = setTimeout(() => {
          try {
            finish(simulateOpeningHands(payload, options))
          } catch (err) {
            fail(err.message)
          }
        }, 0)
      }
    }, debounceMs)

    return () => {
      clearTimeout(timer)
      clearTimeout(fallback)
      worker?.terminate()
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers library content, trials and seed

  return state
}
