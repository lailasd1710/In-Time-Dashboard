import { defineStore } from 'pinia'
import {
  type ComplaintsMeta,
  deletePenalty as deletePenaltyApi,
  getPenalties,
  getPenaltyById,
  type Penalty,
} from '@/api'
import { translate } from '@/utils/translate'

export interface DisplayPenalty extends Penalty {
  type_label: string
  status_label: string
  status_color: string
  formatted_created_at: string
  formatted_updated_at: string
  formatted_expires_at: string
}

interface PenaltiesState {
  penalties: Penalty[]
  selectedPenalty: Penalty | null
  meta: ComplaintsMeta | null
  loadingPenalties: boolean
  loadingPenaltyDetails: boolean
  errorMessage: string
  detailsErrorMessage: string
}

export const usePenaltiesStore = defineStore('penalties', {
  state: (): PenaltiesState => ({
    penalties: [],
    selectedPenalty: null,
    meta: null,
    loadingPenalties: false,
    loadingPenaltyDetails: false,
    errorMessage: '',
    detailsErrorMessage: '',
  }),

  getters: {
    displayPenalties: (state): DisplayPenalty[] =>
      state.penalties.map(penalty => toDisplayPenalty(penalty)),
    displaySelectedPenalty: (state): DisplayPenalty | null =>
      state.selectedPenalty ? toDisplayPenalty(state.selectedPenalty) : null,
    activeCount: state => state.penalties.filter(penalty => penalty.is_active).length,
    deductedHours: state => state.penalties.reduce(
      (total, penalty) => total + (Number(penalty.hours_deducted) || 0),
      0,
    ),
  },

  actions: {
    async loadPenalties (page = 1) {
      this.loadingPenalties = true
      this.errorMessage = ''

      try {
        const response = await getPenalties(page)
        this.penalties = response.data
        this.meta = response.meta || null
      } catch (error) {
        this.errorMessage = (error as Error).message || translate('penalties.loadError')
        this.penalties = []
        this.meta = null
      } finally {
        this.loadingPenalties = false
      }
    },

    async loadPenaltyDetails (penaltyId: number) {
      this.loadingPenaltyDetails = true
      this.detailsErrorMessage = ''

      try {
        const response = await getPenaltyById(penaltyId)
        this.selectedPenalty = response.data
      } catch (error) {
        this.detailsErrorMessage = (error as Error).message || translate('penalties.detailsLoadError')
        this.selectedPenalty = null
      } finally {
        this.loadingPenaltyDetails = false
      }
    },

    async deletePenalty (penaltyId: number) {
      const response = await deletePenaltyApi(penaltyId)
      this.penalties = this.penalties.filter(penalty => penalty.id !== penaltyId)

      if (this.selectedPenalty?.id === penaltyId) {
        this.selectedPenalty = null
      }

      if (this.meta) {
        this.meta = {
          ...this.meta,
          total: Math.max(0, this.meta.total - 1),
        }
      }

      return response.message || translate('penalties.deleted')
    },

    clearSelectedPenalty () {
      this.selectedPenalty = null
      this.detailsErrorMessage = ''
    },
  },
})

export function toDisplayPenalty (penalty: Penalty): DisplayPenalty {
  return {
    ...penalty,
    type_label: penaltyTypeLabel(penalty.type),
    status_label: penalty.is_active
      ? translate('penalties.active')
      : translate('penalties.inactive'),
    status_color: penalty.is_active ? 'error' : 'secondary',
    formatted_created_at: formatDateTime(penalty.created_at),
    formatted_updated_at: formatDateTime(penalty.updated_at),
    formatted_expires_at: penalty.expires_at
      ? formatDateTime(penalty.expires_at)
      : translate('penalties.noExpiry'),
  }
}

export function penaltyTypeLabel (type: string) {
  if (type === 'deduct_hours') {
    return translate('penalties.deductHours')
  }
  if (type === 'suspension') {
    return translate('penalties.suspension')
  }
  if (type === 'warning') {
    return translate('penalties.warning')
  }
  if (type === 'ban') {
    return translate('penalties.ban')
  }
  return type
}

export function formatDateTime (dateString: string | null | undefined) {
  if (!dateString) {
    return translate('common.unavailable')
  }

  return new Date(dateString).toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
