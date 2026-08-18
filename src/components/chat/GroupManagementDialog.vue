<template>
  <v-dialog v-model="dialog" max-width="760" scrollable>
    <v-card v-if="chat" class="management-dialog" rounded="xl">
      <v-card-title class="management-title">
        <div>
          <v-icon color="primary">mdi-account-cog-outline</v-icon>
        <span>{{ t('chat.groupDetails') }}</span>
        </div>

        <v-btn
          :aria-label="t('common.close')"
          :disabled="loading"
          icon="mdi-close"
          variant="text"
          @click="dialog = false"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="management-content">
        <v-alert
          v-if="displayError"
          density="compact"
          type="error"
          variant="tonal"
        >
          {{ displayError }}
        </v-alert>

        <section class="management-section">
          <div class="section-heading">
            <strong>{{ t('chat.members') }}</strong>
            <span>{{ t('chat.membersOnline', { members: chat.users.length, online: onlineMembers.length }) }}</span>
          </div>

          <v-list class="members-list" lines="two">
            <v-list-item v-for="member in chat.users" :key="member.id">
              <template #prepend>
                <v-badge
                  color="success"
                  dot
                  location="bottom start"
                  :model-value="isOnline(member.id)"
                >
                  <v-avatar color="primary" size="42">
                    <v-img
                      v-if="member.profile_picture"
                      :alt="member.full_name"
                      cover
                      :src="member.profile_picture"
                    />

                    <span v-else>{{ avatarLabel(member.full_name) }}</span>
                  </v-avatar>
                </v-badge>
              </template>

              <v-list-item-title>{{ member.full_name }}</v-list-item-title>

              <v-list-item-subtitle>
                  {{ member.id === chat.created_by ? t('chat.creator') : (isOnline(member.id) ? t('chat.onlineNow') : member.email || t('chat.member')) }}
              </v-list-item-subtitle>

              <template v-if="canManage && member.id !== currentUserId" #append>
                <v-btn
                  :aria-label="t('chat.removeMember')"
                  color="error"
                  :disabled="loading"
                  icon="mdi-account-remove-outline"
                  size="small"
                  variant="text"
                  @click="emit('remove-member', member.id)"
                />
              </template>
            </v-list-item>
          </v-list>
        </section>

        <template v-if="canManage">
          <v-divider />

          <section class="management-section">
            <div class="section-heading">
              <strong>{{ t('chat.rename') }}</strong>
              <span>{{ t('chat.nameLimitHint') }}</span>
            </div>

            <div class="inline-action">
              <v-text-field
                v-model="groupName"
                :counter="255"
                density="compact"
                hide-details="auto"
                :maxlength="255"
                variant="outlined"
              />

              <v-btn
                color="primary"
                :disabled="loading"
                :loading="loading"
                variant="tonal"
                @click="renameGroup"
              >
              {{ t('chat.saveName') }}
              </v-btn>
            </div>
          </section>

          <v-divider />

          <section class="management-section">
            <div class="section-heading">
              <strong>{{ t('chat.addMembers') }}</strong>
              <span>{{ t('chat.addLimitHint') }}</span>
            </div>

            <v-autocomplete
              v-model="selectedUserIds"
              v-model:search="userSearch"
              chips
              clearable
              closable-chips
              :custom-filter="showAllLoadedUsers"
              density="compact"
              hide-details="auto"
              item-title="full_name"
              item-value="id"
              :items="availableUsers"
              :loading="loadingUsers"
              multiple
              :no-data-text="t('chat.noResultsText')"
              :placeholder="t('chat.searchUsers')"
              prepend-inner-icon="mdi-account-search-outline"
              variant="outlined"
            />

            <v-btn
              color="primary"
              :disabled="loading || selectedUserIds.length === 0 || selectedUserIds.length > 10"
              prepend-icon="mdi-account-plus-outline"
              variant="flat"
              @click="addMembers"
            >
              {{ t('chat.addCount', { count: selectedUserIds.length || '' }) }}
            </v-btn>
          </section>
        </template>
      </v-card-text>

      <v-divider />

      <v-card-actions class="management-actions">
        <v-btn
          color="error"
          :disabled="loading"
          prepend-icon="mdi-exit-to-app"
          variant="tonal"
          @click="emit('leave')"
        >
          {{ t('chat.leave') }}
        </v-btn>

        <v-spacer />

        <v-btn :disabled="loading" variant="text" @click="dialog = false">{{ t('common.close') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts" setup>
  import type { UserListItem } from '@/api'
  import type { Chat, ChatUser } from '@/types/chat'
  import { computed, onUnmounted, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useAuthStore } from '@/stores/auth'

  const { t } = useI18n()

  const props = defineProps<{
    canManage: boolean
    chat: Chat | null
    currentUserId: number | null
    error: string | null
    loading: boolean
    onlineMembers: ChatUser[]
  }>()

  const emit = defineEmits<{
    'add-members': [userIds: number[]]
    'leave': []
    'remove-member': [userId: number]
    'rename': [name: string]
  }>()

  const dialog = defineModel<boolean>({ default: false })
  const authStore = useAuthStore()
  const groupName = ref('')
  const selectedUserIds = ref<number[]>([])
  const users = ref<UserListItem[]>([])
  const userSearch = ref('')
  const loadingUsers = ref(false)
  const usersError = ref('')
  const validationError = ref('')
  let searchTimer: ReturnType<typeof setTimeout> | null = null

  const memberIds = computed(() => new Set(props.chat?.users.map(user => user.id) || []))
  const availableUsers = computed(() => users.value.filter(user => (
    user.id !== authStore.user?.id && !memberIds.value.has(user.id)
  )))
  const displayError = computed(() => validationError.value || usersError.value || props.error || '')

  function showAllLoadedUsers () {
    return true
  }

  function avatarLabel (name: string) {
    return name.trim().charAt(0).toUpperCase() || '؟'
  }

  function isOnline (userId: number) {
    return props.onlineMembers.some(member => member.id === userId)
  }

  async function loadUsers () {
    if (!props.canManage) return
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
      users.value = response.data.filter(user => (
        user.id !== authStore.user?.id && !memberIds.value.has(user.id)
      ))
    } catch (error) {
      usersError.value = error instanceof Error ? error.message : t('chat.loadUsersError')
      users.value = []
    } finally {
      loadingUsers.value = false
    }
  }

  function renameGroup () {
    validationError.value = ''
    const name = groupName.value.trim()
    if (!name) {
      validationError.value = t('chat.groupNameRequired')
      return
    }
    if (name.length > 255) {
      validationError.value = t('chat.groupNameMax')
      return
    }
    emit('rename', name)
  }

  function addMembers () {
    validationError.value = ''
    const userIds = [...new Set(selectedUserIds.value)]
      .filter(userId => userId !== authStore.user?.id && !memberIds.value.has(userId))
    if (userIds.length === 0 || userIds.length > 10) {
      validationError.value = t('chat.selectMembersRange')
      return
    }
    emit('add-members', userIds)
  }

  function reset () {
    groupName.value = props.chat?.name || ''
    selectedUserIds.value = []
    users.value = []
    userSearch.value = ''
    usersError.value = ''
    validationError.value = ''
  }

  watch(dialog, open => {
    reset()
    if (open) void loadUsers()
  })

  watch(() => props.chat, chat => {
    groupName.value = chat?.name || ''
    selectedUserIds.value = []
  })

  watch(userSearch, () => {
    if (!dialog.value || !props.canManage) return
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => void loadUsers(), 350)
  })

  onUnmounted(() => {
    if (searchTimer) clearTimeout(searchTimer)
  })
</script>

<style scoped>
  .management-dialog {
    background: rgb(var(--v-theme-card));
  }

  .management-title,
  .management-title div,
  .section-heading {
    display: flex;
    align-items: center;
  }

  .management-title {
    justify-content: space-between;
    padding: 18px 22px;
  }

  .management-title div {
    gap: 10px;
    font-weight: 900;
  }

  .management-content {
    display: grid;
    gap: 20px;
    padding: 22px;
  }

  .management-section {
    display: grid;
    gap: 14px;
  }

  .section-heading {
    justify-content: space-between;
    gap: 12px;
  }

  .section-heading span {
    color: rgb(var(--v-theme-muted));
    font-size: 12px;
  }

  .members-list {
    max-height: 260px;
    overflow-y: auto;
    border: 1px solid rgb(var(--v-theme-border));
    border-radius: 16px;
    background: transparent;
  }

  .inline-action {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 10px;
  }

  .management-actions {
    padding: 16px 22px;
  }

  @media (max-width: 600px) {
    .inline-action {
      grid-template-columns: 1fr;
    }
  }
</style>
