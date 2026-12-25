import { useEffect, useState } from 'react'
import { apiFetch } from './api'

type HealthCheck =
  | { state: 'checking' }
  | { state: 'ok' }
  | { state: 'error'; reason: string }

type HealthResponse = { status: string; database?: string }

// Resolves with the result for every outcome except an aborted request, which rejects.
async function fetchHealth(signal?: AbortSignal): Promise<HealthCheck> {
  try {
    const res = await apiFetch('/api/health', { signal })
    const body = (await res.json().catch(() => null)) as HealthResponse | null

    if (body?.database === 'unreachable') {
      return {
        state: 'error',
        reason: 'The server is running but cannot reach the database.',
      }
    }

    if (!res.ok || !body) {
      return { state: 'error', reason: `The server responded with ${res.status}.` }
    }

    return body.status === 'ok'
      ? { state: 'ok' }
      : { state: 'error', reason: `The server reported "${body.status}".` }
  } catch (err) {
    if (signal?.aborted) throw err
    return { state: 'error', reason: 'The server could not be reached.' }
  }
}

function App() {
  const [health, setHealth] = useState<HealthCheck>({ state: 'checking' })

  // Check once when the page loads. The state already starts as "checking".
  useEffect(() => {
    const controller = new AbortController()
    fetchHealth(controller.signal)
      .then(setHealth)
      .catch(() => {
        // Request was aborted because the component unmounted; nothing to update.
      })
    return () => controller.abort()
  }, [])

  function checkAgain() {
    setHealth({ state: 'checking' })
    fetchHealth().then(setHealth)
  }

  return (
    <main>
      <h1>Helpdesk</h1>

      <p data-status={health.state}>
        {health.state === 'checking' && 'Checking the server…'}
        {health.state === 'ok' && 'The server and database are up and running.'}
        {health.state === 'error' && `Something went wrong. ${health.reason}`}
      </p>

      <button
        type="button"
        onClick={checkAgain}
        disabled={health.state === 'checking'}
      >
        Check again
      </button>
    </main>
  )
}

export default App
