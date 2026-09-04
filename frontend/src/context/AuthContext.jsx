import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchMe, login as loginRequest } from '../services/authApi.js'
import { onUnauthorized } from '../services/apiClient.js'
import { clearToken, getToken, setToken } from '../services/tokenStorage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      setUtilisateur(null)
    })

    async function restoreSession() {
      if (!getToken()) {
        setLoading(false)
        return
      }

      try {
        const current = await fetchMe()
        setUtilisateur(current)
      } catch {
        setUtilisateur(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      utilisateur,
      loading,
      authenticated: Boolean(utilisateur),
      async login(email, password) {
        const result = await loginRequest(email, password)
        setToken(result.token)
        setUtilisateur(result.utilisateur)
        return result.utilisateur
      },
      logout() {
        clearToken()
        setUtilisateur(null)
      },
    }),
    [utilisateur, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider')
  }
  return context
}
