<template>
  <div class="home-page">
    <section aria-label="Dashboard key performance indicators" class="kpi-grid">
      <v-card
        v-for="item in dashboardKpis"
        :key="item.id"
        class="stat-card"
        elevation="0"
      >
        <div class="stat-icon" :class="item.tone">
          <v-icon>{{ item.icon }}</v-icon>
        </div>

        <span>{{ localize(item.label) }}</span>
        <strong>{{ item.value }}</strong>
        <p>{{ localize(item.note) }}</p>
      </v-card>
    </section>

    <v-card class="complaints-card" elevation="0">
      <div class="complaints-header">
        <div>
          <h2>{{ localize(dashboardCopy.complaints) }}</h2>
          <p>{{ localize(dashboardCopy.complaintsDescription) }}</p>
        </div>

        <div class="complaint-totals">
          <v-chip color="info" prepend-icon="mdi-alert-circle-outline" variant="tonal">
            {{ localize(dashboardCopy.newComplaints) }}: {{ complaintSummaryMock.new }}
          </v-chip>

          <v-chip color="warning" prepend-icon="mdi-clock-outline" variant="tonal">
            {{ localize(dashboardCopy.pendingComplaints) }}: {{ complaintSummaryMock.pending }}
          </v-chip>
        </div>
      </div>

      <v-table class="complaints-table">
        <thead>
          <tr>
            <th>{{ localize(dashboardCopy.complaintId) }}</th>
            <th>{{ localize(dashboardCopy.complainant) }}</th>
            <th>{{ localize(dashboardCopy.subject) }}</th>
            <th>{{ localize(dashboardCopy.service) }}</th>
            <th>{{ localize(dashboardCopy.submitted) }}</th>
            <th>{{ localize(dashboardCopy.status) }}</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="complaint in complaintsMock" :key="complaint.id">
            <td><strong class="complaint-id">{{ complaint.id }}</strong></td>
            <td>{{ localize(complaint.complainant) }}</td>
            <td>{{ localize(complaint.subject) }}</td>
            <td class="service-cell">{{ localize(complaint.service) }}</td>
            <td class="submitted-cell">{{ localize(complaint.submitted) }}</td>

            <td>
              <v-chip
                :color="complaint.status === 'new' ? 'info' : 'warning'"
                size="small"
                variant="tonal"
              >
                {{ localize(complaint.status === 'new' ? dashboardCopy.new : dashboardCopy.pending) }}
              </v-chip>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-card class="top-performers-card" elevation="0">
      <div class="top-performers-header">
        <div>
          <h2>{{ localize(dashboardCopy.topPerformers) }}</h2>
          <p>{{ localize(dashboardCopy.topPerformersDescription) }}</p>
        </div>

        <div class="performer-filters">
          <v-select
            v-model="selectedServingTypeId"
            density="comfortable"
            :disabled="servingTypesLoading"
            hide-details
            item-title="name"
            item-value="id"
            :items="servingTypes"
            :label="localize(dashboardCopy.serviceType)"
            :loading="servingTypesLoading"
            prepend-inner-icon="mdi-shape-outline"
            variant="outlined"
          />

          <v-text-field
            v-model="selectedMonth"
            density="comfortable"
            hide-details
            :label="localize(dashboardCopy.month)"
            prepend-inner-icon="mdi-calendar-month-outline"
            type="month"
            variant="outlined"
          />
        </div>
      </div>

      <div v-if="servingTypesError" class="performers-state">
        <v-alert color="error" type="error" variant="tonal">
          {{ servingTypesError }}
          <v-btn
            class="ms-2"
            color="error"
            size="small"
            variant="text"
            @click="loadServingTypes"
          >
            {{ localize(dashboardCopy.retry) }}
          </v-btn>
        </v-alert>
      </div>

      <div v-else-if="performersError" class="performers-state">
        <v-alert color="error" type="error" variant="tonal">
          {{ performersError }}
          <v-btn
            class="ms-2"
            color="error"
            size="small"
            variant="text"
            @click="loadTopPerformers"
          >
            {{ localize(dashboardCopy.retry) }}
          </v-btn>
        </v-alert>
      </div>

      <div v-else-if="performersLoading" class="performers-state performers-loading">
        <v-progress-circular color="primary" indeterminate size="30" width="3" />
        <span>{{ localize(dashboardCopy.loadingPerformers) }}</span>
      </div>

      <div
        v-else-if="selectedServingTypeId && selectedMonth && performers.length === 0"
        class="performers-state performers-empty"
      >
        <div class="empty-icon">
          <v-icon size="28">mdi-trophy-outline</v-icon>
        </div>

        <p>{{ localize(dashboardCopy.emptyPerformers) }}</p>
      </div>

      <div v-else-if="!selectedServingTypeId" class="performers-state performers-empty">
        <div class="empty-icon">
          <v-icon size="28">mdi-filter-outline</v-icon>
        </div>

        <p>{{ localize(dashboardCopy.selectServiceType) }}</p>
      </div>

      <div v-else class="performers-grid">
        <article
          v-for="performer in performers"
          :key="`${performer.user_id}-${performer.rank}`"
          class="performer-card"
        >
          <div class="performer-rank" :class="rankClass(performer.rank)">
            <v-icon v-if="performer.rank <= 3" size="18">mdi-trophy</v-icon>

            <span>#{{ performer.rank }}</span>
          </div>

          <v-avatar class="performer-avatar" color="primary" size="58">
            <v-img
              v-if="performer.profile_picture"
              :alt="performer.full_name"
              cover
              :src="performer.profile_picture"
            />

            <span v-else>{{ initials(performer.full_name) }}</span>
          </v-avatar>

          <div class="performer-copy">
            <strong>{{ performer.full_name }}</strong>

            <span>
              <v-icon size="15">mdi-calendar-check-outline</v-icon>
              {{ localize(dashboardCopy.completedOn) }} {{ formatPerformerDate(performer.date) }}
            </span>
          </div>
        </article>
      </div>
    </v-card>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, ref, watch } from 'vue'
  import {
    getServingTypes,
    getTopPerformers,
    type ServingType,
    type TopPerformer,
  } from '@/api'
  import {
    complaintsMock,
    complaintSummaryMock,
    dashboardCopy,
    dashboardKpis,
    type LocalizedText,
  } from '@/data/adminDashboardMock'
  import { useAppStore } from '@/stores/app'

  const appStore = useAppStore()
  const servingTypes = ref<ServingType[]>([])
  const selectedServingTypeId = ref<number | null>(null)
  const selectedMonth = ref(currentMonth())
  const performers = ref<TopPerformer[]>([])
  const servingTypesLoading = ref(false)
  const performersLoading = ref(false)
  const servingTypesError = ref<string | null>(null)
  const performersError = ref<string | null>(null)
  let performersRequestId = 0

  function currentMonth () {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  function localize (text: LocalizedText) {
    return text[appStore.locale]
  }

  function initials (name: string) {
    return name.trim().charAt(0).toUpperCase() || '?'
  }

  function rankClass (rank: number) {
    if (rank === 1) return 'performer-rank--gold'
    if (rank === 2) return 'performer-rank--silver'
    if (rank === 3) return 'performer-rank--bronze'
    return 'performer-rank--default'
  }

  function formatPerformerDate (value: string) {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return value
    }

    return new Intl.DateTimeFormat(
      appStore.locale === 'ar' ? 'ar-SY' : 'en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' },
    ).format(date)
  }

  async function loadServingTypes () {
    servingTypesLoading.value = true
    servingTypesError.value = null

    try {
      const response = await getServingTypes()

      if (!response.success) {
        throw new Error('Serving types request was not successful.')
      }

      const items = response.data
      servingTypes.value = items

      if (!items.some(item => item.id === selectedServingTypeId.value)) {
        selectedServingTypeId.value = items[0]?.id ?? null
      }
    } catch {
      servingTypes.value = []
      selectedServingTypeId.value = null
      performers.value = []
      servingTypesError.value = localize(dashboardCopy.servingTypesError)
    } finally {
      servingTypesLoading.value = false
    }
  }

  async function loadTopPerformers () {
    const requestId = ++performersRequestId
    const servingTypeId = selectedServingTypeId.value
    const month = selectedMonth.value

    if (!servingTypeId || !month) {
      performers.value = []
      performersLoading.value = false
      performersError.value = null
      return
    }

    performersLoading.value = true
    performersError.value = null

    try {
      const response = await getTopPerformers({
        serving_type_id: servingTypeId,
        month,
      })

      if (!response.success) {
        throw new Error('Top performers request was not successful.')
      }

      if (requestId === performersRequestId) {
        performers.value = response.data
      }
    } catch {
      if (requestId === performersRequestId) {
        performers.value = []
        performersError.value = localize(dashboardCopy.performersError)
      }
    } finally {
      if (requestId === performersRequestId) {
        performersLoading.value = false
      }
    }
  }

  watch([selectedServingTypeId, selectedMonth], () => {
    void loadTopPerformers()
  })

  onMounted(() => {
    void loadServingTypes()
  })

</script>

<style scoped>
.home-page {
  color: rgb(var(--v-theme-on-background));
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(180px, 1fr));
  gap: 18px;
}

.stat-card,
.complaints-card,
.top-performers-card {
  border: 1px solid rgb(var(--v-theme-border));
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.stat-card {
  min-height: 180px;
  padding: 21px;
  border-radius: 24px;
}

.stat-icon {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  margin-bottom: 17px;
  border-radius: 15px;
}

.stat-icon.teal {
  color: #11877e;
  background: rgba(25, 167, 155, 0.14);
}

.stat-icon.cyan {
  color: rgb(var(--v-theme-info));
  background: rgba(var(--v-theme-info), 0.14);
}

.stat-icon.gold {
  color: #b77b08;
  background: rgba(227, 167, 47, 0.15);
}

.stat-icon.orange {
  color: #c77822;
  background: rgba(225, 132, 45, 0.14);
}

.stat-icon.pink {
  color: rgb(var(--v-theme-error));
  background: rgba(var(--v-theme-error), 0.14);
}

.stat-card > span {
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-weight: 700;
}

.stat-card > strong {
  display: block;
  margin-top: 5px;
  font-size: 29px;
  font-weight: 900;
}

.stat-card p {
  margin: 7px 0 0;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
}

.complaints-card {
  margin-top: 22px;
  overflow: hidden;
  border-radius: 24px;
}

.top-performers-card {
  margin-top: 22px;
  overflow: hidden;
  border-radius: 24px;
}

.top-performers-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 24px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.top-performers-header h2,
.top-performers-header p {
  margin: 0;
}

.top-performers-header h2 {
  font-size: 20px;
  font-weight: 900;
}

.top-performers-header p {
  max-width: 540px;
  margin-top: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
}

.performer-filters {
  width: min(100%, 520px);
  display: grid;
  grid-template-columns: minmax(220px, 1.3fr) minmax(170px, 1fr);
  gap: 12px;
}

.performers-state {
  padding: 30px 24px;
}

.performers-loading,
.performers-empty {
  min-height: 176px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-weight: 700;
}

.performers-empty {
  flex-direction: column;
  text-align: center;
}

.performers-empty p {
  margin: 0;
}

.empty-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 17px;
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.12);
}

.performers-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  padding: 24px;
}

.performer-card {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 17px;
  position: relative;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 18px;
  background: rgb(var(--v-theme-surface-light));
}

.performer-rank {
  min-width: 48px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  position: absolute;
  inset-block-start: 10px;
  inset-inline-end: 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
}

.performer-rank--gold {
  color: #986800;
  background: rgba(227, 167, 47, 0.2);
}

.performer-rank--silver {
  color: #657080;
  background: rgba(125, 135, 151, 0.18);
}

.performer-rank--bronze {
  color: #a95f2b;
  background: rgba(190, 112, 57, 0.17);
}

.performer-rank--default {
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.12);
}

.performer-avatar {
  flex: 0 0 auto;
  color: white;
  font-size: 19px;
  font-weight: 900;
}

.performer-copy {
  min-width: 0;
  display: grid;
  gap: 7px;
  padding-inline-end: 42px;
}

.performer-copy strong {
  overflow: hidden;
  font-size: 14px;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.performer-copy span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 700;
}

.complaints-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 24px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.complaints-header h2,
.complaints-header p {
  margin: 0;
}

.complaints-header h2 {
  font-size: 20px;
  font-weight: 900;
}

.complaints-header p {
  margin-top: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
}

.complaint-totals {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.complaints-table {
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
}

.complaints-table th {
  height: 52px !important;
  color: rgb(var(--v-theme-muted));
  background: rgb(var(--v-theme-surface-light));
  font-size: 11px;
  font-weight: 900 !important;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.complaints-table td {
  height: 66px !important;
  border-color: rgb(var(--v-theme-border)) !important;
  font-size: 13px;
  font-weight: 600;
}

.complaint-id {
  color: rgb(var(--v-theme-primary-darken-1));
  font-weight: 900;
}

.service-cell,
.submitted-cell {
  color: rgb(var(--v-theme-muted));
}

.submitted-cell {
  white-space: nowrap;
}

@media (max-width: 1280px) {
  .kpi-grid {
    grid-template-columns: repeat(3, minmax(190px, 1fr));
  }

  .performers-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .complaints-header,
  .top-performers-header {
    flex-direction: column;
  }

  .complaint-totals {
    justify-content: flex-start;
  }

  .performer-filters {
    width: 100%;
  }

  .performers-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .performer-filters {
    grid-template-columns: 1fr;
  }
}
</style>
