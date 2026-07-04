import { defineStore } from 'pinia'
import type {
  AuthUser,
  LoginRequest,
  SearchUsersResponse,
  UsersSearchParams,
} from '@/api'
import {
  login as loginApi,
  searchUsers as searchUsersApi,
} from '@/api'

interface AuthState {
  token: string | null
  user: AuthUser | null
}

const getStoredUser = (): AuthUser | null => {
  const rawUser = localStorage.getItem('user')

  if (!rawUser) return null

  try {
    return JSON.parse(rawUser) as AuthUser
  } catch {
    localStorage.removeItem('user')
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: localStorage.getItem('token'),
    user: getStoredUser(),
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
  },

  actions: {
    loadSession() {
      this.token = localStorage.getItem('token')
      this.user = getStoredUser()
    },

    async login(payload: LoginRequest) {
      const response = await loginApi(payload)

      if (!response.success || !response.token) {
        throw new Error('فشل تسجيل الدخول.')
      }

      this.token = response.token
      this.user = response.user

      localStorage.setItem('token', response.token)
      localStorage.setItem('user', JSON.stringify(response.user))

      return response
    },

    logout() {
      this.token = null
      this.user = null

      localStorage.removeItem('token')
      localStorage.removeItem('user')
    },

    clearSession() {
      this.logout()
    },

    async searchUsers(payload: UsersSearchParams): Promise<SearchUsersResponse> {
      if (!this.token) {
        throw new Error('مستخدم غير مسجل دخول')
      }

      return searchUsersApi(payload)
    },
  },
})