/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com
 */

// Composables
import { createVuetify } from 'vuetify'
import { ar, en } from 'vuetify/locale'

// Styles
import '@mdi/font/css/materialdesignicons.css'
import '../styles/layers.css'
import 'vuetify/styles'

const STORAGE_KEY = 'in-time-dashboard-user-preferences'

const getSavedTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') {
    return 'light'
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null

    if (data?.theme === 'dark') {
      return 'dark'
    }
  } catch {
    // ignore invalid stored value
  }

  return 'light'
}

const getSavedLocale = (): 'ar' | 'en' => {
  if (typeof window === 'undefined') {
    return 'ar'
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null

    if (data?.locale === 'en') {
      return 'en'
    }
  } catch {
    // ignore invalid stored value
  }

  return 'ar'
}

export default createVuetify({
  locale: {
    locale: getSavedLocale(),
    fallback: 'en',
    messages: {
      ar,
      en,
    },
  },

  theme: {
    defaultTheme: getSavedTheme(),
    themes: {
      light: {
        dark: false,
        colors: {
          // Main layout
          background: '#F4F4F4',
          surface: '#FFFFFF',
          'surface-bright': '#FFFFFF',
          'surface-light': '#F7F7F7',
          'surface-variant': '#E2F7F4',

          // Brand colors from the PDF UI
          primary: '#32C4B7',
          'primary-darken-1': '#23AFA3',
          'primary-lighten-1': '#DDF7F4',

          secondary: '#F6C565',
          'secondary-darken-1': '#E7AE3F',
          'secondary-lighten-1': '#FFF0CD',

          accent: '#2F9FB4',

          // Text
          'on-background': '#111111',
          'on-surface': '#111111',
          'on-primary': '#FFFFFF',
          'on-secondary': '#FFFFFF',

          // Status colors
          error: '#E95788',
          info: '#2F9FB4',
          success: '#32C4B7',
          warning: '#F6C565',

          // Custom helpful tokens
          border: '#E5E5E5',
          muted: '#A7A7A7',
          card: '#FFFFFF',
          sidebar: '#FFFFFF',
          active: '#DDF7F4',
          gold: '#F6C565',
          pink: '#E95788',
          purple: '#8357E8',
          orange: '#FF7A1A',
          cyan: '#19B7CC',
        },
      },

      dark: {
        dark: true,
        colors: {
          // Dark layout using same identity
          background: '#071918',
          surface: '#0E2422',
          'surface-bright': '#163936',
          'surface-light': '#102D2A',
          'surface-variant': '#173D39',

          // Same brand colors, adjusted for dark
          primary: '#32C4B7',
          'primary-darken-1': '#23AFA3',
          'primary-lighten-1': '#6FE1D7',

          secondary: '#F6C565',
          'secondary-darken-1': '#D99B2D',
          'secondary-lighten-1': '#FFD98B',

          accent: '#6EDAE8',

          // Text
          'on-background': '#F2FFFD',
          'on-surface': '#F2FFFD',
          'on-primary': '#062321',
          'on-secondary': '#241A05',

          // Status colors
          error: '#FF6B9B',
          info: '#6EDAE8',
          success: '#32C4B7',
          warning: '#F6C565',

          // Custom helpful tokens
          border: '#244C48',
          muted: '#8EA9A6',
          card: '#0E2422',
          sidebar: '#0B201E',
          active: '#143B37',
          gold: '#F6C565',
          pink: '#FF6B9B',
          purple: '#9A78FF',
          orange: '#FF9A45',
          cyan: '#3FD4E6',
        },
      },
    },
  },
})