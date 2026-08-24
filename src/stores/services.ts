import { defineStore } from 'pinia'
import {
  createPaymentUnit as createPaymentUnitApi,
  getPaymentUnits,
  getServingById,
  getServingComments,
  getServingTypes,
  searchCategories,
  searchServings,
  type Category,
  type CreatePaymentUnitPayload,
  type PaymentUnit,
  type Serving,
  type ServingComment,
  type ServingsSearchParams,
  type ServingType,
} from '@/api'
import { translate } from '@/utils/translate'

export interface DisplayServingComment extends ServingComment {
  avatarLabel: string
  relative_time: string
  formatted_created_at: string
}

export interface DisplayServing extends Serving {
  status_label: string
  status_color: string
  meeting_type_label: string
  meeting_color: string
  formatted_created_at: string
  formatted_updated_at: string
}

interface ServicesState {
  categories: Category[]
  paymentUnits: PaymentUnit[]
  servingTypes: ServingType[]
  services: Serving[]
  selectedService: Serving | null
  comments: ServingComment[]
  filters: ServingsSearchParams
  loadingCategories: boolean
  loadingPaymentUnits: boolean
  loadingServingTypes: boolean
  loadingServices: boolean
  loadingServiceDetails: boolean
  loadingComments: boolean
  errorMessage: string
  paymentUnitsErrorMessage: string
  servingTypesErrorMessage: string
  detailsErrorMessage: string
  commentsErrorMessage: string
  categoriesLoaded: boolean
}

const defaultFilters = (): ServingsSearchParams => ({
  serving_type_id: null,
  payment_unit_id: null,
  serving_category_id: null,
  skip: 0,
  take: 5,
  name: null,
})

export const useServicesStore = defineStore('services', {
  state: (): ServicesState => ({
    categories: [],
    paymentUnits: [],
    servingTypes: [],
    services: [],
    selectedService: null,
    comments: [],
    filters: defaultFilters(),
    loadingCategories: false,
    loadingPaymentUnits: false,
    loadingServingTypes: false,
    loadingServices: false,
    loadingServiceDetails: false,
    loadingComments: false,
    errorMessage: '',
    paymentUnitsErrorMessage: '',
    servingTypesErrorMessage: '',
    detailsErrorMessage: '',
    commentsErrorMessage: '',
    categoriesLoaded: false,
  }),

  getters: {
    currentPage: (state) => Math.floor(state.filters.skip / state.filters.take) + 1,
    hasMore: (state) => state.services.length === state.filters.take,
    displayServices: (state): DisplayServing[] =>
      state.services.map((service) => toDisplayServing(service)),
    paymentUnitOptions: (state) =>
      state.paymentUnits.map((unit) => ({
        title: paymentUnitLabel(unit.name),
        value: unit.id,
      })),
    selectedServiceMapUrl: (state) => {
      if (!state.selectedService?.location_lat || !state.selectedService?.location_lng) {
        return ''
      }

      const coordinates = `${state.selectedService.location_lat},${state.selectedService.location_lng}`
      return `https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&z=15&output=embed`
    },
    displaySelectedService: (state): DisplayServing | null => {
      if (!state.selectedService) {
        return null
      }

      return toDisplayServing(state.selectedService)
    },
    displayComments: (state): DisplayServingComment[] =>
      state.comments.map((comment) => ({
        ...comment,
        avatarLabel: comment.user.full_name.charAt(0).toUpperCase(),
        relative_time: relativeTime(comment.created_at),
        formatted_created_at: formattedDateTime(comment.created_at),
      })),
  },

  actions: {
    async loadCategories() {
      if (this.categoriesLoaded || this.loadingCategories) {
        return
      }

      this.loadingCategories = true
      this.errorMessage = ''

      try {
        const response = await searchCategories({
          name: null,
          parent_id: null,
        })
        this.categories = response.data
        this.categoriesLoaded = true
      } catch (error) {
      this.errorMessage = (error as Error).message || translate('system.categoriesLoad')
        this.categories = []
        this.categoriesLoaded = false
      } finally {
        this.loadingCategories = false
      }
    },

    async loadPaymentUnits() {
      if (this.loadingPaymentUnits) {
        return
      }

      this.loadingPaymentUnits = true
      this.paymentUnitsErrorMessage = ''

      try {
        const response = await getPaymentUnits()
        this.paymentUnits = response.data
      } catch (error) {
      this.paymentUnitsErrorMessage = (error as Error).message || translate('system.unitsLoad')
        this.paymentUnits = []
      } finally {
        this.loadingPaymentUnits = false
      }
    },

    async loadServingTypes () {
      if (this.loadingServingTypes || this.servingTypes.length > 0) {
        return
      }

      this.loadingServingTypes = true
      this.servingTypesErrorMessage = ''

      try {
        const response = await getServingTypes()
        this.servingTypes = response.data
      } catch (error) {
        this.servingTypesErrorMessage = (error as Error).message || translate('home.servingTypesError')
        this.servingTypes = []
      } finally {
        this.loadingServingTypes = false
      }
    },

    async createPaymentUnit(payload: CreatePaymentUnitPayload) {
      this.loadingPaymentUnits = true
      this.paymentUnitsErrorMessage = ''

      try {
        await createPaymentUnitApi(payload)
        this.loadingPaymentUnits = false
        await this.loadPaymentUnits()
      } catch (error) {
      this.paymentUnitsErrorMessage = (error as Error).message || translate('system.unitCreate')
        throw error
      } finally {
        this.loadingPaymentUnits = false
      }
    },

    async loadServices() {
      this.loadingServices = true
      this.errorMessage = ''

      try {
        const response = await searchServings({
          ...this.filters,
          name: this.filters.name?.trim() || null,
        })

        this.services = response.data
      } catch (error) {
      this.errorMessage = (error as Error).message || translate('system.servicesLoad')
        this.services = []
      } finally {
        this.loadingServices = false
      }
    },

    async applyFilters() {
      this.filters.skip = 0
      await this.loadServices()
    },

    async resetFilters() {
      this.filters = defaultFilters()
      await this.loadServices()
    },

    async nextPage() {
      if (!this.hasMore || this.loadingServices) return

      this.filters.skip += this.filters.take
      await this.loadServices()
    },

    async previousPage() {
      if (this.filters.skip === 0 || this.loadingServices) return

      this.filters.skip = Math.max(0, this.filters.skip - this.filters.take)
      await this.loadServices()
    },

    async loadServiceDetails(serviceId: number) {
      this.loadingServiceDetails = true
      this.detailsErrorMessage = ''

      try {
        const response = await getServingById(serviceId)
        this.selectedService = response.data
      } catch (error) {
      this.detailsErrorMessage = (error as Error).message || translate('system.serviceDetailsLoad')
        this.selectedService = null
      } finally {
        this.loadingServiceDetails = false
      }
    },

    async loadServiceComments(serviceId: number) {
      this.loadingComments = true
      this.commentsErrorMessage = ''

      try {
        const response = await getServingComments(serviceId)
        this.comments = response.data
      } catch (error) {
      this.commentsErrorMessage = (error as Error).message || translate('system.commentsLoad')
        this.comments = []
      } finally {
        this.loadingComments = false
      }
    },

    async loadServiceDetailsPage(serviceId: number) {
      await Promise.all([
        this.loadServiceDetails(serviceId),
        this.loadServiceComments(serviceId),
      ])
    },

    clearSelectedService() {
      this.selectedService = null
      this.comments = []
      this.detailsErrorMessage = ''
      this.commentsErrorMessage = ''
    },
  },
})

const toDisplayServing = (service: Serving): DisplayServing => ({
  ...service,
        status_label: service.requested ? translate('system.requested') : translate('system.available'),
  status_color: service.requested ? 'warning' : 'success',
  meeting_type_label: meetingTypeLabel(service.meeting_type),
  meeting_color: service.meeting_type === 'online' ? 'info' : 'secondary',
  formatted_created_at: formattedDate(service.created_at),
  formatted_updated_at: formattedDate(service.updated_at),
})

const formattedDateTime = (dateString: string) => {
  return new Date(dateString).toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formattedDate = (dateString: string | null | undefined) => {
  if (!dateString) {
  return translate('common.unavailable')
  }

  return new Date(dateString).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const meetingTypeLabel = (type: string) => {
  if (type === 'online') return translate('system.remote')
  if (type === 'direct') return translate('pending.direct')
  return type
}

const paymentUnitLabel = (name: string) => {
  if (name.toUpperCase() === 'USD') return translate('system.dollar')
  if (name.toUpperCase() === 'SYP') return translate('system.syrianPound')
  if (name.toLowerCase() === 'hour') return translate('system.hours')
  return name
}

const relativeTime = (dateString: string) => {
  const date = new Date(dateString)
  const diffInSeconds = Math.round((date.getTime() - Date.now()) / 1000)
  const formatter = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

  const divisions = [
    { amount: 60, unit: 'second' },
    { amount: 60, unit: 'minute' },
    { amount: 24, unit: 'hour' },
    { amount: 7, unit: 'day' },
    { amount: 4.345, unit: 'week' },
    { amount: 12, unit: 'month' },
    { amount: Number.POSITIVE_INFINITY, unit: 'year' },
  ] as const

  let duration = diffInSeconds

  for (const division of divisions) {
    if (Math.abs(duration) < division.amount) {
      return formatter.format(Math.round(duration), division.unit)
    }

    duration /= division.amount
  }

  return formattedDateTime(dateString)
}
