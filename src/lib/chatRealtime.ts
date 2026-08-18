import type {
  Chat,
  ChatUpdatedEvent,
  ChatUser,
  MessagesDeliveredEvent,
  MessagesReadEvent,
  NewMessageEvent,
  TypingEvent,
} from '@/types/chat'
import { getEcho, onEchoDisconnected } from '@/lib/echo'

export interface RealtimeSubscription {
  chatId: number
  channelName: string
  type: Chat['type']
}

export interface ChatRealtimeHandlers {
  onChatUpdated: (event: ChatUpdatedEvent) => void
  onError: (chatId: number, error: unknown) => void
  onHere: (chatId: number, members: ChatUser[]) => void
  onJoining: (chatId: number, member: ChatUser) => void
  onLeaving: (chatId: number, member: ChatUser) => void
  onMessagesDelivered: (event: MessagesDeliveredEvent) => void
  onMessagesRead: (event: MessagesReadEvent) => void
  onNewMessage: (event: NewMessageEvent) => void
  onTyping: (event: TypingEvent) => void
}

const subscriptions = new Map<number, RealtimeSubscription>()
const registryListeners = new Set<(items: RealtimeSubscription[]) => void>()

function isRecord (value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

/**
 * Presence payloads come from the websocket/backend and must not be trusted.
 *
 * Supported shapes:
 *
 * 1. Direct user:
 *    { id: 1, name: '...' }
 *
 * 2. Presence member:
 *    { id: 1, info: { id: 1, name: '...' } }
 *
 * Invalid values such as true, false, null or strings are ignored.
 */
function normalizePresenceMember (member: unknown): ChatUser | null {
  if (!isRecord(member)) {
    return null
  }

  const info = isRecord(member.info)
    ? member.info
    : member

  const rawId = member.id ?? info.id

  let id: number

  if (typeof rawId === 'number') {
    id = rawId
  } else if (
    typeof rawId === 'string' &&
    rawId.trim() !== ''
  ) {
    id = Number(rawId)
  } else {
    return null
  }

  if (!Number.isFinite(id)) {
    return null
  }

  return {
    ...info,
    id,
  } as ChatUser
}

function emitRegistry () {
  const items = [...subscriptions.values()]

  for (const listener of registryListeners) {
    listener(items)
  }
}

function removeSubscription (chatId: number) {
  if (subscriptions.delete(chatId)) {
    emitRegistry()
  }
}

function listenToChatEvents (
  channel: ReturnType<NonNullable<ReturnType<typeof getEcho>>['private']>,
  handlers: ChatRealtimeHandlers,
) {
  channel
    .listen('.message.new', handlers.onNewMessage)
    .listen('.messages.read', handlers.onMessagesRead)
    .listen('.messages.delivered', handlers.onMessagesDelivered)
    .listen('.user.typing', handlers.onTyping)
}

export function subscribeToChat (
  chat: Chat,
  handlers: ChatRealtimeHandlers,
) {
  if (subscriptions.has(chat.id)) {
    return false
  }

  const echo = getEcho()

  if (!echo) {
    return false
  }

  const echoChannelName = `chat.${chat.id}`

  const wireChannelName =
    `${chat.type === 'group' ? 'presence' : 'private'}-${echoChannelName}`

  if (chat.type === 'group') {
    // Echo prefixes presence channels internally,
    // producing presence-chat.{id} on the wire.
    const channel = echo.join(echoChannelName)

    listenToChatEvents(channel, handlers)

    channel
      .listen('.chat.updated', handlers.onChatUpdated)

      .here((members: unknown) => {
        if (!Array.isArray(members)) {
          handlers.onHere(chat.id, [])
          return
        }

        const normalizedMembers = members
          .map(member => normalizePresenceMember(member))
          .filter(
            (member): member is ChatUser =>
              member !== null,
          )

        handlers.onHere(
          chat.id,
          normalizedMembers,
        )
      })

      .joining((member: unknown) => {
        const normalizedMember =
          normalizePresenceMember(member)

        if (!normalizedMember) {
          return
        }

        handlers.onJoining(
          chat.id,
          normalizedMember,
        )
      })

      .leaving((member: unknown) => {
        const normalizedMember =
          normalizePresenceMember(member)

        if (!normalizedMember) {
          return
        }

        handlers.onLeaving(
          chat.id,
          normalizedMember,
        )
      })

      .error((error: unknown) => {
        removeSubscription(chat.id)
        handlers.onError(chat.id, error)
      })
  } else {
    const channel = echo.private(echoChannelName)

    listenToChatEvents(channel, handlers)

    channel.error((error: unknown) => {
      removeSubscription(chat.id)
      handlers.onError(chat.id, error)
    })
  }

  subscriptions.set(chat.id, {
    chatId: chat.id,
    channelName: wireChannelName,
    type: chat.type,
  })

  emitRegistry()

  return true
}

export function unsubscribeFromChat (chatId: number) {
  getEcho()?.leave(`chat.${chatId}`)
  removeSubscription(chatId)
}

export function unsubscribeFromMissingChats (
  availableChatIds: Set<number>,
) {
  for (const chatId of subscriptions.keys()) {
    if (!availableChatIds.has(chatId)) {
      unsubscribeFromChat(chatId)
    }
  }
}

export function clearChatSubscriptions (
  leaveChannels = true,
) {
  if (leaveChannels) {
    for (const chatId of subscriptions.keys()) {
      getEcho()?.leave(`chat.${chatId}`)
    }
  }

  subscriptions.clear()
  emitRegistry()
}

export function onSubscriptionRegistryChanged (
  listener: (items: RealtimeSubscription[]) => void,
) {
  registryListeners.add(listener)
  listener([...subscriptions.values()])

  return () => registryListeners.delete(listener)
}

const removeEchoDisconnectedListener =
  onEchoDisconnected(() => {
    clearChatSubscriptions(false)
  })

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    removeEchoDisconnectedListener()
    clearChatSubscriptions()
  })
}