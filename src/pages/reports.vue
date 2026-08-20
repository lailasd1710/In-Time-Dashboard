<template>
  <div class="reports-page">
    <section class="reports-hero">
      <div class="hero-copy">
        <div class="hero-mark"><v-icon size="30">mdi-file-chart-outline</v-icon></div>

        <div>
          <span>IN TIME · ADMINISTRATION</span>
          <h1>{{ t('reports.title') }}</h1>
          <p>{{ t('reports.subtitle') }}</p>
        </div>
      </div>

      <div class="report-actions">
        <v-btn
          color="primary"
          :loading="exportingExcel"
          prepend-icon="mdi-file-excel-outline"
          variant="flat"
          @click="downloadExcel"
        >
          {{ t('reports.exportExcel') }}
        </v-btn>

        <v-btn
          color="primary"
          prepend-icon="mdi-file-pdf-box"
          variant="outlined"
          @click="showPdfComingSoon"
        >
          {{ t('reports.exportPdf') }}
        </v-btn>

        <v-btn
          icon="mdi-refresh"
          :loading="loading"
          :title="t('common.refresh')"
          variant="tonal"
          @click="loadReports"
        />
      </div>
    </section>

    <v-alert v-if="errorMessage" color="error" type="error" variant="tonal">
      {{ errorMessage }}
      <template #append>
        <v-btn color="error" size="small" variant="text" @click="loadReports">
          {{ t('common.retry') }}
        </v-btn>
      </template>
    </v-alert>

    <template v-if="loading && !hasReportData">
      <div class="summary-grid">
        <v-skeleton-loader v-for="index in 3" :key="index" type="article" />
      </div>

      <v-skeleton-loader type="table" />
    </template>

    <template v-else-if="hasReportData">
      <section class="summary-grid">
        <v-card v-for="section in reportSections" :key="section.id" class="summary-card" elevation="0">
          <div class="summary-card-heading">
            <div class="section-icon" :class="section.tone">
              <v-icon>{{ section.icon }}</v-icon>
            </div>

            <div>
              <span>{{ section.title }}</span>
              <strong>{{ section.total }}</strong>
            </div>
          </div>

          <div class="metrics-list">
            <div v-for="metric in section.metrics" :key="metric.label">
              <span>{{ metric.label }}</span>
              <strong>{{ metric.value }}</strong>
            </div>
          </div>
        </v-card>
      </section>

      <v-card class="complaints-report-card" elevation="0">
        <div class="complaints-report-header">
          <div>
            <h2>{{ t('reports.periodComplaints') }}</h2>
            <p>{{ t('reports.periodComplaintsDescription') }}</p>
          </div>

          <v-tabs v-model="selectedPeriod" color="primary">
            <v-tab value="weekly">{{ t('reports.weeklyReport') }}</v-tab>
            <v-tab value="monthly">{{ t('reports.monthlyReport') }}</v-tab>
          </v-tabs>
        </div>

        <div class="period-strip">
          <span>
            <v-icon size="18">mdi-calendar-range-outline</v-icon>
            {{ selectedComplaintReport?.period }}
          </span>

          <v-chip color="primary" variant="tonal">
            {{ t('reports.complaintsTotal', { count: selectedComplaintReport?.total || 0 }) }}
          </v-chip>
        </div>

        <div v-if="selectedComplaintReport?.complaints.length" class="complaints-list">
          <article
            v-for="complaint in selectedComplaintReport.complaints"
            :key="complaint.id"
            class="complaint-row"
            @click="openComplaint(complaint.id)"
          >
            <div class="complaint-main">
              <div class="complaint-title">
                <span>#{{ complaint.id }}</span>
                <h3>{{ reasonLabel(complaint.reason) }}</h3>
              </div>

              <p>{{ complaint.description }}</p>

              <div class="complaint-relations">
                <span>{{ t('reports.serviceNumber', { id: complaint.serving_id }) }}</span>
                <span>{{ t('reports.complainantNumber', { id: complaint.complainant_id }) }}</span>
                <span>{{ t('reports.accusedNumber', { id: complaint.accused_user_id }) }}</span>

                <span v-if="complaint.serving_request_id">
                  {{ t('reports.requestNumber', { id: complaint.serving_request_id }) }}
                </span>
              </div>
            </div>

            <div class="complaint-state">
              <v-chip :color="statusColor(complaint.status)" size="small" variant="tonal">
                {{ statusLabel(complaint.status) }}
              </v-chip>

              <span>{{ formatDateTime(complaint.created_at) }}</span>
              <small>{{ t('reports.updatedAt', { date: formatDateTime(complaint.updated_at) }) }}</small>
            </div>

            <div v-if="complaint.admin_note" class="complaint-note">
              <v-icon color="primary" size="18">mdi-shield-account-outline</v-icon>
              <p>{{ complaint.admin_note }}</p>
            </div>

            <div class="complaint-documents">
              <span>
                <v-icon size="17">mdi-file-document-multiple-outline</v-icon>
                {{ requestedFromLabel(complaint.documents_requested_from) }}
              </span>

              <span v-if="complaint.documents_due_at">
                <v-icon size="17">mdi-calendar-clock-outline</v-icon>
                {{ formatDateTime(complaint.documents_due_at) }}
              </span>

              <v-chip
                :color="complaint.complainant_documents_uploaded ? 'success' : 'secondary'"
                size="x-small"
                variant="tonal"
              >
                {{ t('reports.complainantDocuments') }}:
                {{ complaint.complainant_documents_uploaded ? t('complaints.documentsUploaded') : t('complaints.awaitingUpload') }}
              </v-chip>

              <v-chip
                :color="complaint.accused_documents_uploaded ? 'success' : 'secondary'"
                size="x-small"
                variant="tonal"
              >
                {{ t('reports.accusedDocuments') }}:
                {{ complaint.accused_documents_uploaded ? t('complaints.documentsUploaded') : t('complaints.awaitingUpload') }}
              </v-chip>

              <v-chip
                :color="complaint.attachment_url ? 'info' : 'secondary'"
                :href="complaint.attachment_url || undefined"
                :prepend-icon="complaint.attachment_url ? 'mdi-open-in-new' : 'mdi-paperclip-off'"
                size="x-small"
                :target="complaint.attachment_url ? '_blank' : undefined"
                variant="tonal"
                @click.stop
              >
                {{ complaint.attachment_name || complaint.attachment_path || t('complaints.noAttachment') }}
              </v-chip>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <v-icon color="primary" size="40">mdi-message-check-outline</v-icon>
          <p>{{ t('reports.emptyComplaints') }}</p>
        </div>
      </v-card>
    </template>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="4500">
      {{ snackbar.message }}
      <template #actions>
        <v-btn variant="text" @click="snackbar.show = false">{{ t('common.close') }}</v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import {
    type DashboardComplaintPeriod,
    type DashboardReportData,
    exportReportsExcel,
    getComplaintsReport,
    getMonthlyComplaintsReport,
    getServingsReport,
    getUsersReport,
    getWeeklyComplaintsReport,
  } from '@/api'
  import { useAppStore } from '@/stores/app'

  const { t } = useI18n()
  const router = useRouter()
  const appStore = useAppStore()
  const users = ref<DashboardReportData['users'] | null>(null)
  const servings = ref<DashboardReportData['servings'] | null>(null)
  const complaints = ref<DashboardReportData['complaints'] | null>(null)
  const weeklyComplaints = ref<DashboardComplaintPeriod | null>(null)
  const monthlyComplaints = ref<DashboardComplaintPeriod | null>(null)
  const selectedPeriod = ref<'weekly' | 'monthly'>('weekly')
  const loading = ref(false)
  const exportingExcel = ref(false)
  const errorMessage = ref('')
  const snackbar = ref({ show: false, color: 'success', message: '' })

  const hasReportData = computed(() => Boolean(
    users.value && servings.value && complaints.value && weeklyComplaints.value && monthlyComplaints.value,
  ))

  const selectedComplaintReport = computed(() => selectedPeriod.value === 'weekly'
    ? weeklyComplaints.value
    : monthlyComplaints.value)

  const reportSections = computed(() => {
    if (!users.value || !servings.value || !complaints.value) return []

    return [
      {
        id: 'users',
        title: t('reports.users'),
        total: users.value.total_users,
        icon: 'mdi-account-group-outline',
        tone: 'teal',
        metrics: [
          { label: t('reports.activeUsers'), value: users.value.active_users },
          { label: t('reports.blockedUsers'), value: users.value.blocked_users },
          { label: t('reports.activePercentage'), value: `${users.value.active_percentage}%` },
        ],
      },
      {
        id: 'servings',
        title: t('reports.servings'),
        total: servings.value.total_servings,
        icon: 'mdi-briefcase-outline',
        tone: 'gold',
        metrics: [
          { label: t('reports.voluntaryServings'), value: servings.value.voluntary_servings },
          { label: t('reports.paidServings'), value: servings.value.paid_servings },
          { label: t('reports.exchangeServings'), value: servings.value.exchange_servings },
        ],
      },
      {
        id: 'complaints',
        title: t('reports.complaints'),
        total: complaints.value.total_complaints,
        icon: 'mdi-message-alert-outline',
        tone: 'pink',
        metrics: [
          { label: t('complaints.pending'), value: complaints.value.pending },
          { label: t('complaints.awaitingDocuments'), value: complaints.value.awaiting_documents },
          { label: t('complaints.underReview'), value: complaints.value.under_review },
          { label: t('complaints.solved'), value: complaints.value.resolved },
          { label: t('complaints.rejected'), value: complaints.value.rejected },
        ],
      },
    ]
  })

  function formatDateTime (value: string) {
    return new Intl.DateTimeFormat(appStore.locale === 'ar' ? 'ar-SY' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  }

  function statusLabel (status: string) {
    const labels: Record<string, string> = {
      pending: t('complaints.pending'),
      awaiting_documents: t('complaints.awaitingDocuments'),
      under_review: t('complaints.underReview'),
      resolved: t('complaints.solved'),
      rejected: t('complaints.rejected'),
    }
    return labels[status] || status
  }

  function statusColor (status: string) {
    if (status === 'pending') return 'warning'
    if (status === 'awaiting_documents') return 'orange'
    if (status === 'under_review') return 'info'
    if (status === 'resolved') return 'success'
    if (status === 'rejected') return 'error'
    return 'secondary'
  }

  function reasonLabel (reason: string) {
    return reason === 'service_not_delivered' ? t('system.reasonNotDelivered') : reason
  }

  function requestedFromLabel (value: string | null) {
    if (value === 'both') return t('complaints.requestedFromBoth')
    if (value === 'complainant') return t('complaints.requestedFromComplainant')
    if (value === 'accused') return t('complaints.requestedFromAccused')
    return t('reports.noDocumentsRequested')
  }

  function openComplaint (complaintId: number) {
    router.push({ name: 'ComplaintDetails', params: { id: complaintId } })
  }

  async function loadReports () {
    loading.value = true
    errorMessage.value = ''
    try {
      const [usersResponse, servingsResponse, complaintsResponse, weeklyResponse, monthlyResponse] = await Promise.all([
        getUsersReport(),
        getServingsReport(),
        getComplaintsReport(),
        getWeeklyComplaintsReport(),
        getMonthlyComplaintsReport(),
      ])
      users.value = usersResponse.data
      servings.value = servingsResponse.data
      complaints.value = complaintsResponse.data
      weeklyComplaints.value = weeklyResponse.data
      monthlyComplaints.value = monthlyResponse.data
    } catch (error) {
      errorMessage.value = (error as Error).message || t('reports.loadError')
    } finally {
      loading.value = false
    }
  }

  async function downloadExcel () {
    exportingExcel.value = true
    try {
      const file = await exportReportsExcel()
      const url = URL.createObjectURL(file.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.filename
      document.body.append(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      snackbar.value = { show: true, color: 'success', message: t('reports.excelSuccess') }
    } catch (error) {
      snackbar.value = {
        show: true,
        color: 'error',
        message: (error as Error).message || t('reports.excelError'),
      }
    } finally {
      exportingExcel.value = false
    }
  }

  function showPdfComingSoon () {
    snackbar.value = { show: true, color: 'info', message: t('reports.pdfComingSoon') }
  }

  onMounted(loadReports)
</script>

<style scoped>
.reports-page {
  display: grid;
  gap: 20px;
  color: rgb(var(--v-theme-on-background));
}

.reports-hero,
.summary-card,
.complaints-report-card {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 18px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.reports-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 24px;
  color: white;
  background: radial-gradient(circle at 88% 18%, rgba(255, 255, 255, 0.18), transparent 25%), linear-gradient(130deg, rgb(var(--v-theme-primary-darken-1)), rgb(var(--v-theme-primary)));
}

.hero-copy,
.report-actions,
.summary-card-heading,
.period-strip,
.complaint-relations,
.complaint-documents {
  display: flex;
  align-items: center;
}

.hero-copy {
  gap: 14px;
}

.hero-mark {
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.16);
}

.hero-copy span {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.12em;
  opacity: 0.75;
}

.hero-copy h1 {
  margin: 4px 0;
  font-size: 27px;
  font-weight: 900;
}

.hero-copy p {
  margin: 0;
  font-size: 13px;
  opacity: 0.8;
}

.report-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 9px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}

.summary-card {
  padding: 19px;
}

.summary-card-heading {
  gap: 12px;
  margin-bottom: 15px;
}

.section-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 13px;
}

.section-icon.teal { color: #11877e; background: rgba(25, 167, 155, 0.14); }
.section-icon.gold { color: #b77b08; background: rgba(227, 167, 47, 0.15); }
.section-icon.pink { color: rgb(var(--v-theme-error)); background: rgba(var(--v-theme-error), 0.12); }

.summary-card-heading span,
.summary-card-heading strong {
  display: block;
}

.summary-card-heading span,
.metrics-list span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.summary-card-heading strong {
  font-size: 27px;
  font-weight: 900;
}

.metrics-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.metrics-list > div {
  display: grid;
  gap: 4px;
  padding: 10px;
  border-radius: 9px;
  background: rgb(var(--v-theme-surface-light));
}

.metrics-list strong {
  font-size: 17px;
  font-weight: 900;
}

.complaints-report-card {
  overflow: hidden;
}

.complaints-report-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.complaints-report-header h2,
.complaints-report-header p {
  margin: 0;
}

.complaints-report-header h2 {
  font-size: 20px;
  font-weight: 900;
}

.complaints-report-header p {
  margin-top: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
}

.period-strip {
  justify-content: space-between;
  gap: 12px;
  padding: 13px 22px;
  background: rgb(var(--v-theme-surface-light));
}

.period-strip > span,
.complaint-documents > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.complaints-list {
  display: grid;
  gap: 11px;
  padding: 18px;
}

.complaint-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px 18px;
  padding: 16px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 13px;
  background: rgb(var(--v-theme-surface-light));
  cursor: pointer;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.complaint-row:hover {
  border-color: rgb(var(--v-theme-primary));
  transform: translateY(-1px);
}

.complaint-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.complaint-title span {
  color: rgb(var(--v-theme-primary));
  font-size: 12px;
  font-weight: 900;
}

.complaint-title h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 900;
}

.complaint-main > p {
  margin: 7px 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.6;
}

.complaint-relations {
  flex-wrap: wrap;
  gap: 7px 14px;
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 800;
}

.complaint-state {
  display: grid;
  justify-items: end;
  gap: 5px;
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
}

.complaint-note,
.complaint-documents {
  grid-column: 1 / -1;
}

.complaint-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px;
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.08);
}

.complaint-note p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
}

.complaint-documents {
  flex-wrap: wrap;
  gap: 7px;
}

.empty-state {
  display: grid;
  place-items: center;
  gap: 9px;
  min-height: 170px;
  padding: 24px;
  color: rgb(var(--v-theme-muted));
}

.empty-state p {
  margin: 0;
}

@media (max-width: 980px) {
  .reports-hero,
  .complaints-report-header {
    align-items: stretch;
    flex-direction: column;
  }

  .report-actions {
    justify-content: flex-start;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 650px) {
  .hero-copy,
  .period-strip {
    align-items: flex-start;
    flex-direction: column;
  }

  .report-actions .v-btn {
    flex: 1;
  }

  .complaint-row {
    grid-template-columns: 1fr;
  }

  .complaint-state {
    justify-items: start;
  }
}
</style>
