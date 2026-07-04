<template>
  <div class="complaints-page">
    <section class="complaints-toolbar">
      <v-btn
        color="primary"
        variant="tonal"
        :loading="loadingComplaints"
        prepend-icon="mdi-refresh"
        @click="complaintsStore.loadComplaints()"
      >
        تحديث
      </v-btn>
    </section>

    <div class="stats-grid">
      <v-card class="stat-card" elevation="0">
        <v-icon color="primary">mdi-message-alert-outline</v-icon>
        <div>
          <span>إجمالي الشكاوى</span>
          <strong>{{ totalComplaints }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="warning">mdi-timer-sand</v-icon>
        <div>
          <span>قيد المراجعة</span>
          <strong>{{ pendingCount }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="success">mdi-check-decagram-outline</v-icon>
        <div>
          <span>منتهية</span>
          <strong>{{ resolvedCount }}</strong>
        </div>
      </v-card>

      <v-card class="stat-card" elevation="0">
        <v-icon color="info">mdi-paperclip</v-icon>
        <div>
          <span>تحتوي مرفقات</span>
          <strong>{{ withAttachmentsCount }}</strong>
        </div>
      </v-card>
    </div>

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

    <template v-else-if="complaints.length === 0">
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-message-alert-outline</v-icon>
        <v-card-text>لا توجد شكاوى للعرض حاليًا.</v-card-text>
      </v-card>
    </template>

    <div v-else class="complaints-list">
      <v-card
        v-for="complaint in complaints"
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
                <span>مقدم الشكوى</span>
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
                <span>المشتكى عليه</span>
                <strong>{{ complaint.accused_user.full_name }}</strong>
                <small>{{ complaint.accused_user.email }}</small>
              </div>
            </div>
          </div>
        </div>

        <div class="complaint-side">
          <button class="service-link" type="button" @click.stop="openServiceDetails(complaint.serving_id)">
            <v-icon size="18" color="primary">mdi-briefcase-outline</v-icon>
            <span>الخدمة #{{ complaint.serving_id }}</span>
          </button>

          <v-chip
            :color="complaint.attachment_url ? 'info' : 'secondary'"
            size="small"
            variant="tonal"
          >
            <v-icon start size="16">mdi-paperclip</v-icon>
            {{ complaint.attachment_url ? 'يوجد مرفق' : 'بدون مرفق' }}
          </v-chip>

          <v-btn icon variant="text" color="primary">
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
        </div>
      </v-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useComplaintsStore } from '@/stores/complaints'

const router = useRouter()
const complaintsStore = useComplaintsStore()
const {
  displayComplaints: complaints,
  meta,
  pendingCount,
  resolvedCount,
  withAttachmentsCount,
  loadingComplaints,
  errorMessage,
} = storeToRefs(complaintsStore)

const totalComplaints = computed(() => meta.value?.total || complaints.value.length)

const openComplaintDetails = (complaintId: number) => {
  router.push({ name: 'ComplaintDetails', params: { id: complaintId } })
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

.complaints-toolbar,
.stat-card,
.complaint-card,
.empty-state {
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

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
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

  .stats-grid,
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
