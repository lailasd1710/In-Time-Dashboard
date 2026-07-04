<template>
  <v-layout class="dashboard-shell" dir="rtl">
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
          <p>لوحة التحكم</p>
          <h1>{{ pageTitle }}</h1>
        </div>

        <div class="topbar-actions">
          <v-btn icon variant="text" @click="drawer = !drawer">
            <v-icon>mdi-menu</v-icon>
          </v-btn>

          <v-btn icon variant="tonal" color="primary">
            <v-icon>mdi-bell-outline</v-icon>
          </v-btn>

          <v-btn
            icon
            variant="tonal"
            color="secondary"
            :aria-label="appStore.isDark ? 'Light mode' : 'Dark mode'"
            @click="appStore.toggleTheme()"
          >
            <v-icon>{{ appStore.isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
          </v-btn>

          <v-menu v-model="profileMenu" location="bottom end">
            <template #activator="{ props }">
              <v-btn class="profile-btn" variant="flat" v-bind="props">
                <v-avatar color="primary" size="34">{{ avatarLabel }}</v-avatar>
                <span>{{ auth.user?.full_name || 'الحساب' }}</span>
                <v-icon size="18">mdi-chevron-down</v-icon>
              </v-btn>
            </template>

            <v-card class="profile-menu" width="290" elevation="10">
              <v-card-text>
                <strong>{{ auth.user?.full_name || 'المستخدم' }}</strong>
                <p>{{ auth.user?.email || 'غير متوفر' }}</p>
                <p>{{ auth.user?.role || 'غير محدد' }}</p>
              </v-card-text>
              <v-divider />
              <v-card-actions>
                <v-btn color="error" variant="text" @click="logout">
                  تسجيل خروج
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
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const drawer = ref(true)
const profileMenu = ref(false)
const auth = useAuthStore()
const appStore = useAppStore()
const router = useRouter()
const route = useRoute()

const navItems = [
  { title: 'الرئيسية', icon: 'mdi-view-dashboard-outline', to: { name: 'DashboardHome' }, exact: true, match: ['DashboardHome'] },
  { title: 'المستخدمون', icon: 'mdi-account-group-outline', to: { name: 'Users' }, exact: false, match: ['Users', 'UserProfile'] },
  { title: 'الأقسام', icon: 'mdi-shape-outline', to: { name: 'Categories' }, exact: false, match: ['Categories'] },
  { title: 'الخدمات', icon: 'mdi-briefcase-outline', to: { name: 'Services' }, exact: false, match: ['Services', 'ServiceDetails'] },
  { title: 'الشكاوى', icon: 'mdi-message-alert-outline', to: { name: 'Complaints' }, exact: false, match: ['Complaints', 'ComplaintDetails'] },
]

const isNavActive = (names: string[]) => names.includes(String(route.name || ''))

const pageTitle = computed(() => {
  if (route.name === 'Users') return 'المستخدمون'
  if (route.name === 'Categories') return 'الأقسام'
  if (route.name === 'Services') return 'الخدمات'
  if (route.name === 'ServiceDetails') return 'تفاصيل الخدمة'
  if (route.name === 'Complaints') return 'الشكاوى'
  if (route.name === 'ComplaintDetails') return 'تفاصيل الشكوى'
  return 'نظرة عامة'
})

const avatarLabel = computed(() => auth.user?.full_name?.charAt(0).toUpperCase() || 'م')

const logout = () => {
  auth.clearSession()
  router.replace('/')
}
</script>

<style scoped>
.dashboard-shell {
  min-height: 100vh;
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-background));
}

.dashboard-sidebar {
  border-left: 1px solid rgb(var(--v-theme-border));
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
  min-height: 92px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 34px;
  background: rgba(var(--v-theme-background), 0.9);
  backdrop-filter: blur(16px);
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
