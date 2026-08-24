<template>
  <div class="users-page">
    <section class="users-toolbar">
      <div class="toolbar-actions">
        <v-select
          v-model="take"
          :items="itemsPerPageOptions"
          :label="t('users.perPage')"
          density="compact"
          hide-details
          variant="outlined"
          class="page-size-select"
          @update:modelValue="onPageSizeChange"
        />

        <div class="pager">
          <v-btn
            icon
            :disabled="skip === 0 || loading"
            color="primary"
            variant="tonal"
            @click="previousPage"
          >
            <v-icon>mdi-chevron-right</v-icon>
          </v-btn>

          <span>{{ t('common.page', { page: currentPage }) }}</span>

          <v-btn
            icon
            :disabled="!hasMore || loading"
            color="primary"
            variant="tonal"
            @click="nextPage"
          >
            <v-icon>mdi-chevron-left</v-icon>
          </v-btn>
        </div>
      </div>
    </section>

    <v-alert v-if="errorMessage" type="error" class="mb-4" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading">
      <v-row>
        <v-col v-for="index in 3" :key="index" cols="12">
          <v-skeleton-loader type="list-item-avatar-three-line" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="users.length === 0">
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-account-search-outline</v-icon>
        <v-card-text>{{ t('users.empty') }}</v-card-text>
      </v-card>
    </template>

    <template v-else>
      <div class="users-list">
        <v-card
          v-for="user in users"
          :key="user.id"
          class="user-card"
          elevation="0"
          @click="openUserProfile(user.id)"
        >
          <div class="user-main">
            <v-avatar size="58" color="primary" class="user-avatar">
              <img v-if="user.profile_picture" :src="user.profile_picture" :alt="user.full_name" />
              <span v-else>{{ user.full_name.charAt(0).toUpperCase() }}</span>
            </v-avatar>

            <div class="user-identity">
              <div class="identity-row">
                <h3>{{ user.full_name }}</h3>
                <v-chip
                  :color="user.is_active ? 'success' : 'error'"
                  size="small"
                  variant="tonal"
                >
                  {{ user.is_active ? t('common.active') : t('common.inactive') }}
                </v-chip>
              </div>
              <div class="user-role">{{ user.role }}</div>
              <div v-if="user.is_identity_verified" class="verification-row">
                <v-chip class="verification-chip" color="success" size="x-small" variant="flat" prepend-icon="mdi-check-decagram-outline">
                  {{ t('users.verified') || 'Verified' }}
                </v-chip>
                <span v-if="user.identity_verified_at">{{ formatVerificationDate(user.identity_verified_at) }}</span>
              </div>
            </div>
          </div>

          <div class="user-details-grid">
            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-email-outline</v-icon>
              <div>
                <span>{{ t('common.email') }}</span>
                <strong>{{ user.email }}</strong>
              </div>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-phone-outline</v-icon>
              <div>
                <span>{{ t('common.phone') }}</span>
                <strong>{{ user.phone_number || t('common.unavailable') }}</strong>
              </div>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-briefcase-outline</v-icon>
              <div>
                <span>{{ t('common.job') }}</span>
                <strong>{{ user.current_job || t('common.unspecifiedFeminine') }}</strong>
              </div>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-map-marker-outline</v-icon>
              <div>
                <span>{{ t('common.address') }}</span>
                <strong>{{ user.address || t('common.unavailable') }}</strong>
              </div>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-gender-male-female</v-icon>
              <div>
                <span>{{ t('common.gender') }}</span>
                <strong>{{ user.gender || t('common.unspecified') }}</strong>
              </div>
            </div>
          </div>

          <v-btn icon variant="text" color="primary" class="open-profile-btn">
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
        </v-card>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import type { UserListItem } from '@/api'

const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()
const users = ref<UserListItem[]>([])
const loading = ref(false)
const errorMessage = ref('')
const skip = ref(0)
const take = ref(10)
const hasMore = ref(true)
const itemsPerPageOptions = [5, 10, 20, 50]

const loadUsers = async () => {
  if (!authStore.isAuthenticated) {
    router.replace('/')
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await authStore.searchUsers({
      name: null,
      email: null,
      gender: null,
      skip: skip.value,
      take: take.value,
      current_job: null,
    })

    users.value = response.data
    hasMore.value = response.data.length === take.value
  } catch (error) {
    errorMessage.value = (error as Error).message || t('users.loadError')
    users.value = []
    hasMore.value = false
  } finally {
    loading.value = false
  }
}

const previousPage = () => {
  if (skip.value <= 0) {
    return
  }

  skip.value = Math.max(0, skip.value - take.value)
  loadUsers()
}

const nextPage = () => {
  if (!hasMore.value) {
    return
  }

  skip.value += take.value
  loadUsers()
}

const onPageSizeChange = () => {
  skip.value = 0
  loadUsers()
}

const currentPage = computed(() => Math.floor(skip.value / take.value) + 1)

const openUserProfile = (userId: number) => {
  router.push({ name: 'UserProfile', params: { id: userId } })
}

const formatVerificationDate = (dateString: string | null | undefined) => {
  if (!dateString) {
    return ''
  }

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

onMounted(loadUsers)
</script>

<style scoped>
.users-page {
  display: grid;
  gap: 18px;
}

.users-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.toolbar-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.page-size-select {
  width: 190px;
}

.pager {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: rgb(var(--v-theme-on-surface));
  font-weight: 900;
  white-space: nowrap;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  border: 1px dashed rgb(var(--v-theme-border));
  border-radius: 8px;
  color: rgb(var(--v-theme-muted));
}

.users-list {
  display: grid;
  gap: 12px;
}

.user-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(260px, 0.9fr) minmax(320px, 1.6fr) 44px;
  align-items: center;
  gap: 18px;
  min-height: 122px;
  padding: 18px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.user-card:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 16px 42px rgba(var(--v-theme-on-background), 0.08);
  transform: translateY(-2px);
}

.user-main {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.user-avatar {
  flex: 0 0 auto;
  font-weight: 900;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-identity {
  min-width: 0;
}

.identity-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.identity-row h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 900;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.verification-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.verification-row span {
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 700;
}

.verification-chip {
  color: #fff !important;
}

.user-role {
  margin-top: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-weight: 800;
}

.user-details-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(150px, 1fr));
  gap: 12px;
}

.detail-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.detail-item span,
.detail-item strong {
  display: block;
}

.detail-item span {
  margin-bottom: 3px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.detail-item strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.open-profile-btn {
  justify-self: end;
}

@media (max-width: 1100px) {
  .user-card {
    grid-template-columns: 1fr;
  }

  .open-profile-btn {
    position: absolute;
    top: 14px;
    left: 14px;
  }
}

@media (max-width: 760px) {
  .users-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .toolbar-actions,
  .page-size-select {
    width: 100%;
  }

  .pager {
    justify-content: space-between;
    width: 100%;
  }

  .user-details-grid {
    grid-template-columns: 1fr;
  }
}
</style>
