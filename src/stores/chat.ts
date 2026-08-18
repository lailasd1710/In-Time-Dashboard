import type {
  Chat,
  ChatMessage,
  ChatUpdatedEvent,
  ChatUser,
  MessagesDeliveredEvent,
  MessagesReadEvent,
  NewMessageEvent,
  TypingEvent,
} from '@/types/chat'
import { defineStore } from 'pinia'
import { chatApi } from '@/api/chat'
import {
  clearChatSubscriptions,
  onSubscriptionRegistryChanged,
  subscribeToChat,
  unsubscribeFromChat,
  unsubscribeFromMissingChats,
} from '@/lib/chatRealtime'
import { onEchoConnected, onEchoDisconnected } from '@/lib/echo'
import { translate } from '@/utils/translate'
import { useAuthStore } from '@/stores/auth'

interface ChatLoadingState {
  chats: boolean
  creatingChat: boolean
  groupActionsByChatId: Record<number, boolean>
  messagesByChatId: Record<number, boolean>
  sendingByChatId: Record<number, boolean>
}

interface ChatStoreState {
  activeChatId: number | null
  chats: Chat[]
  deliveredUsersByMessageId: Record<number, number[]>
  error: string | null
  hasMore: Record<number, boolean>
  loading: boolean
  loadingState: ChatLoadingState
  messagesByChatId: Record<number, ChatMessage[]>
  onlineGroupMembers: Record<number, Record<number, ChatUser>>
  readUsersByMessageId: Record<number, number[]>
  subscribedChannels: Record<number, string>
  typingUsers: Record<number, Record<number, TypingEvent>>
  unreadCounts: Record<number, number>
}

const typingTimers = new Map<string, ReturnType<typeof setTimeout>>()
const typingThrottleTimers = new Map<number, ReturnType<typeof setTimeout>>()
const typingStopDebounceTimers = new Map<number, ReturnType<typeof setTimeout>>()
let removeConnectedListener: (() => void) | null = null
let removeDisconnectedListener: (() => void) | null = null
let removeRegistryListener: (() => void) | null = null
let removeVisibilityListener: (() => void) | null = null

function sortChats (chats: Chat[]) {
  const sortedChats = [...chats]

  // eslint-disable-next-line unicorn/no-array-sort
  return sortedChats.sort((left, right) => {
    const leftTime = left.last_message_at ? Date.parse(left.last_message_at) : 0
    const rightTime = right.last_message_at ? Date.parse(right.last_message_at) : 0

    return rightTime - leftTime || right.id - left.id
  })
}

function mergeMessages (current: ChatMessage[], incoming: ChatMessage[]) {
  const messages = new Map<number, ChatMessage>()

  for (const message of current) {
    messages.set(message.id, message)
  }

  for (const message of incoming) {
    messages.set(message.id, message)
  }

  const sortedMessages = [...messages.values()]

  // eslint-disable-next-line unicorn/no-array-sort
  return sortedMessages.sort((left, right) => left.id - right.id)
}

function toChatMessage (event: NewMessageEvent): ChatMessage {
  return {
    id: event.id,
    chat_id: event.chat_id,
    sender_id: event.sender_id,
    content: event.content,
    created_at: event.created_at,
    sender: event.sender,
    received_count: 0,
    read_count: 0,
  }
}

function resolveErrorMessage (error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  if (typeof error === 'object' && error && 'data' in error) {
    const data = (error as { data?: { message?: string, status?: number } }).data
    return data?.message || `Realtime subscription failed${data?.status ? ` (${data.status})` : ''}`
  }

    return translate('system.chatUnexpected')
}

function clearTypingTimers (chatId?: number) {
  for (const [key, timer] of typingTimers) {
    if (chatId === undefined || key.startsWith(`${chatId}:`)) {
      clearTimeout(timer)
      typingTimers.delete(key)
    }
  }
}

export const useChatStore = defineStore('chat', {
  state: (): ChatStoreState => ({
    activeChatId: null,
    chats: [],
    deliveredUsersByMessageId: {},
    error: null,
    hasMore: {},
    loading: false,
    loadingState: {
      chats: false,
      creatingChat: false,
      groupActionsByChatId: {},
      messagesByChatId: {},
      sendingByChatId: {},
    },
    messagesByChatId: {},
    onlineGroupMembers: {},
    readUsersByMessageId: {},
    subscribedChannels: {},
    typingUsers: {},
    unreadCounts: {},
  }),

  getters: {
    activeChat: state => state.chats.find(chat => chat.id === state.activeChatId) || null,
    activeMessages: state => state.activeChatId
      ? state.messagesByChatId[state.activeChatId] || []
      : [],
    totalUnreadCount: state => Object.values(state.unreadCounts)
      .reduce((total, count) => total + count, 0),
  },

  actions: {
    beginLoading () {
      this.loading = true
    },

    refreshLoading () {
      this.loading = this.loadingState.chats
        || this.loadingState.creatingChat
        || Object.values(this.loadingState.groupActionsByChatId).some(Boolean)
        || Object.values(this.loadingState.messagesByChatId).some(Boolean)
        || Object.values(this.loadingState.sendingByChatId).some(Boolean)
    },

    bindRealtimeLifecycle () {
      if (!removeConnectedListener) {
        removeConnectedListener = onEchoConnected(() => {
          void this.handleReconnect()
        })
      }

      if (!removeDisconnectedListener) {
        removeDisconnectedListener = onEchoDisconnected(reason => {
          if (reason === 'logout') {
            clearTypingTimers()
            this.$reset()
          }
        })
      }

      if (!removeRegistryListener) {
        removeRegistryListener = onSubscriptionRegistryChanged(items => {
          this.subscribedChannels = Object.fromEntries(
            items.map(item => [item.chatId, item.channelName]),
          )

          const subscribedIds = new Set(items.map(item => item.chatId))
          for (const key of Object.keys(this.onlineGroupMembers)) {
            const chatId = Number(key)
            if (!subscribedIds.has(chatId)) {
              delete this.onlineGroupMembers[chatId]
              delete this.typingUsers[chatId]
              clearTypingTimers(chatId)
            }
          }
        })
      }

      if (!removeVisibilityListener && typeof document !== 'undefined') {
        const handleVisibilityChange = () => {
          if (document.visibilityState === 'visible') {
            void this.markActiveChatAsRead()
          }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        removeVisibilityListener = () => document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    },

    async loadChats () {
      this.bindRealtimeLifecycle()
      this.loadingState.chats = true
      this.beginLoading()
      this.error = null

      try {
        const [allChatsResponse, groupChatsResponse] = await Promise.all([
          chatApi.getChats(),
          chatApi.getGroupChats(),
        ])
        const personalChats = allChatsResponse.data.filter(chat => chat.type === 'personal')
        this.chats = sortChats([...personalChats, ...groupChatsResponse.data])
        this.unreadCounts = Object.fromEntries(
          this.chats.map(chat => [chat.id, chat.unread_count]),
        )

        this.pruneMissingChats(new Set(this.chats.map(chat => chat.id)))
        this.subscribeToAllChats()
      } catch (error) {
        this.error = resolveErrorMessage(error)
      } finally {
        this.loadingState.chats = false
        this.refreshLoading()
      }
    },

    async refreshGroupChats () {
      this.bindRealtimeLifecycle()

      try {
        const response = await chatApi.getGroupChats()
        const personalChats = this.chats.filter(chat => chat.type === 'personal')
        this.chats = sortChats([...personalChats, ...response.data])

        for (const chat of response.data) {
          this.unreadCounts[chat.id] ??= chat.unread_count
        }

        this.pruneMissingChats(new Set(this.chats.map(chat => chat.id)))
        this.subscribeToAllChats()
        return response.data
      } catch (error) {
        this.error = resolveErrorMessage(error)
        return []
      }
    },

    async loadMessages (chatId: number) {
      this.loadingState.messagesByChatId[chatId] = true
      this.beginLoading()
      this.error = null

      try {
        const response = await chatApi.getMessages(chatId)
        this.messagesByChatId[chatId] = mergeMessages(
          this.messagesByChatId[chatId] || [],
          response.data,
        )
        this.hasMore[chatId] = response.has_more
        return this.messagesByChatId[chatId]
      } catch (error) {
        this.error = resolveErrorMessage(error)
        return []
      } finally {
        this.loadingState.messagesByChatId[chatId] = false
        this.refreshLoading()
      }
    },

    async loadMessageContext (chatId: number, messageId: number) {
      const existingMessages = this.messagesByChatId[chatId] || []
      if (existingMessages.some(message => message.id === messageId)) {
        return true
      }

      this.loadingState.messagesByChatId[chatId] = true
      this.beginLoading()
      this.error = null

      try {
        // The messages endpoint treats `before` as exclusive. Adding one asks for
        // the page that ends at the notification's message without a new endpoint.
        const response = await chatApi.getMessages(chatId, { before: messageId + 1 })
        this.messagesByChatId[chatId] = mergeMessages(existingMessages, response.data)
        this.hasMore[chatId] = response.has_more
        return response.data.some(message => message.id === messageId)
      } catch (error) {
        this.error = resolveErrorMessage(error)
        return false
      } finally {
        this.loadingState.messagesByChatId[chatId] = false
        this.refreshLoading()
      }
    },

    async createPersonalChat (receiverId: number, content: string) {
      this.loadingState.creatingChat = true
      this.beginLoading()
      this.error = null

      try {
        const response = await chatApi.createPersonalChat({
          receiver_id: receiverId,
          content,
        })
        const { chat, message } = response.data

        this.chats = sortChats([
          ...this.chats.filter(item => item.id !== chat.id),
          chat,
        ])
        this.unreadCounts[chat.id] = chat.unread_count || 0
        this.subscribeToChat(chat)

        if (message) {
          this.addMessage(message)
        }

        this.setActiveChat(chat.id)
        return chat
      } catch (error) {
        this.error = resolveErrorMessage(error)
        throw error
      } finally {
        this.loadingState.creatingChat = false
        this.refreshLoading()
      }
    },

    async createGroupChat (name: string, memberIds: number[]) {
      const auth = useAuthStore()
      const normalizedName = name.trim()
      const normalizedMemberIds = [...new Set(memberIds)]
        .filter(userId => userId !== auth.user?.id)

      if (!normalizedName || normalizedName.length > 255) {
      throw new Error(translate('system.groupNameValidation'))
      }

      if (normalizedMemberIds.length < 2) {
      throw new Error(translate('chat.twoMembersRequired'))
      }

      this.loadingState.creatingChat = true
      this.beginLoading()
      this.error = null

      try {
        const response = await chatApi.createGroupChat({
          name: normalizedName,
          member_ids: normalizedMemberIds,
        })
        const { chat } = response.data

        this.chats = sortChats([
          ...this.chats.filter(item => item.id !== chat.id),
          chat,
        ])
        this.unreadCounts[chat.id] = chat.unread_count || 0
        this.subscribeToChat(chat)
        this.setActiveChat(chat.id)
        await this.refreshGroupChats()
        return this.chats.find(item => item.id === chat.id) || chat
      } catch (error) {
        this.error = resolveErrorMessage(error)
        throw error
      } finally {
        this.loadingState.creatingChat = false
        this.refreshLoading()
      }
    },

    async runGroupAction (chatId: number, action: () => Promise<unknown>) {
      this.loadingState.groupActionsByChatId[chatId] = true
      this.beginLoading()
      this.error = null

      try {
        await action()
        await this.refreshGroupChats()
      } catch (error) {
        this.error = resolveErrorMessage(error)
        throw error
      } finally {
        this.loadingState.groupActionsByChatId[chatId] = false
        this.refreshLoading()
      }
    },

    async renameGroup (chatId: number, name: string) {
      const normalizedName = name.trim()
      if (!normalizedName || normalizedName.length > 255) {
      throw new Error(translate('system.groupNameValidation'))
      }

      await this.runGroupAction(chatId, () => chatApi.updateGroupName(chatId, {
        name: normalizedName,
      }))
    },

    async addGroupMembers (chatId: number, userIds: number[]) {
      const auth = useAuthStore()
      const normalizedUserIds = [...new Set(userIds)]
        .filter(userId => userId !== auth.user?.id)

      if (normalizedUserIds.length === 0 || normalizedUserIds.length > 10) {
      throw new Error(translate('system.addMembersValidation'))
      }

      await this.runGroupAction(chatId, () => chatApi.addGroupMembers(chatId, {
        user_ids: normalizedUserIds,
      }))
    },

    async removeGroupMember (chatId: number, userId: number) {
      await this.runGroupAction(chatId, () => chatApi.removeGroupMember(chatId, userId))
    },

    async leaveGroup (chatId: number) {
      await this.runGroupAction(chatId, () => chatApi.leaveGroup(chatId))
      this.setActiveChat(null)
    },

    async loadOlderMessages (chatId: number) {
      if (this.loadingState.messagesByChatId[chatId] || this.hasMore[chatId] === false) {
        return []
      }

      const messages = this.messagesByChatId[chatId] || []
      const before = messages[0]?.id
      if (!before) {
        return this.loadMessages(chatId)
      }

      this.loadingState.messagesByChatId[chatId] = true
      this.beginLoading()
      this.error = null

      try {
        const response = await chatApi.getMessages(chatId, { before })
        this.messagesByChatId[chatId] = mergeMessages(messages, response.data)
        this.hasMore[chatId] = response.has_more
        return response.data
      } catch (error) {
        this.error = resolveErrorMessage(error)
        return []
      } finally {
        this.loadingState.messagesByChatId[chatId] = false
        this.refreshLoading()
      }
    },

    async syncMissingMessages (chatId: number) {
      const messages = this.messagesByChatId[chatId] || []
      const after = messages.at(-1)?.id
      if (!after) {
        return this.loadMessages(chatId)
      }

      try {
        const response = await chatApi.getMessages(chatId, { after })
        this.messagesByChatId[chatId] = mergeMessages(messages, response.data)

        for (const message of response.data) {
          this.updateChatFromMessage(message)
        }

        return response.data
      } catch (error) {
        this.error = resolveErrorMessage(error)
        return []
      }
    },

    async sendMessage (chatId: number, content: string) {
      this.loadingState.sendingByChatId[chatId] = true
      this.beginLoading()
      this.error = null

      try {
        const response = await chatApi.sendMessage(chatId, { content })
        this.addMessage(response.data.message)
        return response.data.message
      } catch (error) {
        this.error = resolveErrorMessage(error)
        throw error
      } finally {
        this.loadingState.sendingByChatId[chatId] = false
        this.refreshLoading()
      }
    },

    addMessage (message: ChatMessage) {
      this.messagesByChatId[message.chat_id] = mergeMessages(
        this.messagesByChatId[message.chat_id] || [],
        [message],
      )
      this.updateChatFromMessage(message)
    },

    updateChatFromMessage (message: ChatMessage) {
      this.chats = sortChats(this.chats.map(chat => chat.id === message.chat_id
        ? {
            ...chat,
            last_message: message,
            last_message_at: message.created_at,
          }
        : chat))
    },

    setActiveChat (chatId: number | null) {
      if (chatId === null) {
        this.activeChatId = null
        return
      }

      this.activeChatId = chatId
      this.unreadCounts[chatId] = 0
      const chat = this.chats.find(item => item.id === chatId)
      if (chat) {
        chat.unread_count = 0
      }

      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void this.markActiveChatAsRead()
      }
    },

    async markActiveChatAsRead () {
      if (this.activeChatId === null || typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return
      }

      const chatId = this.activeChatId
      this.unreadCounts[chatId] = 0
      const chat = this.chats.find(item => item.id === chatId)
      if (chat) {
        chat.unread_count = 0
      }

      try {
        await chatApi.markAsRead(chatId)
      } catch (error) {
        this.error = resolveErrorMessage(error)
      }
    },

    async startTyping (chatId: number) {
      const existingTimer = typingThrottleTimers.get(chatId)
      if (existingTimer) {
        return
      }

      typingThrottleTimers.set(chatId, setTimeout(() => {
        typingThrottleTimers.delete(chatId)
      }, 1200))

      try {
        await chatApi.startTyping(chatId)
      } catch (error) {
        this.error = resolveErrorMessage(error)
      }
    },

    async stopTyping (chatId: number) {
      const debounceTimer = typingStopDebounceTimers.get(chatId)
      if (debounceTimer) {
        clearTimeout(debounceTimer)
      }

      const nextTimer = setTimeout(async () => {
        typingStopDebounceTimers.delete(chatId)
        try {
          await chatApi.stopTyping(chatId)
        } catch (error) {
          this.error = resolveErrorMessage(error)
        }
      }, 300)

      typingStopDebounceTimers.set(chatId, nextTimer)
    },

    subscribeToAllChats () {
      for (const chat of this.chats) {
        this.subscribeToChat(chat)
      }
    },

    subscribeToChat (chat: Chat) {
      subscribeToChat(chat, {
        onChatUpdated: event => this.applyChatUpdated(event),
        onError: (chatId, error) => {
          this.error = `Chat ${chatId}: ${resolveErrorMessage(error)}`
        },
        onHere: (chatId, members) => this.setOnlineMembers(chatId, members),
        onJoining: (chatId, member) => this.addOnlineMember(chatId, member),
        onLeaving: (chatId, member) => this.removeOnlineMember(chatId, member.id),
        onMessagesDelivered: event => this.applyDelivered(event),
        onMessagesRead: event => this.applyRead(event),
        onNewMessage: event => this.applyNewMessage(event),
        onTyping: event => this.applyTyping(event),
      })
    },

    async handleReconnect () {
      this.subscribeToAllChats()
      await Promise.allSettled(this.chats.map(chat => this.syncMissingMessages(chat.id)))
    },

    applyNewMessage (event: NewMessageEvent) {
      const message = toChatMessage(event)
      const existing = this.messagesByChatId[event.chat_id] || []
      if (existing.some(item => item.id === message.id)) {
        return
      }

      this.addMessage(message)

      const auth = useAuthStore()
      if (event.sender_id !== auth.user?.id) {
        void chatApi.markAsReceived(event.chat_id).catch(error => {
          this.error = resolveErrorMessage(error)
        })

        const isVisibleChat = this.activeChatId === event.chat_id && typeof document !== 'undefined' && document.visibilityState === 'visible'

        if (isVisibleChat) {
          this.unreadCounts[event.chat_id] = 0
          void chatApi.markAsRead(event.chat_id).catch(error => {
            this.error = resolveErrorMessage(error)
          })
        } else {
          this.unreadCounts[event.chat_id] = (this.unreadCounts[event.chat_id] || 0) + 1
        }

        const chat = this.chats.find(item => item.id === event.chat_id)
        if (chat) {
          chat.unread_count = this.unreadCounts[event.chat_id]
        }
      }
    },

    applyRead (event: MessagesReadEvent) {
      this.applyReceipt(event.message_ids, event.user_id, 'read')
    },

    applyDelivered (event: MessagesDeliveredEvent) {
      this.applyReceipt(event.message_ids, event.user_id, 'delivered')
    },

    applyReceipt (messageIds: number[], userId: number, type: 'read' | 'delivered') {
      const messageIdSet = new Set(messageIds)
      const receiptMap = type === 'read'
        ? this.readUsersByMessageId
        : this.deliveredUsersByMessageId

      for (const [chatId, messages] of Object.entries(this.messagesByChatId)) {
        this.messagesByChatId[Number(chatId)] = messages.map(message => {
          if (!messageIdSet.has(message.id)) {
            return message
          }

          const users = new Set(receiptMap[message.id] || [])
          if (users.has(userId)) {
            return message
          }

          users.add(userId)
          receiptMap[message.id] = [...users]
          const countKey = type === 'read' ? 'read_count' : 'received_count'
          const nextCount = (message[countKey] || 0) + 1

          return {
            ...message,
            [countKey]: message.total_recipients
              ? Math.min(nextCount, message.total_recipients)
              : nextCount,
          }
        })
      }
    },

    applyTyping (event: TypingEvent) {
      const auth = useAuthStore()
      if (event.user_id === auth.user?.id) {
        return
      }

      const key = `${event.chat_id}:${event.user_id}`
      const existingTimer = typingTimers.get(key)
      if (existingTimer) {
        clearTimeout(existingTimer)
        typingTimers.delete(key)
      }

      if (!event.is_typing) {
        if (this.typingUsers[event.chat_id]) {
          delete this.typingUsers[event.chat_id][event.user_id]
        }
        return
      }

      this.typingUsers[event.chat_id] = {
        ...this.typingUsers[event.chat_id],
        [event.user_id]: event,
      }
      typingTimers.set(key, setTimeout(() => {
        if (this.typingUsers[event.chat_id]) {
          delete this.typingUsers[event.chat_id][event.user_id]
        }
        typingTimers.delete(key)
      }, 5000))
    },

    applyChatUpdated (_event: ChatUpdatedEvent) {
      void this.refreshGroupChats()
    },

    setOnlineMembers (chatId: number, members: ChatUser[]) {
      this.onlineGroupMembers[chatId] = Object.fromEntries(
        members.map(member => [member.id, member]),
      )
    },

    addOnlineMember (chatId: number, member: ChatUser) {
      this.onlineGroupMembers[chatId] = {
        ...this.onlineGroupMembers[chatId],
        [member.id]: member,
      }
    },

    removeOnlineMember (chatId: number, userId: number) {
      if (this.onlineGroupMembers[chatId]) {
        delete this.onlineGroupMembers[chatId][userId]
      }
    },

    pruneMissingChats (availableChatIds: Set<number>) {
      unsubscribeFromMissingChats(availableChatIds)

      const knownChatIds = new Set([
        ...Object.keys(this.messagesByChatId).map(Number),
        ...Object.keys(this.hasMore).map(Number),
        ...Object.keys(this.unreadCounts).map(Number),
        ...Object.keys(this.onlineGroupMembers).map(Number),
        ...Object.keys(this.typingUsers).map(Number),
      ])

      for (const chatId of knownChatIds) {
        if (!availableChatIds.has(chatId)) {
          for (const message of this.messagesByChatId[chatId] || []) {
            delete this.readUsersByMessageId[message.id]
            delete this.deliveredUsersByMessageId[message.id]
          }

          delete this.messagesByChatId[chatId]
          delete this.hasMore[chatId]
          delete this.unreadCounts[chatId]
          delete this.onlineGroupMembers[chatId]
          delete this.typingUsers[chatId]
          delete this.loadingState.messagesByChatId[chatId]
          delete this.loadingState.sendingByChatId[chatId]
          delete this.loadingState.groupActionsByChatId[chatId]
          clearTypingTimers(chatId)
        }
      }

      if (this.activeChatId !== null && !availableChatIds.has(this.activeChatId)) {
        this.activeChatId = null
      }
    },

    unsubscribeFromChat (chatId: number) {
      unsubscribeFromChat(chatId)
      delete this.onlineGroupMembers[chatId]
      delete this.typingUsers[chatId]
      clearTypingTimers(chatId)
    },

    reset () {
      clearChatSubscriptions()
      clearTypingTimers()
      for (const timer of typingStopDebounceTimers.values()) {
        clearTimeout(timer)
      }
      for (const timer of typingThrottleTimers.values()) {
        clearTimeout(timer)
      }
      typingStopDebounceTimers.clear()
      typingThrottleTimers.clear()
      removeVisibilityListener?.()
      removeVisibilityListener = null
      removeConnectedListener?.()
      removeConnectedListener = null
      removeDisconnectedListener?.()
      removeDisconnectedListener = null
      removeRegistryListener?.()
      removeRegistryListener = null
      this.$reset()
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    removeConnectedListener?.()
    removeDisconnectedListener?.()
    removeRegistryListener?.()
    removeVisibilityListener?.()
    removeConnectedListener = null
    removeDisconnectedListener = null
    removeRegistryListener = null
    clearTypingTimers()
  })
}
