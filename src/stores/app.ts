const STORAGE_KEY = 'in-time-dashboard-user-preferences'

export type UserLocale = 'ar' | 'en'
export type UserTheme = 'light' | 'dark'

export interface UserPreferences {
  locale: UserLocale
  theme: UserTheme
}

const getStoredPreferences = (): UserPreferences => {
  if (typeof window === 'undefined') {
    return {
      locale: 'ar',
      theme: 'light',
    }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data?.locale && ['ar', 'en'].includes(data.locale) && data?.theme && ['light', 'dark'].includes(data.theme)) {
      return {
        locale: data.locale,
        theme: data.theme,
      }
    }
  } catch {
    // ignore invalid stored value
  }

  return {
    locale: 'ar',
    theme: 'light',
  }
}

const savePreferences = (preferences: UserPreferences) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  }
}

import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({
    ...getStoredPreferences(),
  }),
  getters: {
    isDark: (state) => state.theme === 'dark',
    isRtl: (state) => state.locale === 'ar',
  },
  actions: {
    setLocale(locale: UserLocale) {
      this.locale = locale
      savePreferences({ locale: this.locale, theme: this.theme })
    },
    setTheme(theme: UserTheme) {
      this.theme = theme
      savePreferences({ locale: this.locale, theme: this.theme })
    },
    toggleTheme() {
      this.setTheme(this.theme === 'dark' ? 'light' : 'dark')
    },
  },
})
