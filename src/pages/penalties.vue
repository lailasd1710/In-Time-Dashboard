<template>
  <div class="penalties-page">
    <section class="section-toolbar">
      <v-btn-toggle v-model="activeSection" color="primary" mandatory variant="outlined">
        <v-btn prepend-icon="mdi-message-alert-outline" value="complaints">
          {{ t('dashboard.complaints') }}
        </v-btn>

        <v-btn prepend-icon="mdi-gavel" value="penalties">
          {{ t('penalties.title') }}
        </v-btn>
      </v-btn-toggle>

      <v-btn
        color="primary"
        :loading="loadingPenalties"
        prepend-icon="mdi-refresh"
        variant="tonal"
        @click="penaltiesStore.loadPenalties(currentPage)"
      >
        {{ t('common.refresh') }}
      </v-btn>
    </section>

    <div class="stats-grid">
      <v-card class="stat-card" elevation="0">
        <v-icon color="primary">mdi-gavel</v-icon>

        <div>
          <span>{{ t('penalties.total') }}</span>
          <strong>{{ totalPenalties }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="error">mdi-shield-alert-outline</v-icon>

        <div>
          <span>{{ t('penalties.activeCount') }}</span>
          <strong>{{ activeCount }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="warning">mdi-timer-minus-outline</v-icon>

        <div>
          <span>{{ t('penalties.deductedHours') }}</span>
          <strong>{{ deductedHours }}</strong>
        </div>
      </v-card>
    </div>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loadingPenalties">
      <v-row>
        <v-col v-for="index in 4" :key="index" cols="12">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>
    </template>

    <v-card v-else-if="penalties.length === 0" class="empty-state" elevation="0">
      <v-icon color="primary" size="42">mdi-shield-check-outline</v-icon>

      <div>
        <strong>{{ t('penalties.emptyTitle') }}</strong>
        <p>{{ t('penalties.empty') }}</p>
      </div>
    </v-card>

    <div v-else class="penalties-list">
      <v-card
        v-for="penalty in penalties"
        :key="penalty.id"
        class="penalty-card"
        elevation="0"
        @click="openPenalty(penalty.id)"
      >
        <div class="penalty-symbol">
          <v-icon color="error" size="28">mdi-gavel</v-icon>
          <span>#{{ penalty.id }}</span>
        </div>

        <div class="penalty-content">
          <div class="penalty-heading">
            <div>
              <h3>{{ penalty.type_label }}</h3>

              <button class="user-link" type="button" @click.stop="openUser(penalty.user.id)">
                <v-icon size="18">mdi-account-outline</v-icon>
                {{ penalty.user.full_name }}
              </button>
            </div>

            <v-chip :color="penalty.status_color" size="small" variant="tonal">
              {{ penalty.status_label }}
            </v-chip>
          </div>

          <p class="penalty-reason">{{ penalty.reason }}</p>

          <div class="penalty-meta">
            <span v-if="penalty.hours_deducted">
              <v-icon size="17">mdi-timer-minus-outline</v-icon>
              {{ t('penalties.hoursValue', { count: penalty.hours_deducted }) }}
            </span>

            <span>
              <v-icon size="17">mdi-message-alert-outline</v-icon>
              {{ t('penalties.complaintNumber', { id: penalty.complaint_id }) }}
            </span>

            <span>
              <v-icon size="17">mdi-calendar-clock-outline</v-icon>
              {{ penalty.formatted_created_at }}
            </span>
          </div>
        </div>

        <div class="penalty-actions">
          <v-btn
            :aria-label="t('common.delete')"
            color="error"
            icon="mdi-delete-outline"
            :loading="deletingPenaltyId === penalty.id"
            variant="text"
            @click.stop="askToDelete(penalty.id)"
          />

          <v-icon color="primary">mdi-chevron-left</v-icon>
        </div>
      </v-card>
    </div>

    <v-pagination
      v-if="lastPage > 1"
      v-model="currentPage"
      :length="lastPage"
      rounded="circle"
      :total-visible="6"
    />

    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="delete-dialog" elevation="12">
        <v-card-title class="dialog-title">
          <v-icon color="error">mdi-alert-circle-outline</v-icon>
          {{ t('penalties.confirmDelete') }}
        </v-card-title>

        <v-card-text>{{ t('penalties.deletePrompt') }}</v-card-text>

        <v-card-actions>
          <v-spacer />

          <v-btn :disabled="deletingPenaltyId !== null" variant="text" @click="deleteDialog = false">
            {{ t('common.cancel') }}
          </v-btn>

          <v-btn color="error" :loading="deletingPenaltyId !== null" @click="confirmDelete">
            {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="4000">
      {{ snackbar.message }}
    </v-snackbar>
  </div>
</template>

<script lang="ts" setup>
  import { storeToRefs } from 'pinia'
  import { computed, onMounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { usePenaltiesStore } from '@/stores/penalties'

  const router = useRouter()
  const { t } = useI18n()
  const penaltiesStore = usePenaltiesStore()
  const {
    displayPenalties: penalties,
    meta,
    activeCount,
    deductedHours,
    loadingPenalties,
    errorMessage,
  } = storeToRefs(penaltiesStore)
  const activeSection = ref('penalties')
  const currentPage = ref(1)
  const deleteDialog = ref(false)
  const penaltyIdToDelete = ref<number | null>(null)
  const deletingPenaltyId = ref<number | null>(null)
  const snackbar = ref({ show: false, color: 'success', message: '' })

  const totalPenalties = computed(() => meta.value?.total ?? penalties.value.length)
  const lastPage = computed(() => meta.value?.last_page ?? 1)

  watch(activeSection, section => {
    if (section === 'complaints') router.push({ name: 'Complaints' })
  })

  watch(currentPage, page => penaltiesStore.loadPenalties(page))

  function openPenalty (penaltyId: number) {
    router.push({ name: 'PenaltyDetails', params: { id: penaltyId } })
  }

  function openUser (userId: number) {
    router.push({ name: 'UserProfile', params: { id: userId } })
  }

  function askToDelete (penaltyId: number) {
    penaltyIdToDelete.value = penaltyId
    deleteDialog.value = true
  }

  async function confirmDelete () {
    if (!penaltyIdToDelete.value) return

    deletingPenaltyId.value = penaltyIdToDelete.value

    try {
      const message = await penaltiesStore.deletePenalty(penaltyIdToDelete.value)
      deleteDialog.value = false
      snackbar.value = { show: true, color: 'success', message }
    } catch (error) {
      snackbar.value = {
        show: true,
        color: 'error',
        message: (error as Error).message || t('penalties.deleteError'),
      }
    } finally {
      deletingPenaltyId.value = null
      penaltyIdToDelete.value = null
    }
  }

  onMounted(() => penaltiesStore.loadPenalties())
</script>

<style scoped>
.penalties-page {
  display: grid;
  gap: 18px;
}

.section-toolbar,
.stat-card,
.penalty-card,
.empty-state,
.delete-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 10px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.section-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
}

.stat-card span,
.stat-card strong {
  display: block;
}

.stat-card span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.stat-card strong {
  margin-top: 4px;
  font-size: 25px;
  font-weight: 900;
}

.penalties-list {
  display: grid;
  gap: 12px;
}

.penalty-card {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 17px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.penalty-card:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 14px 36px rgba(var(--v-theme-on-background), 0.08);
  transform: translateY(-2px);
}

.penalty-symbol {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-error), 0.08);
  color: rgb(var(--v-theme-error));
  font-weight: 900;
}

.penalty-content {
  min-width: 0;
}

.penalty-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.penalty-heading h3 {
  margin: 0 0 5px;
  font-size: 18px;
  font-weight: 900;
}

.user-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font-family: inherit;
  font-weight: 800;
  cursor: pointer;
}

.penalty-reason {
  margin: 12px 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.65;
}

.penalty-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.penalty-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.penalty-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 24px;
}

.empty-state strong {
  display: block;
  margin-bottom: 4px;
}

.empty-state p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
}

.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 760px) {
  .section-toolbar,
  .penalty-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .section-toolbar :deep(.v-btn-toggle) {
    width: 100%;
  }

  .section-toolbar :deep(.v-btn-toggle .v-btn) {
    flex: 1;
  }

  .stats-grid,
  .penalty-card {
    grid-template-columns: 1fr;
  }

  .penalty-symbol {
    grid-template-columns: auto auto;
    justify-content: start;
    align-items: center;
  }

  .penalty-actions {
    justify-content: flex-end;
  }
}
</style>
