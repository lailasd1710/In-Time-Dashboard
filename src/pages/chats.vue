<template>
  <div class="chats-page">
    <ChatList
      v-if="showChatList"
      v-model:chat-type="selectedChatType"
      :active-chat-id="activeChatId"
      :chats="filteredChats"
      :current-user-id="currentUserId"
      :error="error"
      :loading="loadingState.chats"
      :unread-counts="unreadCounts"
      @new-chat="openCreationDialog"
      @retry="chatStore.loadChats()"
      @select="selectChat"
    />

    <ChatWindow
      v-if="showChatWindow"
      v-model:composer="composerContent"
      :chat="activeVisibleChat"
      :current-user-id="currentUserId"
      :error="error"
      :focused-message-id="focusedMessageId"
      :has-more="activeChatId ? hasMore[activeChatId] !== false : false"
      :loading="activeChatId ? Boolean(loadingState.messagesByChatId[activeChatId]) : false"
      :loading-older="loadingOlderChatId === activeChatId"
      :messages="activeMessages"
      :online-members="activeOnlineMembers"
      :sending="activeChatId ? Boolean(loadingState.sendingByChatId[activeChatId]) : false"
      :show-back-button="smAndDown"
      :typing-users="activeTypingUsers"
      @back="closeMobileChat"
      @load-older="loadOlderMessages"
      @manage-group="groupManagementDialog = true"
      @send="sendMessage"
      @start-typing="startTyping"
      @stop-typing="stopTyping"
    />

    <v-snackbar
      v-model="routeErrorVisible"
      color="warning"
      location="top"
      :timeout="5000"
    >
      {{ routeError }}
    </v-snackbar>

    <NewPersonalChatDialog
      v-model="newChatDialog"
      :creating="loadingState.creatingChat"
      :error="newChatError"
      @create="createPersonalChat"
    />

    <NewGroupChatDialog
      v-model="newGroupDialog"
      :creating="loadingState.creatingChat"
      :error="groupDialogError"
      @create="createGroupChat"
    />

    <GroupManagementDialog
      v-model="groupManagementDialog"
      :can-manage="canManageActiveGroup"
      :chat="activeVisibleChat?.type === 'group' ? activeVisibleChat : null"
      :current-user-id="currentUserId"
      :error="managementError"
      :loading="activeChatId ? Boolean(loadingState.groupActionsByChatId[activeChatId]) : false"
      :online-members="activeOnlineMembers"
      @add-members="addGroupMembers"
      @leave="leaveGroup"
      @remove-member="removeGroupMember"
      @rename="renameGroup"
    />
  </div>
</template>

<script lang="ts" setup>
  import type { Chat, ChatType } from '@/types/chat'
  import { storeToRefs } from 'pinia'
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useI18n } from 'vue-i18n'
  import { useDisplay } from 'vuetify'
  import ChatList from '@/components/chat/ChatList.vue'
  import ChatWindow from '@/components/chat/ChatWindow.vue'
  import GroupManagementDialog from '@/components/chat/GroupManagementDialog.vue'
  import NewGroupChatDialog from '@/components/chat/NewGroupChatDialog.vue'
  import NewPersonalChatDialog from '@/components/chat/NewPersonalChatDialog.vue'
  import { useAuthStore } from '@/stores/auth'
  import { useChatStore } from '@/stores/chat'

  const authStore = useAuthStore()
  const chatStore = useChatStore()
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const { smAndDown } = useDisplay()
  const {
    activeChat,
    activeChatId,
    activeMessages,
    chats,
    error,
    hasMore,
    loadingState,
    onlineGroupMembers,
    typingUsers,
    unreadCounts,
  } = storeToRefs(chatStore)

  const composerContent = ref('')
  const focusedMessageId = ref<number | null>(null)
  const groupDialogError = ref<string | null>(null)
  const groupManagementDialog = ref(false)
  const loadingOlderChatId = ref<number | null>(null)
  const managementError = ref<string | null>(null)
  const newChatDialog = ref(false)
  const newChatError = ref<string | null>(null)
  const newGroupDialog = ref(false)
  const routeError = ref('')
  const routeErrorVisible = ref(false)
  const routeReady = ref(false)
  const selectedChatType = ref<ChatType>('personal')

  const currentUserId = computed(() => authStore.user?.id ?? null)
  const filteredChats = computed(() => chats.value.filter(chat => chat.type === selectedChatType.value))
  const activeVisibleChat = computed(() => activeChat.value?.type === selectedChatType.value
    ? activeChat.value
    : null)
  const activeOnlineMembers = computed(() => activeChatId.value
    ? Object.values(onlineGroupMembers.value[activeChatId.value] || {})
    : [])
  const canManageActiveGroup = computed(() => (
    activeVisibleChat.value?.type === 'group'
    && activeVisibleChat.value.created_by === currentUserId.value
  ))
  const activeTypingUsers = computed(() => activeChatId.value
    ? Object.values(typingUsers.value[activeChatId.value] || {})
    : [])
  const showChatList = computed(() => !smAndDown.value || activeChatId.value === null)
  const showChatWindow = computed(() => !smAndDown.value || activeChatId.value !== null)

  function toPositiveInteger (value: unknown) {
    const rawValue = Array.isArray(value) ? value[0] : value
    const parsed = typeof rawValue === 'string' && /^\d+$/.test(rawValue)
      ? Number(rawValue)
      : null

    return parsed && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
  }

  async function openChat (chat: Chat, messageId: number | null = null) {
    composerContent.value = ''
    focusedMessageId.value = messageId
    chatStore.setActiveChat(chat.id)
    await chatStore.loadMessages(chat.id)

    if (messageId && !activeMessages.value.some(message => message.id === messageId)) {
      const foundMessage = await chatStore.loadMessageContext(chat.id, messageId)
      if (!foundMessage) {
        focusedMessageId.value = null
        routeError.value = t('chat.routeMessageMissing')
        routeErrorVisible.value = true
      }
    }
  }

  async function openChatFromRoute () {
    const chatId = toPositiveInteger(route.query.chat)
    if (!chatId) {
      return false
    }

    const chat = chats.value.find(item => item.id === chatId)
    if (!chat) {
      routeError.value = t('chat.routeChatMissing')
      routeErrorVisible.value = true
      return true
    }

    selectedChatType.value = chat.type
    await openChat(chat, toPositiveInteger(route.query.message))
    return true
  }

  async function selectChat (chat: Chat) {
    focusedMessageId.value = null
    if (route.query.chat || route.query.message) {
      await router.replace({ name: 'Chats' })
    }
    await openChat(chat)
  }

  function openCreationDialog () {
    if (selectedChatType.value === 'group') {
      groupDialogError.value = null
      newGroupDialog.value = true
    } else {
      newChatDialog.value = true
    }
  }

  function closeMobileChat () {
    const chatId = activeChatId.value
    composerContent.value = ''

    if (chatId) {
      void chatStore.stopTyping(chatId).catch(() => {})
    }

    chatStore.setActiveChat(null)
  }

  async function loadOlderMessages () {
    const chatId = activeChatId.value
    if (!chatId || loadingOlderChatId.value !== null) {
      return
    }

    loadingOlderChatId.value = chatId
    try {
      await chatStore.loadOlderMessages(chatId)
    } finally {
      loadingOlderChatId.value = null
    }
  }

  async function sendMessage (content: string) {
    const chatId = activeChatId.value
    if (!chatId) {
      return
    }

    try {
      await chatStore.sendMessage(chatId, content)
      composerContent.value = ''
    } catch {
      // The shared store exposes the request error in the chat window.
    }
  }

  function startTyping () {
    if (activeChatId.value) {
      void chatStore.startTyping(activeChatId.value).catch(() => {})
    }
  }

  function stopTyping () {
    if (activeChatId.value) {
      void chatStore.stopTyping(activeChatId.value).catch(() => {})
    }
  }

  async function createPersonalChat (payload: { content: string, receiverId: number }) {
    newChatError.value = null

    try {
      const chat = await chatStore.createPersonalChat(payload.receiverId, payload.content)
      newChatDialog.value = false
      composerContent.value = ''
      await chatStore.syncMissingMessages(chat.id)
    } catch (creationError) {
      newChatError.value = creationError instanceof Error
        ? creationError.message
        : chatStore.error || t('chat.startError')
    }
  }

  async function createGroupChat (payload: { memberIds: number[], name: string }) {
    groupDialogError.value = null

    try {
      const chat = await chatStore.createGroupChat(payload.name, payload.memberIds)
      selectedChatType.value = 'group'
      newGroupDialog.value = false
      composerContent.value = ''
      await chatStore.loadMessages(chat.id)
    } catch (creationError) {
      groupDialogError.value = creationError instanceof Error
        ? creationError.message
        : chatStore.error || t('chat.createError')
    }
  }

  async function runManagementAction (action: () => Promise<void>) {
    managementError.value = null
    try {
      await action()
    } catch (actionError) {
      managementError.value = actionError instanceof Error
        ? actionError.message
        : chatStore.error || t('chat.updateError')
    }
  }

  function renameGroup (name: string) {
    if (!activeChatId.value || !canManageActiveGroup.value) return
    void runManagementAction(() => chatStore.renameGroup(activeChatId.value as number, name))
  }

  function addGroupMembers (userIds: number[]) {
    if (!activeChatId.value || !canManageActiveGroup.value) return
    void runManagementAction(() => chatStore.addGroupMembers(activeChatId.value as number, userIds))
  }

  function removeGroupMember (userId: number) {
    if (!activeChatId.value || !canManageActiveGroup.value) return
    void runManagementAction(() => chatStore.removeGroupMember(activeChatId.value as number, userId))
  }

  function leaveGroup () {
    if (!activeChatId.value || activeVisibleChat.value?.type !== 'group') return
    const chatId = activeChatId.value
    void runManagementAction(async () => {
      await chatStore.leaveGroup(chatId)
      groupManagementDialog.value = false
    })
  }

  watch(newChatDialog, open => {
    if (open) {
      newChatError.value = null
    }
  })

  watch(groupManagementDialog, open => {
    if (open) managementError.value = null
  })

  watch(selectedChatType, async chatType => {
    composerContent.value = ''
    groupManagementDialog.value = false

    if (activeChat.value?.type === chatType) {
      return
    }

    focusedMessageId.value = null
    chatStore.setActiveChat(null)

    if (!smAndDown.value && filteredChats.value[0]) {
      await openChat(filteredChats.value[0])
    }
  })

  watch(
    () => [route.query.chat, route.query.message] as const,
    () => {
      if (routeReady.value) {
        void openChatFromRoute()
      }
    },
  )

  onMounted(async () => {
    await chatStore.loadChats()
    routeReady.value = true

    const openedLinkedChat = await openChatFromRoute()

    if (!openedLinkedChat && !smAndDown.value && activeChatId.value === null && filteredChats.value[0]) {
      await openChat(filteredChats.value[0])
    }
  })

  onBeforeUnmount(() => {
    const chatId = activeChatId.value
    if (chatId) {
      void chatStore.stopTyping(chatId).catch(() => {})
      chatStore.unsubscribeFromChat(chatId)
    }
    chatStore.reset()
  })
</script>

<style scoped>
  .chats-page {
    height: calc(100vh - 126px);
    min-height: 560px;
    display: grid;
    grid-template-columns: minmax(290px, 360px) minmax(0, 1fr);
    overflow: hidden;
    border: 1px solid rgb(var(--v-theme-border));
    border-radius: 24px;
    background: rgb(var(--v-theme-card));
    box-shadow: 0 18px 54px rgba(var(--v-theme-on-background), 0.07);
  }

  @media (max-width: 960px) {
    .chats-page {
      grid-template-columns: 320px minmax(0, 1fr);
    }
  }

  @media (max-width: 600px) {
    .chats-page {
      height: calc(100dvh - 110px);
      min-height: 460px;
      grid-template-columns: minmax(0, 1fr);
      border-radius: 18px;
    }
  }
</style>
