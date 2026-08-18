<template>
  <div class="categories-page">
    <section class="categories-toolbar">
      <div class="toolbar-actions">
        <v-text-field
          v-model="searchName"
          :label="t('categories.search')"
          density="compact"
          hide-details
          variant="outlined"
          prepend-inner-icon="mdi-magnify"
          class="search-field"
          clearable
          @keyup.enter="loadRootCategories"
          @click:clear="clearSearch"
        />

        <v-btn color="primary" variant="tonal" :loading="loadingRoot" @click="loadRootCategories">
          <v-icon start>mdi-refresh</v-icon>
          {{ t('common.refresh') }}
        </v-btn>

        <v-btn color="primary" elevation="0" @click="openCreateDialog(null)">
          <v-icon start>mdi-plus</v-icon>
          {{ t('categories.new') }}
        </v-btn>
      </div>
    </section>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <v-alert v-if="successMessage" type="success" variant="tonal">
      {{ successMessage }}
    </v-alert>

    <div class="categories-layout">
      <v-card class="categories-panel" elevation="0">
        <div class="panel-header">
          <div>
            <h3>{{ t('categories.roots') }}</h3>
            <p>{{ t('categories.count', { count: rootCategories.length }) }}</p>
          </div>
        </div>

        <template v-if="loadingRoot">
          <v-skeleton-loader
            v-for="index in 4"
            :key="index"
            type="list-item-two-line"
          />
        </template>

        <template v-else-if="rootCategories.length === 0">
          <div class="empty-state">
            <v-icon color="primary">mdi-shape-plus-outline</v-icon>
            <span>{{ t('categories.emptyRoots') }}</span>
          </div>
        </template>

        <div v-else class="category-list">
          <button
            v-for="category in rootCategories"
            :key="category.id"
            class="category-row"
            :class="{ 'category-row-active': selectedCategory?.id === category.id }"
            type="button"
            @click="selectCategory(category)"
          >
            <span class="category-icon">
              <v-icon>mdi-folder-outline</v-icon>
            </span>

            <span class="category-content">
              <strong>{{ category.name }}</strong>
              <small>{{ t('categories.id', { id: category.id }) }}</small>
            </span>

            <span class="category-actions">
              <v-btn
                icon
                size="small"
                variant="text"
                color="primary"
                @click.stop="openEditDialog(category)"
              >
                <v-icon>mdi-pencil-outline</v-icon>
              </v-btn>
              <v-btn
                size="small"
                variant="tonal"
                color="secondary"
                @click.stop="openCategoryServices(category)"
              >
                <v-icon start>mdi-briefcase-search-outline</v-icon>
                {{ t('categories.services') }}
              </v-btn>
              <v-icon size="18">mdi-chevron-left</v-icon>
            </span>
          </button>
        </div>
      </v-card>

      <v-card class="categories-panel" elevation="0">
        <div class="panel-header">
          <div>
            <h3>{{ t('categories.children') }}</h3>
            <p>{{ selectedCategory ? t('categories.belongsTo', { name: selectedCategory.name }) : t('categories.selectRoot') }}</p>
          </div>

          <v-btn
            color="secondary"
            variant="tonal"
            :disabled="!selectedCategory"
            @click="openCreateDialog(selectedCategory)"
          >
            <v-icon start>mdi-plus</v-icon>
            {{ t('categories.newChild') }}
          </v-btn>
        </div>

        <template v-if="loadingChildren">
          <v-skeleton-loader
            v-for="index in 4"
            :key="index"
            type="list-item-two-line"
          />
        </template>

        <template v-else-if="!selectedCategory">
          <div class="empty-state">
            <v-icon color="primary">mdi-cursor-default-click-outline</v-icon>
            <span>{{ t('categories.selectToShow') }}</span>
          </div>
        </template>

        <template v-else-if="childCategories.length === 0">
          <div class="empty-state">
            <v-icon color="primary">mdi-folder-open-outline</v-icon>
            <span>{{ t('categories.emptyChildren') }}</span>
          </div>
        </template>

        <div v-else class="subcategory-grid">
          <v-card
            v-for="category in childCategories"
            :key="category.id"
            class="subcategory-card"
            elevation="0"
          >
            <div class="subcategory-title">
              <v-icon color="primary">mdi-subdirectory-arrow-left</v-icon>
              <strong>{{ category.name }}</strong>
            </div>
              <span>{{ t('categories.id', { id: category.id }) }}</span>

            <v-btn
              color="primary"
              variant="tonal"
              size="small"
              @click="openEditDialog(category)"
            >
              <v-icon start>mdi-pencil-outline</v-icon>
                  {{ t('common.edit') }}
            </v-btn>
          </v-card>
        </div>
      </v-card>
    </div>

    <v-dialog v-model="dialogOpen" max-width="520">
      <v-card class="category-dialog" elevation="0">
        <v-card-title>{{ editingCategory ? t('categories.editTitle') : t('categories.createTitle') }}</v-card-title>

        <v-card-text>
          <v-form ref="categoryForm" @submit.prevent="saveCategory">
            <v-text-field
              v-model="form.name"
              :rules="nameRules"
              :label="t('categories.name')"
              variant="outlined"
              color="primary"
              density="comfortable"
              required
            />

            <v-select
              v-model="form.parent_id"
              :items="parentOptions"
              item-title="title"
              item-value="value"
              :label="t('categories.parent')"
              variant="outlined"
              color="primary"
              density="comfortable"
              hide-details
            />
          </v-form>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialogOpen = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" elevation="0" :loading="saving" @click="saveCategory">
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import {
  createCategory,
  searchCategories,
  updateCategory,
  type Category,
} from '@/api'

const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const rootCategories = ref<Category[]>([])
const childCategories = ref<Category[]>([])
const selectedCategory = ref<Category | null>(null)
const editingCategory = ref<Category | null>(null)
const categoryForm = ref<any>(null)
const dialogOpen = ref(false)
const loadingRoot = ref(false)
const loadingChildren = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const searchName = ref('')
const form = ref({
  name: '',
  parent_id: null as number | null,
})

const nameRules = [
  (value: string) => !!value?.trim() || t('categories.nameRequired'),
]

const parentOptions = computed(() => [
  { title: t('categories.root'), value: null },
  ...rootCategories.value
    .filter((category) => category.id !== editingCategory.value?.id)
    .map((category) => ({
      title: category.name,
      value: category.id,
    })),
])

const showSuccess = (message: string) => {
  successMessage.value = message
  window.setTimeout(() => {
    successMessage.value = ''
  }, 2400)
}

const loadRootCategories = async () => {
  if (!authStore.isAuthenticated) {
    router.replace('/')
    return
  }

  loadingRoot.value = true
  errorMessage.value = ''

  try {
    const response = await searchCategories({
      name: searchName.value?.trim() || null,
      parent_id: null,
    })

    rootCategories.value = response.data

    const current = selectedCategory.value
      ? response.data.find((category) => category.id === selectedCategory.value?.id) || null
      : response.data[0] || null

    selectedCategory.value = current

    if (current) {
      await loadChildCategories(current)
    } else {
      childCategories.value = []
    }
  } catch (error) {
    errorMessage.value = (error as Error).message || t('categories.loadError')
    rootCategories.value = []
    childCategories.value = []
    selectedCategory.value = null
  } finally {
    loadingRoot.value = false
  }
}

const loadChildCategories = async (category: Category) => {
  loadingChildren.value = true
  errorMessage.value = ''

  try {
    const response = await searchCategories({
      name: null,
      parent_id: category.id,
    })

    childCategories.value = response.data
  } catch (error) {
    errorMessage.value = (error as Error).message || t('categories.loadChildrenError')
    childCategories.value = []
  } finally {
    loadingChildren.value = false
  }
}

const selectCategory = async (category: Category) => {
  selectedCategory.value = category
  await loadChildCategories(category)
}

const clearSearch = () => {
  searchName.value = ''
  loadRootCategories()
}

const openCreateDialog = (parent: Category | null) => {
  editingCategory.value = null
  form.value = {
    name: '',
    parent_id: parent?.id || null,
  }
  dialogOpen.value = true
}

const openEditDialog = (category: Category) => {
  editingCategory.value = category
  form.value = {
    name: category.name,
    parent_id: category.parent_id,
  }
  dialogOpen.value = true
}

const openCategoryServices = (category: Category) => {
  router.push({
    name: 'Services',
    query: {
      category_id: category.id,
    },
  })
}

const saveCategory = async () => {
  if (saving.value) return

  const validation = await categoryForm.value?.validate?.()

  if (validation === false || validation?.valid === false) {
    return
  }

  saving.value = true
  errorMessage.value = ''

  try {
    if (editingCategory.value) {
      await updateCategory(editingCategory.value.id, {
        name: form.value.name.trim(),
      })
      showSuccess(t('categories.updated'))
    } else {
      const payload = {
        name: form.value.name.trim(),
        ...(form.value.parent_id ? { parent_id: form.value.parent_id } : {}),
      }

      await createCategory(payload)
      showSuccess(t('categories.created'))
    }

    dialogOpen.value = false
    await loadRootCategories()
  } catch (error) {
    errorMessage.value = (error as Error).message || t('categories.saveError')
  } finally {
    saving.value = false
  }
}

onMounted(loadRootCategories)
</script>

<style scoped>
.categories-page {
  display: grid;
  gap: 18px;
}

.categories-toolbar,
.categories-panel {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.categories-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.panel-header h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-weight: 900;
  line-height: 1.25;
}

.panel-header p {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
  font-weight: 700;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.search-field {
  width: 240px;
}

.categories-layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.9fr) minmax(0, 1.3fr);
  gap: 18px;
  align-items: start;
}

.categories-panel {
  min-height: 440px;
  padding: 20px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.category-list {
  display: grid;
  gap: 10px;
}

.category-row {
  width: 100%;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
  cursor: pointer;
  text-align: start;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}

.category-row:hover,
.category-row-active {
  border-color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-active));
  transform: translateY(-1px);
}

.category-icon {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.14);
  color: rgb(var(--v-theme-primary));
}

.category-content,
.category-content strong,
.category-content small {
  display: block;
  min-width: 0;
}

.category-content strong {
  font-size: 15px;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.category-content small,
.subcategory-card span {
  margin-top: 4px;
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.category-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: rgb(var(--v-theme-muted));
}

.subcategory-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.subcategory-card {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
}

.subcategory-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.subcategory-title strong {
  font-weight: 900;
  overflow-wrap: anywhere;
}

.empty-state {
  min-height: 94px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  border: 1px dashed rgb(var(--v-theme-border));
  border-radius: 8px;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.category-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

@media (max-width: 980px) {
  .categories-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .categories-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .toolbar-actions,
  .search-field {
    width: 100%;
  }

  .subcategory-grid {
    grid-template-columns: 1fr;
  }
}
</style>
