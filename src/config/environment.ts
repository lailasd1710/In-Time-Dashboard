type ReverbTransport = 'ws' | 'xhr_streaming' | 'xhr_polling' | 'sockjs'

const DEFAULT_API_BASE_URL = 'https://ali.ba-tech.tech/api'
const DEFAULT_REVERB_APP_KEY = 'app-key'
const DEFAULT_REVERB_HOST = 'ali.ba-tech.tech'

const normalizeBaseUrl = (value: string) => value.replace(/\/+$/, '')

const parsePort = (value: string | undefined, fallback: number) => {
  const port = Number(value)

  return Number.isInteger(port) && port > 0 && port <= 65_535 ? port : fallback
}

const parseBoolean = (value: string | undefined, fallback: boolean) => {
  if (!value) return fallback

  return value.toLowerCase() === 'true'
}

const isReverbTransport = (value: string): value is ReverbTransport =>
  ['ws', 'xhr_streaming', 'xhr_polling', 'sockjs'].includes(value)

const parseTransports = (value: string | undefined): ReverbTransport[] => {
  const transports = value
    ?.split(',')
    .map((transport) => transport.trim())
    .filter(isReverbTransport)

  return transports?.length ? transports : ['ws']
}

export const environment = {
  apiBaseUrl: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL),
  reverb: {
    appKey: import.meta.env.VITE_REVERB_APP_KEY || DEFAULT_REVERB_APP_KEY,
    host: import.meta.env.VITE_REVERB_HOST || DEFAULT_REVERB_HOST,
    wsPort: parsePort(import.meta.env.VITE_REVERB_WS_PORT, 80),
    wssPort: parsePort(import.meta.env.VITE_REVERB_WSS_PORT, 443),
    forceTLS: parseBoolean(import.meta.env.VITE_REVERB_FORCE_TLS, true),
    enabledTransports: parseTransports(import.meta.env.VITE_REVERB_ENABLED_TRANSPORTS),
  },
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY || '',
  },
} as const
