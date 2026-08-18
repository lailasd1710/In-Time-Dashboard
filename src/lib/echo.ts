import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { environment } from '@/config/environment'

let echo: Echo<'reverb'> | null = null
let echoToken: string | null = null
let lastConnectionError: unknown = null
const connectedListeners = new Set<() => void>()
export type EchoDisconnectReason = 'logout' | 'replace' | 'hmr'
const disconnectedListeners = new Set<(reason: EchoDisconnectReason) => void>()

function notifyListeners (listeners: Set<() => void>) {
  for (const listener of listeners) {
    listener()
  }
}

function createEcho (token: string) {
  const client = new Echo({
    broadcaster: 'reverb',
    key: environment.reverb.appKey,
    Pusher,
    wsHost: environment.reverb.host,
    wsPort: environment.reverb.wsPort,
    wssPort: environment.reverb.wssPort,
    forceTLS: environment.reverb.forceTLS,
    enabledTransports: [...environment.reverb.enabledTransports],
    authEndpoint: `${environment.apiBaseUrl}/broadcasting/auth`,
    auth: {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
  })

  client.connector.pusher.connection.bind('error', (error: unknown) => {
    lastConnectionError = error
    console.error('[Reverb] Connection error:', error)
  })
  client.connector.pusher.connection.bind('connected', () => {
    notifyListeners(connectedListeners)
  })

  return client
}

export function syncEchoConnection (token: string | null) {
  if (!token) {
    disconnectEcho('logout')
    return null
  }

  if (echo && echoToken === token) {
    return echo
  }

  disconnectEcho('replace')
  lastConnectionError = null
  echo = createEcho(token)
  echoToken = token

  return echo
}

export function getEcho () {
  return echo
}

export function getLastEchoConnectionError () {
  return lastConnectionError
}

export function onEchoConnected (listener: () => void) {
  connectedListeners.add(listener)

  return () => connectedListeners.delete(listener)
}

export function onEchoDisconnected (listener: (reason: EchoDisconnectReason) => void) {
  disconnectedListeners.add(listener)

  return () => disconnectedListeners.delete(listener)
}

export function disconnectEcho (reason: EchoDisconnectReason = 'logout') {
  const hadEcho = !!echo
  echo?.disconnect()
  echo = null
  echoToken = null

  if (hadEcho) {
    for (const listener of disconnectedListeners) {
      listener(reason)
    }
  }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => disconnectEcho('hmr'))
}
