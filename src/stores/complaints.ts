import { defineStore } from 'pinia'
import {
  deleteComplaint as deleteComplaintApi,
  getComplaintById,
  getComplaints,
  updateComplaintStatus as updateComplaintStatusApi,
  type Complaint,
  type ComplaintsMeta,
  type UpdateComplaintStatusPayload,
} from '@/api'
import { translate } from '@/utils/translate'

export interface DisplayComplaint extends Complaint {
  status_label: string
  status_color: string
  outcome_label: string
  outcome_color: string
  reason_label: string
  formatted_created_at: string
  formatted_updated_at: string
  formatted_resolved_at: string
  complainant_avatar_label: string
  accused_avatar_label: string
}

interface ComplaintsState {
  complaints: Complaint[]
  selectedComplaint: Complaint | null
  meta: ComplaintsMeta | null
  loadingComplaints: boolean
  loadingComplaintDetails: boolean
  loadingStatusUpdate: boolean
  errorMessage: string
  detailsErrorMessage: string
}

export const useComplaintsStore = defineStore('complaints', {
  state: (): ComplaintsState => ({
    complaints: [],
    selectedComplaint: null,
    meta: null,
    loadingComplaints: false,
    loadingComplaintDetails: false,
    loadingStatusUpdate: false,
    errorMessage: '',
    detailsErrorMessage: '',
  }),

  getters: {
    displayComplaints: (state): DisplayComplaint[] =>
      state.complaints.map((complaint) => toDisplayComplaint(complaint)),
    displaySelectedComplaint: (state): DisplayComplaint | null => {
      if (!state.selectedComplaint) {
        return null
      }

      return toDisplayComplaint(state.selectedComplaint)
    },
    pendingCount: (state) =>
      state.complaints.filter((complaint) =>
        ['pending', 'under_review', 'awaiting_documents'].includes(complaint.status),
      ).length,
    resolvedCount: (state) =>
      state.complaints.filter((complaint) => complaint.status === 'resolved').length,
    withAttachmentsCount: (state) =>
      state.complaints.filter((complaint) => !!complaint.attachment_url).length,
  },

  actions: {
    async loadComplaints() {
      this.loadingComplaints = true
      this.errorMessage = ''

      try {
        const response = await getComplaints()
        this.complaints = response.data
        this.meta = response.meta || null
      } catch (error) {
      this.errorMessage = (error as Error).message || translate('system.complaintsLoad')
        this.complaints = []
        this.meta = null
      } finally {
        this.loadingComplaints = false
      }
    },

    async loadComplaintDetails(complaintId: number) {
      this.loadingComplaintDetails = true
      this.detailsErrorMessage = ''

      try {
        const response = await getComplaintById(complaintId)
        this.selectedComplaint = response.data
      } catch (error) {
      this.detailsErrorMessage = (error as Error).message || translate('system.complaintDetailsLoad')
        this.selectedComplaint = null
      } finally {
        this.loadingComplaintDetails = false
      }
    },

    async updateComplaintStatus(complaintId: number, payload: UpdateComplaintStatusPayload) {
      this.loadingStatusUpdate = true
      this.detailsErrorMessage = ''

      try {
        const response = await updateComplaintStatusApi(complaintId, payload)

        if (this.selectedComplaint?.id === complaintId) {
          this.selectedComplaint = {
            ...this.selectedComplaint,
            ...response.data,
          }
        }

        this.complaints = this.complaints.map((complaint) =>
          complaint.id === complaintId
            ? {
                ...complaint,
                ...response.data,
              }
            : complaint,
        )

      return response.message || translate('system.complaintUpdated')
      } catch (error) {
      throw new Error((error as Error).message || translate('system.complaintUpdateFailed'))
      } finally {
        this.loadingStatusUpdate = false
      }
    },

    async deleteComplaint(complaintId: number) {
      this.errorMessage = ''

      try {
        const response = await deleteComplaintApi(complaintId)
        this.complaints = this.complaints.filter((complaint) => complaint.id !== complaintId)

        if (this.selectedComplaint?.id === complaintId) {
          this.selectedComplaint = null
        }

        if (this.meta) {
          this.meta = {
            ...this.meta,
            total: Math.max(0, this.meta.total - 1),
          }
        }

      return response.message || translate('system.complaintDeleted')
      } catch (error) {
      throw new Error((error as Error).message || translate('system.complaintDeleteFailed'))
      }
    },

    clearSelectedComplaint() {
      this.selectedComplaint = null
      this.detailsErrorMessage = ''
    },
  },
})

const toDisplayComplaint = (complaint: Complaint): DisplayComplaint => ({
  ...complaint,
  status_label: statusLabel(complaint.status),
  status_color: statusColor(complaint.status),
  outcome_label: outcomeLabel(complaint.outcome),
  outcome_color: complaint.outcome === 'justified' ? 'success' : 'secondary',
  reason_label: reasonLabel(complaint.reason),
  formatted_created_at: formattedDateTime(complaint.created_at),
  formatted_updated_at: formattedDateTime(complaint.updated_at),
  formatted_resolved_at: formattedDateTime(complaint.resolved_at),
  complainant_avatar_label: avatarLabel(complaint.complainant.full_name),
  accused_avatar_label: avatarLabel(complaint.accused_user.full_name),
})

const avatarLabel = (name: string) => name?.trim().charAt(0).toUpperCase() || '؟'

const statusLabel = (status: string) => {
  if (status === 'pending') return translate('complaints.pending')
  if (status === 'under_review') return translate('complaints.underReview')
  if (status === 'awaiting_documents') return translate('complaints.awaitingDocuments')
  if (status === 'resolved') return translate('complaintLabels.resolved')
  return status
}

const statusColor = (status: string) => {
  if (status === 'pending') return 'warning'
  if (status === 'under_review') return 'info'
  if (status === 'awaiting_documents') return 'warning'
  if (status === 'resolved') return 'success'
  return 'info'
}

const outcomeLabel = (outcome: Complaint['outcome']) => {
  if (outcome === 'justified') return translate('complaintLabels.inFavorOfComplainant')
  if (outcome === 'unjustified') return translate('complaintLabels.inFavorOfAccused')
  return translate('complaints.noOutcome')
}

const reasonLabel = (reason: string) => {
  const labels: Record<string, string> = {
    service_not_delivered: translate('system.reasonNotDelivered'),
    late_service: translate('system.reasonLate'),
    technical_issue: translate('system.reasonTechnical'),
  }

  return labels[reason] || reason
}

const formattedDateTime = (dateString: string | null | undefined) => {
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
