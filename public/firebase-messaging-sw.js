self.getPositiveNotificationId = (value) => {
  const parsed = typeof value === 'number' ? value : Number(String(value || '').trim())
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

self.getChatNotificationTarget = (notificationData) => {
  const firebaseData = notificationData?.FCM_MSG?.data
  const data = firebaseData && typeof firebaseData === 'object' ? firebaseData : notificationData || {}
  const chatId = self.getPositiveNotificationId(data.chat_id ?? data.chatId)

  if (!chatId) {
    return null
  }

  return {
    chatId,
    messageId: self.getPositiveNotificationId(data.message_id ?? data.messageId),
  }
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  event.waitUntil((async () => {
    const chatTarget = self.getChatNotificationTarget(event.notification.data)
    const clientList = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    })

    const sameOriginClients = clientList.filter((client) => {
      try {
        const url = new URL(client.url)
        return url.origin === self.location.origin
      } catch {
        return false
      }
    })

    const dashboardClient = sameOriginClients.find((client) => {
      try {
        const url = new URL(client.url)
        return url.pathname === '/dashboard' || url.pathname.startsWith('/dashboard/') || url.pathname === '/admin' || url.pathname.startsWith('/admin/')
      } catch {
        return false
      }
    })

    const targetClient = dashboardClient || sameOriginClients[0]

    if (targetClient) {
      try {
        await targetClient.focus()

        if ('postMessage' in targetClient) {
          targetClient.postMessage(chatTarget
            ? { type: 'OPEN_CHAT_MESSAGE', ...chatTarget }
            : { type: 'OPEN_NOTIFICATIONS_BELL' })
        }

        return
      } catch {
        // Ignore focus errors and fall through to window opening.
      }
    }

    const workerBasePath = self.location.pathname.replace(/\/firebase-messaging-sw\.js.*$/, '')
    const workerBaseUrl = `${self.location.origin}${workerBasePath.replace(/\/$/, '')}/`
    const targetPath = chatTarget
      ? `chats?chat=${chatTarget.chatId}${chatTarget.messageId ? `&message=${chatTarget.messageId}` : ''}`
      : 'dashboard?openNotifications=1'
    const targetUrl = new URL(targetPath, workerBaseUrl)
    await clients.openWindow(targetUrl.toString())
  })())
})

const configParams = new URL(self.location.href).searchParams
const firebaseConfig = {
  apiKey: configParams.get('apiKey') || '',
  authDomain: configParams.get('authDomain') || '',
  projectId: configParams.get('projectId') || '',
  storageBucket: configParams.get('storageBucket') || '',
  messagingSenderId: configParams.get('messagingSenderId') || '',
  appId: configParams.get('appId') || '',
  measurementId: configParams.get('measurementId') || '',
}

const hasRequiredConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId,
)

if (!hasRequiredConfig) {
  console.warn('[FCM SW] Firebase config missing. Messaging worker will not initialize.')
} else {
  importScripts(
    'https://www.gstatic.com/firebasejs/12.17.1/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/12.17.1/firebase-messaging-compat.js',
  )

  self.firebase = self.firebase || {}
  self.firebase.initializeApp(firebaseConfig)

  const messaging = self.firebase.messaging()

  messaging.onBackgroundMessage((payload) => {
    const data = payload?.data || {}
    const hasNotification = Boolean(payload?.notification)

    if (hasNotification) {
      return
    }

    const title = typeof data.title === 'string' && data.title.trim() ? data.title : 'إشعار جديد'
    const body = typeof data.body === 'string' && data.body.trim() ? data.body : undefined

    if (!title) {
      return
    }

    self.registration.showNotification(title, {
      body,
      tag: data.message_id ? `chat-message-${data.message_id}` : 'fcm-data-message',
      data: {
        chat_id: data.chat_id,
        message_id: data.message_id,
        type: data.chat_id ? 'OPEN_CHAT_MESSAGE' : 'OPEN_NOTIFICATIONS_BELL',
      },
    })
  })
}
