<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script lang="ts" setup>
import { watch } from 'vue'
import { useTheme, useRtl } from 'vuetify'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

const appStore = useAppStore()
const authStore = useAuthStore()
const theme = useTheme()
const rtl = useRtl()
const { locale } = useI18n()

authStore.loadSession()

watch(
  () => appStore.theme,
  (value) => {
    theme.change(value)
  },
  { immediate: true },
)

watch(
  () => appStore.locale,
  (value) => {
    locale.value = value
    rtl.isRtl.value = value === 'ar'
  },
  { immediate: true },
)
</script>
