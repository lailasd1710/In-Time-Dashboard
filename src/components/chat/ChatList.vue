<template>
  <aside class="chat-list-panel">
    <div class="chat-list-heading">
      <div>
        <p>{{ chatType === 'personal' ? t('chat.personalChats') : t('chat.groups') }}</p>
        <strong>{{ chats.length }}</strong>
      </div>

      <v-btn
        :aria-label="chatType === 'personal' ? t('chat.newPersonal') : t('chat.newGroup')"
        color="primary"
        icon="mdi-message-plus-outline"
        variant="flat"
        @click="emit('new-chat')"
      />
    </div>

    <v-btn-toggle
      class="chat-type-toggle"
      color="primary"
      density="compact"
      mandatory
      :model-value="chatType"
      variant="tonal"
      @update:model-value="emit('update:chatType', $event)"
    >
        <v-btn prepend-icon="mdi-account-outline" value="personal">{{ t('chat.personal') }}</v-btn>
        <v-btn prepend-icon="mdi-account-group-outline" value="group">{{ t('chat.groups') }}</v-btn>
    </v-btn-toggle>

    <v-text-field
      v-model="search"
      class="chat-search"
      clearable
      density="compact"
      hide-details
        :label="t('chat.search')"
      prepend-inner-icon="mdi-magnify"
      variant="outlined"
    />

    <v-alert
      v-if="error && chats.length === 0"
      class="chat-list-error"
      density="compact"
      type="error"
      variant="tonal"
    >
      {{ error }}

      <template #append>
        <v-btn size="small" variant="text" @click="emit('retry')">
          {{ t('common.retry') }}
        </v-btn>
      </template>
    </v-alert>

    <div class="chat-list-scroll">
      <template v-if="loading">
        <v-skeleton-loader
          v-for="index in 5"
          :key="index"
          class="chat-skeleton"
          type="list-item-avatar-two-line"
        />
      </template>

      <div v-else-if="filteredChats.length === 0" class="chat-list-empty">
        <v-icon color="primary" size="42">mdi-chat-outline</v-icon>
          <strong>{{ search ? t('chat.noResults') : t('chat.noChats') }}</strong>

        <span v-if="!search">
            {{ chatType === 'personal' ? t('chat.startPersonalHint') : t('chat.startGroupHint') }}
        </span>
      </div>

      <template v-else>
        <button
          v-for="chat in filteredChats"
          :key="chat.id"
          class="chat-list-item"
          :class="{ 'chat-list-item--active': chat.id === activeChatId }"
          type="button"
          @click="emit('select', chat)"
        >
          <v-avatar class="chat-avatar" color="primary" size="52">
            <v-img
              v-if="getChatAvatar(chat)"
              :alt="getChatTitle(chat)"
              cover
              :src="getChatAvatar(chat) || undefined"
            />

            <v-icon v-if="chat.type === 'group'">mdi-account-group</v-icon>
            <span v-else>{{ getAvatarLabel(chat) }}</span>
          </v-avatar>

          <div class="chat-list-content">
            <div class="chat-list-row">
              <strong>{{ getChatTitle(chat) }}</strong>
              <time>{{ formatTimestamp(chat.last_message_at) }}</time>
            </div>

            <div class="chat-list-row chat-list-preview-row">
              <span class="chat-list-preview">{{ getLastMessage(chat) }}</span>

              <v-badge
                v-if="getUnreadCount(chat) > 0"
                color="error"
                :content="getUnreadCount(chat) > 99 ? '99+' : getUnreadCount(chat)"
                inline
              />
            </div>
          </div>
        </button>
      </template>
    </div>
  </aside>
</template>

<script lang="ts" setup>
  import type { Chat, ChatType, ChatUser } from '@/types/chat'
  import { computed, ref } from 'vue'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  const props = defineProps<{
    activeChatId: number | null
    chatType: ChatType
    chats: Chat[]
    currentUserId: number | null
    error: string | null
    loading: boolean
    unreadCounts: Record<number, number>
  }>()

  const emit = defineEmits<{
    'new-chat': []
    'retry': []
    'select': [chat: Chat]
    'update:chatType': [chatType: ChatType]
  }>()

  const search = ref('')

  function getOtherUser (chat: Chat): ChatUser | null {
    return chat.otherUser
      || chat.users.find(user => user.id !== props.currentUserId)
      || null
  }

  function getChatTitle (chat: Chat) {
    if (chat.type === 'group') {
    return chat.name || t('common.unknownGroup')
    }

    return getOtherUser(chat)?.full_name || t('common.unknownUser')
  }

  function getChatAvatar (chat: Chat) {
    return chat.type === 'personal' ? getOtherUser(chat)?.profile_picture || null : null
  }

  function getAvatarLabel (chat: Chat) {
    return getChatTitle(chat).trim().charAt(0).toUpperCase() || '؟'
  }

  function getLastMessage (chat: Chat) {
    return chat.last_message?.content || t('chat.noMessages')
  }

  function getUnreadCount (chat: Chat) {
    return props.unreadCounts[chat.id] ?? chat.unread_count
  }

  function formatTimestamp (value: string | null) {
    if (!value) {
      return ''
    }

    const date = new Date(value)
    const today = new Date()
    const sameDay = date.toDateString() === today.toDateString()

    return sameDay
      ? date.toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString('ar-SY', { day: 'numeric', month: 'short' })
  }

  const filteredChats = computed(() => {
    const query = search.value.trim().toLocaleLowerCase('ar')
    if (!query) {
      return props.chats
    }

    return props.chats.filter(chat => {
      const title = getChatTitle(chat).toLocaleLowerCase('ar')
      const lastMessage = getLastMessage(chat).toLocaleLowerCase('ar')
      return title.includes(query) || lastMessage.includes(query)
    })
  })
</script>

<style scoped>
  .chat-list-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border-inline-end: 1px solid rgb(var(--v-theme-border));
    background: rgb(var(--v-theme-card));
  }

  .chat-list-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 20px;
  }

  .chat-list-heading div {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .chat-list-heading p {
    margin: 0;
    color: rgb(var(--v-theme-on-surface));
    font-size: 18px;
    font-weight: 900;
  }

  .chat-list-heading strong {
    display: grid;
    min-width: 28px;
    height: 28px;
    place-items: center;
    border-radius: 999px;
    background: rgb(var(--v-theme-primary-lighten-1));
    color: rgb(var(--v-theme-primary-darken-1));
    font-size: 12px;
  }

  .chat-search {
    margin: 0 20px 16px;
  }

  .chat-search :deep(.v-field) {
    --v-input-control-height: 15px;
    --v-field-padding-bottom: 3px;
    font-size: 13px;
  }

  .chat-type-toggle {
    width: calc(100% - 40px);
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0 20px 14px;
  }

  .chat-list-scroll {
    min-height: 0;
    overflow-y: auto;
    padding: 0 10px 14px;
  }

  .chat-list-error {
    margin: 0 20px 14px;
  }

  .chat-skeleton {
    margin-bottom: 6px;
  }

  .chat-list-item {
    width: 100%;
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 13px 12px;
    border: 0;
    border-radius: 16px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    transition: background 160ms ease, transform 160ms ease;
  }

  .chat-list-item:hover,
  .chat-list-item--active {
    background: rgb(var(--v-theme-active));
  }

  .chat-list-item:active {
    transform: scale(0.99);
  }

  .chat-avatar {
    color: rgb(var(--v-theme-on-primary));
    font-weight: 900;
  }

  .chat-list-content {
    min-width: 0;
  }

  .chat-list-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .chat-list-row strong {
    min-width: 0;
    overflow: hidden;
    color: rgb(var(--v-theme-on-surface));
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chat-list-row time {
    flex: 0 0 auto;
    color: rgb(var(--v-theme-muted));
    font-size: 11px;
  }

  .chat-list-preview-row {
    margin-top: 5px;
  }

  .chat-list-preview {
    min-width: 0;
    overflow: hidden;
    color: rgb(var(--v-theme-muted));
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chat-list-empty {
    min-height: 250px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 8px;
    padding: 28px;
    color: rgb(var(--v-theme-muted));
    text-align: center;
  }

  .chat-list-empty strong {
    color: rgb(var(--v-theme-on-surface));
  }
</style>
