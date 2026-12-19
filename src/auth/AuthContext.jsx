import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../api/auth'
import { UNAUTHORIZED_EVENT } from '../api/http'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // undefined while the first /me call is in flight, null when logged out.
  const [user, setUser] = useState(undefined)
  const [googleClientId, setGoogleClientId] = useState(null)

  useEffect(() => {
    api.getCurrentUser().then(setUser, () => setUser(null))
    api.getAuthConfig().then((c) => setGoogleClientId(c?.google_client_id || null), () => {})
    const onUnauthorized = () => setUser(null)
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => setUser(await api.login(email, password)), [])
  const register = useCallback(
    async (email, password, name) => setUser(await api.register(email, password, name)),
    [],
  )
  const loginWithGoogle = useCallback(async (credential) => setUser(await api.loginWithGoogle(credential)), [])
  const logout = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading: user === undefined, googleClientId, login, register, loginWithGoogle, logout }),
    [user, googleClientId, login, register, loginWithGoogle, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
