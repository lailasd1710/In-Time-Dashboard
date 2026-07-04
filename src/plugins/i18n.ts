import { createI18n } from 'vue-i18n'

const STORAGE_KEY = 'in-time-dashboard-user-preferences'

const getSavedLocale = (): 'ar' | 'en' => {
  if (typeof window === 'undefined') {
    return 'ar'
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data?.locale === 'ar' || data?.locale === 'en') {
      return data.locale
    }
  } catch {
    // ignore invalid stored value
  }

  return 'ar'
}

const messages = {
  ar: {
    message: {
      hello: 'مرحبا بالعالم',
      welcome: 'أهلاً وسهلاً بك في لوحة التحكم',
      description: 'هذا المشروع يدعم اللغة العربية كلغة أساسية.',
      darkMode: 'الوضع الليلي',
      lightMode: 'الوضع النهاري',
      language: 'اللغة',
    },
  },
  en: {
    message: {
      hello: 'hello world',
      welcome: 'Welcome to the dashboard',
      description: 'This project supports English as a secondary language.',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      language: 'Language',
    },
  },
}

export default createI18n({
  legacy: false,
  locale: getSavedLocale(),
  fallbackLocale: 'en',
  messages,
})
