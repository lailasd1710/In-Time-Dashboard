import { createI18n } from 'vue-i18n'
import ar from '@/locales/ar'
import en from '@/locales/en'

const STORAGE_KEY = 'in-time-dashboard-user-preferences'

function getSavedLocale (): 'ar' | 'en' {
  if (typeof window === 'undefined') return 'ar'

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data?.locale === 'ar' || data?.locale === 'en') return data.locale
  } catch {
    // Ignore invalid stored preferences.
  }

  return 'ar'
}

export default createI18n({
  legacy: false,
  locale: getSavedLocale(),
  fallbackLocale: 'en',
  messages: { ar, en },
})
