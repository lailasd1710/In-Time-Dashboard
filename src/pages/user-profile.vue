<template>
  <div class="profile-page">
    <section class="profile-toolbar">
      <v-btn color="primary" variant="outlined" prepend-icon="mdi-arrow-right" @click="goBack">
      {{ t('common.back') }}
      </v-btn>
    </section>

    <v-alert v-if="errorMessage" type="error" class="mb-4" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading">
      <v-row>
        <v-col cols="12">
          <v-skeleton-loader type="card-avatar, article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="user">
      <div class="profile-layout">
        <v-card class="profile-summary" elevation="0">
          <v-avatar size="128" color="primary" class="profile-avatar">
            <img v-if="user.profile_picture" :src="user.profile_picture" :alt="user.full_name" />
            <span v-else>{{ user.full_name?.charAt(0).toUpperCase() }}</span>
          </v-avatar>

          <h3>{{ user.full_name }}</h3>
          <p>{{ user.role }}</p>

          <v-chip
            :color="user.is_active ? 'success' : 'error'"
            size="small"
            variant="tonal"
          >
            {{ user.is_active ? t('common.active') : t('common.inactive') }}
          </v-chip>

          <div v-if="user.is_identity_verified" class="verification-badge">
            <v-chip class="verification-chip" color="success" variant="flat" prepend-icon="mdi-check-decagram-outline" size="small">
              {{ t('users.verified') || 'Verified' }}
            </v-chip>
            <span v-if="user.identity_verified_at">
              {{ t('users.verifiedAt') || 'Verified at' }}: {{ formatVerificationDate(user.identity_verified_at) }}
            </span>
          </div>

          <v-btn
            :color="user.is_active ? 'error' : 'success'"
            variant="tonal"
            :prepend-icon="user.is_active ? 'mdi-account-cancel-outline' : 'mdi-account-check-outline'"
            :loading="loadingUserAction"
            class="block-action-btn"
            @click="toggleUserBlock"
          >
            {{ user.is_active ? t('users.block') : t('users.unblock') }}
          </v-btn>

          <v-btn
            color="warning"
            variant="tonal"
            prepend-icon="mdi-gavel"
            class="penalties-action-btn"
            @click="openUserPenalties"
          >
            {{ t('penalties.showUserPenalties') }}
          </v-btn>

          <v-btn
            class="rewards-action-btn"
            color="success"
            prepend-icon="mdi-gift-outline"
            variant="tonal"
            @click="openUserRewards"
          >
            {{ t('rewards.viewUserRewards') }}
          </v-btn>

          <div class="summary-contact">
            <div>
              <v-icon size="18" color="primary">mdi-email-outline</v-icon>
              <span>{{ user.email }}</span>
            </div>
            <div>
              <v-icon size="18" color="primary">mdi-phone-outline</v-icon>
          <span>{{ user.phone_number || t('common.unavailable') }}</span>
            </div>
          </div>
        </v-card>

        <v-card class="profile-details-card" elevation="0">
          <div class="details-title">
            <v-icon color="primary">mdi-card-account-details-outline</v-icon>
          <h3>{{ t('users.profileData') }}</h3>
          </div>

          <div class="details-grid">
            <div class="detail-box">
            <span>{{ t('common.email') }}</span>
              <strong>{{ user.email }}</strong>
            </div>

            <div class="detail-box">
            <span>{{ t('common.phone') }}</span>
            <strong>{{ user.phone_number || t('common.unavailable') }}</strong>
            </div>

            <div class="detail-box">
            <span>{{ t('common.gender') }}</span>
            <strong>{{ user.gender || t('common.unspecified') }}</strong>
            </div>

            <div class="detail-box">
            <span>{{ t('common.status') }}</span>
            <strong>{{ user.is_active ? t('common.active') : t('common.inactive') }}</strong>
            </div>

            <div class="detail-box">
            <span>{{ t('common.job') }}</span>
            <strong>{{ user.current_job || t('common.unspecifiedFeminine') }}</strong>
            </div>

            <div class="detail-box">
            <span>{{ t('users.birthDate') }}</span>
            <strong>{{ user.birth_date || t('common.unavailable') }}</strong>
            </div>

            <div class="detail-box detail-box-wide">
            <span>{{ t('common.address') }}</span>
            <strong>{{ user.address || t('common.unavailable') }}</strong>
            </div>

            <div class="detail-box detail-box-wide">
            <span>{{ t('users.createdAt') }}</span>
              <strong>{{ formattedDate(user.created_at) }}</strong>
            </div>
          </div>
        </v-card>
      </div>
    </template>

    <template v-else>
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-account-alert-outline</v-icon>
      <v-card-text>{{ t('users.profileNotFound') }}</v-card-text>
      </v-card>
    </template>

    <v-dialog v-model="penaltiesDialog" max-width="760" scrollable>
      <v-card class="penalties-dialog" elevation="12">
        <v-card-title class="penalties-dialog-title">
          <div>
            <v-icon color="warning">mdi-gavel</v-icon>
            <span>{{ t('penalties.userPenalties') }}</span>
          </div>
          <v-btn icon="mdi-close" variant="text" @click="penaltiesDialog = false" />
        </v-card-title>

        <v-card-subtitle v-if="user" class="penalties-dialog-subtitle">
          {{ user.full_name }}
        </v-card-subtitle>

        <v-card-text class="penalties-dialog-content">
          <v-alert v-if="penaltiesError" type="error" variant="tonal" class="mb-3">
            {{ penaltiesError }}
          </v-alert>

          <template v-if="loadingPenalties">
            <v-skeleton-loader v-for="index in 3" :key="index" type="article" />
          </template>

          <div v-else-if="userPenalties.length" class="user-penalties-list">
            <button
              v-for="penalty in userPenalties"
              :key="penalty.id"
              type="button"
              class="user-penalty-card"
              @click="openPenaltyDetails(penalty.id)"
            >
              <div class="user-penalty-icon">
                <v-icon color="error">mdi-gavel</v-icon>
              </div>
              <div class="user-penalty-copy">
                <div>
                  <strong>{{ penalty.type_label }}</strong>
                  <v-chip :color="penalty.status_color" size="x-small" variant="tonal">
                    {{ penalty.status_label }}
                  </v-chip>
                </div>
                <p>{{ penalty.reason }}</p>
                <span>
                  {{ t('penalties.complaintNumber', { id: penalty.complaint_id }) }}
                  · {{ penalty.formatted_created_at }}
                </span>
              </div>
              <v-icon color="primary">mdi-chevron-left</v-icon>
            </button>
          </div>

          <div v-else class="user-penalties-empty">
            <v-icon size="40" color="success">mdi-shield-check-outline</v-icon>
            <strong>{{ t('penalties.noUserPenalties') }}</strong>
          </div>

          <v-pagination
            v-if="penaltiesLastPage > 1"
            v-model="penaltiesPage"
            :length="penaltiesLastPage"
            :total-visible="5"
            class="mt-4"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="rewardsDialog" max-width="700" scrollable>
      <v-card class="rewards-dialog" elevation="12">
        <v-card-title class="rewards-dialog-title">
          <div>
            <v-icon color="success">mdi-gift-outline</v-icon>
            <span>{{ t('rewards.userRewards') }}</span>
          </div>
          <v-btn icon="mdi-close" variant="text" @click="rewardsDialog = false" />
        </v-card-title>

        <v-card-subtitle v-if="user" class="rewards-dialog-subtitle">
          {{ user.full_name }}
        </v-card-subtitle>

        <v-card-text class="rewards-dialog-content">
          <v-alert v-if="rewardsError" class="mb-3" color="error" type="error" variant="tonal">
            {{ rewardsError }}
          </v-alert>

          <template v-if="loadingRewards">
            <v-skeleton-loader type="article" />
            <v-skeleton-loader type="article" />
          </template>

          <template v-else>
            <div class="user-rewards-total">
              <v-icon color="success" size="32">mdi-clock-plus-outline</v-icon>
              <div>
                <span>{{ t('rewards.userTotalHours') }}</span>
                <strong>{{ userRewardsTotal }}</strong>
              </div>
            </div>

            <div v-if="userRewards.length > 0" class="profile-rewards-list">
              <article v-for="reward in userRewards" :key="reward.id">
                <div class="profile-reward-icon" :class="`profile-reward-icon--${reward.type}`">
                  <v-icon>{{ rewardTypeIcon(reward.type) }}</v-icon>
                </div>
                <div>
                  <div class="profile-reward-heading">
                    <strong>{{ rewardTypeLabel(reward.type) }}</strong>
                    <v-chip color="success" size="x-small" variant="tonal">
                      {{ t('rewards.hoursAddedValue', { count: reward.hours_added }) }}
                    </v-chip>
                  </div>
                  <p>{{ reward.reason }}</p>
                  <span>
                    {{ t('rewards.thresholdValue', { count: reward.threshold }) }}
                    · {{ formatRewardDate(reward.created_at) }}
                  </span>
                </div>
              </article>
            </div>

            <div v-else class="profile-rewards-empty">
              <v-icon color="primary" size="40">mdi-gift-off-outline</v-icon>
              <strong>{{ t('rewards.emptyUserRewards') }}</strong>
            </div>
          </template>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      location="bottom"
      timeout="4500"
      multi-line
      class="soft-snackbar"
    >
      {{ snackbar.message }}

      <template #actions>
        <v-btn variant="text" @click="snackbar.show = false">
        {{ t('common.close') }}
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { blockUser, getUserById, getUserPenalties, getUserRewards, unblockUser } from '@/api'
import type { Reward, UserListItem } from '@/api'
import { toDisplayPenalty, type DisplayPenalty } from '@/stores/penalties'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { t } = useI18n()
const user = ref<UserListItem | null>(null)
const loading = ref(false)
const loadingUserAction = ref(false)
const penaltiesDialog = ref(false)
const loadingPenalties = ref(false)
const penaltiesError = ref('')
const userPenalties = ref<DisplayPenalty[]>([])
const penaltiesPage = ref(1)
const penaltiesLastPage = ref(1)
const rewardsDialog = ref(false)
const loadingRewards = ref(false)
const rewardsError = ref('')
const userRewards = ref<Reward[]>([])
const userRewardsTotal = ref(0)
const errorMessage = ref('')
const snackbar = ref({
  show: false,
  color: 'success',
  message: '',
})

const loadUser = async () => {
  if (!authStore.isAuthenticated) {
    router.replace('/')
    return
  }

  const userId = Number(route.params.id)
  if (!userId || Number.isNaN(userId)) {
    errorMessage.value = t('users.invalidId')
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await getUserById(userId)
    user.value = response.data
  } catch (error) {
    errorMessage.value = (error as Error).message || t('users.loadProfileError')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}

const loadUserPenalties = async (page = 1) => {
  if (!user.value) return

  loadingPenalties.value = true
  penaltiesError.value = ''

  try {
    const response = await getUserPenalties(user.value.id, page)
    userPenalties.value = response.data.map(toDisplayPenalty)
    penaltiesLastPage.value = response.meta?.last_page ?? 1
  } catch (error) {
    penaltiesError.value = (error as Error).message || t('penalties.loadUserError')
    userPenalties.value = []
    penaltiesLastPage.value = 1
  } finally {
    loadingPenalties.value = false
  }
}

const openUserPenalties = () => {
  penaltiesPage.value = 1
  penaltiesDialog.value = true
  loadUserPenalties()
}

const openPenaltyDetails = (penaltyId: number) => {
  penaltiesDialog.value = false
  router.push({ name: 'PenaltyDetails', params: { id: penaltyId } })
}

const rewardTypeLabel = (type: string) => {
  if (type === 'weekly') return t('rewards.weekly')
  if (type === 'monthly') return t('rewards.monthly')
  if (type === 'lifetime') return t('rewards.lifetime')
  return type
}

const rewardTypeIcon = (type: string) => {
  if (type === 'weekly') return 'mdi-calendar-week-outline'
  if (type === 'monthly') return 'mdi-calendar-month-outline'
  if (type === 'lifetime') return 'mdi-star-circle-outline'
  return 'mdi-gift-outline'
}

const formatRewardDate = (value: string) => new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value))

const openUserRewards = async () => {
  if (!user.value) return

  rewardsDialog.value = true
  loadingRewards.value = true
  rewardsError.value = ''
  userRewards.value = []
  userRewardsTotal.value = 0

  try {
    const response = await getUserRewards(user.value.id)
    userRewards.value = response.data
    userRewardsTotal.value = response.total_hours_added
  } catch (error) {
    rewardsError.value = (error as Error).message || t('rewards.userLoadError')
  } finally {
    loadingRewards.value = false
  }
}

watch(penaltiesPage, page => {
  if (penaltiesDialog.value) loadUserPenalties(page)
})

const showSnackbar = (color: 'success' | 'error', message: string) => {
  snackbar.value = {
    show: true,
    color,
    message,
  }
}

const toggleUserBlock = async () => {
  if (!user.value) {
    return
  }

  loadingUserAction.value = true

  try {
    const response = user.value.is_active
      ? await blockUser(user.value.id)
      : await unblockUser(user.value.id)

    user.value = response.data
    showSnackbar('success', response.message || t('users.updateSuccess'))
  } catch (error) {
    showSnackbar('error', (error as Error).message || t('users.updateError'))
  } finally {
    loadingUserAction.value = false
  }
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

const formattedDate = (dateString: string | null | undefined) => {
  if (!dateString) {
    return t('common.unavailable')
  }

  return new Date(dateString).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

onMounted(loadUser)
</script>

<style scoped>
.profile-page {
  display: grid;
  gap: 18px;
}

.profile-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.profile-layout {
  display: grid;
  grid-template-columns: minmax(260px, 330px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.profile-summary,
.profile-details-card,
.empty-state {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.profile-summary {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 26px 22px;
  text-align: center;
}

.profile-avatar {
  font-size: 42px;
  font-weight: 900;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-summary h3 {
  margin: 8px 0 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.profile-summary p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.verification-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.verification-badge span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 700;
}

.verification-chip {
  color: #fff !important;
}

.summary-contact {
  display: grid;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
  padding-top: 18px;
  border-top: 1px solid rgb(var(--v-theme-border));
}

.summary-contact div {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
}

.summary-contact span {
  overflow-wrap: anywhere;
}

.block-action-btn {
  width: 100%;
  margin-top: 4px;
  border-radius: 12px;
  font-weight: 900;
}

.penalties-action-btn {
  width: 100%;
  border-radius: 12px;
  font-weight: 900;
}

.rewards-action-btn {
  width: 100%;
  border-radius: 12px;
  font-weight: 900;
}

.rewards-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 14px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.rewards-dialog-title,
.rewards-dialog-title > div {
  display: flex;
  align-items: center;
  gap: 9px;
}

.rewards-dialog-title {
  justify-content: space-between;
  padding-bottom: 4px;
  font-weight: 900;
}

.rewards-dialog-subtitle {
  color: rgb(var(--v-theme-muted));
  opacity: 1;
}

.rewards-dialog-content {
  min-height: 250px;
  padding-top: 20px;
}

.user-rewards-total {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  padding: 15px;
  border-radius: 12px;
  background: rgba(var(--v-theme-success), 0.09);
}

.user-rewards-total div {
  display: grid;
  gap: 2px;
}

.user-rewards-total span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.user-rewards-total strong {
  color: rgb(var(--v-theme-success));
  font-size: 25px;
  font-weight: 900;
}

.profile-rewards-list {
  display: grid;
  gap: 10px;
}

.profile-rewards-list article {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 11px;
  background: rgb(var(--v-theme-surface-light));
}

.profile-rewards-list article > div:last-child {
  flex: 1;
  min-width: 0;
}

.profile-reward-icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 43px;
  height: 43px;
  border-radius: 10px;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}

.profile-reward-icon--weekly {
  color: rgb(var(--v-theme-info));
  background: rgba(var(--v-theme-info), 0.1);
}

.profile-reward-icon--monthly {
  color: rgb(var(--v-theme-warning));
  background: rgba(var(--v-theme-warning), 0.12);
}

.profile-reward-icon--lifetime {
  color: rgb(var(--v-theme-success));
  background: rgba(var(--v-theme-success), 0.1);
}

.profile-reward-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
}

.profile-reward-heading strong {
  font-size: 14px;
  font-weight: 900;
}

.profile-rewards-list p {
  margin: 5px 0;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  line-height: 1.55;
}

.profile-rewards-list article span {
  color: rgb(var(--v-theme-muted));
  font-size: 10px;
  font-weight: 800;
}

.profile-rewards-empty {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 40px 18px;
  color: rgb(var(--v-theme-muted));
  text-align: center;
}

.penalties-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 12px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.penalties-dialog-title,
.penalties-dialog-title > div {
  display: flex;
  align-items: center;
  gap: 9px;
}

.penalties-dialog-title {
  justify-content: space-between;
  padding-bottom: 4px;
  font-weight: 900;
}

.penalties-dialog-subtitle {
  color: rgb(var(--v-theme-muted));
  opacity: 1;
}

.penalties-dialog-content {
  min-height: 250px;
  padding-top: 20px;
}

.user-penalties-list {
  display: grid;
  gap: 10px;
}

.user-penalty-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.user-penalty-card:hover {
  border-color: rgb(var(--v-theme-primary));
  transform: translateY(-1px);
}

.user-penalty-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: rgba(var(--v-theme-error), 0.08);
}

.user-penalty-copy {
  min-width: 0;
}

.user-penalty-copy > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
}

.user-penalty-copy strong {
  font-weight: 900;
}

.user-penalty-copy p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 5px 0;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  line-height: 1.55;
}

.user-penalty-copy span {
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 800;
}

.user-penalties-empty {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 42px 18px;
  color: rgb(var(--v-theme-muted));
  text-align: center;
}

.profile-details-card {
  padding: 22px;
}

.details-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.details-title h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 900;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.detail-box {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.detail-box-wide {
  grid-column: 1 / -1;
}

.detail-box span,
.detail-box strong {
  display: block;
}

.detail-box span {
  margin-bottom: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.detail-box strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 15px;
  font-weight: 900;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  color: rgb(var(--v-theme-muted));
}

.soft-snackbar :deep(.v-snackbar__wrapper) {
  border-radius: 16px;
  box-shadow: 0 16px 36px rgba(var(--v-theme-on-background), 0.16);
}

@media (max-width: 900px) {
  .profile-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .profile-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .profile-toolbar .v-btn {
    width: 100%;
  }

  .details-grid {
    grid-template-columns: 1fr;
  }
}
</style>
