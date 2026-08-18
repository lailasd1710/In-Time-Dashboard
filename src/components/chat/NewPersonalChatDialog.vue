<template>
  <v-dialog v-model="dialog" max-width="620" persistent>
    <v-card class="new-chat-dialog" rounded="xl">
      <v-card-title class="new-chat-title">
        <div>
          <v-icon color="primary">mdi-message-plus-outline</v-icon>
        <span>{{ t('chat.newPersonalTitle') }}</span>
        </div>

        <v-btn
          :aria-label="t('common.close')"
          :disabled="creating"
          icon="mdi-close"
          variant="text"
          @click="dialog = false"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="new-chat-content">
        <v-alert
          v-if="displayError"
          density="compact"
          type="error"
          variant="tonal"
        >
          {{ displayError }}
        </v-alert>

        <v-autocomplete
          v-model="selectedUserId"
          v-model:search="userSearch"
          clearable
          :custom-filter="showAllLoadedUsers"
          hide-details="auto"
          item-title="full_name"
          item-value="id"
          :items="availableUsers"
          :label="t('chat.chooseUser')"
          :loading="loadingUsers"
          :no-data-text="t('chat.noResultsText')"
          :placeholder="t('chat.searchByName')"
          prepend-inner-icon="mdi-account-search-outline"
          variant="outlined"
        >
          <template #item="{ props: itemProps, item }">
            <v-list-item v-bind="itemProps">
              <template #prepend>
                <v-avatar color="primary" size="38">
                  <v-img
                    v-if="item.profile_picture"
                    :alt="item.full_name"
                    cover
                    :src="item.profile_picture"
                  />

                  <span v-else>{{ avatarLabel(item.full_name) }}</span>
                </v-avatar>
              </template>

              <v-list-item-subtitle>{{ item.email }}</v-list-item-subtitle>
            </v-list-item>
          </template>
        </v-autocomplete>

        <v-textarea
          v-model="firstMessage"
          auto-grow
          :counter="5000"
          hide-details="auto"
          :label="t('chat.firstMessage')"
          :maxlength="5000"
          :placeholder="t('chat.firstMessagePlaceholder')"
          prepend-inner-icon="mdi-message-text-outline"
          rows="3"
          variant="outlined"
        />
      </v-card-text>

      <v-card-actions class="new-chat-actions">
        <v-btn
          :disabled="creating"
          variant="text"
          @click="dialog = false"
        >
          {{ t('common.cancel') }}
        </v-btn>

        <v-btn
          color="primary"
          :disabled="creating"
          :loading="creating"
          prepend-icon="mdi-send"
          variant="flat"
          @click="submit"
        >
          {{ t('chat.startChat') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts" setup>
  import type { UserListItem } from '@/api'
  import { computed, onUnmounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useAuthStore } from '@/stores/auth'

  const { t } = useI18n()

  const props = defineProps<{
    creating: boolean
    error: string | null
  }>()

  const emit = defineEmits<{
    create: [payload: { content: string, receiverId: number }]
  }>()

  const dialog = defineModel<boolean>({ default: false })
  const authStore = useAuthStore()
  const users = ref<UserListItem[]>([])
  const selectedUserId = ref<number | null>(null)
  const userSearch = ref('')
  const firstMessage = ref('')
  const loadingUsers = ref(false)
  const usersError = ref('')
  const validationError = ref('')
  let searchTimer: ReturnType<typeof setTimeout> | null = null

  const availableUsers = computed(() => users.value.filter(
    user => user.id !== authStore.user?.id,
  ))
  const displayError = computed(() => validationError.value || usersError.value || props.error || '')

  function showAllLoadedUsers () {
    return true
  }

  function avatarLabel (name: string) {
    return name.trim().charAt(0).toUpperCase() || '؟'
  }

  async function loadUsers () {
    loadingUsers.value = true
    usersError.value = ''

    try {
      const query = userSearch.value.trim()
      const response = await authStore.searchUsers({
        name: query || null,
        email: null,
        gender: null,
        skip: 0,
        take: 50,
        current_job: null,
      })
      users.value = response.data.filter(user => user.id !== authStore.user?.id)
    } catch (error) {
      usersError.value = error instanceof Error
        ? error.message
        : t('chat.loadUsersError')
      users.value = []
    } finally {
      loadingUsers.value = false
    }
  }

  function submit () {
    validationError.value = ''
    const message = firstMessage.value.trim()

    if (!selectedUserId.value) {
      validationError.value = t('chat.chooseUserRequired')
      return
    }

    if (selectedUserId.value === authStore.user?.id) {
      validationError.value = t('chat.cannotChatSelf')
      return
    }

    if (!message) {
      validationError.value = t('chat.firstMessageRequired')
      return
    }

    if (message.length > 5000) {
      validationError.value = t('chat.messageMax', { max: 5000 })
      return
    }

    emit('create', {
      receiverId: selectedUserId.value,
      content: message,
    })
  }

  function reset () {
    selectedUserId.value = null
    userSearch.value = ''
    firstMessage.value = ''
    users.value = []
    usersError.value = ''
    validationError.value = ''
  }

  watch(dialog, open => {
    if (open) {
      void loadUsers()
    } else {
      reset()
    }
  })

  watch(userSearch, () => {
    if (!dialog.value) {
      return
    }

    if (searchTimer) {
      clearTimeout(searchTimer)
    }

    searchTimer = setTimeout(() => {
      void loadUsers()
    }, 350)
  })

  onUnmounted(() => {
    if (searchTimer) {
      clearTimeout(searchTimer)
    }
  })
</script>

<style scoped>
  .new-chat-dialog {
    background: rgb(var(--v-theme-card));
  }

  .new-chat-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 18px 22px;
  }

  .new-chat-title div {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 900;
  }

  .new-chat-content {
    display: grid;
    gap: 18px;
    padding: 24px;
  }

  .new-chat-actions {
    justify-content: flex-end;
    gap: 10px;
    padding: 0 24px 22px;
  }
</style>
