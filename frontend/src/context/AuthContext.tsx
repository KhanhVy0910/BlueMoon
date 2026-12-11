import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, TOKEN_KEY, USER_KEY } from '../lib/api'
import type { Role, User } from '../types'

interface LoginResult {
  token: string
  user: User
  redirect: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  loading: boolean
  residentId: number | null
  login: (username: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUser: (user: User) => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const storedUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(storedUser)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [residentId, setResidentId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  const persist = useCallback((nextToken: string | null, nextUser: User | null) => {
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken)
    else localStorage.removeItem(TOKEN_KEY)
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    else localStorage.removeItem(USER_KEY)
    setToken(nextToken)
    setUserState(nextUser)
  }, [])

  const refreshUser = useCallback(async () => {
    const response = await api.get<{ user: User; residentId?: number | null }>('/auth/me')
    setUserState(response.data.user)
    setResidentId(response.data.residentId ?? null)
    localStorage.setItem(USER_KEY, JSON.stringify(response.data.user))
  }, [])

  useEffect(() => {
    const current = localStorage.getItem(TOKEN_KEY)
    if (!current) {
      setLoading(false)
      return
    }
    api
      .get<{ user: User; residentId?: number | null }>('/auth/me')
      .then((response) => {
        setUserState(response.data.user)
        setResidentId(response.data.residentId ?? null)
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user))
      })
      .catch(() => {
        persist(null, null)
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await api.post<LoginResult>('/auth/login', { username, password })
      persist(response.data.token, response.data.user)
      return response.data
    },
    [persist],
  )

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore
    }
    setResidentId(null)
    persist(null, null)
  }, [persist])

  const setUser = useCallback((nextUser: User) => {
    setUserState(nextUser)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }, [])

  const hasRole = useCallback((...roles: Role[]) => (user ? roles.includes(user.role) : false), [user])

  const value = useMemo(
    () => ({ user, token, loading, residentId, login, logout, refreshUser, setUser, hasRole }),
    [user, token, loading, residentId, login, logout, refreshUser, setUser, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
