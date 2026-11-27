import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: number
  email: string
  username: string
  full_name?: string
  role?: { name: string }
}

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  logout: () => void
}

const DEFAULT_DEMO_USER: User = {
  id: 1,
  email: 'admin@netpulse.ai',
  username: 'admin',
  full_name: 'Admin User',
  role: { name: 'admin' },
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: 'demo-session',
      user: DEFAULT_DEMO_USER,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'netpulse-auth' }
  )
)
