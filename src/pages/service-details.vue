<template>
  <div class="service-details-page">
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
      </v-row>
    </template>

    <template v-else-if="service">
      <div class="details-layout">
        <v-card class="service-summary" elevation="0">
          <div class="service-image">
            <v-img
              v-if="service.image_url"
              :src="service.image_url"
              :alt="service.title"
              cover
            />
            <v-icon v-else size="48">mdi-briefcase-outline</v-icon>
          </div>

          <h3>{{ service.title }}</h3>
          <p>{{ service.description }}</p>

          <div class="chips-row">
            <v-chip :color="service.status_color" variant="tonal">
              {{ service.status_label }}
            </v-chip>
            <v-chip :color="service.meeting_color" variant="tonal">
              {{ service.meeting_type_label }}
            </v-chip>
          </div>

          <div class="service-rating">
            <div class="service-rating-heading">
              <div>
                <v-icon color="warning">mdi-star-circle-outline</v-icon>
                <span>{{ t('ratings.serviceRating') }}</span>
              </div>
            </div>

            <div class="service-rating-value">
              <v-rating
                active-color="warning"
                color="warning"
                density="compact"
                half-increments
                :model-value="service.rate ?? 0"
                readonly
                size="24"
              />

              <strong v-if="service.rate !== null && service.rate !== undefined">
                {{ t('ratings.outOfFive', { rating: formatRating(service.rate) }) }}
              </strong>
              <strong v-else>{{ t('ratings.noRating') }}</strong>
            </div>
          </div>

          <div class="summary-location">
            <div class="summary-location-title">
              <v-icon color="primary">mdi-map-marker-radius-outline</v-icon>
              <h4>{{ t('serviceDetails.mapTitle') }}</h4>
            </div>

            <div v-if="mapUrl && !showMap" class="summary-map-preview">
              <v-icon color="primary">mdi-map-marker-radius-outline</v-icon>
                  <span>{{ t('serviceDetails.mapReady') }}</span>
              <v-btn color="primary" variant="tonal" size="small" @click="showMap = true">
                  {{ t('serviceDetails.showMap') }}
              </v-btn>
            </div>

            <iframe
              v-else-if="mapUrl"
              :src="mapUrl"
              class="summary-map-frame"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            />

            <div v-else class="summary-map-empty">
              <v-icon color="primary">mdi-map-marker-off-outline</v-icon>
                <span>{{ t('serviceDetails.noCoordinates') }}</span>
            </div>

            <p v-if="service.location_address" class="summary-address">
              {{ service.location_address }}
            </p>
          </div>
        </v-card>

        <v-card class="service-info-card" elevation="0">
          <div class="info-title">
            <v-icon color="primary">mdi-information-outline</v-icon>
          <h3>{{ t('serviceDetails.data') }}</h3>
          </div>

          <div class="info-grid">
            <div class="info-box">
            <span>{{ t('services.cost') }}</span>
              <strong>{{ service.cost_amount }} {{ service.unit_name }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('services.category') }}</span>
              <strong>{{ service.category_name }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('services.type') }}</span>
              <strong>{{ service.serving_type_name }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('serviceDetails.meeting') }}</span>
              <strong>{{ service.meeting_type_label }}</strong>
            </div>

            <div v-if="service.status" class="info-box">
            <span>{{ t('common.status') }}</span>
              <strong>{{ serviceStatusLabel(service.status) }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('services.provider') }}</span>
              <button class="inline-link" type="button" @click="openServiceOwner">
                {{ service.user_full_name }}
              </button>
            </div>

            <div class="info-box">
            <span>{{ t('common.email') }}</span>
              <strong>{{ service.user_email }}</strong>
            </div>

            <div class="info-box info-box-wide">
            <span>{{ t('common.address') }}</span>
            <strong>{{ service.location_address || t('common.unspecified') }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('common.createdAt') }}</span>
              <strong>{{ service.formatted_created_at }}</strong>
            </div>

            <div class="info-box">
            <span>{{ t('common.updatedAt') }}</span>
              <strong>{{ service.formatted_updated_at }}</strong>
            </div>
          </div>
        </v-card>
      </div>

      <v-card class="comments-card" elevation="0">
        <div class="comments-header">
          <div>
            <div class="section-kicker">{{ t('serviceDetails.comments') }}</div>
            <h3>{{ t('serviceDetails.reviews') }}</h3>
            <p>{{ t('serviceDetails.commentsCount', { count: comments.length }) }}</p>
          </div>

          <v-btn
            icon
            color="primary"
            variant="tonal"
            :loading="loadingComments"
            @click="loadComments"
          >
            <v-icon>mdi-refresh</v-icon>
          </v-btn>
        </div>

        <v-alert v-if="commentsError" type="error" variant="tonal" class="mb-4">
          {{ commentsError }}
        </v-alert>

        <template v-if="loadingComments">
          <v-skeleton-loader
            v-for="index in 3"
            :key="index"
            type="list-item-avatar-three-line"
          />
        </template>

        <template v-else-if="comments.length === 0">
          <div class="comments-empty">
            <v-icon color="primary">mdi-comment-text-outline</v-icon>
              <span>{{ t('serviceDetails.emptyComments') }}</span>
          </div>
        </template>

        <div v-else class="comments-list">
          <article
            v-for="comment in comments"
            :key="comment.id"
            class="comment-item"
          >
            <v-avatar color="primary" size="42">
              {{ comment.avatarLabel }}
            </v-avatar>

            <div class="comment-body">
              <div class="comment-meta">
                <button class="comment-user-link" type="button" @click="openUserProfile(comment.user.id)">
                  {{ comment.user.full_name }}
                </button>
                <span>{{ comment.relative_time }}</span>
              </div>

              <p>{{ comment.content }}</p>

              <div class="comment-actions">
                <span>
                  <v-icon size="16">mdi-thumb-up-outline</v-icon>
                  {{ comment.reaction_counts.like }}
                </span>
                <span>
                  <v-icon size="16">mdi-thumb-down-outline</v-icon>
                  {{ comment.reaction_counts.dislike }}
                </span>
                <span v-if="comment.replies_count > 0">
                  <v-icon size="16">mdi-reply-outline</v-icon>
                      {{ t('serviceDetails.replies', { count: comment.replies_count }) }}
                </span>
                <span>{{ comment.formatted_created_at }}</span>
              </div>
            </div>
          </article>
        </div>
      </v-card>
    </template>

    <template v-else>
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-briefcase-remove-outline</v-icon>
      <v-card-text>{{ t('serviceDetails.notFound') }}</v-card-text>
      </v-card>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useServicesStore } from '@/stores/services'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const servicesStore = useServicesStore()
const { t } = useI18n()
const authStore = useAuthStore()
const showMap = ref(false)
const {
  displaySelectedService: service,
  displayComments: comments,
  selectedServiceMapUrl: mapUrl,
  loadingServiceDetails: loading,
  loadingComments,
  detailsErrorMessage: errorMessage,
  commentsErrorMessage: commentsError,
} = storeToRefs(servicesStore)

const getServiceId = () => {
  const serviceId = Number(route.params.id)
  return !serviceId || Number.isNaN(serviceId) ? null : serviceId
}

const loadService = async () => {
  const serviceId = getServiceId()

  if (!serviceId) {
    servicesStore.detailsErrorMessage = t('serviceDetails.invalidId')
    return
  }

  await servicesStore.loadServiceDetailsPage(serviceId)
}

const loadComments = async () => {
  const serviceId = getServiceId()

  if (!serviceId) {
    servicesStore.commentsErrorMessage = t('serviceDetails.invalidId')
    return
  }

  await servicesStore.loadServiceComments(serviceId)
}

const goBack = () => {
  router.back()
}

const formatRating = (rating: number) => {
  return Number(rating).toLocaleString(undefined, {
    maximumFractionDigits: 1,
    minimumFractionDigits: Number(rating) % 1 === 0 ? 0 : 1,
  })
}

const serviceStatusLabel = (status: string) => {
  if (status === 'active') return t('common.active')
  if (status === 'inactive') return t('common.inactive')
  return status
}

const openUserProfile = (userId: number) => {
  router.push({ name: 'UserProfile', params: { id: userId } })
}

const openServiceOwner = async () => {
  if (!service.value) {
    return
  }

  if (service.value.user_id) {
    openUserProfile(service.value.user_id)
    return
  }

  try {
    const response = await authStore.searchUsers({
      name: null,
      email: service.value.user_email,
      gender: null,
      skip: 0,
      take: 1,
      current_job: null,
    })

    const owner = response.data[0]

    if (owner) {
      openUserProfile(owner.id)
    }
  } catch {
    servicesStore.detailsErrorMessage = t('serviceDetails.openProviderError')
  }
}

onMounted(loadService)

onUnmounted(() => {
  servicesStore.clearSelectedService()
  showMap.value = false
})
</script>

<style scoped>
.service-details-page {
  display: grid;
  gap: 18px;
}

.details-toolbar,
.service-summary,
.service-info-card,
.comments-card,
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
  grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.service-summary {
  display: grid;
  gap: 14px;
  padding: 22px;
}

.service-image {
  min-height: 220px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-primary));
}

.service-image .v-img {
  width: 100%;
  height: 100%;
}

.service-summary h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.service-summary p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.8;
}

.chips-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.service-rating {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(var(--v-theme-warning), 0.28);
  border-radius: 8px;
  background: rgba(var(--v-theme-warning), 0.07);
}

.service-rating-heading,
.service-rating-heading > div,
.service-rating-value {
  display: flex;
  align-items: center;
}

.service-rating-heading {
  justify-content: space-between;
  gap: 10px;
}

.service-rating-heading > div,
.service-rating-value {
  gap: 7px;
}

.service-rating-heading span {
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
}

.service-rating-value {
  flex-wrap: wrap;
}

.service-rating-value strong {
  color: rgb(var(--v-theme-warning));
  font-size: 14px;
  font-weight: 900;
}

.summary-location {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.summary-location-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-location-title h4 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  font-weight: 900;
}

.summary-map-frame {
  width: 100%;
  height: 174px;
  border: 0;
  border-radius: 8px;
}

.summary-map-empty {
  min-height: 120px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px dashed rgb(var(--v-theme-border));
  border-radius: 8px;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.summary-map-preview {
  min-height: 126px;
  display: grid;
  place-items: center;
  gap: 10px;
  padding: 16px;
  border: 1px dashed rgb(var(--v-theme-border));
  border-radius: 8px;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
  text-align: center;
}

.summary-address {
  font-size: 13px;
}

.service-info-card {
  padding: 22px;
}

.info-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.info-title h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 900;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.info-box {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.info-box-wide {
  grid-column: 1 / -1;
}

.info-box span,
.info-box strong {
  display: block;
}

.inline-link,
.comment-user-link {
  width: fit-content;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-weight: 900;
  text-align: start;
  cursor: pointer;
}

.inline-link:hover,
.comment-user-link:hover {
  text-decoration: underline;
}

.info-box span {
  margin-bottom: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.info-box strong {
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

.comments-card {
  padding: 22px;
}

.comments-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.comments-header h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 20px;
  font-weight: 900;
}

.comments-header p {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
  font-weight: 700;
}

.comments-list {
  display: grid;
  gap: 12px;
}

.comment-item {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 12px;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.comment-body {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.comment-meta,
.comment-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.comment-meta strong {
  color: rgb(var(--v-theme-on-surface));
  font-weight: 900;
}

.comment-meta span,
.comment-actions {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.comment-body p {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.comment-actions span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.comments-empty {
  min-height: 96px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  border: 1px dashed rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

@media (max-width: 940px) {
  .details-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .details-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .details-toolbar .v-btn {
    width: 100%;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .comment-item {
    grid-template-columns: 1fr;
  }
}
</style>
