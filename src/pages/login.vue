<template>
  <v-container fluid class="login-page pa-0">
    <LanguageSwitcher class="language-toggle" />

    <v-btn
      icon
      class="theme-toggle"
      variant="tonal"
      color="secondary"
      :aria-label="appStore.isDark ? t('common.lightMode') : t('common.darkMode')"
      @click="appStore.toggleTheme()"
    >
      <v-icon>{{ appStore.isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
    </v-btn>

    <section class="brand-panel">
      <div class="brand-content">
      <div class="brand-logo-card">
  <v-img
    src="@/assets/file_00000000b8087243978b6f76de363e5f.png"
    alt="In Time"
    width="190"
  />
</div>

        <h1>{{ t('login.dashboard') }}</h1>
        <p>
          {{ t('login.description') }}
        </p>

        <div class="brand-stats">
          <div>
            <strong>24/7</strong>
            <span>{{ t('login.continuousMonitoring') }}</span>
          </div>
          <div>
            <strong>+120</strong>
            <span>{{ t('login.activeService') }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="form-panel">
      <v-card class="login-card" elevation="0">
        <div class="mb-8">
          <p class="eyebrow">{{ t('login.welcomeBack') }}</p>
          <h2>{{ t('login.title') }}</h2>
          <p class="subtitle">
            {{ t('login.subtitle') }}
          </p>
        </div>

        <v-form ref="loginForm" @submit.prevent="login">
          <v-alert
            v-if="errorMessage"
            type="error"
            variant="tonal"
            rounded="lg"
            class="mb-5"
          >
            {{ errorMessage }}
          </v-alert>

          <label class="field-label">{{ t('login.email') }}</label>
          <v-text-field
            v-model="email"
            :rules="emailRules"
            type="email"
            placeholder="admin@system.com"
            variant="outlined"
            density="comfortable"
            color="primary"
            prepend-inner-icon="mdi-email-outline"
            class="mb-4"
            required
          />

          <label class="field-label">{{ t('login.password') }}</label>
          <v-text-field
            v-model="password"
            :rules="passwordRules"
            :type="showPassword ? 'text' : 'password'"
            :placeholder="t('login.passwordPlaceholder')"
            variant="outlined"
            density="comfortable"
            color="primary"
            prepend-inner-icon="mdi-lock-outline"
            :append-inner-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            class="mb-2"
            required
            @click:append-inner="showPassword = !showPassword"
          />

          <v-btn
            type="submit"
            class="login-btn mt-6"
            block
            size="large"
            :loading="isSubmitting"
            :disabled="isSubmitting"
            color="primary"
            elevation="0"
          >
            {{ t('login.submit') }}
          </v-btn>
        </v-form>
      </v-card>
    </section>
  </v-container>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()
const { t } = useI18n()

const loginForm = ref<any>(null)
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')

const emailRules = [
  (value: string) => !!value || t('login.emailRequired'),
  (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || t('login.emailInvalid'),
]

const passwordRules = [
  (value: string) => !!value || t('login.passwordRequired'),
  (value: string) =>
    value.length >= 6 || t('login.passwordMinLength'),
]

onMounted(() => {
  authStore.loadSession()

  if (authStore.isAuthenticated) {
    router.replace('/dashboard')
  }
})

const login = async () => {
  if (isSubmitting.value) return

  errorMessage.value = ''

  const validation = await loginForm.value?.validate?.()

  if (validation === false || validation?.valid === false) {
    return
  }

  isSubmitting.value = true

  try {
    await authStore.login({
      email: email.value,
      password: password.value,
    })

    await router.replace('/dashboard')
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : t('login.failed')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-background));
}

.theme-toggle {
  position: fixed;
  z-index: 5;
  top: 18px;
  left: 18px;
}

.language-toggle {
  position: fixed;
  z-index: 5;
  top: 18px;
  right: 18px;
}

.brand-panel {
  position: relative;
  display: flex;
  align-items: center;
  padding: 56px;
  overflow: hidden;
  background:
    linear-gradient(145deg, rgba(var(--v-theme-primary), 0.92), rgba(var(--v-theme-accent), 0.96)),
    url('@/assets/file_00000000b8087243978b6f76de363e5f.png');
  background-size: cover;
  background-position: center;
}

.brand-panel::after {
  content: '';
  position: absolute;
  inset: auto -80px -120px auto;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  background: rgba(var(--v-theme-secondary), 0.35);
}

.brand-content {
  position: relative;
  z-index: 1;
  max-width: 520px;
  color: rgb(var(--v-theme-on-primary));
}

.brand-content h1 {
  margin: 0;
  font-size: 44px;
  font-weight: 900;
  line-height: 1.25;
}

.brand-content p {
  margin: 18px 0 0;
  max-width: 430px;
  color: rgba(var(--v-theme-on-primary), 0.86);
  font-size: 17px;
  line-height: 1.9;
}

.brand-stats {
  display: flex;
  gap: 18px;
  margin-top: 42px;
}

.brand-stats div {
  min-width: 145px;
  padding: 18px;
  border: 1px solid rgba(var(--v-theme-on-primary), 0.22);
  border-radius: 20px;
  background: rgba(var(--v-theme-on-primary), 0.13);
  backdrop-filter: blur(12px);
}

.brand-stats strong {
  display: block;
  font-size: 26px;
}

.brand-stats span {
  color: rgba(var(--v-theme-on-primary), 0.8);
}

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 36px;
}

.login-card {
  width: min(100%, 460px);
  padding: 42px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 28px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
  box-shadow: 0 24px 70px rgba(var(--v-theme-on-background), 0.08);
}

.eyebrow {
  margin: 0 0 8px;
  color: rgb(var(--v-theme-primary));
  font-weight: 800;
}

.login-card h2 {
  margin: 0;
  font-size: 32px;
  font-weight: 900;
}

.subtitle {
  margin: 10px 0 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.8;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  color: rgb(var(--v-theme-on-surface));
  font-weight: 800;
}

.login-btn {
  height: 54px;
  border-radius: 16px;
  font-size: 17px;
  font-weight: 900;
  letter-spacing: 0;
  box-shadow: 0 14px 28px rgba(var(--v-theme-primary), 0.24);
}

:deep(.v-field) {
  border-radius: 16px;
  background: rgb(var(--v-theme-surface-light));
}

@media (max-width: 960px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .brand-panel {
    min-height: 320px;
    padding: 34px;
  }

  .brand-content h1 {
    font-size: 32px;
  }

  .form-panel {
    padding: 24px;
  }

  .login-card {
    padding: 28px;
  }
}
.brand-logo-card {
  width: 230px;
  min-height: 138px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 34px;
  padding: 18px 24px;
  border-radius: 28px;
  background: rgba(var(--v-theme-surface), 0.94);
  box-shadow: 0 18px 44px rgba(var(--v-theme-on-background), 0.18);
}
</style>
