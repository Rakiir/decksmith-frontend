// Login API. The backend keeps the session in an HttpOnly cookie on the same origin as the app,
// so these calls only need to send JSON; the browser handles the cookie.
import { API_BASE_URL } from './config'
import { getJson } from './http'

const url = (path) => `${API_BASE_URL}/api/auth${path}`

export const getAuthConfig = () => getJson(url('/config'))
export const getCurrentUser = () => getJson(url('/me'))
export const login = (email, password) => getJson(url('/login'), { method: 'POST', body: { email, password } })
export const register = (email, password, name) =>
  getJson(url('/register'), { method: 'POST', body: { email, password, name } })
export const loginWithGoogle = (credential) => getJson(url('/google'), { method: 'POST', body: { credential } })
export const logout = () => getJson(url('/logout'), { method: 'POST' })
