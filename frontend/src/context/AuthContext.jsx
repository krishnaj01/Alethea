import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user')
      if (!stored || stored === 'undefined' || stored === 'null') {
        return null
      }
      return JSON.parse(stored)
    } catch {
      localStorage.removeItem('user')
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token || token === 'undefined' || token === 'null') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      setLoading(false)
      return
    }
    // Validate the stored token is still good and refresh the user profile
    api.get('/auth/me')
      .then((res) => {
        if (res.data) {
          setUser(res.data)
          localStorage.setItem('user', JSON.stringify(res.data))
        }
      })
      .catch(() => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  // credentialResponse comes from @react-oauth/google -- it contains a
  // Google ID token that we hand to our backend to verify and exchange
  // for our own session JWT.
  // Throws on failure so the login page can show what went wrong.
  const loginWithGoogle = async (credentialResponse) => {
    const res = await api.post('/auth/google', {
      id_token: credentialResponse.credential,
    })
    if (!res.data?.access_token || !res.data?.user) {
      throw new Error('The server sent an unexpected sign-in response.')
    }
    localStorage.setItem('access_token', res.data.access_token)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    setUser(res.data.user)
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
