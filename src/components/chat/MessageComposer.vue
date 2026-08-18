<template>
  <div class="message-composer">
    <v-textarea
      v-model="content"
      auto-grow
      class="message-input"
      :counter="maxLength"
      :disabled="disabled"
      :error-messages="validationError ? [validationError] : []"
      hide-details="auto"
      max-rows="5"
      :maxlength="maxLength"
      :placeholder="t('chat.messagePlaceholder')"
      rows="1"
      variant="solo-filled"
      @keydown.enter.exact.prevent="submit"
    />

    <v-btn
      :aria-label="t('chat.send')"
      color="primary"
      :disabled="disabled || loading || !content.trim()"
      icon="mdi-send"
      :loading="loading"
      size="large"
      variant="flat"
      @click="submit"
    />
  </div>
</template>

<script lang="ts" setup>
  import { onUnmounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  const props = withDefaults(defineProps<{
    disabled?: boolean
    loading?: boolean
    maxLength?: number
  }>(), {
    disabled: false,
    loading: false,
    maxLength: 5000,
  })

  const emit = defineEmits<{
    'send': [content: string]
    'start-typing': []
    'stop-typing': []
  }>()

  const content = defineModel<string>({ default: '' })
  const validationError = ref('')
  let typingTimer: ReturnType<typeof setTimeout> | null = null
  let typingStarted = false

  function stopTyping () {
    if (typingTimer) {
      clearTimeout(typingTimer)
      typingTimer = null
    }

    if (typingStarted) {
      typingStarted = false
      emit('stop-typing')
    }
  }

  function submit () {
    const message = content.value.trim()
    validationError.value = ''

    if (!message) {
      validationError.value = t('chat.emptyMessage')
      return
    }

    if (message.length > props.maxLength) {
      validationError.value = t('chat.messageMax', { max: props.maxLength })
      return
    }

    stopTyping()
    emit('send', message)
  }

  watch(content, value => {
    validationError.value = ''
    if (!value.trim()) {
      stopTyping()
      return
    }

    if (!typingStarted) {
      typingStarted = true
      emit('start-typing')
    }

    if (typingTimer) {
      clearTimeout(typingTimer)
    }

    typingTimer = setTimeout(stopTyping, 1500)
  })

  onUnmounted(stopTyping)
</script>

<style scoped>
  .message-composer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 48px;
    align-items: end;
    gap: 10px;
    padding: 14px 18px;
    border-top: 1px solid rgb(var(--v-theme-border));
    background: rgb(var(--v-theme-card));
  }

  .message-input :deep(.v-field) {
    border-radius: 18px;
    box-shadow: none;
  }

  @media (max-width: 600px) {
    .message-composer {
      padding: 10px;
    }
  }
</style>
