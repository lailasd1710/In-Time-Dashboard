import { defineStore } from 'pinia'
import {
  getNotificationsUnreadCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationItem,
  type NotificationPage,
} from '@/api'
import { translate } from '@/utils/translate'

const POLLING_INTERVAL_MS = 60_000

const sortNotifications = (items: NotificationItem[]) => [...items].sort((left, right) => {
  const leftTime = left.created_at ? Date.parse(left.created_at) : 0
  const rightTime = right.created_at ? Date.parse(right.created_at) : 0

  return rightTime - leftTime || right.id - left.id
})

const mergeNotificationItems = (existing: NotificationItem[], incoming: NotificationItem[]) => {
  const byId = new Map<number, NotificationItem>()

  for (const item of [...existing, ...incoming]) {
    byId.set(item.id, item)
  }

  return sortNotifications([...byId.values()])
}

interface NotificationsState {
  items: NotificationItem[]
  unreadCount: number
  currentPage: number
  lastPage: number
  total: number
  isInitialLoading: boolean
  isLoadingMore: boolean
  isRefreshing: boolean
  isMarkingAllRead: boolean
  loading: boolean
  error: string | null
  pollingTimer: ReturnType<typeof setInterval> | null
  markingReadIds: number[]
  requestGeneration: number
  lastSyncAt: number
}

export const useNotificationsStore = defineStore('notifications', {
  state: (): NotificationsState => ({
    items: [],
    unreadCount: 0,
    currentPage: 0,
    lastPage: 0,
    total: 0,
    isInitialLoading: false,
    isLoadingMore: false,
    isRefreshing: false,
    isMarkingAllRead: false,
    loading: false,
    error: null,
    pollingTimer: null,
    markingReadIds: [],
    requestGeneration: 0,
    lastSyncAt: 0,
  }),

  actions: {
    syncLoadingState () {
      this.loading = this.isInitialLoading
        || this.isRefreshing
        || this.isLoadingMore
        || this.isMarkingAllRead
    },

    async refreshUnreadCount () {
      const generation = this.requestGeneration

      try {
        const response = await getNotificationsUnreadCount()

        if (generation !== this.requestGeneration) {
          return
        }

        const dataCount = typeof response.data === 'number'
          ? response.data
          : response.data && typeof response.data === 'object' && 'unread_count' in response.data
            ? response.data.unread_count
            : response.data && typeof response.data === 'object' && 'count' in response.data
              ? response.data.count
              : undefined

        const count = response.unread_count ?? response.count ?? dataCount ?? 0
        this.unreadCount = Math.max(0, Number(count) || 0)
      } catch (error) {
        if (generation !== this.requestGeneration) {
          return
        }

      this.error = error instanceof Error ? error.message : translate('system.notificationsLoad')
      }
    },

    async fetchUnreadCount () {
      return this.refreshUnreadCount()
    },

    async fetchFirstPage (mode: 'initial' | 'refresh' = 'initial') {
      if (this.isInitialLoading || this.isRefreshing) {
        return null
      }

      const shouldUseInitialLoading = mode === 'initial' && this.currentPage === 0 && this.items.length === 0
      const generation = this.requestGeneration

      this.error = null
      this.isInitialLoading = shouldUseInitialLoading
      this.isRefreshing = !shouldUseInitialLoading
      this.syncLoadingState()

      try {
        const response = await listNotifications(1)

        if (generation !== this.requestGeneration) {
          return response
        }

        this.items = mergeNotificationItems(this.items, response.data)
        this.lastPage = response.meta.last_page
        this.total = response.meta.total

        if (this.currentPage === 0) {
          this.currentPage = 1
        } else {
          this.currentPage = Math.max(this.currentPage, response.meta.current_page)
        }

        return response
      } catch (error) {
      this.error = error instanceof Error ? error.message : translate('system.notificationsLoad')
        throw error
      } finally {
        this.isInitialLoading = false
        this.isRefreshing = false
        this.syncLoadingState()
      }
    },

    async refreshNotifications () {
      return this.fetchFirstPage('refresh')
    },

    async syncNotifications () {
      const now = Date.now()
      if (now - this.lastSyncAt < 500) {
        return Promise.allSettled([
          this.refreshNotifications(),
          this.refreshUnreadCount(),
        ])
      }

      this.lastSyncAt = now
      return Promise.allSettled([
        this.refreshNotifications(),
        this.refreshUnreadCount(),
      ])
    },

    async loadMore () {
      if (this.isLoadingMore || this.currentPage >= this.lastPage || this.lastPage === 0) {
        return null
      }

      const nextPage = this.currentPage + 1
      const generation = this.requestGeneration

      this.isLoadingMore = true
      this.syncLoadingState()
      this.error = null

      try {
        const response = await listNotifications(nextPage)

        if (generation !== this.requestGeneration) {
          return response
        }

        this.items = mergeNotificationItems(this.items, response.data)
        this.currentPage = nextPage
        this.lastPage = response.meta.last_page
        this.total = response.meta.total

        return response
      } catch (error) {
      this.error = error instanceof Error ? error.message : translate('system.notificationsLoad')
        return null
      } finally {
        this.isLoadingMore = false
        this.syncLoadingState()
      }
    },

    async markRead (notificationId: number) {
      const item = this.items.find(notification => notification.id === notificationId)

      if (!item || item.is_read) {
        return true
      }

      if (this.markingReadIds.includes(notificationId)) {
        return false
      }

      const previousIsRead = item.is_read
      const previousReadAt = item.read_at
      const previousUnreadCount = this.unreadCount
      const generation = this.requestGeneration

      this.markingReadIds = [...this.markingReadIds, notificationId]
      this.items = this.items.map(notification => notification.id === notificationId
        ? {
            ...notification,
            is_read: true,
            read_at: notification.read_at ?? new Date().toISOString(),
          }
        : notification)
      this.items = sortNotifications(this.items)
      this.unreadCount = Math.max(0, this.unreadCount - 1)
      this.error = null

      try {
        await markNotificationAsRead(notificationId)

        if (generation !== this.requestGeneration) {
          return false
        }

        return true
      } catch (error) {
        this.items = this.items.map(notification => notification.id === notificationId
          ? {
              ...notification,
              is_read: previousIsRead,
              read_at: previousReadAt,
            }
          : notification)
        this.items = sortNotifications(this.items)
        this.unreadCount = previousUnreadCount

        const status = typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: number }).status)
          : undefined

      this.error = error instanceof Error ? error.message : translate('system.notificationUpdate')

        if (status === 404) {
          await Promise.allSettled([
            this.fetchFirstPage('refresh'),
            this.refreshUnreadCount(),
          ])
        } else {
          await this.refreshUnreadCount()
        }

        return false
      } finally {
        this.markingReadIds = this.markingReadIds.filter(id => id !== notificationId)
      }
    },

    async markAllRead () {
      if (this.isMarkingAllRead) {
        return false
      }

      const generation = this.requestGeneration
      const previousUnreadCount = this.unreadCount
      const previousItems = this.items.map(item => ({ ...item }))

      this.isMarkingAllRead = true
      this.syncLoadingState()
      this.error = null
      this.unreadCount = 0
      this.items = this.items.map(item => ({
        ...item,
        is_read: true,
        read_at: item.read_at ?? new Date().toISOString(),
      }))
      this.items = sortNotifications(this.items)

      try {
        await markAllNotificationsAsRead()

        if (generation !== this.requestGeneration) {
          return false
        }

        await this.refreshUnreadCount()
        return true
      } catch (error) {
        this.unreadCount = previousUnreadCount
        this.items = previousItems
        this.items = sortNotifications(this.items)
      this.error = error instanceof Error ? error.message : translate('system.notificationsUpdate')
        await this.refreshUnreadCount()
        return false
      } finally {
        this.isMarkingAllRead = false
        this.syncLoadingState()
      }
    },

    async markAllAsRead () {
      return this.markAllRead()
    },

    async listNotificationsPage (page = 1): Promise<NotificationPage> {
      const response = await listNotifications(page)
      return response
    },

    startPolling () {
      if (this.pollingTimer) {
        return
      }

      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return
      }

      void this.refreshUnreadCount()
      this.pollingTimer = setInterval(() => {
        void this.refreshUnreadCount()
      }, POLLING_INTERVAL_MS)
    },

    stopPolling () {
      if (this.pollingTimer) {
        clearInterval(this.pollingTimer)
        this.pollingTimer = null
      }
    },

    reset () {
      this.stopPolling()
      this.requestGeneration += 1
      this.lastSyncAt = 0
      this.items = []
      this.unreadCount = 0
      this.currentPage = 0
      this.lastPage = 0
      this.total = 0
      this.isInitialLoading = false
      this.isLoadingMore = false
      this.isRefreshing = false
      this.isMarkingAllRead = false
      this.loading = false
      this.error = null
      this.markingReadIds = []
    },
  },
})
