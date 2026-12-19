// Runs the opening-hand Monte Carlo simulation off the main thread.
import { simulateOpeningHands } from '../lib/stats/montecarlo'

self.onmessage = (event) => {
  const { id, library, options } = event.data
  try {
    const result = simulateOpeningHands(library, {
      ...options,
      onProgress: (progress) => self.postMessage({ id, type: 'progress', progress }),
    })
    self.postMessage({ id, type: 'result', result })
  } catch (err) {
    self.postMessage({ id, type: 'error', message: err.message })
  }
}
