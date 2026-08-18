<template>
  <v-btn
    class="language-switcher"
    :aria-label="t('common.language')"
    color="primary"
    prepend-icon="mdi-translate"
    variant="tonal"
    @click="toggleLocale"
  >
    {{ appStore.locale === 'ar' ? t('common.english') : t('common.arabic') }}
  </v-btn>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const { t } = useI18n()

function toggleLocale () {
  appStore.setLocale(appStore.locale === 'ar' ? 'en' : 'ar')
}
</script>

<style scoped>
.language-switcher {
  font-weight: 800;
  letter-spacing: 0;
}
</style>
