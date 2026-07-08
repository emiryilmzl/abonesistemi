import { createContext, useContext, useMemo, useState } from 'react'
import axios from 'axios'
import { api } from './api'

type User = { id: string; fullName: string; email: string; roles: string[] }
type AuthContextValue = {
  user: User | null
  login: (email: string, password: string) => Promise<User>
  requestRegistration: (fullName: string, email: string, password: string) => Promise<void>
  completeRegistration: (email: string, code: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  })

  const value = useMemo<AuthContextValue>(() => ({
    user,
    async login(email, password) {
      try {
        const { data } = await api.post('/auth/login', { email, password })
        if (!data.success) throw new Error(data.message ?? 'Giris basarisiz.')
        localStorage.setItem('accessToken', data.data.accessToken)
        localStorage.setItem('refreshToken', data.data.refreshToken)
        localStorage.setItem('user', JSON.stringify(data.data.user))
        setUser(data.data.user)
        return data.data.user
      } catch (error) {
        throw new Error(readApiError(error, 'Giris basarisiz.'))
      }
    },
    async requestRegistration(fullName, email, password) {
      try {
        const { data } = await api.post('/auth/register', { fullName, email, password })
        if (!data.success) throw new Error(data.message ?? 'Kayit kodu gonderilemedi.')
      } catch (error) {
        throw new Error(readApiError(error, 'Kayit kodu gonderilemedi.'))
      }
    },
    async completeRegistration(email, code) {
      try {
        const { data } = await api.post('/auth/complete-registration', { email, code })
        if (!data.success) throw new Error(data.message ?? 'Kod dogrulanamadi.')
        localStorage.setItem('accessToken', data.data.accessToken)
        localStorage.setItem('refreshToken', data.data.refreshToken)
        localStorage.setItem('user', JSON.stringify(data.data.user))
        setUser(data.data.user)
        return data.data.user
      } catch (error) {
        throw new Error(readApiError(error, 'Kod dogrulanamadi.'))
      }
    },
    logout() {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      setUser(null)
    },
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

function readApiError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined
    return data?.message ?? fallback
  }
  return error instanceof Error ? error.message : fallback
}
