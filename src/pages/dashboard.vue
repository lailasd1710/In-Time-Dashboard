<template>
  <v-layout class="dashboard-shell">
    <v-navigation-drawer
      v-model="drawer"
      width="292"
      class="dashboard-sidebar"
      elevation="0"
    >
      <div class="sidebar-brand">
        <v-img
          src="@/assets/file_00000000b8087243978b6f76de363e5f.png"
          alt="In Time"
          width="132"
        />
      </div>

      <v-list nav class="sidebar-nav">
        <v-list-item
          v-for="item in navItems"
          :key="item.title"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          :exact="item.exact"
          :active="isNavActive(item.match)"
          rounded="xl"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main class="dashboard-main">
      <header class="topbar">
        <div>
          <p>{{ t('dashboard.label') }}</p>
          <h1>{{ pageTitle }}</h1>
        </div>

        <div class="topbar-actions">
          <v-btn
            icon
            variant="text"
            :aria-label="t('dashboard.toggleMenu')"
            @click="drawer = !drawer"
          >
            <v-icon>mdi-menu</v-icon>
          </v-btn>

          <v-menu
            v-model="notificationsMenu"
            :close-on-content-click="false"
            location="bottom end"
            @update:model-value="handleNotificationsMenuToggle"
          >
            <template #activator="{ props }">
              <v-badge
                :content="notifications.unreadCount > 99 ? '99+' : notifications.unreadCount"
                :model-value="notifications.unreadCount > 0"
                color="error"
              >
                <v-btn
                  icon
                  variant="tonal"
                  color="primary"
                  :aria-label="t('notifications.title')"
                  v-bind="props"
                >
                  <v-icon>mdi-bell-outline</v-icon>
                </v-btn>
              </v-badge>
            </template>

            <v-card class="notifications-menu" width="430" elevation="12">
              <div class="notifications-head">
                <div class="notifications-heading">
                  <div class="notifications-heading-icon">
                    <v-icon size="21">mdi-bell-outline</v-icon>
                  </div>

                  <div>
                    <div class="notifications-heading-row">
                      <h3>{{ t('notifications.title') }}</h3>
                      <span v-if="notifications.unreadCount > 0" class="notifications-count">
                        {{ notifications.unreadCount > 99 ? '99+' : notifications.unreadCount }}
                      </span>
                    </div>
                    <p>{{ t('notifications.description') }}</p>
                  </div>
                </div>

                <div class="notifications-header-actions">
                  <v-btn
                    :aria-label="t('notifications.refresh')"
                    color="primary"
                    icon="mdi-refresh"
                    size="small"
                    variant="text"
                    :loading="notifications.isInitialLoading || notifications.isRefreshing"
                    @click.stop="refreshNotifications"
                  />

                  <v-btn
                    v-if="notifications.unreadCount > 0"
                    class="mark-all-read-btn"
                    variant="text"
                    size="small"
                    color="primary"
                    :loading="notifications.isMarkingAllRead"
                    :disabled="notifications.isMarkingAllRead || notifications.unreadCount === 0"
                    @click.stop="markAllNotificationsRead"
                  >
                    <v-icon start size="16">mdi-check-all</v-icon>
                    {{ t('notifications.markAllRead') }}
                  </v-btn>
                </div>
              </div>

              <v-card-text v-if="showBrowserNotificationPanel" class="browser-notification-panel">
                <div class="browser-notification-box" :class="`browser-notification-box--${browserNotificationAlertType}`">
                  <div class="browser-notification-icon">
                    <v-icon size="20">
                      {{ browserNotificationAlertType === 'success'
                        ? 'mdi-check-circle-outline'
                        : browserNotificationAlertType === 'error'
                          ? 'mdi-alert-circle-outline'
                          : browserNotificationAlertType === 'warning'
                            ? 'mdi-alert-outline'
                            : 'mdi-information-outline' }}
                    </v-icon>
                  </div>

                  <div class="browser-notification-content">
                    <p>{{ browserNotificationStatusMessage }}</p>

                    <v-btn
                      v-if="browserNotificationCanRequest"
                      class="enable-browser-notifications-btn"
                      color="primary"
                      variant="text"
                      size="small"
                      :loading="browserNotificationState === 'loading'"
                      :disabled="browserNotificationState === 'loading'"
                      @click.stop="handleEnableBrowserNotifications"
                    >
                      {{ t('notifications.enableBrowser') }}
                      <v-icon end size="16">mdi-arrow-left</v-icon>
                    </v-btn>
                  </div>
                </div>
              </v-card-text>

              <div class="notifications-section-label">
                <span>{{ t('notifications.latest') }}</span>
                <span v-if="notifications.items.length > 0">
                  {{ t('notifications.count', { shown: notifications.items.length, total: notifications.total }) }}
                </span>
              </div>

              <v-card-text class="notifications-panel">
                <div
                  v-if="notifications.isInitialLoading && notifications.items.length === 0"
                  class="notifications-empty-state"
                >
                  <div class="notifications-empty-icon">
                    <v-progress-circular indeterminate size="26" width="2" color="primary" />
                  </div>
                  <p>{{ t('notifications.loading') }}</p>
                </div>

                <v-alert
                  v-else-if="notifications.error && notifications.items.length === 0"
                  type="error"
                  variant="tonal"
                  density="compact"
                  class="notifications-error"
                >
                  {{ notifications.error }}
                  <v-btn
                    size="small"
                    variant="text"
                    color="primary"
                    class="mt-2"
                    @click.stop="handleNotificationsMenuToggle(true)"
                  >
                    {{ t('common.retry') }}
                  </v-btn>
                </v-alert>

                <div v-else-if="notifications.items.length === 0" class="notifications-empty-state">
                  <div class="notifications-empty-icon">
                    <v-icon size="28" color="primary">mdi-bell-sleep-outline</v-icon>
                  </div>
                  <strong>{{ t('notifications.emptyTitle') }}</strong>
                  <p>{{ t('notifications.emptyDescription') }}</p>
                </div>

                <v-list v-else class="notifications-list">
                  <v-list-item
                    v-for="notification in notifications.items"
                    :key="notification.id"
                    class="notification-item"
                    :class="{
                      'notification-item--loading': openingNotificationId === notification.id,
                      'notification-item--unread': !notification.is_read,
                    }"
                    :disabled="openingNotificationId === notification.id"
                    @click="handleNotificationClick(notification)"
                  >
                    <template #prepend>
                      <div
                        class="notification-icon-wrap"
                        :class="{ 'notification-icon-wrap--unread': !notification.is_read }"
                      >
                        <v-icon size="19">
                          {{ getNotificationIcon(notification) }}
                        </v-icon>
                      </div>
                    </template>

                    <div class="notification-content">
                      <div class="notification-top-row">
                        <v-list-item-title class="notification-title">
                          {{ notification.title || t('notifications.notification') }}
                        </v-list-item-title>

                        <div
                          class="notification-date"
                          :title="formatNotificationFullDate(notification.created_at)"
                        >
                          {{ formatNotificationDate(notification.created_at) }}
                        </div>
                      </div>

                      <v-list-item-subtitle class="notification-body">
                        {{ notification.body || t('common.noDescription') }}
                      </v-list-item-subtitle>

                      <div class="notification-meta-row">
                        <div v-if="!notification.is_read" class="notification-unread-label">
                          <span class="notification-unread-dot"></span>
                          {{ t('notifications.new') }}
                        </div>

                        <span v-else class="notification-read-label">
                          <v-icon size="14">mdi-check</v-icon>
                          {{ t('notifications.read') }}
                        </span>

                        <span v-if="resolveNotificationRoute(notification)" class="notification-open-label">
                          {{ notification.type === 'new_message' ? t('notifications.openChat') : t('notifications.viewDetails') }}
                          <v-progress-circular
                            v-if="openingNotificationId === notification.id"
                            indeterminate
                            size="13"
                            width="2"
                          />
                          <v-icon v-else size="15">mdi-arrow-left</v-icon>
                        </span>
                      </div>
                    </div>
                  </v-list-item>
                </v-list>
              </v-card-text>

              <v-card-actions
                v-if="notifications.currentPage < notifications.lastPage"
                class="notifications-footer-actions"
              >
                <v-btn
                  class="load-more-notifications-btn"
                  block
                  color="primary"
                  variant="text"
                  :loading="notifications.isLoadingMore"
                  :disabled="notifications.isLoadingMore"
                  @click.stop="handleLoadMore"
                >
                  {{ t('notifications.loadMore') }}
                  <v-icon end size="18">mdi-chevron-down</v-icon>
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-menu>

          <LanguageSwitcher />

          <v-btn
            icon
            variant="tonal"
            color="secondary"
            :aria-label="appStore.isDark ? t('common.lightMode') : t('common.darkMode')"
            @click="appStore.toggleTheme()"
          >
            <v-icon>{{ appStore.isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
          </v-btn>

          <v-menu v-model="profileMenu" location="bottom end">
            <template #activator="{ props }">
              <v-btn class="profile-btn" variant="flat" v-bind="props">
                <v-avatar color="primary" size="34">{{ avatarLabel }}</v-avatar>
                <span>{{ auth.user?.full_name || t('common.account') }}</span>
                <v-icon size="18">mdi-chevron-down</v-icon>
              </v-btn>
            </template>

            <v-card class="profile-menu" width="290" elevation="10">
              <v-card-text>
                <strong>{{ auth.user?.full_name || t('common.user') }}</strong>
                <p>{{ auth.user?.email || t('common.unavailable') }}</p>
                <p>{{ auth.user?.role || t('common.unspecified') }}</p>
              </v-card-text>
              <v-divider />
              <v-card-actions>
                <v-btn color="error" variant="text" @click="logout">
                  {{ t('common.logout') }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-menu>
        </div>
      </header>

      <section class="content-wrap">
        <router-view />
      </section>
    </v-main>
  </v-layout>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { NotificationItem } from '@/api'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useNotificationsStore } from '@/stores/notifications'
import {
  deleteLocalFcmRegistration,
  enableBrowserNotifications,
  getNotificationPermissionStatus,
  registerBrowserNotificationsIfPermitted,
  subscribeToForegroundMessages,
} from '@/services/firebase'
import { resolveNotificationRoute } from '@/utils/notificationRouteResolver'

let visibilityHandler: (() => void) | null = null
let focusHandler: (() => void) | null = null
let foregroundMessageUnsubscribe: (() => void) | null = null
let serviceWorkerMessageHandler: ((event: MessageEvent) => void) | null = null
let dashboardFcmLifecycleToken = 0

const drawer = ref(true)
const profileMenu = ref(false)
const notificationsMenu = ref(false)
const openingNotificationId = ref<number | null>(null)
const browserNotificationState = ref<'default' | 'granted' | 'denied' | 'unsupported' | 'loading' | 'enabled' | 'service-worker-failed' | 'token-failed' | 'backend-registration-failed' | 'misconfigured' | 'not-permitted'>('default')
const registrationState = ref<'idle' | 'registering' | 'registered' | 'failed'>('idle')
const auth = useAuthStore()
const appStore = useAppStore()
const notifications = useNotificationsStore()
const router = useRouter()
const route = useRoute()
const { t } = useI18n()

const navItems = computed(() => [
  { title: t('dashboard.home'), icon: 'mdi-view-dashboard-outline', to: { name: 'DashboardHome' }, exact: true, match: ['DashboardHome'] },
  { title: t('dashboard.users'), icon: 'mdi-account-group-outline', to: { name: 'Users' }, exact: false, match: ['Users', 'UserProfile'] },
  { title: t('dashboard.categories'), icon: 'mdi-shape-outline', to: { name: 'Categories' }, exact: false, match: ['Categories'] },
  { title: t('dashboard.services'), icon: 'mdi-briefcase-outline', to: { name: 'Services' }, exact: false, match: ['Services', 'ServiceDetails'] },
  { title: t('dashboard.chats'), icon: 'mdi-chat-processing-outline', to: { name: 'Chats' }, exact: false, match: ['Chats'] },
  { title: t('dashboard.complaints'), icon: 'mdi-message-alert-outline', to: { name: 'Complaints' }, exact: false, match: ['Complaints', 'ComplaintDetails', 'Penalties', 'PenaltyDetails'] },
  { title: t('dashboard.pendingServices'), icon: 'mdi-clipboard-clock-outline', to: { name: 'PendingVolunteerServices' }, exact: false, match: ['PendingVolunteerServices'] },
  { title: appStore.locale === 'ar' ? 'التقارير' : 'Reports', icon: 'mdi-file-chart-outline', to: { name: 'Reports' }, exact: false, match: ['Reports'] },
  { title: t('dashboard.rewards'), icon: 'mdi-gift-outline', to: { name: 'Rewards' }, exact: false, match: ['Rewards'] },
])

const isNavActive = (names: string[]) => names.includes(String(route.name || ''))

const pageTitle = computed(() => {
  if (route.name === 'Users') return t('dashboard.users')
  if (route.name === 'Categories') return t('dashboard.categories')
  if (route.name === 'Services') return t('dashboard.services')
  if (route.name === 'ServiceDetails') return t('dashboard.serviceDetails')
  if (route.name === 'Complaints') return t('dashboard.complaints')
  if (route.name === 'ComplaintDetails') return t('dashboard.complaintDetails')
  if (route.name === 'Penalties') return t('penalties.title')
  if (route.name === 'PenaltyDetails') return t('penalties.detailsTitle')
  if (route.name === 'PendingVolunteerServices') return t('dashboard.pendingServices')
  if (route.name === 'Chats') return t('dashboard.chats')
  if (route.name === 'Reports') return appStore.locale === 'ar' ? 'التقارير' : 'Reports'
  if (route.name === 'Rewards') return t('dashboard.rewards')
  return t('dashboard.overview')
})

const avatarLabel = computed(() => auth.user?.full_name?.charAt(0).toUpperCase() || t('common.user').charAt(0).toUpperCase())

const browserNotificationCanRequest = computed(() => {
  if (registrationState.value === 'registered') {
    return false
  }

  if (browserNotificationState.value === 'denied' || browserNotificationState.value === 'unsupported') {
    return false
  }

  return true
})

const showBrowserNotificationPanel = computed(() => (
  registrationState.value !== 'registered'
  || browserNotificationState.value !== 'enabled'
))

const browserNotificationAlertType = computed(() => {
  if (browserNotificationState.value === 'enabled') {
    return 'success'
  }

  if (browserNotificationState.value === 'loading' || browserNotificationState.value === 'granted') {
    return 'info'
  }

  if (browserNotificationState.value === 'denied' || browserNotificationState.value === 'service-worker-failed' || browserNotificationState.value === 'token-failed' || browserNotificationState.value === 'backend-registration-failed' || browserNotificationState.value === 'misconfigured') {
    return 'error'
  }

  if (browserNotificationState.value === 'unsupported') {
    return 'warning'
  }

  return 'info'
})

const browserNotificationStatusMessage = computed(() => {
  switch (browserNotificationState.value) {
    case 'default':
      return t('notifications.default')
    case 'granted':
      return t('notifications.granted')
    case 'enabled':
      return t('notifications.enabled')
    case 'denied':
      return t('notifications.denied')
    case 'unsupported':
      return t('notifications.unsupported')
    case 'loading':
      return t('notifications.enabling')
    case 'service-worker-failed':
      return t('notifications.serviceWorkerFailed')
    case 'token-failed':
      return t('notifications.tokenFailed')
    case 'backend-registration-failed':
      return t('notifications.backendFailed')
    case 'misconfigured':
      return t('notifications.misconfigured')
    default:
      return t('notifications.default')
  }
})

const syncBrowserNotificationState = () => {
  const status = getNotificationPermissionStatus()

  if (status === 'unsupported') {
    browserNotificationState.value = 'unsupported'
    return
  }

  if (status === 'denied') {
    browserNotificationState.value = 'denied'
    return
  }

  if (status === 'granted') {
    browserNotificationState.value = registrationState.value === 'registered' ? 'enabled' : 'granted'
    return
  }

  browserNotificationState.value = 'default'
}

const handleEnableBrowserNotifications = async () => {
  registrationState.value = 'registering'
  browserNotificationState.value = 'loading'

  const result = await enableBrowserNotifications()

  if (result.status === 'enabled') {
    registrationState.value = 'registered'
    browserNotificationState.value = 'enabled'
    return
  }

  registrationState.value = 'failed'

  if (result.status === 'denied') {
    syncBrowserNotificationState()
    return
  }

  browserNotificationState.value = result.status
}

const registerBrowserNotificationsIfPermittedQuietly = async () => {
  const lifecycleToken = ++dashboardFcmLifecycleToken

  const result = await registerBrowserNotificationsIfPermitted()

  if (lifecycleToken !== dashboardFcmLifecycleToken) {
    return
  }

  if (result.status === 'enabled') {
    registrationState.value = 'registered'
    browserNotificationState.value = 'enabled'
    return
  }

  registrationState.value = 'failed'

  if (result.status === 'not-permitted') {
    syncBrowserNotificationState()
    return
  }

  browserNotificationState.value = result.status
}

const cleanupFcmLifecycleState = () => {
  if (foregroundMessageUnsubscribe) {
    foregroundMessageUnsubscribe()
    foregroundMessageUnsubscribe = null
  }

  if (serviceWorkerMessageHandler) {
    navigator.serviceWorker?.removeEventListener('message', serviceWorkerMessageHandler)
    serviceWorkerMessageHandler = null
  }
}

const formatNotificationDate = (value: string) => {
  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return value
  }

  const differenceInSeconds = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000))
  if (differenceInSeconds < 60) {
  return t('notifications.now')
  }

  const relativeTime = new Intl.RelativeTimeFormat('ar', { numeric: 'always' })
  if (differenceInSeconds < 3600) {
    return relativeTime.format(-Math.floor(differenceInSeconds / 60), 'minute')
  }

  if (differenceInSeconds < 86_400) {
    return relativeTime.format(-Math.floor(differenceInSeconds / 3600), 'hour')
  }

  if (differenceInSeconds < 604_800) {
    return relativeTime.format(-Math.floor(differenceInSeconds / 86_400), 'day')
  }

  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: parsed.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  }).format(parsed)
}

const formatNotificationFullDate = (value: string) => {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed)
}

const getNotificationIcon = (notification: NotificationItem) => {
  if (notification.type === 'new_message') {
    return notification.is_read ? 'mdi-message-check-outline' : 'mdi-message-text-outline'
  }

  return notification.is_read ? 'mdi-bell-check-outline' : 'mdi-bell-outline'
}

const openNotificationsAndSync = async () => {
  notificationsMenu.value = true
  await notifications.syncNotifications()
}

const handleNotificationsMenuToggle = (isOpen: boolean) => {
  notificationsMenu.value = isOpen

  if (isOpen) {
    void notifications.refreshNotifications()
  }
}

const handleLoadMore = async () => {
  await notifications.loadMore()
}

const refreshNotifications = async () => {
  await notifications.syncNotifications()
}

const handleNotificationClick = async (notification: NotificationItem) => {
  if (openingNotificationId.value === notification.id) {
    return
  }

  const currentNotification = notifications.items.find(item => item.id === notification.id) ?? notification
  const destination = resolveNotificationRoute(currentNotification)
  openingNotificationId.value = currentNotification.id

  try {
    if (!currentNotification.is_read) {
      // Reading is optimistic. A temporary API failure should not prevent the
      // user from reaching the content they explicitly selected.
      await notifications.markRead(currentNotification.id)
    }

    if (!destination) {
      return
    }

    notificationsMenu.value = false

    await router.push(destination)
  } catch {
    // Ignore navigation errors for unsupported notification destinations.
  } finally {
    openingNotificationId.value = null
  }
}

const markAllNotificationsRead = async () => {
  try {
    await notifications.markAllAsRead()
  } catch {
    // The store exposes the API error inside the notification menu.
  }
}

onMounted(() => {
  if (auth.isAuthenticated) {
    syncBrowserNotificationState()
    void notifications.syncNotifications()

    if (getNotificationPermissionStatus() === 'granted') {
      void registerBrowserNotificationsIfPermittedQuietly()
    }

    if (document.visibilityState === 'visible') {
      notifications.startPolling()
    }
  }

  if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !serviceWorkerMessageHandler) {
    serviceWorkerMessageHandler = (event: MessageEvent) => {
      const payload = event.data

      if (!payload || typeof payload !== 'object') {
        return
      }

      if (payload.type === 'OPEN_CHAT_MESSAGE') {
        const chatId = Number(payload.chatId)
        const messageId = Number(payload.messageId)

        if (Number.isSafeInteger(chatId) && chatId > 0) {
          notificationsMenu.value = false
          void notifications.syncNotifications()
          void router.push({
            name: 'Chats',
            query: {
              chat: String(chatId),
              ...(Number.isSafeInteger(messageId) && messageId > 0
                ? { message: String(messageId) }
                : {}),
            },
          })
        }
        return
      }

      if (payload.type !== 'OPEN_NOTIFICATIONS_BELL') {
        return
      }

      void openNotificationsAndSync()
    }

    navigator.serviceWorker.addEventListener('message', serviceWorkerMessageHandler)
  }

  if (!foregroundMessageUnsubscribe) {
    void subscribeToForegroundMessages(() => {
      void notifications.syncNotifications()
    }).then((unsubscribe) => {
      foregroundMessageUnsubscribe = unsubscribe ?? null
    })
  }

  if (route.query.openNotifications === '1') {
    const nextQuery = { ...route.query }
    delete nextQuery.openNotifications

    void openNotificationsAndSync().then(() => {
      void router.replace({
        query: nextQuery,
      })
    })
  }

  visibilityHandler = () => {
    if (document.visibilityState === 'hidden') {
      notifications.stopPolling()
      return
    }

    if (!auth.isAuthenticated) {
      return
    }

    void notifications.syncNotifications()
    notifications.startPolling()
  }

  focusHandler = () => {
    if (!auth.isAuthenticated || document.visibilityState !== 'visible') {
      return
    }

    void notifications.syncNotifications()
    notifications.startPolling()
  }

  document.addEventListener('visibilitychange', visibilityHandler)
  window.addEventListener('focus', focusHandler)
})

onUnmounted(() => {
  notifications.stopPolling()
  cleanupFcmLifecycleState()

  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler)
    visibilityHandler = null
  }

  if (focusHandler) {
    window.removeEventListener('focus', focusHandler)
    focusHandler = null
  }
})

const logout = async () => {
  notifications.reset()
  cleanupFcmLifecycleState()
  dashboardFcmLifecycleToken += 1

  try {
    await deleteLocalFcmRegistration()
  } catch {
    // Local Firebase cleanup is best-effort; backend token cleanup is not available in the current contract.
  }

  await auth.logout()
  await router.replace('/')
}
</script>

<style scoped>
.dashboard-shell {
  min-height: 100vh;
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-background));
}

.dashboard-sidebar {
  position: fixed !important;
  top: 0 !important;
  height: 100dvh !important;
  max-height: 100dvh !important;
  border-inline-end: 1px solid rgb(var(--v-theme-border));
  background: rgb(var(--v-theme-sidebar));
}

.sidebar-brand {
  height: 128px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sidebar-nav {
  padding: 8px 18px;
}

.sidebar-nav :deep(.v-list-item) {
  min-height: 48px;
  margin-bottom: 8px;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.sidebar-nav :deep(.v-list-item--active) {
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgb(var(--v-theme-active));
}

.dashboard-main {
  min-height: 100vh;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  min-height: 92px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 34px;
  background: rgba(var(--v-theme-background), 0.9);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgb(var(--v-theme-border));
  box-shadow: 0 8px 24px rgba(var(--v-theme-on-background), 0.06);
}

.topbar p {
  margin: 0 0 4px;
  color: rgb(var(--v-theme-muted));
  font-weight: 700;
}

.topbar h1 {
  margin: 0;
  color: rgb(var(--v-theme-on-background));
  font-size: 28px;
  font-weight: 900;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.profile-btn {
  height: 44px;
  padding-inline: 8px 14px;
  border-radius: 999px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-weight: 800;
  box-shadow: 0 10px 28px rgba(var(--v-theme-on-background), 0.07);
}

.profile-btn span {
  margin-inline: 8px;
}

.profile-menu {
  border-radius: 18px;
}

.notifications-menu {
  overflow: hidden;
  border: 1px solid rgba(var(--v-theme-border), 0.72);
  border-radius: 22px;
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 18px 48px rgba(var(--v-theme-on-background), 0.14) !important;
}

.notifications-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 20px 16px;
}

.notifications-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.notifications-heading-icon {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.12);
}

.notifications-heading-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.notifications-heading h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 20px;
  font-weight: 900;
  line-height: 1.25;
}

.notifications-heading p {
  margin: 5px 0 0;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 600;
  line-height: 1.7;
}

.notifications-count {
  min-width: 22px;
  height: 22px;
  padding-inline: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.13);
  font-size: 11px;
  font-weight: 900;
}

.notifications-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.mark-all-read-btn {
  min-height: 34px;
  padding-inline: 8px !important;
  border-radius: 10px;
  font-weight: 800;
  letter-spacing: 0;
}

.browser-notification-panel {
  padding: 0 20px 16px !important;
}

.browser-notification-box {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px 14px;
  border: 1px solid rgba(var(--v-theme-primary), 0.16);
  border-radius: 15px;
  background: rgba(var(--v-theme-primary), 0.07);
}

.browser-notification-box--success {
  border-color: rgba(var(--v-theme-success), 0.2);
  background: rgba(var(--v-theme-success), 0.08);
}

.browser-notification-box--error {
  border-color: rgba(var(--v-theme-error), 0.2);
  background: rgba(var(--v-theme-error), 0.07);
}

.browser-notification-box--warning {
  border-color: rgba(var(--v-theme-warning), 0.22);
  background: rgba(var(--v-theme-warning), 0.08);
}

.browser-notification-icon {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-surface), 0.76);
}

.browser-notification-content {
  min-width: 0;
  flex: 1;
}

.browser-notification-content p {
  margin: 1px 0 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.75;
}

.enable-browser-notifications-btn {
  min-height: 30px;
  margin-top: 5px;
  padding-inline: 0 !important;
  font-weight: 850;
  letter-spacing: 0;
}

.notifications-section-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px 8px;
  border-top: 1px solid rgba(var(--v-theme-border), 0.52);
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 800;
}

.notifications-panel {
  padding: 0 10px 10px !important;
}

.notifications-empty-state {
  min-height: 190px;
  padding: 28px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  color: rgb(var(--v-theme-muted));
}

.notifications-empty-state strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  font-weight: 900;
}

.notifications-empty-state p {
  margin: 0;
  max-width: 250px;
  font-size: 12px;
  line-height: 1.7;
}

.notifications-empty-icon {
  width: 54px;
  height: 54px;
  margin-bottom: 4px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: rgba(var(--v-theme-primary), 0.1);
}

.notifications-error {
  margin: 8px 10px 12px;
  border-radius: 14px;
}

.notifications-list {
  max-height: 430px;
  padding: 0 !important;
  overflow-y: auto;
  scrollbar-width: thin;
}

.notification-item {
  min-height: unset !important;
  margin: 4px 0;
  padding: 12px 12px !important;
  border: 1px solid transparent;
  border-radius: 15px !important;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;
}

.notification-item:hover {
  background: rgba(var(--v-theme-primary), 0.055);
  border-color: rgba(var(--v-theme-primary), 0.12);
}

.notification-item:active {
  transform: scale(0.995);
}

.notification-item:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.48);
  outline-offset: -2px;
}

.notification-item--loading {
  pointer-events: none;
  opacity: 0.78;
}

.notification-item--unread {
  border-color: rgba(var(--v-theme-primary), 0.16);
  background: rgba(var(--v-theme-primary), 0.075);
}

.notification-item--unread:hover {
  background: rgba(var(--v-theme-primary), 0.1);
}

.notification-item :deep(.v-list-item__prepend) {
  align-self: flex-start;
  padding-top: 1px;
  padding-inline-end: 12px;
}

.notification-item :deep(.v-list-item__content) {
  min-width: 0;
}

.notification-icon-wrap {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: rgb(var(--v-theme-muted));
  background: rgba(var(--v-theme-on-surface), 0.045);
}

.notification-icon-wrap--unread {
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.14);
}

.notification-content {
  min-width: 0;
  width: 100%;
}

.notification-top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.notification-title {
  min-width: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 13.5px;
  font-weight: 900;
  line-height: 1.55;
}

.notification-date {
  flex: 0 0 auto;
  padding-top: 2px;
  direction: ltr;
  color: rgb(var(--v-theme-muted));
  font-size: 10px;
  font-weight: 650;
  white-space: nowrap;
}

.notification-body {
  display: -webkit-box !important;
  margin-top: 3px;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  white-space: normal !important;
  color: rgb(var(--v-theme-muted)) !important;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.7;
}

.notification-meta-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 22px;
  margin-top: 7px;
}

.notification-unread-label,
.notification-read-label,
.notification-open-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 850;
}

.notification-unread-label {
  color: rgb(var(--v-theme-primary-darken-1));
}

.notification-read-label {
  color: rgb(var(--v-theme-muted));
}

.notification-open-label {
  margin-inline-start: auto;
  color: rgb(var(--v-theme-primary-darken-1));
}

.notification-unread-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.1);
}

.notifications-footer-actions {
  padding: 8px 14px 14px;
  border-top: 1px solid rgba(var(--v-theme-border), 0.52);
}

.load-more-notifications-btn {
  min-height: 38px;
  border-radius: 12px;
  background: rgba(var(--v-theme-primary), 0.07);
  font-weight: 850;
  letter-spacing: 0;
}

@media (max-width: 520px) {
  .notifications-menu {
    width: min(430px, calc(100vw - 24px)) !important;
  }

  .notifications-head {
    padding: 16px 15px 14px;
  }

  .notifications-heading p {
    display: none;
  }

  .mark-all-read-btn {
    font-size: 11px;
  }

  .browser-notification-panel {
    padding: 0 15px 14px !important;
  }

  .notifications-section-label {
    padding-inline: 15px;
  }

  .notification-top-row {
    display: block;
  }

  .notification-date {
    margin-top: 2px;
    white-space: normal;
  }
}

.profile-menu p {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
}

.content-wrap {
  padding: 0 34px 34px;
}

@media (max-width: 720px) {
  .topbar {
    padding: 18px;
  }

  .topbar h1 {
    font-size: 22px;
  }

  .profile-btn span {
    display: none;
  }

  .content-wrap {
    padding: 0 18px 22px;
  }
}
</style>
