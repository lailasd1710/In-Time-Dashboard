<template>
  <div class="profile-page">
    <section class="profile-toolbar">
      <v-btn color="primary" variant="outlined" prepend-icon="mdi-arrow-right" @click="goBack">
        رجوع
      </v-btn>
    </section>

    <v-alert v-if="errorMessage" type="error" class="mb-4" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <template v-if="loading">
      <v-row>
        <v-col cols="12">
          <v-skeleton-loader type="card-avatar, article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="user">
      <div class="profile-layout">
        <v-card class="profile-summary" elevation="0">
          <v-avatar size="128" color="primary" class="profile-avatar">
            <img v-if="user.profile_picture" :src="user.profile_picture" :alt="user.full_name" />
            <span v-else>{{ user.full_name?.charAt(0).toUpperCase() }}</span>
          </v-avatar>

          <h3>{{ user.full_name }}</h3>
          <p>{{ user.role }}</p>

          <v-chip
            :color="user.is_active ? 'success' : 'error'"
            size="small"
            variant="tonal"
          >
            {{ user.is_active ? 'نشط' : 'غير نشط' }}
          </v-chip>

          <v-btn
            :color="user.is_active ? 'error' : 'success'"
            variant="tonal"
            :prepend-icon="user.is_active ? 'mdi-account-cancel-outline' : 'mdi-account-check-outline'"
            :loading="loadingUserAction"
            class="block-action-btn"
            @click="toggleUserBlock"
          >
            {{ user.is_active ? 'حظر المستخدم' : 'إلغاء الحظر' }}
          </v-btn>

          <div class="summary-contact">
            <div>
              <v-icon size="18" color="primary">mdi-email-outline</v-icon>
              <span>{{ user.email }}</span>
            </div>
            <div>
              <v-icon size="18" color="primary">mdi-phone-outline</v-icon>
              <span>{{ user.phone_number || 'غير متوفر' }}</span>
            </div>
          </div>
        </v-card>

        <v-card class="profile-details-card" elevation="0">
          <div class="details-title">
            <v-icon color="primary">mdi-card-account-details-outline</v-icon>
            <h3>بيانات المستخدم</h3>
          </div>

          <div class="details-grid">
            <div class="detail-box">
              <span>البريد الإلكتروني</span>
              <strong>{{ user.email }}</strong>
            </div>

            <div class="detail-box">
              <span>رقم الهاتف</span>
              <strong>{{ user.phone_number || 'غير متوفر' }}</strong>
            </div>

            <div class="detail-box">
              <span>الجنس</span>
              <strong>{{ user.gender || 'غير محدد' }}</strong>
            </div>

            <div class="detail-box">
              <span>الحالة</span>
              <strong>{{ user.is_active ? 'نشط' : 'غير نشط' }}</strong>
            </div>

            <div class="detail-box">
              <span>الوظيفة الحالية</span>
              <strong>{{ user.current_job || 'غير محددة' }}</strong>
            </div>

            <div class="detail-box">
              <span>تاريخ الولادة</span>
              <strong>{{ user.birth_date || 'غير متوفر' }}</strong>
            </div>

            <div class="detail-box detail-box-wide">
              <span>العنوان</span>
              <strong>{{ user.address || 'غير متوفر' }}</strong>
            </div>

            <div class="detail-box detail-box-wide">
              <span>أنشئ في</span>
              <strong>{{ formattedDate(user.created_at) }}</strong>
            </div>
          </div>
        </v-card>
      </div>
    </template>

    <template v-else>
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-account-alert-outline</v-icon>
        <v-card-text>تعذر العثور على بيانات المستخدم.</v-card-text>
      </v-card>
    </template>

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
          إغلاق
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { blockUser, getUserById, unblockUser } from '@/api'
import type { UserListItem } from '@/api'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const user = ref<UserListItem | null>(null)
const loading = ref(false)
const loadingUserAction = ref(false)
const errorMessage = ref('')
const snackbar = ref({
  show: false,
  color: 'success',
  message: '',
})

const loadUser = async () => {
  if (!authStore.isAuthenticated) {
    router.replace('/')
    return
  }

  const userId = Number(route.params.id)
  if (!userId || Number.isNaN(userId)) {
    errorMessage.value = 'معرّف مستخدم غير صالح.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await getUserById(userId)
    user.value = response.data
  } catch (error) {
    errorMessage.value = (error as Error).message || 'حدث خطأ أثناء جلب بيانات المستخدم.'
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}

const showSnackbar = (color: 'success' | 'error', message: string) => {
  snackbar.value = {
    show: true,
    color,
    message,
  }
}

const toggleUserBlock = async () => {
  if (!user.value) {
    return
  }

  loadingUserAction.value = true

  try {
    const response = user.value.is_active
      ? await blockUser(user.value.id)
      : await unblockUser(user.value.id)

    user.value = response.data
    showSnackbar('success', response.message || 'تم تحديث حالة المستخدم بنجاح.')
  } catch (error) {
    showSnackbar('error', (error as Error).message || 'فشلت عملية تحديث حالة المستخدم.')
  } finally {
    loadingUserAction.value = false
  }
}

const formattedDate = (dateString: string | null | undefined) => {
  if (!dateString) {
    return 'غير متوفر'
  }

  return new Date(dateString).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

onMounted(loadUser)
</script>

<style scoped>
.profile-page {
  display: grid;
  gap: 18px;
}

.profile-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.profile-layout {
  display: grid;
  grid-template-columns: minmax(260px, 330px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.profile-summary,
.profile-details-card,
.empty-state {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.profile-summary {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 26px 22px;
  text-align: center;
}

.profile-avatar {
  font-size: 42px;
  font-weight: 900;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-summary h3 {
  margin: 8px 0 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 22px;
  font-weight: 900;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.profile-summary p {
  margin: 0;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.summary-contact {
  display: grid;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
  padding-top: 18px;
  border-top: 1px solid rgb(var(--v-theme-border));
}

.summary-contact div {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
}

.summary-contact span {
  overflow-wrap: anywhere;
}

.block-action-btn {
  width: 100%;
  margin-top: 4px;
  border-radius: 12px;
  font-weight: 900;
}

.profile-details-card {
  padding: 22px;
}

.details-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.details-title h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 900;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.detail-box {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.detail-box-wide {
  grid-column: 1 / -1;
}

.detail-box span,
.detail-box strong {
  display: block;
}

.detail-box span {
  margin-bottom: 6px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 900;
}

.detail-box strong {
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

.soft-snackbar :deep(.v-snackbar__wrapper) {
  border-radius: 16px;
  box-shadow: 0 16px 36px rgba(var(--v-theme-on-background), 0.16);
}

@media (max-width: 900px) {
  .profile-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .profile-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .profile-toolbar .v-btn {
    width: 100%;
  }

  .details-grid {
    grid-template-columns: 1fr;
  }
}
</style>
