import { useCallback, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import GoogleButton from '../auth/GoogleButton'

export default function Login() {
  const { user, loading, googleClientId, login, register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState('login') // or 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const from = location.state?.from?.pathname || '/'
  const done = () => navigate(from, { replace: true })

  const onGoogle = useCallback(
    async (credential) => {
      setError(null)
      try {
        await loginWithGoogle(credential)
        navigate(from, { replace: true })
      } catch (err) {
        setError(err.message)
      }
    },
    [loginWithGoogle, navigate, from],
  )
  const onGoogleError = useCallback((err) => setError(err.message), [])

  if (!loading && user) return <Navigate to={from} replace />

  async function submit(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'login') await login(email, password)
      else await register(email, password, name)
      done()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const registering = mode === 'register'
  return (
    <div className="auth-page panel">
      <h1>{registering ? 'Create an account' : 'Log in'}</h1>
      <form onSubmit={submit}>
        {registering && (
          <label>
            Name <span className="small">(optional)</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={registering ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={registering ? 'new-password' : 'current-password'}
          />
        </label>
        {error && <p className="error small">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}
        </button>
      </form>

      {googleClientId && (
        <>
          <div className="auth-divider muted small">or</div>
          <GoogleButton clientId={googleClientId} onCredential={onGoogle} onError={onGoogleError} />
        </>
      )}

      <p className="small muted">
        {registering ? 'Already have an account? ' : 'New to Decksmith? '}
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(registering ? 'login' : 'register')
            setError(null)
          }}
        >
          {registering ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </div>
  )
}
