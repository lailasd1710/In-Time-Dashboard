<template>
  <section class="chat-window">
    <div v-if="!chat" class="chat-window-placeholder">
      <v-icon color="primary" size="72">mdi-message-text-outline</v-icon>
      <h2>{{ t('chat.selectChat') }}</h2>
      <p>{{ t('chat.selectChatHint') }}</p>
    </div>

    <template v-else>
      <header class="chat-window-header">
        <v-btn
          v-if="showBackButton"
          :aria-label="t('chat.backToList')"
          icon="mdi-arrow-right"
          variant="text"
          @click="emit('back')"
        />

        <v-avatar color="primary" size="46">
          <v-img
            v-if="chatAvatar"
            :alt="chatTitle"
            cover
            :src="chatAvatar"
          />

          <v-icon v-if="chat.type === 'group'">mdi-account-group</v-icon>
          <span v-else>{{ avatarLabel }}</span>
        </v-avatar>

        <div class="chat-window-identity">
          <strong>{{ chatTitle }}</strong>

          <span v-if="typingLabel" class="typing-label">{{ typingLabel }}</span>

          <span v-else-if="chat.type === 'group'">
            {{ t('chat.membersOnline', { members: chat.users.length, online: onlineMembers.length }) }}
          </span>

          <span v-else>{{ t('chat.personalChat') }}</span>
        </div>

        <v-spacer />

        <v-btn
          v-if="chat.type === 'group'"
          :aria-label="t('chat.groupDetails')"
          icon="mdi-account-cog-outline"
          variant="text"
          @click="emit('manage-group')"
        />
      </header>

      <v-alert
        v-if="error"
        class="chat-error"
        density="compact"
        type="error"
        variant="tonal"
      >
        {{ error }}
      </v-alert>

      <div
        ref="messagesContainer"
        aria-live="polite"
        class="messages-scroll"
        @scroll.passive="handleScroll"
      >
        <div v-if="loadingOlder" class="older-loader">
          <v-progress-circular color="primary" indeterminate size="24" width="2" />
        </div>

        <template v-if="loading && messages.length === 0">
          <v-skeleton-loader
            v-for="index in 5"
            :key="index"
            class="message-skeleton"
            type="list-item-two-line"
          />
        </template>

        <div v-else-if="messages.length === 0" class="messages-empty">
          <v-icon color="primary" size="48">mdi-forum-outline</v-icon>
          <strong>{{ t('chat.noMessages') }}</strong>
          <span>{{ t('chat.startMessage') }}</span>
        </div>

        <div v-else class="messages-list">
          <article
            v-for="message in messages"
            :key="message.id"
            class="message-row"
            :class="{
              'message-row--focused': message.id === focusedMessageId,
              'message-row--own': isOwnMessage(message),
            }"
            :data-message-id="message.id"
          >
            <div class="message-bubble">
              <strong
                v-if="chat.type === 'group' && !isOwnMessage(message)"
                class="message-sender"
              >
                {{ message.sender.full_name }}
              </strong>

              <p>{{ message.content }}</p>

              <footer>
                <time>{{ formatMessageTime(message.created_at) }}</time>

                <v-icon
                  v-if="isOwnMessage(message)"
                  :color="message.read_count ? 'info' : undefined"
                  size="15"
                >
                  {{ getReceiptIcon(message) }}
                </v-icon>
              </footer>
            </div>
          </article>
        </div>
      </div>

      <MessageComposer
        v-model="composerContent"
        :disabled="loading"
        :loading="sending"
        :max-length="5000"
        @send="content => emit('send', content)"
        @start-typing="emit('start-typing')"
        @stop-typing="emit('stop-typing')"
      />
    </template>
  </section>
</template>

<script lang="ts" setup>
  import type { Chat, ChatMessage, ChatUser, TypingEvent } from '@/types/chat'
  import { computed, nextTick, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import MessageComposer from '@/components/chat/MessageComposer.vue'

  const { t } = useI18n()

  const props = defineProps<{
    chat: Chat | null
    currentUserId: number | null
    error: string | null
    focusedMessageId: number | null
    hasMore: boolean
    loading: boolean
    loadingOlder: boolean
    messages: ChatMessage[]
    onlineMembers: ChatUser[]
    sending: boolean
    showBackButton: boolean
    typingUsers: TypingEvent[]
  }>()

  const emit = defineEmits<{
    'back': []
    'load-older': []
    'manage-group': []
    'send': [content: string]
    'start-typing': []
    'stop-typing': []
  }>()

  const composerContent = defineModel<string>('composer', { default: '' })
  const messagesContainer = ref<HTMLElement | null>(null)
  let loadingOlderRequested = false
  let scrollHeightBeforeLoading = 0

  function getOtherUser (chat: Chat | null): ChatUser | null {
    if (!chat || chat.type !== 'personal') {
      return null
    }

    return chat.otherUser
      || chat.users.find(user => user.id !== props.currentUserId)
      || null
  }

  const chatTitle = computed(() => {
    if (!props.chat) {
      return ''
    }

    return props.chat.type === 'group'
      ? props.chat.name || t('common.unknownGroup')
      : getOtherUser(props.chat)?.full_name || t('common.unknownUser')
  })

  const chatAvatar = computed(() => getOtherUser(props.chat)?.profile_picture || null)
  const avatarLabel = computed(() => chatTitle.value.trim().charAt(0).toUpperCase() || '؟')
  const typingLabel = computed(() => {
    const names = props.typingUsers
      .filter(user => user.user_id !== props.currentUserId)
      .map(user => user.user_name)

    return names.length > 0 ? t('chat.typing', { names: names.join(', ') }) : ''
  })

  function isOwnMessage (message: ChatMessage) {
    return props.currentUserId !== null && message.sender_id === props.currentUserId
  }

  function getReceiptIcon (message: ChatMessage) {
    return message.read_count || message.received_count
      ? 'mdi-check-all'
      : 'mdi-check'
  }

  function formatMessageTime (value: string) {
    return new Date(value).toLocaleTimeString('ar-SY', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  async function scrollToLatest () {
    await nextTick()
    const container = messagesContainer.value
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }

  async function scrollToFocusedMessage () {
    if (!props.focusedMessageId) {
      return false
    }

    await nextTick()
    const message = messagesContainer.value?.querySelector<HTMLElement>(
      `[data-message-id="${props.focusedMessageId}"]`,
    )

    if (!message) {
      return false
    }

    message.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return true
  }

  function handleScroll () {
    const container = messagesContainer.value
    if (
      !container
      || container.scrollTop > 40
      || props.loadingOlder
      || loadingOlderRequested
      || !props.hasMore
    ) {
      return
    }

    loadingOlderRequested = true
    scrollHeightBeforeLoading = container.scrollHeight
    emit('load-older')
  }

  watch(
    () => [props.chat?.id, props.focusedMessageId] as const,
    () => {
      loadingOlderRequested = false
      if (props.focusedMessageId) {
        void scrollToFocusedMessage()
      } else {
        void scrollToLatest()
      }
    },
  )

  watch(
    () => props.messages.some(message => message.id === props.focusedMessageId),
    hasFocusedMessage => {
      if (hasFocusedMessage) {
        void scrollToFocusedMessage()
      }
    },
  )

  watch(
    () => props.messages.at(-1)?.id,
    (messageId, previousMessageId) => {
      if (messageId && messageId !== previousMessageId) {
        loadingOlderRequested = false
        if (!props.focusedMessageId) {
          void scrollToLatest()
        }
      }
    },
  )

  watch(
    () => props.loadingOlder,
    async (loading, wasLoading) => {
      if (loading || !wasLoading || !loadingOlderRequested || !messagesContainer.value) {
        return
      }

      await nextTick()
      const container = messagesContainer.value
      container.scrollTop = container.scrollHeight - scrollHeightBeforeLoading
      loadingOlderRequested = false
    },
  )
</script>

<style scoped>
  .chat-window {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(circle at 20% 0%, rgba(var(--v-theme-primary), 0.08), transparent 38%),
      rgb(var(--v-theme-background));
  }

  .chat-window-placeholder,
  .messages-empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 8px;
    padding: 32px;
    color: rgb(var(--v-theme-muted));
    text-align: center;
  }

  .chat-window-placeholder h2,
  .chat-window-placeholder p,
  .messages-empty strong,
  .messages-empty span {
    margin: 0;
  }

  .chat-window-placeholder h2,
  .messages-empty strong {
    color: rgb(var(--v-theme-on-surface));
  }

  .chat-window-header {
    min-height: 78px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 20px;
    border-bottom: 1px solid rgb(var(--v-theme-border));
    background: rgb(var(--v-theme-card));
  }

  .chat-window-identity {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .chat-window-identity strong {
    overflow: hidden;
    color: rgb(var(--v-theme-on-surface));
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chat-window-identity span {
    color: rgb(var(--v-theme-muted));
    font-size: 12px;
  }

  .chat-window-identity .typing-label {
    color: rgb(var(--v-theme-primary-darken-1));
  }

  .chat-error {
    margin: 12px 18px 0;
  }

  .messages-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px 24px;
  }

  .older-loader {
    display: flex;
    justify-content: center;
    padding: 8px;
  }

  .message-skeleton {
    max-width: 70%;
    margin-bottom: 10px;
  }

  .messages-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .message-row {
    display: flex;
    justify-content: flex-start;
  }

  .message-row--own {
    justify-content: flex-end;
  }

  .message-row--focused .message-bubble {
    outline: 3px solid rgba(var(--v-theme-primary), 0.22);
    box-shadow: 0 0 0 7px rgba(var(--v-theme-primary), 0.08),
      0 10px 28px rgba(var(--v-theme-on-background), 0.09);
    animation: focused-message-pulse 1.5s ease-out;
  }

  .message-bubble {
    width: fit-content;
    max-width: min(72%, 620px);
    padding: 10px 13px 7px;
    border: 1px solid rgb(var(--v-theme-border));
    border-radius: 18px 18px 18px 5px;
    background: rgb(var(--v-theme-card));
    color: rgb(var(--v-theme-on-surface));
    box-shadow: 0 6px 18px rgba(var(--v-theme-on-background), 0.04);
  }

  .message-row--own .message-bubble {
    border-color: transparent;
    border-radius: 18px 18px 5px;
    background: rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-on-primary));
  }

  .message-bubble p {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.65;
  }

  .message-sender {
    display: block;
    margin-bottom: 2px;
    color: rgb(var(--v-theme-primary-darken-1));
    font-size: 12px;
  }

  .message-bubble footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 3px;
    color: currentColor;
    font-size: 10px;
    opacity: 0.68;
  }

  @keyframes focused-message-pulse {
    0% {
      transform: scale(0.98);
      outline-color: rgba(var(--v-theme-primary), 0.55);
    }

    100% {
      transform: scale(1);
      outline-color: rgba(var(--v-theme-primary), 0.22);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .message-row--focused .message-bubble {
      animation: none;
    }
  }

  @media (max-width: 600px) {
    .chat-window-header {
      min-height: 68px;
      padding: 10px;
    }

    .messages-scroll {
      padding: 14px 10px;
    }

    .message-bubble {
      max-width: 86%;
    }
  }
</style>
