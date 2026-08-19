<template>
  <div class="complaint-details-page">
    <section class="details-toolbar">
      <v-btn color="primary" variant="outlined" prepend-icon="mdi-arrow-right" @click="goBack">
      {{ t('common.back') }}
      </v-btn>
    </section>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading">
      <v-row>
        <v-col cols="12">
          <v-skeleton-loader type="card-avatar, article" />
        </v-col>
        <v-col cols="12">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="complaint">
      <div class="details-layout">
        <v-card class="complaint-summary" elevation="0">
          <div class="summary-top">
            <div class="summary-icon">
              <v-icon size="36">mdi-message-alert-outline</v-icon>
            </div>

            <div>
            <span>{{ t('complaints.number') }}</span>
              <strong>#{{ complaint.id }}</strong>
            </div>

            <v-chip :color="complaint.status_color" variant="tonal">
              {{ complaint.status_label }}
            </v-chip>
          </div>

          <div class="summary-section">
            <span>{{ t('complaints.reason') }}</span>
            <h3>{{ complaint.reason_label }}</h3>
          </div>

          <div class="description-box">
            <span>{{ t('complaints.description') }}</span>
            <p>{{ complaint.description }}</p>
          </div>

          <div class="summary-grid">
            <div class="summary-cell">
              <v-icon color="primary">mdi-briefcase-outline</v-icon>
            <span>{{ t('complaints.service') }}</span>
              <button class="inline-link" type="button" @click="openService(complaint.serving_id)">
                #{{ complaint.serving_id }}
              </button>
            </div>

            <div class="summary-cell">
              <v-icon color="primary">mdi-calendar-plus-outline</v-icon>
            <span>{{ t('common.createdAt') }}</span>
              <strong>{{ complaint.formatted_created_at }}</strong>
            </div>

            <div class="summary-cell">
              <v-icon color="primary">mdi-calendar-edit-outline</v-icon>
            <span>{{ t('common.updatedAt') }}</span>
              <strong>{{ complaint.formatted_updated_at }}</strong>
            </div>
          </div>
        </v-card>

        <v-card class="admin-card" elevation="0">
          <div class="admin-header">
            <div class="card-title">
              <v-icon color="primary">mdi-shield-account-outline</v-icon>
              <h3>{{ t('complaints.administration') }}</h3>
            </div>

            <v-btn color="primary" variant="tonal" prepend-icon="mdi-pencil-outline" @click="openStatusDialog">
              {{ t('complaints.editStatus') }}
            </v-btn>
          </div>

          <div class="note-box">
              <span>{{ t('complaints.adminNote') }}</span>
              <p>{{ complaint.admin_note || t('complaints.noAdminNote') }}</p>
          </div>

          <div class="attachment-box">
            <div class="attachment-header">
              <div>
                <span>{{ t('complaints.attachment') }}</span>
                <strong>{{ complaint.attachment_name || t('complaints.noAttachmentFile') }}</strong>
              </div>

              <v-btn
                v-if="complaint.attachment_url"
                :href="complaint.attachment_url"
                target="_blank"
                rel="noopener noreferrer"
                color="primary"
                variant="tonal"
                prepend-icon="mdi-open-in-new"
              >
                  {{ t('complaints.openAttachment') }}
              </v-btn>

              <v-icon v-else color="secondary">mdi-paperclip-off</v-icon>
            </div>

            <a
              v-if="complaint.attachment_url"
              class="attachment-preview"
              :href="complaint.attachment_url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                v-if="isImageAttachment"
                :src="complaint.attachment_url"
                :alt="complaint.attachment_name || 'complaint attachment'"
              />

              <div v-else class="attachment-file-preview">
                <v-icon size="34" color="primary">mdi-file-document-outline</v-icon>
                <span>{{ complaint.attachment_name || t('complaints.openAttachment') }}</span>
              </div>
            </a>
          </div>
        </v-card>
      </div>

      <v-card v-if="showDocumentsSection" class="documents-card" elevation="0">
        <div class="documents-header">
          <div class="card-title">
            <v-icon color="warning">mdi-file-document-multiple-outline</v-icon>
            <div>
              <h3>{{ t('complaints.requestedDocuments') }}</h3>
              <p>{{ documentsRequestSummary }}</p>
            </div>
          </div>

          <v-chip v-if="complaint.documents_due_at" color="warning" size="small" variant="tonal">
            <v-icon start size="16">mdi-calendar-clock-outline</v-icon>
            {{ t('complaints.documentsDue', { date: formatDocumentDate(complaint.documents_due_at) }) }}
          </v-chip>
        </div>

        <div class="documents-parties">
          <section
            v-for="party in documentParties"
            :key="party.key"
            class="party-documents"
          >
            <div class="party-documents-header">
              <div>
                <v-icon :color="party.color">{{ party.icon }}</v-icon>
                <span>{{ party.label }}</span>
                <strong>{{ party.userName }}</strong>
              </div>

              <v-chip
                :color="party.uploaded ? 'success' : 'warning'"
                size="small"
                variant="tonal"
              >
                <v-icon start size="16">
                  {{ party.uploaded ? 'mdi-check-circle-outline' : 'mdi-clock-outline' }}
                </v-icon>
                {{ party.uploaded ? t('complaints.documentsUploaded') : t('complaints.awaitingUpload') }}
              </v-chip>
            </div>

            <div v-if="party.files.length" class="documents-list">
              <a
                v-for="(file, index) in party.files"
                :key="`${party.key}-${index}-${file.url}`"
                class="document-file"
                :href="file.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img v-if="file.isImage" :src="file.url" :alt="file.name" />
                <div v-else class="document-file-icon">
                  <v-icon size="30" color="primary">mdi-file-document-outline</v-icon>
                </div>
                <span>{{ file.name }}</span>
                <v-icon size="18" color="primary">mdi-open-in-new</v-icon>
              </a>
            </div>

            <div v-else class="documents-empty">
              <v-icon :color="party.uploaded ? 'success' : 'secondary'">
                {{ party.uploaded ? 'mdi-cloud-check-outline' : 'mdi-file-clock-outline' }}
              </v-icon>
              <span>
                {{ party.uploaded
                  ? t('complaints.uploadedFileUnavailable')
                  : t('complaints.noDocumentsUploaded') }}
              </span>
            </div>
          </section>
        </div>

        <v-alert
          v-if="bothPartiesUploaded"
          type="success"
          variant="tonal"
          icon="mdi-check-decagram-outline"
        >
          {{ t('complaints.bothPartiesUploaded') }}
        </v-alert>
      </v-card>

      <div class="people-layout">
        <v-card class="person-card" elevation="0">
          <div class="card-title">
            <v-icon color="primary">mdi-account-alert-outline</v-icon>
            <h3>{{ t('complaints.complainant') }}</h3>
          </div>

          <UserPanel
            :user="complaint.complainant"
            :avatar-label="complaint.complainant_avatar_label"
            @open-user="openUser"
          />
        </v-card>

        <v-card class="person-card accused" elevation="0">
          <div class="card-title">
            <v-icon color="secondary">mdi-account-cancel-outline</v-icon>
            <h3>{{ t('complaints.complainedAgainst') }}</h3>
          </div>

          <UserPanel
            :user="complaint.accused_user"
            :avatar-label="complaint.accused_avatar_label"
            @open-user="openUser"
          />
        </v-card>
      </div>
    </template>

    <template v-else>
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-message-alert-outline</v-icon>
      <v-card-text>{{ t('complaints.notFound') }}</v-card-text>
      </v-card>
    </template>

    <v-dialog v-model="statusDialog" max-width="520">
      <v-card class="status-dialog" elevation="12">
        <v-card-title>
          <v-icon color="primary">mdi-message-processing-outline</v-icon>
        {{ t('complaints.editStatus') }}
        </v-card-title>

        <v-card-text>
          <div class="current-status-box">
          <span>{{ t('complaints.oldStatus') }}</span>
            <v-chip v-if="complaint" :color="complaint.status_color" variant="tonal">
              {{ complaint.status_label }}
            </v-chip>
          </div>

          <v-alert
            v-if="documentsStillPending"
            type="warning"
            variant="tonal"
            density="compact"
            class="mb-4"
          >
            {{ t('complaints.waitForBothBeforeStatus') }}
          </v-alert>

          <v-select
            v-model="statusForm.status"
            :items="statusOptions"
          :label="t('complaints.newStatus')"
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-list-status"
            :disabled="loadingStatusUpdate"
          />

          <v-textarea
            v-model="statusForm.admin_note"
          :label="t('complaints.details')"
            placeholder="We are looking into this matter."
            variant="outlined"
            rows="4"
            prepend-inner-icon="mdi-text-box-edit-outline"
            :disabled="loadingStatusUpdate"
          />

          <v-alert
            v-if="statusForm.status === 'awaiting_documents' && complaint?.status !== 'awaiting_documents'"
            type="info"
            variant="tonal"
            density="compact"
          >
            {{ t('complaints.awaitingDocumentsHint') }}
          </v-alert>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="loadingStatusUpdate" @click="statusDialog = false">
          {{ t('common.cancel') }}
          </v-btn>
          <v-btn color="primary" :loading="loadingStatusUpdate" @click="submitStatusUpdate">
          {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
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
import { computed, defineComponent, h, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useComplaintsStore } from '@/stores/complaints'
import type { ComplaintDocument, ComplaintUser } from '@/api'

const { t } = useI18n()

const UserPanel = defineComponent({
  props: {
    user: {
      type: Object as () => ComplaintUser,
      required: true,
    },
    avatarLabel: {
      type: String,
      required: true,
    },
  },
  emits: ['open-user'],
  setup(props, { emit }) {
    const fields = computed(() => [
      ['mdi-email-outline', t('common.email'), props.user.email],
      ['mdi-phone-outline', t('common.phone'), props.user.phone_number || t('common.unavailable')],
      ['mdi-briefcase-outline', t('common.job'), props.user.current_job || t('common.unspecifiedFeminine')],
      ['mdi-map-marker-outline', t('common.address'), props.user.address || t('common.unavailable')],
      ['mdi-account-badge-outline', t('common.role'), props.user.role],
      ['mdi-gender-male-female', t('common.gender'), props.user.gender || t('common.unspecified')],
    ])

    return () =>
      h('div', { class: 'user-panel' }, [
        h('div', { class: 'user-head' }, [
          h(
            'div',
            { class: 'user-avatar' },
            props.user.profile_picture
              ? [h('img', { src: props.user.profile_picture, alt: props.user.full_name })]
              : [props.avatarLabel],
          ),
          h('div', [
            h(
              'button',
              {
                class: 'user-name-button',
                type: 'button',
                onClick: () => emit('open-user', props.user.id),
              },
              props.user.full_name,
            ),
            h('p', props.user.is_active ? t('complaints.activeAccount') : t('complaints.inactiveAccount')),
          ]),
        ]),
        h(
          'div',
          { class: 'user-fields' },
          fields.value.map(([icon, label, value]) =>
            h('div', { class: 'user-field' }, [
              h('i', { class: `mdi ${icon}` }),
              h('span', label),
              h('strong', value),
            ]),
          ),
        ),
      ])
  },
})

const route = useRoute()
const router = useRouter()
const complaintsStore = useComplaintsStore()
const {
  displaySelectedComplaint: complaint,
  loadingComplaintDetails: loading,
  loadingStatusUpdate,
  detailsErrorMessage: errorMessage,
} = storeToRefs(complaintsStore)
const statusDialog = ref(false)
const statusForm = ref({
  status: '',
  admin_note: '',
})
const statusOptions = computed(() => [
  {
    title: t('complaints.pending'),
    value: 'pending',
    props: { disabled: documentsStillPending.value },
  },
  {
    title: t('complaints.underReview'),
    value: 'under_review',
    props: { disabled: documentsStillPending.value },
  },
  { title: t('complaints.awaitingDocuments'), value: 'awaiting_documents' },
  {
    title: t('complaints.rejected'),
    value: 'rejected',
    props: { disabled: documentsStillPending.value },
  },
  {
    title: t('complaints.solved'),
    value: 'resolved',
    props: { disabled: documentsStillPending.value },
  },
])
type DocumentParty = 'complainant' | 'accused'

interface NormalizedDocument {
  name: string
  url: string
  isImage: boolean
}

const normalizeDocuments = (
  sources: Array<ComplaintDocument | ComplaintDocument[] | null | undefined>,
): NormalizedDocument[] => {
  const documents = sources.flatMap(source => Array.isArray(source) ? source : source ? [source] : [])
  const uniqueUrls = new Set<string>()

  return documents.flatMap((document) => {
    const url = document.url
      || document.file_url
      || document.attachment_url
      || document.file_path
      || document.path
      || ''

    if (!url || uniqueUrls.has(url)) return []
    uniqueUrls.add(url)

    const name = document.name
      || document.file_name
      || document.attachment_name
      || decodeURIComponent(url.split('/').pop()?.split('?')[0] || '')
      || t('common.file')
    const isImage = document.mime_type?.startsWith('image/')
      || /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(url)

    return [{ name, url, isImage }]
  })
}

const genericDocumentsFor = (party: DocumentParty) => {
  if (!complaint.value?.documents?.length) return []

  const userId = party === 'complainant'
    ? complaint.value.complainant_id
    : complaint.value.accused_user_id
  const partyAliases = party === 'complainant'
    ? ['complainant', 'complainer']
    : ['accused', 'accused_user', 'reported_user']

  return complaint.value.documents.filter((document) => {
    if (document.user_id) return document.user_id === userId
    const owner = document.party || document.owner_type || document.uploaded_by_role || ''
    return partyAliases.includes(owner.toLowerCase())
  })
}

const documentsFor = (party: DocumentParty) => {
  if (!complaint.value) return []

  if (party === 'complainant') {
    const fallback = complaint.value.complainant_document_url
      ? [{
          url: complaint.value.complainant_document_url,
          name: complaint.value.complainant_document_name,
        }]
      : null
    return normalizeDocuments([
      complaint.value.complainant_documents,
      complaint.value.complainant_document,
      genericDocumentsFor(party),
      fallback,
    ])
  }

  const fallback = complaint.value.accused_document_url
    ? [{
        url: complaint.value.accused_document_url,
        name: complaint.value.accused_document_name,
      }]
    : null
  return normalizeDocuments([
    complaint.value.accused_documents,
    complaint.value.accused_document,
    genericDocumentsFor(party),
    fallback,
  ])
}

const documentParties = computed(() => {
  if (!complaint.value) return []

  return [
    {
      key: 'complainant',
      label: t('complaints.complainant'),
      userName: complaint.value.complainant.full_name,
      uploaded: complaint.value.complainant_documents_uploaded,
      files: documentsFor('complainant'),
      color: 'primary',
      icon: 'mdi-account-alert-outline',
    },
    {
      key: 'accused',
      label: t('complaints.complainedAgainst'),
      userName: complaint.value.accused_user.full_name,
      uploaded: complaint.value.accused_documents_uploaded,
      files: documentsFor('accused'),
      color: 'secondary',
      icon: 'mdi-account-cancel-outline',
    },
  ]
})

const bothPartiesUploaded = computed(() => Boolean(
  complaint.value?.complainant_documents_uploaded
  && complaint.value?.accused_documents_uploaded,
))

const documentsStillPending = computed(() => Boolean(
  complaint.value?.status === 'awaiting_documents'
  && !bothPartiesUploaded.value,
))

const showDocumentsSection = computed(() => Boolean(
  complaint.value?.status === 'awaiting_documents'
  || complaint.value?.documents_requested_from
  || complaint.value?.complainant_documents_uploaded
  || complaint.value?.accused_documents_uploaded
  || documentParties.value.some(party => party.files.length),
))

const documentsRequestSummary = computed(() => {
  const requestedFrom = complaint.value?.documents_requested_from?.toLowerCase()

  if (['complainant', 'complainer'].includes(requestedFrom || '')) {
    return t('complaints.requestedFromComplainant')
  }
  if (['accused', 'accused_user', 'reported_user'].includes(requestedFrom || '')) {
    return t('complaints.requestedFromAccused')
  }
  return t('complaints.requestedFromBoth')
})

const formatDocumentDate = (dateString: string) => new Date(dateString).toLocaleString('ar-EG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const snackbar = ref({
  show: false,
  color: 'success',
  message: '',
})

const getComplaintId = () => {
  const complaintId = Number(route.params.id)
  return !complaintId || Number.isNaN(complaintId) ? null : complaintId
}

const loadComplaint = async () => {
  const complaintId = getComplaintId()

  if (!complaintId) {
    complaintsStore.detailsErrorMessage = t('complaints.invalidId')
    return
  }

  await complaintsStore.loadComplaintDetails(complaintId)
}

const goBack = () => {
  router.back()
}

const openUser = (userId: number) => {
  router.push({ name: 'UserProfile', params: { id: userId } })
}

const openService = (serviceId: number) => {
  router.push({ name: 'ServiceDetails', params: { id: serviceId } })
}

const isImageAttachment = computed(() => {
  const url = complaint.value?.attachment_url || ''
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(url)
})

const showSnackbar = (color: 'success' | 'error', message: string) => {
  snackbar.value = {
    show: true,
    color,
    message,
  }
}

const openStatusDialog = () => {
  if (!complaint.value) {
    return
  }

  statusForm.value = {
    status: statusOptions.value.some(option => option.value === complaint.value?.status)
      ? complaint.value.status
      : 'pending',
    admin_note: complaint.value.admin_note || '',
  }
  statusDialog.value = true
}

const submitStatusUpdate = async () => {
  if (!complaint.value) {
    return
  }

  const status = statusForm.value.status.trim()
  const adminNote = statusForm.value.admin_note.trim()

  if (!status) {
    showSnackbar('error', t('complaints.newStatusRequired'))
    return
  }


  if (documentsStillPending.value && status !== 'awaiting_documents') {
    showSnackbar('error', t('complaints.waitForBothBeforeStatus'))
    return
  }

  try {
    const message = await complaintsStore.updateComplaintStatus(complaint.value.id, {
      status,
      admin_note: adminNote || null,
    })

    statusDialog.value = false
    showSnackbar('success', message)
  } catch (error) {
    showSnackbar('error', (error as Error).message || t('complaints.updateError'))
  }
}

onMounted(loadComplaint)

onUnmounted(() => {
  complaintsStore.clearSelectedComplaint()
})
</script>

<style scoped>
.complaint-details-page {
  display: grid;
  gap: 18px;
}

.details-toolbar,
.complaint-summary,
.admin-card,
.documents-card,
.person-card,
.empty-state {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.details-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.details-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.7fr);
  gap: 18px;
  align-items: start;
}

.complaint-summary,
.admin-card,
.documents-card,
.person-card {
  padding: 22px;
}

.summary-top {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.summary-icon {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-primary));
}

.summary-top span,
.summary-section span,
.description-box span,
.note-box span,
.attachment-box span {
  display: block;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.attachment-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.attachment-preview {
  display: block;
  width: 100%;
  min-height: 160px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgb(var(--v-theme-border));
  background: rgb(var(--v-theme-surface));
  text-decoration: none;
}

.attachment-preview img {
  display: block;
  width: 100%;
  max-height: 320px;
  object-fit: contain;
  background: rgb(var(--v-theme-surface));
}

.attachment-file-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 160px;
  padding: 18px;
  color: rgb(var(--v-theme-on-surface));
  text-align: center;
}

.attachment-file-preview span {
  display: block;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.summary-top strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
}

.summary-section {
  margin-bottom: 14px;
}

.summary-section h3 {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.description-box,
.note-box,
.attachment-box,
.summary-cell {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.description-box,
.note-box {
  padding: 16px;
}

.description-box p,
.note-box p {
  margin: 8px 0 0;
  color: rgb(var(--v-theme-on-surface));
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.summary-cell {
  display: grid;
  gap: 6px;
  padding: 14px;
}

.summary-cell strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  font-weight: 900;
  line-height: 1.5;
}

.inline-link {
  width: fit-content;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-weight: 900;
  cursor: pointer;
}

.inline-link:hover {
  text-decoration: underline;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-title h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 900;
}

.person-card .card-title {
  margin-bottom: 16px;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.attachment-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  padding: 14px;
}

.attachment-box strong {
  display: block;
  color: rgb(var(--v-theme-on-surface));
  font-weight: 900;
  overflow-wrap: anywhere;
}

.documents-card {
  display: grid;
  gap: 18px;
}

.documents-header,
.party-documents-header,
.party-documents-header > div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.documents-header,
.party-documents-header {
  justify-content: space-between;
}

.documents-header .card-title > div {
  display: grid;
  gap: 3px;
}

.documents-header p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  line-height: 1.5;
}

.documents-parties {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.party-documents {
  min-width: 0;
  padding: 16px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
}

.party-documents-header span,
.party-documents-header strong {
  display: block;
}

.party-documents-header span {
  color: rgb(var(--v-theme-muted));
  font-size: 11px;
  font-weight: 800;
}

.party-documents-header strong {
  font-size: 14px;
  font-weight: 900;
}

.documents-list {
  display: grid;
  gap: 9px;
  margin-top: 14px;
}

.document-file {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 9px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 800;
  text-decoration: none;
}

.document-file:hover {
  border-color: rgb(var(--v-theme-primary));
}

.document-file img,
.document-file-icon {
  width: 46px;
  height: 46px;
  border-radius: 7px;
}

.document-file img {
  object-fit: cover;
}

.document-file-icon {
  display: grid;
  place-items: center;
  background: rgba(var(--v-theme-primary), 0.08);
}

.document-file span {
  overflow-wrap: anywhere;
}

.documents-empty {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 14px;
  padding: 13px;
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  line-height: 1.5;
}

.people-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

:deep(.user-panel) {
  display: grid;
  gap: 16px;
}

:deep(.user-head) {
  display: flex;
  align-items: center;
  gap: 12px;
}

:deep(.user-avatar) {
  width: 62px;
  height: 62px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-size: 20px;
  font-weight: 900;
}

:deep(.user-avatar img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

:deep(.user-name-button) {
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-family: inherit;
  font-weight: 900;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
}

:deep(.user-name-button:hover) {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}

:deep(.user-head p) {
  margin: 4px 0 0;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

:deep(.user-fields) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

:deep(.user-field) {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 3px 8px;
  min-width: 0;
  padding: 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

:deep(.user-field i) {
  grid-row: span 2;
  color: rgb(var(--v-theme-primary));
  font-size: 18px;
}

:deep(.user-field span) {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

:deep(.user-field strong) {
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  color: rgb(var(--v-theme-muted));
}

.status-dialog {
  border-radius: 8px;
}

.status-dialog :deep(.v-card-title) {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 19px;
  font-weight: 900;
}

.current-status-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.current-status-box span {
  color: rgb(var(--v-theme-muted));
  font-size: 13px;
  font-weight: 900;
}

.soft-snackbar :deep(.v-snackbar__wrapper) {
  border-radius: 16px;
  box-shadow: 0 16px 36px rgba(var(--v-theme-on-background), 0.16);
}

@media (max-width: 1060px) {
  .details-layout,
  .people-layout,
  .documents-parties {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .details-toolbar,
  .admin-header,
  .attachment-box,
  .documents-header,
  .party-documents-header {
    align-items: stretch;
    flex-direction: column;
  }

  .details-toolbar .v-btn {
    width: 100%;
  }

  .summary-top,
  .summary-grid,
  :deep(.user-fields) {
    grid-template-columns: 1fr;
  }
}
</style>
