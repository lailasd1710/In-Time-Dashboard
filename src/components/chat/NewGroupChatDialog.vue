<template>
  <v-dialog v-model="dialog" max-width="680" persistent>
    <v-card class="group-dialog" rounded="xl">
      <v-card-title class="group-dialog-title">
        <div>
          <v-icon color="primary">mdi-account-multiple-plus-outline</v-icon>
        <span>{{ t('chat.createGroup') }}</span>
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

      <v-card-text class="group-dialog-content">
        <v-alert
          v-if="displayError"
          density="compact"
          type="error"
          variant="tonal"
        >
          {{ displayError }}
        </v-alert>

        <v-text-field
          v-model="groupName"
          :counter="255"
          :label="t('chat.groupName')"
          :maxlength="255"
          prepend-inner-icon="mdi-account-group-outline"
          variant="outlined"
        />

        <v-autocomplete
          v-model="selectedMemberIds"
          v-model:search="userSearch"
          chips
          clearable
          closable-chips
          :custom-filter="showAllLoadedUsers"
          hide-details="auto"
          item-title="full_name"
          item-value="id"
          :items="availableUsers"
          :label="t('chat.members')"
          :loading="loadingUsers"
          multiple
          :no-data-text="t('chat.noResultsText')"
          :placeholder="t('chat.chooseMembers')"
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

        <p class="selection-hint">{{ t('chat.selectedMembers', { count: selectedMemberIds.length }) }}</p>
      </v-card-text>

      <v-card-actions class="group-dialog-actions">
        <v-btn :disabled="creating" variant="text" @click="dialog = false">{{ t('common.cancel') }}</v-btn>

        <v-btn
          color="primary"
          :disabled="creating"
          :loading="creating"
          prepend-icon="mdi-account-multiple-plus"
          variant="flat"
          @click="submit"
        >
          {{ t('chat.createGroup') }}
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
    create: [payload: { memberIds: number[], name: string }]
  }>()

  const dialog = defineModel<boolean>({ default: false })
  const authStore = useAuthStore()
  const groupName = ref('')
  const selectedMemberIds = ref<number[]>([])
  const users = ref<UserListItem[]>([])
  const userSearch = ref('')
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
      usersError.value = error instanceof Error ? error.message : t('chat.loadUsersError')
      users.value = []
    } finally {
      loadingUsers.value = false
    }
  }

  function submit () {
    validationError.value = ''
    const name = groupName.value.trim()
    const memberIds = [...new Set(selectedMemberIds.value)]
      .filter(userId => userId !== authStore.user?.id)

    if (!name) {
      validationError.value = t('chat.groupNameRequired')
      return
    }

    if (name.length > 255) {
      validationError.value = t('chat.groupNameMax')
      return
    }

    if (memberIds.length < 2) {
      validationError.value = t('chat.twoMembersRequired')
      return
    }

    emit('create', { memberIds, name })
  }

  function reset () {
    groupName.value = ''
    selectedMemberIds.value = []
    users.value = []
    userSearch.value = ''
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
    if (!dialog.value) return
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => void loadUsers(), 350)
  })

  onUnmounted(() => {
    if (searchTimer) clearTimeout(searchTimer)
  })
</script>

<style scoped>
  .group-dialog {
    background: rgb(var(--v-theme-card));
  }

  .group-dialog-title,
  .group-dialog-title div {
    display: flex;
    align-items: center;
  }

  .group-dialog-title {
    justify-content: space-between;
    gap: 16px;
    padding: 18px 22px;
  }

  .group-dialog-title div {
    gap: 10px;
    font-weight: 900;
  }

  .group-dialog-content {
    display: grid;
    gap: 16px;
    padding: 24px;
  }

  .selection-hint {
    margin: -8px 0 0;
    color: rgb(var(--v-theme-muted));
    font-size: 12px;
  }

  .group-dialog-actions {
    justify-content: flex-end;
    gap: 10px;
    padding: 0 24px 22px;
  }
</style>
