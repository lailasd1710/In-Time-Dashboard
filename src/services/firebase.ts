import { initializeApp, getApps, getApp } from 'firebase/app'
import {
  deleteToken,
  getToken,
  getMessaging,
  isSupported as firebaseIsSupported,
  onMessage,
  type MessagePayload,
} from 'firebase/messaging'
import { registerFcmToken } from '@/api'
import { environment } from '@/config/environment'

const firebaseConfig = {
  apiKey: environment.firebase.apiKey,
  authDomain: environment.firebase.authDomain,
  projectId: environment.firebase.projectId,
  storageBucket: environment.firebase.storageBucket,
  messagingSenderId: environment.firebase.messagingSenderId,
  appId: environment.firebase.appId,
  measurementId: environment.firebase.measurementId,
}

const hasRequiredBrowserSupport = () => {
  if (typeof window === 'undefined') {
    return false
  }

  const host = window.location.hostname
  const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '::1'

  if (!window.isSecureContext && !isLocalhost) {
    return false
  }

  if (!('serviceWorker' in navigator)) return false
  if (!('PushManager' in window)) return false
  if (!('Notification' in window)) return false
  if (!('fetch' in window)) return false
  if (!('indexedDB' in window)) return false
  if (typeof ServiceWorkerRegistration !== 'undefined' && !('showNotification' in ServiceWorkerRegistration.prototype)) {
    return false
  }
  if (typeof PushSubscription !== 'undefined' && !('getKey' in PushSubscription.prototype)) {
    return false
  }

  return true
}

export const getFcmRuntimeDiagnostics = () => {
  if (typeof window === 'undefined') {
    return {
      secureContext: false,
      protocol: '',
      hostname: '',
      cookieEnabled: false,
      indexedDBPresent: false,
      indexedDBOpenable: false,
      serviceWorker: false,
      pushManager: false,
      notification: false,
      fetch: false,
      serviceWorkerRegistrationShowNotification: false,
      pushSubscriptionGetKey: false,
      firebaseIsSupported: false,
      firebaseIsSupportedError: 'window is undefined',
    }
  }

  return {
    secureContext: !!window.isSecureContext,
    protocol: window.location.protocol,
    hostname: window.location.hostname,
    cookieEnabled: navigator.cookieEnabled,
    indexedDBPresent: !!window.indexedDB,
    serviceWorker: 'serviceWorker' in navigator,
    pushManager: 'PushManager' in window,
    notification: 'Notification' in window,
    fetch: 'fetch' in window,
    serviceWorkerRegistrationShowNotification: !!(typeof ServiceWorkerRegistration !== 'undefined' && 'showNotification' in ServiceWorkerRegistration.prototype),
    pushSubscriptionGetKey: !!(typeof PushSubscription !== 'undefined' && 'getKey' in PushSubscription.prototype),
  }
}

export const isFcmSupported = async (): Promise<boolean> => {
  try {
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.messagingSenderId) {
      return false
    }

    if (!hasRequiredBrowserSupport()) {
      return false
    }

    const supported = await firebaseIsSupported()
    return Boolean(supported)
  } catch (error) {
    if (import.meta.env.DEV) {
      console.warn('[FCM Diagnostic] Firebase Messaging support check failed.', error)
    }
    return false
  }
}

export const getNotificationPermissionStatus = (): NotificationPermission | 'unsupported' => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }

  return Notification.permission
}

export type BrowserNotificationEnableResult =
  | { status: 'enabled' }
  | { status: 'denied' }
  | { status: 'unsupported' }
  | { status: 'misconfigured' }
  | { status: 'service-worker-failed' }
  | { status: 'token-failed' }
  | { status: 'backend-registration-failed' }
  | { status: 'not-permitted' }

let browserNotificationEnablePromise: Promise<BrowserNotificationEnableResult> | null = null

const registerCurrentBrowserWithBackend = async (): Promise<BrowserNotificationEnableResult> => {
  console.info('[FCM] permission granted')

  const serviceWorkerRegistration = await registerFcmServiceWorker()
  if (!serviceWorkerRegistration) {
    console.warn('[FCM] service worker registration failed')
    return { status: 'service-worker-failed' }
  }

  console.info('[FCM] service worker registered')

  const messaging = await getFirebaseMessaging()
  if (!messaging) {
    console.warn('[FCM] messaging initialization failed')
    return { status: 'misconfigured' }
  }

  console.info('[FCM] messaging initialized')

  try {
    // Compatibility bridge: the backend currently stores a single legacy FCM registration token.
    const token = await getToken(messaging, {
      vapidKey: firebaseVapidKey,
      serviceWorkerRegistration,
    })

    if (!token || !token.trim()) {
      console.warn('[FCM] token received: false')
      return { status: 'token-failed' }
    }

    console.info('[FCM] token received: true')
    console.info('[FCM] registering token with backend')

    const backendResponse = await registerFcmToken(token)
    if (!backendResponse || backendResponse.success !== true) {
      console.warn('[FCM] backend registration failed')
      return { status: 'backend-registration-failed' }
    }

    console.info('[FCM] backend registration succeeded')
    return { status: 'enabled' }
  } catch (error) {
    console.warn('[FCM] backend registration failed', error instanceof Error ? error.message : 'unknown')
    return { status: 'backend-registration-failed' }
  }
}

export const enableBrowserNotifications = async (): Promise<BrowserNotificationEnableResult> => {
  if (browserNotificationEnablePromise) {
    return browserNotificationEnablePromise
  }

  browserNotificationEnablePromise = (async (): Promise<BrowserNotificationEnableResult> => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return { status: 'unsupported' }
    }

    const supported = await isFcmSupported()
    if (!supported) {
      return { status: 'unsupported' }
    }

    const currentPermission = getNotificationPermissionStatus()
    if (currentPermission === 'denied') {
      console.info('[FCM] permission denied')
      return { status: 'denied' }
    }

    if (currentPermission === 'default') {
      console.info('[FCM] permission requested')
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        console.info('[FCM] permission denied after request')
        return { status: 'denied' }
      }
    }

    if (Notification.permission !== 'granted') {
      console.info('[FCM] permission not granted')
      return { status: 'denied' }
    }

    return registerCurrentBrowserWithBackend()
  })()

  try {
    return await browserNotificationEnablePromise
  } finally {
    browserNotificationEnablePromise = null
  }
}

export const registerBrowserNotificationsIfPermitted = async (): Promise<BrowserNotificationEnableResult> => {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { status: 'unsupported' }
  }

  if (Notification.permission !== 'granted') {
    return { status: 'not-permitted' }
  }

  return registerCurrentBrowserWithBackend()
}

export const deleteLocalFcmRegistration = async (): Promise<boolean> => {
  try {
    if (typeof window === 'undefined') {
      return false
    }

    const supported = await isFcmSupported()
    if (!supported) {
      return false
    }

    const messaging = await getFirebaseMessaging()
    if (!messaging) {
      return false
    }

    // Compatibility bridge: current backend stores a single legacy FCM token, so local cleanup is limited to Firebase itself.
    await deleteToken(messaging)
    return true
  } catch {
    return false
  }
}

export const getFirebaseApp = () => {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.messagingSenderId) {
    return null
  }

  try {
    return getApps().length ? getApp() : initializeApp(firebaseConfig)
  } catch {
    return getApps().length ? getApp() : null
  }
}

export const getFirebaseMessaging = async () => {
  const app = getFirebaseApp()
  if (!app) {
    return null
  }

  try {
    const supported = await isFcmSupported()
    if (!supported) {
      return null
    }

    return getMessaging(app)
  } catch {
    return null
  }
}

export const subscribeToForegroundMessages = async (
  callback: (payload: MessagePayload) => void | Promise<void>,
): Promise<(() => void) | null> => {
  try {
    const supported = await isFcmSupported()
    if (!supported) {
      return null
    }

    const messaging = await getFirebaseMessaging()
    if (!messaging) {
      return null
    }

    return onMessage(messaging, callback)
  } catch {
    return null
  }
}

export const registerFcmServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null
  }

  const hasBaseConfig = Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId,
  )

  if (!hasBaseConfig) {
    return null
  }

  try {
    const baseUrl = import.meta.env.BASE_URL || '/'
    const serviceWorkerUrl = new URL('firebase-messaging-sw.js', window.location.origin + baseUrl)
    const params = new URLSearchParams({
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    })

    if (firebaseConfig.measurementId) {
      params.set('measurementId', firebaseConfig.measurementId)
    }

    serviceWorkerUrl.search = params.toString()

    const scope = baseUrl === '/' ? '/' : baseUrl

    return await navigator.serviceWorker.register(serviceWorkerUrl.toString(), { scope })
  } catch {
    return null
  }
}

export const firebaseWebConfig = firebaseConfig
export const firebaseVapidKey = environment.firebase.vapidKey
