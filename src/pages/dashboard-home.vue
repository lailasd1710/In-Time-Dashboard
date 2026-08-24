<template>
  <div class="home-page">
    <section class="report-toolbar">
      <div>
        <h1>{{ t('home.dashboardReport') }}</h1>
        <p v-if="report">{{ t('home.generatedAt', { date: formatDateTime(report.generated_at) }) }}</p>
      </div>

      <v-btn
        color="primary"
        :loading="reportLoading"
        prepend-icon="mdi-refresh"
        variant="tonal"
        @click="loadDashboardReport"
      >
        {{ t('common.refresh') }}
      </v-btn>
    </section>

    <v-alert v-if="reportError" color="error" type="error" variant="tonal">
      {{ reportError }}
      <template #append>
        <v-btn color="error" size="small" variant="text" @click="loadDashboardReport">
          {{ t('common.retry') }}
        </v-btn>
      </template>
    </v-alert>

    <template v-if="reportLoading && !report">
      <section class="summary-grid">
        <v-skeleton-loader v-for="index in 3" :key="index" type="article" />
      </section>

      <v-skeleton-loader class="mt-5" type="table" />
    </template>

    <template v-else-if="report">
      <section class="summary-grid">
        <v-card
          v-for="group in summaryGroups"
          :key="group.id"
          class="summary-card"
          elevation="0"
        >
          <div class="summary-heading">
            <div class="summary-icon" :class="group.tone">
              <v-icon>{{ group.icon }}</v-icon>
            </div>

            <div>
              <span>{{ group.title }}</span>
              <strong>{{ group.total }}</strong>
            </div>
          </div>

          <div class="metrics-grid">
            <div v-for="metric in group.metrics" :key="metric.label" class="metric-box">
              <span>{{ metric.label }}</span>
              <strong>{{ metric.value }}</strong>
            </div>
          </div>
        </v-card>
      </section>

      <v-card class="period-card" elevation="0">
        <div class="period-header">
          <div>
            <h2>{{ t('home.complaintsReport') }}</h2>
            <p>{{ t('home.complaintsReportDescription') }}</p>
          </div>

          <v-tabs v-model="selectedPeriod" color="primary">
            <v-tab value="weekly">{{ t('home.weekly') }}</v-tab>
            <v-tab value="monthly">{{ t('home.monthly') }}</v-tab>
          </v-tabs>
        </div>

        <div class="period-summary">
          <span>
            <v-icon size="18">mdi-calendar-range-outline</v-icon>
            {{ activeComplaintPeriod.period }}
          </span>

          <v-chip color="primary" variant="tonal">
            {{ t('home.complaintsCount', { count: activeComplaintPeriod.total }) }}
          </v-chip>
        </div>

        <div v-if="activeComplaintPeriod.complaints.length > 0" class="report-complaints">
          <article
            v-for="complaint in activeComplaintPeriod.complaints"
            :key="complaint.id"
            class="report-complaint"
            @click="openComplaint(complaint.id)"
          >
            <div class="complaint-heading">
              <div>
                <span>#{{ complaint.id }}</span>
                <h3>{{ reasonLabel(complaint.reason) }}</h3>
              </div>

              <v-chip :color="statusColor(complaint.status)" size="small" variant="tonal">
                {{ statusLabel(complaint.status) }}
              </v-chip>
              <v-chip
                v-if="complaint.outcome"
                :color="complaint.outcome === 'justified' ? 'success' : 'secondary'"
                size="x-small"
                variant="flat"
              >
                {{ complaint.outcome === 'justified' ? t('complaintLabels.inFavorOfComplainant') : t('complaintLabels.inFavorOfAccused') }}
              </v-chip>
            </div>

            <p class="complaint-description">{{ complaint.description }}</p>

            <div class="complaint-data-grid">
              <div>
                <span>{{ t('home.servingId') }}</span>
                <strong>#{{ complaint.serving_id }}</strong>
              </div>

              <div>
                <span>{{ t('home.complainantId') }}</span>
                <strong>#{{ complaint.complainant_id }}</strong>
              </div>

              <div>
                <span>{{ t('home.accusedUserId') }}</span>
                <strong>#{{ complaint.accused_user_id }}</strong>
              </div>

              <div>
                <span>{{ t('home.servingRequestId') }}</span>
                <strong>{{ complaint.serving_request_id ? `#${complaint.serving_request_id}` : t('common.unavailable') }}</strong>
              </div>

              <div>
                <span>{{ t('common.createdAt') }}</span>
                <strong>{{ formatDateTime(complaint.created_at) }}</strong>
              </div>

              <div>
                <span>{{ t('common.updatedAt') }}</span>
                <strong>{{ formatDateTime(complaint.updated_at) }}</strong>
              </div>
            </div>

            <div v-if="complaint.admin_note" class="admin-note">
              <v-icon color="primary" size="18">mdi-shield-account-outline</v-icon>

              <div>
                <span>{{ t('complaints.adminNote') }}</span>
                <p>{{ complaint.admin_note }}</p>
              </div>
            </div>

            <div class="documents-status">
              <span>
                <v-icon size="17">mdi-file-document-multiple-outline</v-icon>
                {{ requestedFromLabel(complaint.documents_requested_from) }}
              </span>

              <span v-if="complaint.documents_due_at">
                <v-icon size="17">mdi-calendar-clock-outline</v-icon>
                {{ t('home.documentsDueAt', { date: formatDateTime(complaint.documents_due_at) }) }}
              </span>

              <v-chip
                :color="complaint.complainant_documents_uploaded ? 'success' : 'secondary'"
                size="x-small"
                variant="tonal"
              >
                {{ t('home.complainantDocuments') }}:
                {{ complaint.complainant_documents_uploaded ? t('complaints.documentsUploaded') : t('complaints.awaitingUpload') }}
              </v-chip>

              <v-chip
                :color="complaint.accused_documents_uploaded ? 'success' : 'secondary'"
                size="x-small"
                variant="tonal"
              >
                {{ t('home.accusedDocuments') }}:
                {{ complaint.accused_documents_uploaded ? t('complaints.documentsUploaded') : t('complaints.awaitingUpload') }}
              </v-chip>

              <v-chip
                :color="complaint.attachment_url ? 'info' : 'secondary'"
                :href="complaint.attachment_url || undefined"
                :prepend-icon="complaint.attachment_url ? 'mdi-open-in-new' : 'mdi-paperclip-off'"
                size="x-small"
                :target="complaint.attachment_url ? '_blank' : undefined"
                variant="tonal"
              >
                {{ complaint.attachment_name || complaint.attachment_path || (complaint.attachment_url ? t('complaints.hasAttachment') : t('complaints.noAttachment')) }}
              </v-chip>
            </div>
          </article>
        </div>

        <div v-else class="empty-period">
          <v-icon color="primary" size="38">mdi-message-check-outline</v-icon>
          <p>{{ t('home.noPeriodComplaints') }}</p>
        </div>
      </v-card>
    </template>

    <v-card class="top-performers-card" elevation="0">
      <div class="top-performers-header">
        <div>
          <h2>{{ t('home.topPerformers') }}</h2>
          <p>{{ t('home.topPerformersDescription') }}</p>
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
            :label="t('home.serviceType')"
            :loading="servingTypesLoading"
            prepend-inner-icon="mdi-shape-outline"
            variant="outlined"
          />

          <v-text-field
            v-model="selectedMonth"
            density="comfortable"
            hide-details
            :label="t('home.month')"
            prepend-inner-icon="mdi-calendar-month-outline"
            type="month"
            variant="outlined"
          />
        </div>
      </div>

      <div v-if="servingTypesError || performersError" class="performers-state">
        <v-alert color="error" type="error" variant="tonal">
          {{ servingTypesError || performersError }}
        </v-alert>
      </div>

      <div v-else-if="performersLoading || servingTypesLoading" class="performers-state performers-loading">
        <v-progress-circular color="primary" indeterminate size="30" width="3" />
        <span>{{ t('home.loadingPerformers') }}</span>
      </div>

      <div v-else-if="performers.length === 0" class="performers-state performers-empty">
        <v-icon size="32">mdi-trophy-outline</v-icon>
        <p>{{ t('home.emptyPerformers') }}</p>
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
            <span>{{ t('home.completedOn') }} {{ formatDate(performer.date) }}</span>
          </div>
        </article>
      </div>
    </v-card>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import {
    type DashboardReportData,
    getDashboardReport,
    getServingTypes,
    getTopPerformers,
    type ServingType,
    type TopPerformer,
  } from '@/api'
  import { useAppStore } from '@/stores/app'

  const { t } = useI18n()
  const router = useRouter()
  const appStore = useAppStore()
  const report = ref<DashboardReportData | null>(null)
  const reportLoading = ref(false)
  const reportError = ref('')
  const selectedPeriod = ref<'weekly' | 'monthly'>('weekly')
  const servingTypes = ref<ServingType[]>([])
  const selectedServingTypeId = ref<number | null>(null)
  const selectedMonth = ref(currentMonth())
  const performers = ref<TopPerformer[]>([])
  const servingTypesLoading = ref(false)
  const performersLoading = ref(false)
  const servingTypesError = ref('')
  const performersError = ref('')
  let performersRequestId = 0

  const summaryGroups = computed(() => {
    if (!report.value) return []

    return [
      {
        id: 'users',
        title: t('home.usersSummary'),
        total: report.value.users.total_users,
        icon: 'mdi-account-group-outline',
        tone: 'teal',
        metrics: [
          { label: t('home.activeUsers'), value: report.value.users.active_users },
          { label: t('home.blockedUsers'), value: report.value.users.blocked_users },
          { label: t('home.activePercentage'), value: `${report.value.users.active_percentage}%` },
        ],
      },
      {
        id: 'servings',
        title: t('home.servingsSummary'),
        total: report.value.servings.total_servings,
        icon: 'mdi-briefcase-outline',
        tone: 'gold',
        metrics: [
          { label: t('home.voluntaryServings'), value: report.value.servings.voluntary_servings },
          { label: t('home.paidServings'), value: report.value.servings.paid_servings },
          { label: t('home.exchangeServings'), value: report.value.servings.exchange_servings },
        ],
      },
      {
        id: 'complaints',
        title: t('home.complaintsSummary'),
        total: report.value.complaints.total_complaints,
        icon: 'mdi-message-alert-outline',
        tone: 'pink',
        metrics: [
          { label: t('complaints.pending'), value: report.value.complaints.pending },
          { label: t('complaints.awaitingDocuments'), value: report.value.complaints.awaiting_documents },
          { label: t('complaints.underReview'), value: report.value.complaints.under_review },
          { label: t('complaintLabels.resolved'), value: report.value.complaints.resolved },
        ],
      },
    ]
  })

  const activeComplaintPeriod = computed(() => {
    if (!report.value) return { period: '', total: 0, complaints: [] }
    return selectedPeriod.value === 'weekly'
      ? report.value.weekly_complaints
      : report.value.monthly_complaints
  })

  function currentMonth () {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  function formatDateTime (value: string) {
    return new Intl.DateTimeFormat(appStore.locale === 'ar' ? 'ar-SY' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  }

  function formatDate (value: string) {
    return new Intl.DateTimeFormat(appStore.locale === 'ar' ? 'ar-SY' : 'en-GB', {
      dateStyle: 'medium',
    }).format(new Date(value))
  }

  function statusLabel (status: string) {
    const labels: Record<string, string> = {
      pending: t('complaints.pending'),
      awaiting_documents: t('complaints.awaitingDocuments'),
      under_review: t('complaints.underReview'),
      resolved: t('complaintLabels.resolved'),
    }
    return labels[status] || status
  }

  function statusColor (status: string) {
    if (status === 'pending') return 'warning'
    if (status === 'awaiting_documents') return 'orange'
    if (status === 'under_review') return 'info'
    if (status === 'resolved') return 'success'
    return 'secondary'
  }

  function reasonLabel (reason: string) {
    if (reason === 'service_not_delivered') return t('system.reasonNotDelivered')
    return reason
  }

  function requestedFromLabel (requestedFrom: string | null) {
    if (requestedFrom === 'both') return t('complaints.requestedFromBoth')
    if (requestedFrom === 'complainant') return t('complaints.requestedFromComplainant')
    if (requestedFrom === 'accused') return t('complaints.requestedFromAccused')
    return t('home.noDocumentsRequested')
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

  function openComplaint (complaintId: number) {
    router.push({ name: 'ComplaintDetails', params: { id: complaintId } })
  }

  async function loadDashboardReport () {
    reportLoading.value = true
    reportError.value = ''
    try {
      const response = await getDashboardReport()
      report.value = response.data
    } catch (error) {
      reportError.value = (error as Error).message || t('home.dashboardLoadError')
    } finally {
      reportLoading.value = false
    }
  }

  async function loadServingTypes () {
    servingTypesLoading.value = true
    servingTypesError.value = ''
    try {
      const response = await getServingTypes()
      servingTypes.value = response.data
      selectedServingTypeId.value = response.data[0]?.id ?? null
    } catch (error) {
      servingTypesError.value = (error as Error).message || t('home.servingTypesError')
    } finally {
      servingTypesLoading.value = false
    }
  }

  async function loadTopPerformers () {
    const requestId = ++performersRequestId
    if (!selectedServingTypeId.value || !selectedMonth.value) {
      performers.value = []
      return
    }

    performersLoading.value = true
    performersError.value = ''
    try {
      const response = await getTopPerformers({
        serving_type_id: selectedServingTypeId.value,
        month: selectedMonth.value,
      })
      if (requestId === performersRequestId) performers.value = response.data
    } catch (error) {
      if (requestId === performersRequestId) {
        performers.value = []
        performersError.value = (error as Error).message || t('home.performersError')
      }
    } finally {
      if (requestId === performersRequestId) performersLoading.value = false
    }
  }

  watch([selectedServingTypeId, selectedMonth], loadTopPerformers)

  onMounted(() => {
    loadDashboardReport()
    loadServingTypes()
  })
</script>

<style scoped>
.home-page {
  display: grid;
  gap: 20px;
  color: rgb(var(--v-theme-on-background));
}

.report-toolbar,
.summary-card,
.period-card,
.top-performers-card {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 18px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.report-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
}

.report-toolbar h1,
.report-toolbar p,
.period-header h2,
.period-header p,
.top-performers-header h2,
.top-performers-header p {
  margin: 0;
}

.report-toolbar h1 {
  font-size: 22px;
  font-weight: 900;
}

.report-toolbar p,
.period-header p,
.top-performers-header p {
  margin-top: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.summary-card {
  padding: 20px;
}

.summary-heading {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 16px;
}

.summary-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
}

.summary-icon.teal { color: #11877e; background: rgba(25, 167, 155, 0.14); }
.summary-icon.gold { color: #b77b08; background: rgba(227, 167, 47, 0.15); }
.summary-icon.pink { color: rgb(var(--v-theme-error)); background: rgba(var(--v-theme-error), 0.12); }

.summary-heading span,
.summary-heading strong {
  display: block;
}

.summary-heading span,
.metric-box span,
.complaint-data-grid span,
.admin-note span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.summary-heading strong {
  font-size: 27px;
  font-weight: 900;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.metric-box {
  display: grid;
  gap: 5px;
  padding: 11px;
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
}

.metric-box strong {
  font-size: 17px;
  font-weight: 900;
}

.period-card,
.top-performers-card {
  overflow: hidden;
}

.period-header,
.top-performers-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.period-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 22px;
  background: rgb(var(--v-theme-surface-light));
}

.period-summary > span,
.documents-status > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-weight: 800;
}

.report-complaints {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: 20px;
}

.report-complaint {
  min-width: 0;
  padding: 17px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 14px;
  background: rgb(var(--v-theme-surface-light));
  cursor: pointer;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.report-complaint:hover {
  border-color: rgb(var(--v-theme-primary));
  transform: translateY(-2px);
}

.complaint-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.complaint-heading span {
  color: rgb(var(--v-theme-primary));
  font-size: 12px;
  font-weight: 900;
}

.complaint-heading h3 {
  margin: 3px 0 0;
  font-size: 17px;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.complaint-description {
  margin: 12px 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.65;
}

.complaint-data-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.complaint-data-grid > div {
  display: grid;
  gap: 3px;
  padding: 9px;
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
}

.complaint-data-grid strong {
  font-size: 12px;
  font-weight: 900;
}

.admin-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px;
  padding: 10px;
  border-radius: 9px;
  background: rgba(var(--v-theme-primary), 0.08);
}

.admin-note p {
  margin: 2px 0 0;
  font-size: 13px;
  line-height: 1.55;
}

.documents-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 11px;
}

.empty-period,
.performers-state {
  display: grid;
  place-items: center;
  gap: 9px;
  min-height: 150px;
  padding: 25px;
  color: rgb(var(--v-theme-muted));
  text-align: center;
}

.empty-period p,
.performers-state p {
  margin: 0;
}

.performer-filters {
  display: grid;
  grid-template-columns: minmax(210px, 1.2fr) minmax(160px, 1fr);
  gap: 10px;
  width: min(100%, 500px);
}

.performers-loading {
  display: flex;
}

.performers-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 13px;
  padding: 20px;
}

.performer-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 13px;
  background: rgb(var(--v-theme-surface-light));
}

.performer-rank {
  position: absolute;
  inset-block-start: 9px;
  inset-inline-end: 9px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
}

.performer-rank--gold { color: #986800; background: rgba(227, 167, 47, 0.2); }
.performer-rank--silver { color: #657080; background: rgba(125, 135, 151, 0.18); }
.performer-rank--bronze { color: #a95f2b; background: rgba(190, 112, 57, 0.17); }
.performer-rank--default { color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), 0.12); }

.performer-avatar {
  flex: 0 0 auto;
  color: white;
  font-weight: 900;
}

.performer-copy {
  display: grid;
  gap: 6px;
  min-width: 0;
  padding-inline-end: 42px;
}

.performer-copy strong {
  overflow: hidden;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.performer-copy span {
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 700;
}

@media (max-width: 1100px) {
  .summary-grid,
  .performers-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .report-complaints {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .report-toolbar,
  .period-header,
  .top-performers-header,
  .period-summary {
    align-items: stretch;
    flex-direction: column;
  }

  .summary-grid,
  .performers-grid,
  .performer-filters {
    grid-template-columns: 1fr;
  }

  .period-header :deep(.v-tabs) {
    width: 100%;
  }
}
</style>
