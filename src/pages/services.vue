<template>
  <div class="services-page">
    <section class="services-toolbar">
      <div class="pager">
        <v-btn
          icon
          :disabled="filters.skip === 0 || loadingServices"
          color="primary"
          variant="tonal"
          @click="servicesStore.previousPage()"
        >
          <v-icon>mdi-chevron-right</v-icon>
        </v-btn>

        <span>{{ t('common.page', { page: servicesStore.currentPage }) }}</span>

        <v-btn
          icon
          :disabled="!servicesStore.hasMore || loadingServices"
          color="primary"
          variant="tonal"
          @click="servicesStore.nextPage()"
        >
          <v-icon>mdi-chevron-left</v-icon>
        </v-btn>
      </div>

      <v-btn color="primary" variant="tonal" :loading="loadingServices" @click="servicesStore.loadServices()">
        <v-icon start>mdi-refresh</v-icon>
        {{ t('common.refresh') }}
      </v-btn>
    </section>

    <v-card class="filters-panel" elevation="0">
      <div class="filters-grid">
        <v-text-field
          v-model="filters.name"
          :label="t('services.name')"
          :placeholder="t('services.search')"
          density="compact"
          hide-details
          variant="outlined"
          prepend-inner-icon="mdi-magnify"
          clearable
          @keyup.enter="servicesStore.applyFilters()"
        />

        <v-select
          v-model="filters.serving_category_id"
          :items="categoryOptions"
          :loading="loadingCategories"
          :label="t('services.category')"
          density="compact"
          hide-details
          variant="outlined"
          clearable
        />

        <v-select
          v-model="filters.payment_unit_id"
          :items="paymentUnitOptions"
          :loading="loadingPaymentUnits"
          :label="t('services.paymentUnit')"
          density="compact"
          hide-details
          variant="outlined"
          clearable
        />

        <v-select
          v-model="filters.serving_type_id"
          :items="serviceTypeOptions"
          clearable
          density="compact"
          hide-details
          :label="t('services.serviceType')"
          :loading="loadingServingTypes"
          variant="outlined"
        />

        <v-select
          v-model="filters.take"
          :items="itemsPerPageOptions"
          :label="t('services.perPage')"
          density="compact"
          hide-details
          variant="outlined"
          @update:modelValue="servicesStore.applyFilters()"
        />
      </div>

      <div class="filter-actions">
        <v-btn variant="tonal" color="info" :disabled="loadingPaymentUnits" @click="unitDialogOpen = true">
          <v-icon start>mdi-cash-plus</v-icon>
          {{ t('services.addPaymentUnit') }}
        </v-btn>

        <v-btn color="primary" elevation="0" :loading="loadingServices" @click="servicesStore.applyFilters()">
          <v-icon start>mdi-filter-outline</v-icon>
          {{ t('services.applyFilter') }}
        </v-btn>

        <v-btn variant="tonal" color="secondary" :disabled="loadingServices" @click="servicesStore.resetFilters()">
          <v-icon start>mdi-filter-remove-outline</v-icon>
          {{ t('services.clear') }}
        </v-btn>
      </div>
    </v-card>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <v-alert v-if="paymentUnitsErrorMessage" type="error" variant="tonal">
      {{ paymentUnitsErrorMessage }}
    </v-alert>

    <v-alert v-if="servingTypesErrorMessage" type="error" variant="tonal">
      {{ servingTypesErrorMessage }}
    </v-alert>

    <template v-if="loadingServices">
      <v-row>
        <v-col v-for="index in 5" :key="index" cols="12">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="services.length === 0">
      <v-card class="empty-state" elevation="0">
        <v-icon size="38" color="primary">mdi-briefcase-search-outline</v-icon>
        <v-card-text>{{ t('services.empty') }}</v-card-text>
      </v-card>
    </template>

    <div v-else class="services-list">
      <v-card
        v-for="service in services"
        :key="service.id"
        class="service-card"
        elevation="0"
        @click="openServiceDetails(service.id)"
      >
        <div class="service-media">
          <v-img
            v-if="service.image_url"
            :src="service.image_url"
            :alt="service.title"
            cover
          />
          <v-icon v-else size="34">mdi-briefcase-outline</v-icon>
        </div>

        <div class="service-content">
          <div class="service-title-row">
            <div>
              <h3>{{ service.title }}</h3>
              <p>{{ service.description }}</p>
            </div>

            <div class="status-stack">
              <v-chip :color="service.status_color" size="small" variant="tonal">
                {{ service.status_label }}
              </v-chip>
              <v-chip :color="service.meeting_color" size="small" variant="tonal">
                {{ service.meeting_type_label }}
              </v-chip>
            </div>
          </div>

          <div class="service-details-grid">
            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-shape-outline</v-icon>
              <span>{{ t('services.category') }}</span>
              <strong>{{ service.category_name }}</strong>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-cash-multiple</v-icon>
              <span>{{ t('services.cost') }}</span>
              <strong>{{ service.cost_amount }} {{ service.unit_name }}</strong>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-tag-outline</v-icon>
              <span>{{ t('services.type') }}</span>
              <strong>{{ service.serving_type_name }}</strong>
            </div>

            <div class="detail-item">
              <v-icon size="18" color="primary">mdi-account-outline</v-icon>
              <span>{{ t('services.provider') }}</span>
              <strong>{{ service.user_full_name }}</strong>
            </div>

            <div class="detail-item detail-item-wide">
              <v-icon size="18" color="primary">mdi-map-marker-outline</v-icon>
              <span>{{ t('services.location') }}</span>
              <strong>{{ service.location_address || t('common.unspecified') }}</strong>
            </div>
          </div>
        </div>
      </v-card>
    </div>

    <v-dialog v-model="unitDialogOpen" max-width="420">
      <v-card class="unit-dialog" elevation="0">
        <v-card-title>{{ t('services.addPaymentUnit') }}</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="newUnitName"
            :label="t('services.unitName')"
            placeholder="USD / SYP / Hour"
            variant="outlined"
            prepend-inner-icon="mdi-cash"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="loadingPaymentUnits" @click="unitDialogOpen = false">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn color="primary" :loading="loadingPaymentUnits" @click="savePaymentUnit">
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useServicesStore } from '@/stores/services'

const router = useRouter()
const route = useRoute()
const servicesStore = useServicesStore()
const { t } = useI18n()
const {
  categories,
  paymentUnitOptions,
  servingTypes,
  displayServices: services,
  filters,
  loadingCategories,
  loadingPaymentUnits,
  loadingServingTypes,
  loadingServices,
  errorMessage,
  paymentUnitsErrorMessage,
  servingTypesErrorMessage,
} = storeToRefs(servicesStore)
const unitDialogOpen = ref(false)
const newUnitName = ref('')

const itemsPerPageOptions = [5, 10, 20, 50]
const serviceTypeDefinitions = [
  {
    aliases: ['volunt', 'free', 'تطوع'],
    fallbackValue: 1,
    titleKey: 'services.voluntary',
  },
  {
    aliases: ['exchange', 'barter', 'تبادل'],
    fallbackValue: 3,
    titleKey: 'services.exchange',
  },
  {
    aliases: ['paid', 'مدفوع'],
    fallbackValue: 2,
    titleKey: 'services.paid',
  },
]

const categoryOptions = computed(() => [
  { title: t('services.allCategories'), value: null },
  ...categories.value.map((category) => ({
    title: category.name,
    value: category.id,
  })),
])

const serviceTypeOptions = computed(() => {
  const matchedTypeIds = new Set<number>()
  const knownOptions = serviceTypeDefinitions.map(definition => {
    const matchingType = servingTypes.value.find(type => serviceTypeMatches(type.name, definition.aliases))

    if (matchingType) {
      matchedTypeIds.add(matchingType.id)
    }

    return {
      title: t(definition.titleKey),
      value: matchingType?.id ?? definition.fallbackValue,
    }
  })
  const additionalOptions = servingTypes.value
    .filter(type => !matchedTypeIds.has(type.id))
    .map(type => ({
      title: serviceTypeLabel(type.name),
      value: type.id,
    }))

  return [
    { title: t('services.allTypes'), value: null },
    ...knownOptions,
    ...additionalOptions,
  ]
})

function serviceTypeMatches (name: string, aliases: string[]) {
  const normalizedName = name.trim().toLocaleLowerCase()
  return aliases.some(alias => normalizedName.includes(alias))
}

function serviceTypeLabel (name: string) {
  const normalizedName = name.trim().toLocaleLowerCase()

  if (normalizedName.includes('volunt') || normalizedName.includes('free') || normalizedName.includes('تطوع')) {
    return t('services.voluntary')
  }

  if (normalizedName.includes('exchange') || normalizedName.includes('barter') || normalizedName.includes('تبادل')) {
    return t('services.exchange')
  }

  if (normalizedName.includes('paid') || normalizedName.includes('مدفوع')) {
    return t('services.paid')
  }

  return name
}

const openServiceDetails = (serviceId: number) => {
  router.push({ name: 'ServiceDetails', params: { id: serviceId } })
}

const savePaymentUnit = async () => {
  const name = newUnitName.value.trim()

  if (!name) {
    servicesStore.paymentUnitsErrorMessage = t('services.unitRequired')
    return
  }

  await servicesStore.createPaymentUnit({ name })
  newUnitName.value = ''
  unitDialogOpen.value = false
}

const applyRouteFilters = () => {
  const categoryId = Number(route.query.category_id)

  if (categoryId && !Number.isNaN(categoryId)) {
    filters.value.serving_category_id = categoryId
  }
}

onMounted(async () => {
  applyRouteFilters()

  await Promise.all([
    servicesStore.loadCategories(),
    servicesStore.loadPaymentUnits(),
    servicesStore.loadServingTypes(),
    servicesStore.loadServices(),
  ])
})

watch(
  () => route.query.category_id,
  async () => {
    applyRouteFilters()
    await servicesStore.applyFilters()
  },
)
</script>

<style scoped>
.services-page {
  display: grid;
  gap: 18px;
}

.services-toolbar,
.filters-panel,
.service-card,
.empty-state {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.services-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}

.pager {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: rgb(var(--v-theme-on-surface));
  font-weight: 900;
  white-space: nowrap;
}

.filters-panel {
  display: grid;
  gap: 16px;
  padding: 18px;
}

.unit-dialog {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 8px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.filters-grid {
  display: grid;
  grid-template-columns: minmax(210px, 1.4fr) repeat(4, minmax(150px, 1fr));
  gap: 12px;
  align-items: center;
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

.empty-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  color: rgb(var(--v-theme-muted));
}

.services-list {
  display: grid;
  gap: 12px;
}

.service-card {
  display: grid;
  grid-template-columns: 126px minmax(0, 1fr);
  gap: 18px;
  min-height: 164px;
  padding: 16px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.service-card:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 16px 42px rgba(var(--v-theme-on-background), 0.08);
  transform: translateY(-2px);
}

.service-media {
  width: 126px;
  min-height: 126px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-primary));
}

.service-media .v-img {
  width: 100%;
  height: 100%;
}

.service-content {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.service-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.service-title-row h3 {
  margin: 0;
  color: rgb(var(--v-theme-on-surface));
  font-size: 19px;
  font-weight: 900;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.service-title-row p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
  line-height: 1.7;
}

.status-stack {
  display: inline-flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.service-details-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(120px, 1fr));
  gap: 10px;
}

.detail-item {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 4px 8px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-light));
}

.detail-item-wide {
  grid-column: span 2;
}

.detail-item .v-icon {
  grid-row: span 2;
}

.detail-item span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 800;
}

.detail-item strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
  font-weight: 900;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

@media (max-width: 1180px) {
  .filters-grid,
  .service-details-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .services-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .pager {
    justify-content: space-between;
    width: 100%;
  }

  .filters-grid,
  .service-card,
  .service-details-grid {
    grid-template-columns: 1fr;
  }

  .service-media {
    width: 100%;
    min-height: 160px;
  }

  .service-title-row {
    display: grid;
  }

  .status-stack {
    justify-content: flex-start;
  }

  .detail-item-wide {
    grid-column: auto;
  }
}
</style>
