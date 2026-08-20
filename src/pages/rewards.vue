<template>
  <div class="rewards-page">
    <section class="rewards-toolbar">
      <div>
        <h1>{{ t('rewards.title') }}</h1>
        <p>{{ t('rewards.description') }}</p>
      </div>

      <v-btn
        color="primary"
        :loading="loading"
        prepend-icon="mdi-refresh"
        variant="tonal"
        @click="loadPageData"
      >
        {{ t('common.refresh') }}
      </v-btn>
    </section>

    <v-alert v-if="errorMessage" color="error" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading && !statistics">
      <div class="statistics-grid">
        <v-skeleton-loader v-for="index in 4" :key="index" type="article" />
      </div>

      <v-skeleton-loader type="table" />
    </template>

    <template v-else>
      <section v-if="statistics" class="statistics-grid">
        <v-card class="stat-card stat-card--primary" elevation="0">
          <v-icon size="30">mdi-gift-outline</v-icon>

          <div>
            <span>{{ t('rewards.totalRewards') }}</span>
            <strong>{{ statistics.total_rewards }}</strong>
          </div>
        </v-card>

        <v-card class="stat-card stat-card--success" elevation="0">
          <v-icon size="30">mdi-clock-plus-outline</v-icon>

          <div>
            <span>{{ t('rewards.totalHours') }}</span>
            <strong>{{ statistics.total_hours_added }}</strong>
          </div>
        </v-card>

        <v-card
          v-for="item in statistics.by_type"
          :key="item.type"
          class="stat-card"
          elevation="0"
        >
          <v-icon :color="typeColor(item.type)" size="28">{{ typeIcon(item.type) }}</v-icon>

          <div>
            <span>{{ typeLabel(item.type) }}</span>
            <strong>{{ item.count }}</strong>
            <small>{{ t('rewards.hoursAddedValue', { count: item.total_hours }) }}</small>
          </div>
        </v-card>
      </section>

      <v-card v-if="statistics?.top_users.length" class="top-users-card" elevation="0">
        <div class="section-heading">
          <div>
            <h2>{{ t('rewards.topUsers') }}</h2>
            <p>{{ t('rewards.topUsersDescription') }}</p>
          </div>

          <v-icon color="warning" size="32">mdi-trophy-outline</v-icon>
        </div>

        <div class="top-users-grid">
          <article
            v-for="(entry, index) in statistics.top_users"
            :key="entry.user_id"
            class="top-user"
            @click="openUserRewards(entry.user_id, entry.user)"
          >
            <div class="rank" :class="rankClass(index)">#{{ index + 1 }}</div>

            <v-avatar color="primary" size="58">
              <v-img
                v-if="entry.user.profile_picture"
                :alt="entry.user.full_name"
                cover
                :src="entry.user.profile_picture"
              />

              <span v-else>{{ initials(entry.user.full_name) }}</span>
            </v-avatar>

            <div class="top-user-copy">
              <strong>{{ entry.user.full_name }}</strong>
              <span>{{ entry.user.current_job || t('common.unspecifiedFeminine') }}</span>
              <small>{{ t('rewards.hoursAddedValue', { count: entry.total_hours }) }}</small>
            </div>

            <v-icon color="primary">mdi-chevron-left</v-icon>
          </article>
        </div>
      </v-card>

      <v-card class="rewards-list-card" elevation="0">
        <div class="section-heading">
          <div>
            <h2>{{ t('rewards.allRewards') }}</h2>
            <p>{{ t('rewards.allRewardsDescription') }}</p>
          </div>

          <v-chip color="primary" variant="tonal">
            {{ t('rewards.rewardCount', { count: rewardsMeta?.total ?? rewards.length }) }}
          </v-chip>
        </div>

        <div v-if="rewardsLoading" class="list-loading">
          <v-progress-circular color="primary" indeterminate />
        </div>

        <div v-else-if="rewards.length > 0" class="rewards-list">
          <article v-for="reward in rewards" :key="reward.id" class="reward-row">
            <div class="reward-icon" :class="`reward-icon--${reward.type}`">
              <v-icon>{{ typeIcon(reward.type) }}</v-icon>
            </div>

            <div class="reward-content">
              <div class="reward-title">
                <div>
                  <v-chip :color="typeColor(reward.type)" size="x-small" variant="tonal">
                    {{ typeLabel(reward.type) }}
                  </v-chip>

                  <strong>{{ t('rewards.hoursAddedValue', { count: reward.hours_added }) }}</strong>
                </div>

                <span>#{{ reward.id }}</span>
              </div>

              <p>{{ reward.reason }}</p>

              <div class="reward-meta">
                <span>{{ t('rewards.thresholdValue', { count: reward.threshold }) }}</span>
                <span>{{ formatDateTime(reward.created_at) }}</span>
              </div>
            </div>

            <button
              class="reward-user"
              type="button"
              @click="openUserRewards(reward.user_id, reward.user)"
            >
              <v-avatar color="primary" size="42">
                <v-img
                  v-if="reward.user?.profile_picture"
                  :alt="reward.user.full_name"
                  cover
                  :src="reward.user.profile_picture"
                />

                <span v-else>{{ initials(reward.user?.full_name || String(reward.user_id)) }}</span>
              </v-avatar>

              <span>
                <strong>{{ reward.user?.full_name || t('rewards.userNumber', { id: reward.user_id }) }}</strong>
                <small>{{ t('rewards.viewUserRewards') }}</small>
              </span>

              <v-icon color="primary" size="20">mdi-chevron-left</v-icon>
            </button>
          </article>
        </div>

        <div v-else class="empty-state">
          <v-icon color="primary" size="42">mdi-gift-off-outline</v-icon>
          <p>{{ t('rewards.empty') }}</p>
        </div>

        <v-pagination
          v-if="(rewardsMeta?.last_page || 1) > 1"
          v-model="currentPage"
          class="pagination"
          :length="rewardsMeta?.last_page || 1"
          :total-visible="6"
        />
      </v-card>
    </template>

    <v-dialog v-model="userRewardsDialog" max-width="720" scrollable>
      <v-card class="user-rewards-dialog">
        <v-card-title class="dialog-heading">
          <div>
            <v-icon color="primary">mdi-gift-outline</v-icon>
            <span>{{ t('rewards.userRewards') }}</span>
          </div>

          <v-btn icon="mdi-close" variant="text" @click="userRewardsDialog = false" />
        </v-card-title>

        <v-card-text>
          <div v-if="selectedUser" class="selected-user">
            <v-avatar color="primary" size="58">
              <v-img
                v-if="selectedUser.profile_picture"
                :alt="selectedUser.full_name"
                cover
                :src="selectedUser.profile_picture"
              />

              <span v-else>{{ initials(selectedUser.full_name) }}</span>
            </v-avatar>

            <div>
              <strong>{{ selectedUser.full_name }}</strong>
              <span>{{ selectedUser.email }}</span>
            </div>

            <v-btn
              color="primary"
              size="small"
              variant="tonal"
              @click="openUserProfile(selectedUser.id)"
            >
              {{ t('rewards.openProfile') }}
            </v-btn>
          </div>

          <v-alert v-if="userRewardsError" color="error" type="error" variant="tonal">
            {{ userRewardsError }}
          </v-alert>

          <div v-if="userRewardsLoading" class="dialog-loading">
            <v-progress-circular color="primary" indeterminate />
          </div>

          <template v-else>
            <div class="user-total-hours">
              <v-icon color="success" size="30">mdi-clock-plus-outline</v-icon>
              <span>{{ t('rewards.userTotalHours') }}</span>
              <strong>{{ selectedUserTotalHours }}</strong>
            </div>

            <div v-if="selectedUserRewards.length > 0" class="dialog-rewards-list">
              <article v-for="reward in selectedUserRewards" :key="reward.id">
                <v-icon :color="typeColor(reward.type)">{{ typeIcon(reward.type) }}</v-icon>

                <div>
                  <strong>{{ typeLabel(reward.type) }} · {{ t('rewards.hoursAddedValue', { count: reward.hours_added }) }}</strong>
                  <p>{{ reward.reason }}</p>
                  <span>{{ t('rewards.thresholdValue', { count: reward.threshold }) }} · {{ formatDateTime(reward.created_at) }}</span>
                </div>
              </article>
            </div>

            <div v-else class="empty-state compact">
              <v-icon color="primary">mdi-gift-off-outline</v-icon>
              <p>{{ t('rewards.emptyUserRewards') }}</p>
            </div>
          </template>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import {
    type ComplaintsMeta,
    getRewards,
    getRewardStatistics,
    getUserRewards,
    type Reward,
    type RewardStatisticsResponse,
    type RewardUser,
  } from '@/api'
  import { useAppStore } from '@/stores/app'

  const { t } = useI18n()
  const router = useRouter()
  const appStore = useAppStore()
  const rewards = ref<Reward[]>([])
  const rewardsMeta = ref<ComplaintsMeta | null>(null)
  const statistics = ref<RewardStatisticsResponse['data'] | null>(null)
  const loading = ref(false)
  const rewardsLoading = ref(false)
  const errorMessage = ref('')
  const currentPage = ref(1)
  const userRewardsDialog = ref(false)
  const userRewardsLoading = ref(false)
  const userRewardsError = ref('')
  const selectedUser = ref<RewardUser | null>(null)
  const selectedUserRewards = ref<Reward[]>([])
  const selectedUserTotalHours = ref(0)

  function typeLabel (type: string) {
    if (type === 'weekly') return t('rewards.weekly')
    if (type === 'monthly') return t('rewards.monthly')
    if (type === 'lifetime') return t('rewards.lifetime')
    return type
  }

  function typeColor (type: string) {
    if (type === 'weekly') return 'info'
    if (type === 'monthly') return 'warning'
    if (type === 'lifetime') return 'success'
    return 'primary'
  }

  function typeIcon (type: string) {
    if (type === 'weekly') return 'mdi-calendar-week-outline'
    if (type === 'monthly') return 'mdi-calendar-month-outline'
    if (type === 'lifetime') return 'mdi-star-circle-outline'
    return 'mdi-gift-outline'
  }

  function rankClass (index: number) {
    if (index === 0) return 'rank--gold'
    if (index === 1) return 'rank--silver'
    if (index === 2) return 'rank--bronze'
    return ''
  }

  function initials (name: string) {
    return name.trim().charAt(0).toUpperCase() || '?'
  }

  function formatDateTime (value: string) {
    return new Intl.DateTimeFormat(appStore.locale === 'ar' ? 'ar-SY' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  }

  async function loadRewards (page = 1) {
    rewardsLoading.value = true
    try {
      const response = await getRewards(page)
      rewards.value = response.data
      rewardsMeta.value = response.meta || null
    } finally {
      rewardsLoading.value = false
    }
  }

  async function loadPageData () {
    loading.value = true
    errorMessage.value = ''
    try {
      const [rewardsResponse, statisticsResponse] = await Promise.all([
        getRewards(currentPage.value),
        getRewardStatistics(),
      ])
      rewards.value = rewardsResponse.data
      rewardsMeta.value = rewardsResponse.meta || null
      statistics.value = statisticsResponse.data
    } catch (error) {
      errorMessage.value = (error as Error).message || t('rewards.loadError')
    } finally {
      loading.value = false
    }
  }

  async function openUserRewards (userId: number, user?: RewardUser) {
    selectedUser.value = user || rewards.value.find(reward => reward.user_id === userId)?.user || null
    selectedUserRewards.value = []
    selectedUserTotalHours.value = 0
    userRewardsError.value = ''
    userRewardsDialog.value = true
    userRewardsLoading.value = true
    try {
      const response = await getUserRewards(userId)
      selectedUserRewards.value = response.data
      selectedUserTotalHours.value = response.total_hours_added
    } catch (error) {
      userRewardsError.value = (error as Error).message || t('rewards.userLoadError')
    } finally {
      userRewardsLoading.value = false
    }
  }

  function openUserProfile (userId: number) {
    userRewardsDialog.value = false
    router.push({ name: 'UserProfile', params: { id: userId } })
  }

  watch(currentPage, page => {
    loadRewards(page).catch((error: unknown) => {
      errorMessage.value = (error as Error).message || t('rewards.loadError')
    })
  })

  onMounted(loadPageData)
</script>

<style scoped>
.rewards-page { display: grid; gap: 18px; }
.rewards-toolbar, .stat-card, .top-users-card, .rewards-list-card, .user-rewards-dialog { border: 1px solid rgb(var(--v-theme-border)); border-radius: 16px; background: rgb(var(--v-theme-card)); color: rgb(var(--v-theme-on-surface)); }
.rewards-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 20px 22px; }
.rewards-toolbar h1, .rewards-toolbar p, .section-heading h2, .section-heading p { margin: 0; }
.rewards-toolbar h1 { font-size: 23px; font-weight: 900; }
.rewards-toolbar p, .section-heading p { margin-top: 5px; color: rgb(var(--v-theme-muted)); font-size: 13px; }
.statistics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.stat-card { display: flex; align-items: center; gap: 13px; min-height: 112px; padding: 17px; }
.stat-card--primary { color: rgb(var(--v-theme-primary)); }
.stat-card--success { color: rgb(var(--v-theme-success)); }
.stat-card span, .stat-card strong, .stat-card small { display: block; }
.stat-card span { color: rgb(var(--v-theme-muted)); font-size: 12px; font-weight: 800; }
.stat-card strong { color: rgb(var(--v-theme-on-surface)); font-size: 25px; font-weight: 900; }
.stat-card small { color: rgb(var(--v-theme-muted)); font-size: 11px; }
.top-users-card, .rewards-list-card { overflow: hidden; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 20px; border-bottom: 1px solid rgb(var(--v-theme-border)); }
.section-heading h2 { font-size: 19px; font-weight: 900; }
.top-users-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 18px; }
.top-user { position: relative; display: flex; align-items: center; gap: 11px; min-width: 0; padding: 15px; border: 1px solid rgb(var(--v-theme-border)); border-radius: 13px; background: rgb(var(--v-theme-surface-light)); cursor: pointer; transition: border-color .16s ease, transform .16s ease; }
.top-user:hover { border-color: rgb(var(--v-theme-primary)); transform: translateY(-2px); }
.rank { position: absolute; inset-block-start: 7px; inset-inline-end: 8px; padding: 3px 7px; border-radius: 999px; background: rgb(var(--v-theme-card)); font-size: 10px; font-weight: 900; }
.rank--gold { color: #986800; background: rgba(227, 167, 47, .2); }
.rank--silver { color: #657080; background: rgba(125, 135, 151, .18); }
.rank--bronze { color: #a95f2b; background: rgba(190, 112, 57, .17); }
.top-user-copy { display: grid; flex: 1; min-width: 0; }
.top-user-copy strong { overflow: hidden; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
.top-user-copy span, .top-user-copy small { color: rgb(var(--v-theme-muted)); font-size: 11px; }
.top-user-copy small { margin-top: 4px; color: rgb(var(--v-theme-success)); font-weight: 900; }
.rewards-list { display: grid; gap: 10px; padding: 17px; }
.reward-row { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(210px, 290px); align-items: center; gap: 13px; padding: 14px; border: 1px solid rgb(var(--v-theme-border)); border-radius: 12px; background: rgb(var(--v-theme-surface-light)); }
.reward-icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 12px; color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), .1); }
.reward-icon--weekly { color: rgb(var(--v-theme-info)); background: rgba(var(--v-theme-info), .1); }
.reward-icon--monthly { color: rgb(var(--v-theme-warning)); background: rgba(var(--v-theme-warning), .12); }
.reward-icon--lifetime { color: rgb(var(--v-theme-success)); background: rgba(var(--v-theme-success), .1); }
.reward-content { min-width: 0; }
.reward-title, .reward-title > div, .reward-meta { display: flex; align-items: center; gap: 8px; }
.reward-title { justify-content: space-between; }
.reward-title strong { font-weight: 900; }
.reward-title > span, .reward-meta { color: rgb(var(--v-theme-muted)); font-size: 11px; font-weight: 800; }
.reward-content p { margin: 7px 0; color: rgb(var(--v-theme-muted)); font-size: 13px; line-height: 1.55; }
.reward-meta { flex-wrap: wrap; gap: 7px 15px; }
.reward-user { display: flex; align-items: center; gap: 9px; width: 100%; padding: 9px; border: 0; border-radius: 10px; background: rgb(var(--v-theme-card)); color: inherit; font-family: inherit; text-align: start; cursor: pointer; }
.reward-user > span { display: grid; flex: 1; min-width: 0; }
.reward-user strong { overflow: hidden; font-size: 12px; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
.reward-user small { color: rgb(var(--v-theme-primary)); font-size: 10px; font-weight: 800; }
.list-loading, .dialog-loading, .empty-state { display: grid; place-items: center; min-height: 160px; padding: 25px; }
.empty-state { gap: 8px; color: rgb(var(--v-theme-muted)); text-align: center; }
.empty-state p { margin: 0; }
.empty-state.compact { min-height: 110px; }
.pagination { padding: 0 16px 18px; }
.dialog-heading, .dialog-heading > div, .selected-user { display: flex; align-items: center; gap: 9px; }
.dialog-heading { justify-content: space-between; }
.selected-user { margin-bottom: 16px; padding: 13px; border-radius: 12px; background: rgb(var(--v-theme-surface-light)); }
.selected-user > div { display: grid; flex: 1; }
.selected-user strong { font-weight: 900; }
.selected-user span { color: rgb(var(--v-theme-muted)); font-size: 12px; }
.user-total-hours { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; margin: 15px 0; padding: 14px; border-radius: 12px; background: rgba(var(--v-theme-success), .09); }
.user-total-hours span { color: rgb(var(--v-theme-muted)); font-size: 12px; font-weight: 800; }
.user-total-hours strong { color: rgb(var(--v-theme-success)); font-size: 24px; font-weight: 900; }
.dialog-rewards-list { display: grid; gap: 9px; }
.dialog-rewards-list article { display: flex; align-items: flex-start; gap: 10px; padding: 12px; border: 1px solid rgb(var(--v-theme-border)); border-radius: 10px; background: rgb(var(--v-theme-surface-light)); }
.dialog-rewards-list article > div { min-width: 0; }
.dialog-rewards-list strong { font-size: 13px; font-weight: 900; }
.dialog-rewards-list p { margin: 4px 0; color: rgb(var(--v-theme-muted)); font-size: 12px; line-height: 1.5; }
.dialog-rewards-list span { color: rgb(var(--v-theme-muted)); font-size: 10px; font-weight: 800; }
@media (max-width: 1050px) { .top-users-grid { grid-template-columns: 1fr; } .reward-row { grid-template-columns: auto minmax(0, 1fr); } .reward-user { grid-column: 1 / -1; } }
@media (max-width: 650px) { .rewards-toolbar, .section-heading { align-items: stretch; flex-direction: column; } .reward-row { grid-template-columns: 1fr; } .reward-user { grid-column: auto; } .reward-title { align-items: flex-start; flex-direction: column; } }
</style>
