import { defineStore } from 'pinia'
import type {
  AuthUser,
  LoginRequest,
  SearchUsersResponse,
  UsersSearchParams,
} from '@/api'
import {
  login as loginApi,
  logout as logoutApi,
  searchUsers as searchUsersApi,
} from '@/api'
import { syncEchoConnection } from '@/lib/echo'
import { translate } from '@/utils/translate'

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
      this.setAccessToken(localStorage.getItem('token'))
      this.user = getStoredUser()
    },

    setAccessToken(token: string | null) {
      this.token = token

      if (token) {
        localStorage.setItem('token', token)
      } else {
        localStorage.removeItem('token')
      }

      syncEchoConnection(token)
    },

    async login(payload: LoginRequest) {
      const response = await loginApi(payload)

      if (!response.success || !response.token) {
        throw new Error(translate('system.loginFailed'))
      }

      this.setAccessToken(response.token)
      this.user = response.user

      localStorage.setItem('user', JSON.stringify(response.user))

      return response
    },

    async logout() {
      try {
        await logoutApi()
      } catch (error) {
        console.warn('Logout request failed, clearing local session anyway:', error)
      }

      this.setAccessToken(null)
      this.user = null

      localStorage.removeItem('user')
    },

    clearSession() {
      this.logout()
    },

    async searchUsers(payload: UsersSearchParams): Promise<SearchUsersResponse> {
      if (!this.token) {
      throw new Error(translate('system.notAuthenticated'))
      }

      return searchUsersApi(payload)
    },
  },
})
