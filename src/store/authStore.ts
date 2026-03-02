import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserInfo, SysMenu } from '@/types'

interface AuthState {
  token: string | null
  userInfo: UserInfo | null
  userMenus: SysMenu[]

  setAuth: (token: string, userInfo: UserInfo) => void
  setUserMenus: (menus: SysMenu[]) => void
  logout: () => void
  isAdmin: () => boolean
  isLoggedIn: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userInfo: null,
      userMenus: [],

      setAuth: (token, userInfo) => {
        localStorage.setItem('token', token)
        set({ token, userInfo })
      },

      setUserMenus: (menus) => set({ userMenus: menus }),

      logout: () => {
        localStorage.removeItem('token')
        set({ token: null, userInfo: null, userMenus: [] })
      },

      isAdmin: () =>
        get().userInfo?.adminFlag === 1 && !get().userInfo?.tenantId,

      isLoggedIn: () => !!get().token,
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        userInfo: state.userInfo,
      }),
    },
  ),
)
