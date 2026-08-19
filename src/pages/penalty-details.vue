<template>
  <div class="penalty-details-page">
    <section class="details-toolbar">
      <v-btn color="primary" prepend-icon="mdi-arrow-right" variant="outlined" @click="goBack">
        {{ t('common.back') }}
      </v-btn>

      <v-btn
        v-if="penalty"
        color="error"
        prepend-icon="mdi-delete-outline"
        variant="tonal"
        @click="deleteDialog = true"
      >
        {{ t('penalties.deletePenalty') }}
      </v-btn>
    </section>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading">
      <v-row>
        <v-col cols="12"><v-skeleton-loader type="card-avatar, article" /></v-col>
        <v-col cols="12" md="6"><v-skeleton-loader type="article" /></v-col>
        <v-col cols="12" md="6"><v-skeleton-loader type="article" /></v-col>
      </v-row>
    </template>

    <template v-else-if="penalty">
      <v-card class="penalty-hero" elevation="0">
        <div class="hero-icon"><v-icon size="38">mdi-gavel</v-icon></div>

        <div class="hero-copy">
          <span>{{ t('penalties.penaltyNumber', { id: penalty.id }) }}</span>
          <h2>{{ penalty.type_label }}</h2>
          <p>{{ penalty.reason }}</p>
        </div>

        <v-chip :color="penalty.status_color" variant="tonal">
          {{ penalty.status_label }}
        </v-chip>
      </v-card>

      <div class="details-grid">
        <v-card class="details-card" elevation="0">
          <div class="card-title">
            <v-icon color="primary">mdi-account-alert-outline</v-icon>
            <h3>{{ t('penalties.penalizedUser') }}</h3>
          </div>

          <button class="user-summary" type="button" @click="openUser(penalty.user.id)">
            <v-avatar color="primary" size="56">
              <v-img
                v-if="penalty.user.profile_picture"
                :alt="penalty.user.full_name"
                cover
                :src="penalty.user.profile_picture"
              />

              <span v-else>{{ penalty.user.full_name?.charAt(0).toUpperCase() }}</span>
            </v-avatar>

            <span>
              <strong>{{ penalty.user.full_name }}</strong>
              <small>{{ penalty.user.email }}</small>
            </span>

            <v-icon color="primary">mdi-chevron-left</v-icon>
          </button>

          <div class="info-grid">
            <div>
              <span>{{ t('common.role') }}</span>
              <strong>{{ penalty.user.role }}</strong>
            </div>

            <div>
              <span>{{ t('common.status') }}</span>
              <strong>{{ penalty.user.is_active ? t('common.active') : t('common.inactive') }}</strong>
            </div>
          </div>
        </v-card>

        <v-card class="details-card" elevation="0">
          <div class="card-title">
            <v-icon color="warning">mdi-timer-minus-outline</v-icon>
            <h3>{{ t('penalties.penaltyData') }}</h3>
          </div>

          <div class="info-grid">
            <div>
              <span>{{ t('penalties.type') }}</span>
              <strong>{{ penalty.type_label }}</strong>
            </div>

            <div>
              <span>{{ t('penalties.hoursDeducted') }}</span>
              <strong>{{ penalty.hours_deducted ?? 0 }}</strong>
            </div>

            <div>
              <span>{{ t('common.createdAt') }}</span>
              <strong>{{ penalty.formatted_created_at }}</strong>
            </div>

            <div>
              <span>{{ t('penalties.expiresAt') }}</span>
              <strong>{{ penalty.formatted_expires_at }}</strong>
            </div>
          </div>
        </v-card>
      </div>

      <v-card class="complaint-card" elevation="0">
        <div class="card-title complaint-title">
          <div>
            <v-icon color="primary">mdi-message-alert-outline</v-icon>
            <h3>{{ t('penalties.relatedComplaint') }}</h3>
          </div>

          <v-btn
            color="primary"
            prepend-icon="mdi-open-in-new"
            variant="tonal"
            @click="openComplaint(penalty.complaint_id)"
          >
            {{ t('penalties.openComplaint') }}
          </v-btn>
        </div>

        <div class="complaint-content">
          <div>
            <span>{{ t('complaints.number') }}</span>
            <strong>#{{ penalty.complaint.id }}</strong>
          </div>

          <div>
            <span>{{ t('complaints.reason') }}</span>
            <strong>{{ penalty.complaint.reason }}</strong>
          </div>

          <div>
            <span>{{ t('common.status') }}</span>
            <strong>{{ penalty.complaint.status }}</strong>
          </div>

          <div class="wide">
            <span>{{ t('complaints.description') }}</span>
            <p>{{ penalty.complaint.description }}</p>
          </div>

          <div v-if="penalty.complaint.admin_note" class="wide">
            <span>{{ t('complaints.adminNote') }}</span>
            <p>{{ penalty.complaint.admin_note }}</p>
          </div>
        </div>
      </v-card>
    </template>

    <v-card v-else class="empty-state" elevation="0">
      <v-icon color="primary" size="40">mdi-gavel</v-icon>
      <v-card-text>{{ t('penalties.notFound') }}</v-card-text>
    </v-card>

    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <v-icon color="error">mdi-alert-circle-outline</v-icon>
          {{ t('penalties.confirmDelete') }}
        </v-card-title>

        <v-card-text>{{ t('penalties.deletePrompt') }}</v-card-text>

        <v-card-actions>
          <v-spacer />

          <v-btn :disabled="deleting" variant="text" @click="deleteDialog = false">
            {{ t('common.cancel') }}
          </v-btn>

          <v-btn color="error" :loading="deleting" @click="deletePenalty">
            {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import { storeToRefs } from 'pinia'
  import { onMounted, onUnmounted, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRoute, useRouter } from 'vue-router'
  import { usePenaltiesStore } from '@/stores/penalties'

  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  const penaltiesStore = usePenaltiesStore()
  const {
    displaySelectedPenalty: penalty,
    loadingPenaltyDetails: loading,
    detailsErrorMessage: errorMessage,
  } = storeToRefs(penaltiesStore)
  const deleteDialog = ref(false)
  const deleting = ref(false)

  const penaltyId = Number(route.params.id)

  const goBack = () => router.back()
  const openUser = (userId: number) => router.push({ name: 'UserProfile', params: { id: userId } })
  function openComplaint (complaintId: number) {
    router.push({ name: 'ComplaintDetails', params: { id: complaintId } })
  }

  async function deletePenalty () {
    if (!penalty.value) return

    deleting.value = true
    try {
      await penaltiesStore.deletePenalty(penalty.value.id)
      await router.replace({ name: 'Penalties' })
    } catch (error) {
      penaltiesStore.detailsErrorMessage = (error as Error).message || t('penalties.deleteError')
      deleteDialog.value = false
    } finally {
      deleting.value = false
    }
  }

  onMounted(() => {
    if (!penaltyId || Number.isNaN(penaltyId)) {
      penaltiesStore.detailsErrorMessage = t('penalties.invalidId')
      return
    }
    penaltiesStore.loadPenaltyDetails(penaltyId)
  })

  onUnmounted(() => penaltiesStore.clearSelectedPenalty())
</script>

<style scoped>
.penalty-details-page {
  display: grid;
  gap: 18px;
}

.details-toolbar,
.penalty-hero,
.details-card,
.complaint-card,
.empty-state,
.dialog-card {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 10px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.details-toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
}

.penalty-hero {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 24px;
}

.hero-icon {
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 16px;
  background: rgba(var(--v-theme-error), 0.1);
  color: rgb(var(--v-theme-error));
}

.hero-copy span,
.complaint-content span,
.info-grid span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.hero-copy h2 {
  margin: 4px 0;
  font-size: 24px;
  font-weight: 900;
}

.hero-copy p,
.complaint-content p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.7;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.details-card,
.complaint-card {
  padding: 22px;
}

.card-title,
.complaint-title,
.complaint-title > div,
.dialog-title {
  display: flex;
  align-items: center;
  gap: 9px;
}

.card-title h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
}

.complaint-title {
  justify-content: space-between;
  margin-bottom: 18px;
}

.user-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin: 18px 0;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
  color: inherit;
  text-align: start;
  cursor: pointer;
}

.user-summary > span {
  display: grid;
  flex: 1;
}

.user-summary strong {
  font-weight: 900;
}

.user-summary small {
  color: rgb(var(--v-theme-muted));
}

.info-grid,
.complaint-content {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.info-grid > div,
.complaint-content > div {
  display: grid;
  gap: 6px;
  padding: 13px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.info-grid strong,
.complaint-content strong {
  overflow-wrap: anywhere;
  font-weight: 900;
}

.complaint-content .wide {
  grid-column: 1 / -1;
}

.empty-state {
  display: flex;
  align-items: center;
  padding: 20px;
}

@media (max-width: 800px) {
  .penalty-hero,
  .details-grid,
  .info-grid,
  .complaint-content {
    grid-template-columns: 1fr;
  }

  .penalty-hero {
    align-items: start;
  }

  .complaint-content .wide {
    grid-column: auto;
  }
}
</style>
