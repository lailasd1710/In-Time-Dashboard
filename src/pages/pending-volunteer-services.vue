<template>
  <div class="pending-services-page">
    <section class="page-toolbar">
      <div>
        <h2>{{ t('pending.title') }}</h2>
        <p>{{ t('pending.description') }}</p>
      </div>

      <v-btn color="primary" variant="tonal" :loading="loading" @click="loadPendingServices">
        <v-icon start>mdi-refresh</v-icon>
        {{ t('common.refresh') }}
      </v-btn>
    </section>

    <div class="stats-grid">
      <v-card class="stat-card" elevation="0">
        <v-icon color="primary">mdi-clipboard-clock-outline</v-icon>
        <div>
        <span>{{ t('pending.pending') }}</span>
          <strong>{{ pendingItems.length }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="success">mdi-check-circle-outline</v-icon>
        <div>
        <span>{{ t('pending.ready') }}</span>
        <strong>{{ pendingItems.length > 0 ? t('common.yes') : t('common.no') }}</strong>
        </div>
      </v-card>
    </div>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <v-dialog v-model="galleryDialog" max-width="760" scrollable>
      <v-card class="gallery-dialog" elevation="0">
        <v-card-title class="d-flex align-center justify-space-between">
          <span>{{ t('pending.portfolio') }}</span>
          <v-btn icon variant="text" @click="galleryDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text>
          <div v-if="loadingGallery" class="dialog-loading">
            <v-progress-circular indeterminate color="primary" />
          </div>

          <div v-else-if="galleryItems.length === 0" class="empty-gallery">
            <v-icon size="40" color="primary">mdi-image-multiple-outline</v-icon>
            <p>{{ t('pending.emptyPortfolio') }}</p>
          </div>

          <div v-else class="gallery-grid">
            <v-card
              v-for="project in galleryItems"
              :key="project.id"
              class="gallery-project"
              elevation="0"
              variant="outlined"
            >
              <div class="gallery-project-header">
                <strong>{{ project.title }}</strong>
                <small>{{ formatDate(project.date_of_achievement || project.created_at) }}</small>
              </div>

                  <p>{{ project.description || t('common.noDescription') }}</p>

              <div class="gallery-files">
                <a
                  v-for="file in project.files"
                  :key="`${project.id}-${file.id || file.file_name || file.url}`"
                  class="gallery-file"
                  :href="resolveFileUrl(file)"
                  target="_blank"
                  rel="noopener noreferrer"
                  :title="file.name || file.file_name || t('common.file')"
                >
                  <v-img
                    v-if="isImageFile(file)"
                    :src="resolveFileUrl(file)"
                    :alt="file.name || file.file_name || 'work image'"
                    cover
                    class="gallery-image"
                  />
                  <div v-else class="gallery-file-fallback">
                    <v-icon size="24" color="primary">mdi-file-document-outline</v-icon>
                    <span>{{ file.name || file.file_name || t('common.file') }}</span>
                  </div>
                </a>
              </div>
            </v-card>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <template v-if="loading">
      <v-row>
        <v-col v-for="index in 5" :key="index" cols="12">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="pendingItems.length === 0">
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-clipboard-check-outline</v-icon>
        <v-card-text>{{ t('pending.empty') }}</v-card-text>
      </v-card>
    </template>

    <div v-else class="services-list">
      <v-card v-for="item in pendingItems" :key="item.id" class="service-card" elevation="0">
        <div class="service-header">
          <div>
            <h3>{{ item.title }}</h3>
            <div class="meta-row">
              <v-chip size="small" color="primary" variant="tonal">{{ t('pending.volunteer') }}</v-chip>
              <v-chip size="small" color="warning" variant="tonal">{{ t('pending.underReview') }}</v-chip>
            </div>
          </div>

          <div class="date-box">{{ formatDate(item.created_at) }}</div>
        </div>

        <div class="user-row">
          <v-avatar color="primary" size="42">{{ initials(item.user_full_name) }}</v-avatar>

          <div>
              <span class="label">{{ t('pending.provider') }}</span>
            <strong>{{ item.user_full_name }}</strong>
            <small>{{ item.user_email }}</small>
          </div>
        </div>

        <div class="info-grid">
          <div class="info-cell">
              <span>{{ t('pending.category') }}</span>
            <strong>{{ item.category_name }}</strong>
          </div>

          <div class="info-cell">
              <span>{{ t('pending.meeting') }}</span>
            <strong>{{ normalizeMeetingType(item.meeting_type) }}</strong>
          </div>

          <div class="info-cell">
              <span>{{ t('pending.type') }}</span>
            <strong>{{ item.serving_type_name }}</strong>
          </div>

          <div class="info-cell">
              <span>{{ t('pending.cost') }}</span>
              <strong>{{ item.cost_amount === 0 ? t('pending.free') : `${item.cost_amount} ${item.unit_name}` }}</strong>
          </div>
        </div>

        <p class="description">{{ item.description }}</p>

        <div v-if="item.location_address" class="location-row">
          <v-icon size="18" color="primary">mdi-map-marker-outline</v-icon>
          <span>{{ item.location_address }}</span>
        </div>

        <div class="actions">
          <v-btn color="primary" variant="tonal" :loading="loadingGalleryForId === item.user_id" @click="openGallery(item.user_id)">
              {{ t('pending.portfolio') }}
          </v-btn>

          <v-btn color="success" variant="flat" :loading="processingId === item.id" @click="approveService(item.id)">
              {{ t('pending.approve') }}
          </v-btn>

          <v-btn color="error" variant="tonal" :loading="processingId === item.id" @click="rejectService(item.id)">
              {{ t('pending.reject') }}
          </v-btn>
        </div>
      </v-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  approveVolunteerService,
  getPendingVolunteerServices,
  getUserGallery,
  rejectVolunteerService,
  type PendingVolunteerService,
  type WorkGalleryFile,
  type WorkGalleryProject,
} from '@/api'

const { t } = useI18n()

const pendingItems = ref<PendingVolunteerService[]>([])
const galleryItems = ref<WorkGalleryProject[]>([])
const loading = ref(false)
const loadingGallery = ref(false)
const loadingGalleryForId = ref<number | null>(null)
const processingId = ref<number | null>(null)
const galleryDialog = ref(false)
const errorMessage = ref('')

const loadPendingServices = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await getPendingVolunteerServices()
    pendingItems.value = response.data
  } catch (error) {
    errorMessage.value = (error as Error).message || t('pending.loadError')
    pendingItems.value = []
  } finally {
    loading.value = false
  }
}

const openGallery = async (userId: number) => {
  loadingGallery.value = true
  loadingGalleryForId.value = userId
  galleryItems.value = []

  try {
    const response = await getUserGallery(userId)
    galleryItems.value = response.data
    galleryDialog.value = true
  } catch (error) {
    errorMessage.value = (error as Error).message || t('pending.loadPortfolioError')
    galleryItems.value = []
  } finally {
    loadingGallery.value = false
    loadingGalleryForId.value = null
  }
}

const approveService = async (servingId: number) => {
  processingId.value = servingId

  try {
    await approveVolunteerService(servingId)
    await loadPendingServices()
  } catch (error) {
    errorMessage.value = (error as Error).message || t('pending.approveError')
  } finally {
    processingId.value = null
  }
}

const rejectService = async (servingId: number) => {
  processingId.value = servingId

  try {
    await rejectVolunteerService(servingId)
    await loadPendingServices()
  } catch (error) {
    errorMessage.value = (error as Error).message || t('pending.rejectError')
  } finally {
    processingId.value = null
  }
}

const formatDate = (value: string | null | undefined) => {
  if (!value) {
  return t('common.unavailable')
  }

  return new Date(value).toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const initials = (name: string) => name
  .split(' ')
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part.charAt(0).toUpperCase())
  .join('')

const normalizeMeetingType = (value: string) => {
  if (value === 'online') return t('pending.online')
  if (value === 'direct') return t('pending.direct')
  return value
}

const isImageFile = (file: WorkGalleryFile) => {
  const value = file.mime_type || file.type || ''
  return value.toLowerCase().includes('image') || !!(file.url || file.file_url || file.path || '').match(/\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i)
}

const resolveFileUrl = (file: WorkGalleryFile) => {
  return file.url || file.file_url || file.path || ''
}

const openFile = (url: string) => {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

onMounted(() => {
  loadPendingServices()
})
</script>

<style scoped>
.pending-services-page {
  display: grid;
  gap: 18px;
}

.page-toolbar,
.stat-card,
.service-card,
.empty-state,
.gallery-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.page-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.page-toolbar h2 {
  margin: 0;
  font-size: 1.6rem;
}

.page-toolbar p {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
}

.stat-card span {
  display: block;
  font-size: 12px;
  color: rgb(var(--v-theme-muted));
}

.stat-card strong {
  font-size: 1.5rem;
}

.services-list {
  display: grid;
  gap: 18px;
}

.service-card {
  padding: 20px;
  display: grid;
  gap: 16px;
}

.service-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.service-header h3 {
  margin: 0;
  font-size: 1.2rem;
}

.meta-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.date-box {
  background: rgba(var(--v-theme-primary), 0.08);
  border: 1px solid rgba(var(--v-theme-primary), 0.15);
  color: rgb(var(--v-theme-primary));
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 0.82rem;
  white-space: nowrap;
}

.user-row {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(var(--v-theme-primary), 0.06);
  border-radius: 12px;
  padding: 10px 12px;
}

.user-row > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.label {
  font-size: 12px;
  color: rgb(var(--v-theme-muted));
}

.user-row small {
  color: rgb(var(--v-theme-muted));
  word-break: break-word;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.info-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgb(var(--v-theme-border));
  background: rgb(var(--v-theme-background));
}

.info-cell span {
  font-size: 12px;
  color: rgb(var(--v-theme-muted));
}

.description {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  line-height: 1.9;
}

.location-row {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgb(var(--v-theme-muted));
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

.empty-state {
  display: grid;
  place-items: center;
  text-align: center;
  min-height: 200px;
}

.gallery-dialog {
  overflow: hidden;
}

.dialog-loading,
.empty-gallery {
  min-height: 200px;
  display: grid;
  place-items: center;
  text-align: center;
  gap: 10px;
  color: rgb(var(--v-theme-muted));
}

.gallery-grid {
  display: grid;
  gap: 16px;
}

.gallery-project {
  padding: 14px;
  display: grid;
  gap: 12px;
}

.gallery-project-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
}

.gallery-project-header small {
  color: rgb(var(--v-theme-muted));
}

.gallery-files {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.gallery-file {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgb(var(--v-theme-border));
  background: rgb(var(--v-theme-background));
}

.gallery-image {
  height: 180px;
}

.gallery-file-fallback {
  min-height: 180px;
  display: grid;
  place-items: center;
  text-align: center;
  gap: 8px;
  padding: 12px;
}
</style>
