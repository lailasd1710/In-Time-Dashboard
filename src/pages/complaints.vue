<template>
  <div class="complaints-page">
    <section class="complaints-toolbar">
      <div class="toolbar-copy">
        <div class="toolbar-icon"><v-icon>mdi-message-alert-outline</v-icon></div>
        <div>
          <h1>{{ t('complaints.pageTitle') }}</h1>
          <p>{{ t('complaints.pageSubtitle') }}</p>
        </div>
      </div>

      <div class="toolbar-actions">
        <v-btn-toggle v-model="activeSection" color="primary" mandatory variant="outlined">
          <v-btn value="complaints" prepend-icon="mdi-message-alert-outline">
            {{ t('complaints.complaintsTab') }}
          </v-btn>
          <v-btn value="penalties" prepend-icon="mdi-gavel">
            {{ t('penalties.title') }}
          </v-btn>
        </v-btn-toggle>

        <v-btn
          color="primary"
          variant="tonal"
          :loading="loadingComplaints"
          prepend-icon="mdi-refresh"
          @click="complaintsStore.loadComplaints()"
        >
          {{ t('common.refresh') }}
        </v-btn>
      </div>
    </section>

    <div class="stats-grid">
      <v-card class="stat-card" elevation="0">
        <v-icon color="primary">mdi-message-alert-outline</v-icon>
        <div>
        <span>{{ t('complaints.total') }}</span>
          <strong>{{ totalComplaints }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="warning">mdi-file-clock-outline</v-icon>
        <div>
        <span>{{ t('complaints.awaitingDocuments') }}</span>
          <strong>{{ awaitingDocumentsCount }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="info">mdi-magnify-scan</v-icon>
        <div>
        <span>{{ t('complaints.underReview') }}</span>
          <strong>{{ underReviewCount }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="success">mdi-check-decagram-outline</v-icon>
        <div>
        <span>{{ t('complaintLabels.resolved') }}</span>
          <strong>{{ resolvedCount }}</strong>
        </div>
      </v-card>
    </div>

    <v-card class="filters-card" elevation="0">
      <v-text-field
        v-model="searchQuery"
        :label="t('complaints.searchLabel')"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        density="comfortable"
        clearable
        hide-details
      />
      <v-select
        v-model="statusFilter"
        :items="statusFilterOptions"
        :label="t('complaints.statusFilter')"
        prepend-inner-icon="mdi-list-status"
        variant="outlined"
        density="comfortable"
        hide-details
      />
      <v-select
        v-model="outcomeFilter"
        :items="outcomeFilterOptions"
        :label="t('complaints.outcomeFilter')"
        prepend-inner-icon="mdi-scale-balance"
        variant="outlined"
        density="comfortable"
        hide-details
      />
      <v-btn
        variant="text"
        prepend-icon="mdi-filter-off-outline"
        :disabled="!hasActiveFilters"
        @click="clearFilters"
      >
        {{ t('complaints.clearFilters') }}
      </v-btn>
    </v-card>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loadingComplaints">
      <v-row>
        <v-col v-for="index in 5" :key="index" cols="12">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="filteredComplaints.length === 0">
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-message-alert-outline</v-icon>
        <v-card-text>{{ hasActiveFilters ? t('complaints.noFilterResults') : t('complaints.empty') }}</v-card-text>
      </v-card>
    </template>

    <div v-else class="complaints-list">
      <v-card
        v-for="complaint in filteredComplaints"
        :key="complaint.id"
        class="complaint-card"
        elevation="0"
        @click="openComplaintDetails(complaint.id)"
      >
        <div class="complaint-id">
          <span>#{{ complaint.id }}</span>
          <v-chip :color="complaint.status_color" size="small" variant="tonal">
            {{ complaint.status_label }}
          </v-chip>
          <v-chip
            v-if="complaint.status === 'resolved' && complaint.outcome"
            :color="complaint.outcome_color"
            size="small"
            variant="flat"
          >
            <v-icon start size="15">mdi-scale-balance</v-icon>
            {{ complaint.outcome_label }}
          </v-chip>
        </div>

        <div class="complaint-content">
          <div class="complaint-header">
            <div>
              <h3>{{ complaint.reason_label }}</h3>
              <p>{{ complaint.description }}</p>
            </div>

            <div class="complaint-date">
              <v-icon size="18" color="primary">mdi-calendar-clock-outline</v-icon>
              <span>{{ complaint.formatted_created_at }}</span>
            </div>
          </div>

          <div class="people-grid">
            <div class="person-box" @click.stop="openUserProfile(complaint.complainant.id)">
              <v-avatar size="46" color="primary">
                <v-img
                  v-if="complaint.complainant.profile_picture"
                  :src="complaint.complainant.profile_picture"
                  :alt="complaint.complainant.full_name"
                  cover
                />
                <span v-else>{{ complaint.complainant_avatar_label }}</span>
              </v-avatar>

              <div>
                <span>{{ t('complaints.complainant') }}</span>
                <strong>{{ complaint.complainant.full_name }}</strong>
                <small>{{ complaint.complainant.email }}</small>
              </div>
            </div>

            <div class="person-box accused" @click.stop="openUserProfile(complaint.accused_user.id)">
              <v-avatar size="46" color="secondary">
                <v-img
                  v-if="complaint.accused_user.profile_picture"
                  :src="complaint.accused_user.profile_picture"
                  :alt="complaint.accused_user.full_name"
                  cover
                />
                <span v-else>{{ complaint.accused_avatar_label }}</span>
              </v-avatar>

              <div>
                <span>{{ t('complaints.complainedAgainst') }}</span>
                <strong>{{ complaint.accused_user.full_name }}</strong>
                <small>{{ complaint.accused_user.email }}</small>
              </div>
            </div>
          </div>
        </div>

        <div class="complaint-side">
          <button class="service-link" type="button" @click.stop="openServiceDetails(complaint.serving_id)">
            <v-icon size="18" color="primary">mdi-briefcase-outline</v-icon>
              <span>{{ t('complaints.serviceNumber', { id: complaint.serving_id }) }}</span>
          </button>

          <span v-if="complaint.serving_request_id" class="request-reference">
            <v-icon size="17">mdi-file-link-outline</v-icon>
            {{ t('complaints.requestNumber', { id: complaint.serving_request_id }) }}
          </span>

          <v-chip
            v-if="complaint.status === 'awaiting_documents'"
            color="warning"
            size="small"
            variant="tonal"
          >
            <v-icon start size="16">mdi-file-clock-outline</v-icon>
            {{ requestedFromLabel(complaint.documents_requested_from) }}
          </v-chip>

          <v-chip
            :color="complaint.attachment_url ? 'info' : 'secondary'"
            size="small"
            variant="tonal"
          >
            <v-icon start size="16">mdi-paperclip</v-icon>
              {{ complaint.attachment_url ? t('complaints.hasAttachment') : t('complaints.noAttachment') }}
          </v-chip>

          <v-btn
            variant="text"
            color="error"
            size="small"
            :loading="deletingComplaintId === complaint.id"
            :disabled="deletingComplaintId === complaint.id"
            @click.stop="deleteComplaintCard(complaint.id)"
          >
            <v-icon start>mdi-delete-outline</v-icon>
              {{ t('common.delete') }}
          </v-btn>

          <v-btn icon variant="text" color="primary">
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
        </div>
      </v-card>
    </div>

    <v-dialog v-model="deleteDialog" max-width="360" persistent>
      <v-card class="delete-dialog" elevation="0">
        <v-card-title class="delete-dialog-title">
          <v-icon color="error">mdi-alert-circle-outline</v-icon>
        {{ t('complaints.confirmDelete') }}
        </v-card-title>

        <v-card-text class="delete-dialog-text">
        {{ t('complaints.deletePrompt') }}
        </v-card-text>

        <v-card-actions class="delete-dialog-actions">
          <v-spacer />
        <v-btn variant="text" @click="deleteDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="error" :loading="deletingComplaintId !== null" @click="confirmDeleteComplaint">
          {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      location="bottom"
      timeout="4200"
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
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useComplaintsStore } from '@/stores/complaints'
import type { DocumentsRequestedFrom } from '@/api'

const router = useRouter()
const complaintsStore = useComplaintsStore()
const { t } = useI18n()
const {
  displayComplaints: allComplaints,
  meta,
  resolvedCount,
  loadingComplaints,
  errorMessage,
} = storeToRefs(complaintsStore)
const deletingComplaintId = ref<number | null>(null)
const activeSection = ref('complaints')
const deleteDialog = ref(false)
const complaintIdToDelete = ref<number | null>(null)
const searchQuery = ref('')
const statusFilter = ref('all')
const outcomeFilter = ref('all')
const snackbar = ref({
  show: false,
  color: 'success' as 'success' | 'error',
  message: '',
})

const showSnackbar = (color: 'success' | 'error', message: string) => {
  snackbar.value = {
    show: true,
    color,
    message,
  }
}

const totalComplaints = computed(() => meta.value?.total || allComplaints.value.length)
const awaitingDocumentsCount = computed(() =>
  allComplaints.value.filter(complaint => complaint.status === 'awaiting_documents').length,
)
const underReviewCount = computed(() =>
  allComplaints.value.filter(complaint => complaint.status === 'under_review').length,
)
const statusFilterOptions = computed(() => [
  { title: t('complaints.allStatuses'), value: 'all' },
  { title: t('complaints.pending'), value: 'pending' },
  { title: t('complaints.awaitingDocuments'), value: 'awaiting_documents' },
  { title: t('complaints.underReview'), value: 'under_review' },
  { title: t('complaintLabels.resolved'), value: 'resolved' },
])
const outcomeFilterOptions = computed(() => [
  { title: t('complaints.allOutcomes'), value: 'all' },
  { title: t('complaintLabels.inFavorOfComplainant'), value: 'justified' },
  { title: t('complaintLabels.inFavorOfAccused'), value: 'unjustified' },
])
const hasActiveFilters = computed(() => Boolean(
  searchQuery.value?.trim()
  || statusFilter.value !== 'all'
  || outcomeFilter.value !== 'all',
))
const filteredComplaints = computed(() => {
  const query = searchQuery.value?.trim().toLocaleLowerCase() || ''

  return allComplaints.value.filter((complaint) => {
    const matchesStatus = statusFilter.value === 'all' || complaint.status === statusFilter.value
    const matchesOutcome = outcomeFilter.value === 'all' || complaint.outcome === outcomeFilter.value
    const searchable = [
      complaint.id,
      complaint.reason_label,
      complaint.description,
      complaint.complainant.full_name,
      complaint.accused_user.full_name,
      complaint.serving_id,
      complaint.serving_request_id,
    ].filter(value => value !== null && value !== undefined).join(' ').toLocaleLowerCase()

    return matchesStatus && matchesOutcome && (!query || searchable.includes(query))
  })
})

const clearFilters = () => {
  searchQuery.value = ''
  statusFilter.value = 'all'
  outcomeFilter.value = 'all'
}

const requestedFromLabel = (party: DocumentsRequestedFrom | null) => {
  if (party === 'complainant') return t('complaints.requestedFromComplainantShort')
  if (party === 'accused') return t('complaints.requestedFromAccusedShort')
  return t('complaints.requestedFromBothShort')
}

watch(activeSection, (section) => {
  if (section === 'penalties') router.push({ name: 'Penalties' })
})

const openComplaintDetails = (complaintId: number) => {
  router.push({ name: 'ComplaintDetails', params: { id: complaintId } })
}

const deleteComplaintCard = (complaintId: number) => {
  complaintIdToDelete.value = complaintId
  deleteDialog.value = true
}

const confirmDeleteComplaint = async () => {
  if (!complaintIdToDelete.value) {
    return
  }

  deletingComplaintId.value = complaintIdToDelete.value
  deleteDialog.value = false

  try {
    const message = await complaintsStore.deleteComplaint(complaintIdToDelete.value)
    showSnackbar('success', message)
  } catch (error) {
    showSnackbar('error', (error as Error).message || t('complaints.deleteError'))
  } finally {
    deletingComplaintId.value = null
    complaintIdToDelete.value = null
  }
}

const openUserProfile = (userId: number) => {
  router.push({ name: 'UserProfile', params: { id: userId } })
}

const openServiceDetails = (serviceId: number) => {
  router.push({ name: 'ServiceDetails', params: { id: serviceId } })
}

onMounted(() => {
  complaintsStore.loadComplaints()
})
</script>

<style scoped>
.complaints-page {
  display: grid;
  gap: 18px;
}

.soft-snackbar :deep(.v-snackbar__wrapper) {
  border-radius: 16px;
  box-shadow: 0 16px 36px rgba(var(--v-theme-on-background), 0.16);
}

.complaints-toolbar,
.filters-card,
.stat-card,
.complaint-card,
.empty-state,
.delete-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.complaints-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.toolbar-copy,
.toolbar-actions,
.request-reference {
  display: flex;
  align-items: center;
}

.toolbar-copy {
  gap: 13px;
}

.toolbar-icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 12px;
  background: rgba(var(--v-theme-primary), 0.1);
  color: rgb(var(--v-theme-primary));
}

.toolbar-copy h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 900;
}

.toolbar-copy p {
  margin: 3px 0 0;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
}

.toolbar-actions {
  gap: 10px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.filters-card {
  display: grid;
  grid-template-columns: minmax(220px, 1.4fr) repeat(2, minmax(170px, 0.8fr)) auto;
  align-items: center;
  gap: 12px;
  padding: 14px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.stat-card span,
.stat-card strong {
  display: block;
}

.stat-card span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.stat-card strong {
  margin-top: 3px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 24px;
  font-weight: 900;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  color: rgb(var(--v-theme-muted));
}

.complaints-list {
  display: grid;
  gap: 12px;
}

.complaint-card {
  display: grid;
  grid-template-columns: 118px minmax(0, 1fr) 150px;
  gap: 16px;
  padding: 16px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.complaint-card:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 16px 42px rgba(var(--v-theme-on-background), 0.08);
  transform: translateY(-2px);
}

.complaint-id,
.complaint-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.request-reference {
  gap: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}
.delete-dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.delete-dialog-text {
  color: rgb(var(--v-theme-muted));
  line-height: 1.7;
}

.delete-dialog-actions {
  padding-top: 0;
}
.complaint-id span {
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
}

.complaint-content {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.complaint-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.complaint-header h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 19px;
  font-weight: 900;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.complaint-header p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.7;
}

.complaint-date,
.service-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-family: inherit;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
}

.service-link:hover {
  color: rgb(var(--v-theme-primary));
}

.people-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.person-box {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  cursor: pointer;
  transition: background 0.16s ease, transform 0.16s ease;
}

.person-box:hover {
  background: rgb(var(--v-theme-active));
  transform: translateY(-1px);
}

.person-box span,
.person-box strong,
.person-box small {
  display: block;
}

.person-box span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.person-box strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  font-weight: 900;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.person-box small {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  overflow-wrap: anywhere;
}

.complaint-side {
  align-items: flex-end;
  justify-content: space-between;
}

@media (max-width: 1120px) {
  .stats-grid,
  .complaint-card,
  .people-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filters-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .complaint-side {
    grid-column: 1 / -1;
    flex-direction: row;
    align-items: center;
  }
}

@media (max-width: 720px) {
  .complaints-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .toolbar-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .complaints-toolbar :deep(.v-btn-toggle) {
    display: flex;
    width: 100%;
  }

  .complaints-toolbar :deep(.v-btn-toggle .v-btn) {
    flex: 1;
  }

  .stats-grid,
  .filters-card,
  .complaint-card,
  .people-grid,
  .complaint-header {
    grid-template-columns: 1fr;
  }

  .complaint-card {
    display: grid;
  }

  .complaint-header {
    display: grid;
  }

  .complaint-date {
    white-space: normal;
  }

  .complaint-side {
    align-items: flex-start;
  }
}
</style>
