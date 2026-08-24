import axios, { AxiosError, type AxiosRequestConfig } from 'axios'
import { environment } from '@/config/environment'
import { translate } from '@/utils/translate'

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthUser {
  id: number
  full_name: string
  email: string
  phone: string | null
  phone_number?: string | null
  role: string
}

export interface LoginResponse {
  success: boolean
  token: string
  user: AuthUser
}

export interface UsersSearchParams {
  name: string | null
  email: string | null
  gender: string | null
  skip: number
  take: number
  current_job: string | null
}

export interface UserListItem {
  id: number
  full_name: string
  email: string
  phone_number: string | null
  current_job: string | null
  address: string | null
  gender: string
  birth_date: string | null
  profile_picture: string | null
  role: string
  is_active: boolean
  block_source?: 'admin' | 'suspension' | 'ban' | null
  is_identity_verified?: boolean
  identity_verified_at?: string | null
  created_at?: string | null
}

export interface Category {
  id: number
  name: string
  parent_id: number | null
  created_at?: string | null
  updated_at?: string | null
}

export interface CategoriesSearchParams {
  name: string | null
  parent_id: number | null
}

export interface CategoriesSearchResponse {
  success: boolean
  data: Category[]
}

export interface CreateCategoryPayload {
  name: string
  parent_id?: number | null
}

export interface UpdateCategoryPayload {
  name: string
}

export interface CategoryResponse {
  success: boolean
  data: Category
  message?: string
}

export interface PaymentUnit {
  id: number
  name: string
  created_at?: string | null
  updated_at?: string | null
}

export interface PaymentUnitsResponse {
  success: boolean
  data: PaymentUnit[]
}

export interface CreatePaymentUnitPayload {
  name: string
}

export interface PaymentUnitResponse {
  success: boolean
  data: PaymentUnit
  message?: string
}

export interface ServingType {
  id: number
  name: string
}

export interface ServingTypesResponse {
  success: boolean
  data: ServingType[]
}

export interface TopPerformersParams {
  serving_type_id: number
  month: string
}

export interface TopPerformer {
  rank: number
  user_id: number
  full_name: string
  profile_picture: string | null
  serving_type_id: number
  date: string
}

export interface TopPerformersResponse {
  success: boolean
  data: TopPerformer[]
}

export interface DashboardReportComplaint {
  id: number
  serving_id: number
  complainant_id: number
  accused_user_id: number
  reason: string
  description: string
  status: ComplaintStatus
  outcome?: ComplaintOutcome | null
  resolved_at?: string | null
  resolved_by?: number | null
  admin_note: string | null
  attachment_path: string | null
  attachment_name: string | null
  documents_requested_from: DocumentsRequestedFrom | null
  documents_due_at: string | null
  complainant_documents_uploaded: boolean
  accused_documents_uploaded: boolean
  created_at: string
  updated_at: string
  serving_request_id: number | null
  attachment_url: string | null
}

export interface DashboardComplaintPeriod {
  period: string
  total: number
  complaints: DashboardReportComplaint[]
}

export interface DashboardReportData {
  users: {
    total_users: number
    active_users: number
    blocked_users: number
    active_percentage: number
  }
  servings: {
    total_servings: number
    voluntary_servings: number
    paid_servings: number
    exchange_servings: number
  }
  complaints: {
    total_complaints: number
    pending: number
    awaiting_documents: number
    under_review: number
    resolved: number
  }
  weekly_complaints: DashboardComplaintPeriod
  monthly_complaints: DashboardComplaintPeriod
  generated_at: string
}

export interface DashboardReportResponse {
  success: boolean
  data: DashboardReportData
}

export interface ReportResponse<T> {
  success: boolean
  data: T
}

export interface ExportedReportFile {
  blob: Blob
  filename: string
}

export interface RewardUser extends UserListItem {
  services_requested_count?: number
  weekly_service_count?: number
  weekly_reset_at?: string | null
  monthly_service_count?: number
  monthly_reset_at?: string | null
  is_identity_verified?: boolean
  identity_verified_at?: string | null
}

export interface Reward {
  id: number
  user_id: number
  hours_added: number
  type: string
  threshold: number
  reason: string
  created_at: string
  updated_at: string
  user?: RewardUser
}

export interface RewardsResponse {
  success: boolean
  data: Reward[]
  meta?: ComplaintsMeta
}

export interface UserRewardsResponse {
  success: boolean
  data: Reward[]
  total_hours_added: number
}

export interface RewardTopUser {
  user_id: number
  total_hours: string | number
  user: RewardUser
}

export interface RewardTypeStatistic {
  type: string
  count: number
  total_hours: string | number
}

export interface RewardStatisticsResponse {
  success: boolean
  data: {
    total_rewards: number
    total_hours_added: string | number
    top_users: RewardTopUser[]
    by_type: RewardTypeStatistic[]
  }
}

export interface Serving {
  id: number
  user_id?: number | null
  title: string
  description: string
  cost_amount: number
  image_url: string | null
  location_lat: string | null
  location_lng: string | null
  location_address: string | null
  meeting_type: string
  status?: string
  created_at: string
  updated_at: string
  user_full_name: string
  user_email: string
  category_name: string
  unit_name: string
  serving_type_name: string
  requested: boolean
  isOwner: boolean
  rate?: number | null
  canBeRated?: boolean
  userPreviousRate?: number | null
}

export interface ServingsSearchParams {
  serving_type_id: number | null
  payment_unit_id: number | null
  serving_category_id: number | null
  skip: number
  take: number
  name: string | null
}

export interface ServingsSearchResponse {
  success: boolean
  data: Serving[]
}

export interface GetServingResponse {
  success: boolean
  data: Serving
}

export interface ServingComment {
  id: number
  content: string
  user: {
    id: number
    full_name: string
  }
  depth: number
  replies_count: number
  reaction_counts: {
    like: number
    dislike: number
  }
  can_add_reply: boolean
  created_at: string
  updated_at: string
}

export interface ServingCommentsResponse {
  success: boolean
  data: ServingComment[]
}

export interface PendingVolunteerService {
  id: number
  title: string
  description: string
  cost_amount: number
  image_url: string | null
  location_lat: string | null
  location_lng: string | null
  location_address: string | null
  meeting_type: string
  status: string
  created_at: string
  updated_at: string
  user_full_name: string
  user_email: string
  user_id: number
  category_name: string
  unit_name: string
  serving_type_name: string
}

export interface PendingVolunteerServicesResponse {
  success: boolean
  data: PendingVolunteerService[]
}

export interface WorkGalleryFile {
  id?: number
  name?: string
  file_name?: string
  url?: string
  file_url?: string
  mime_type?: string
  type?: string
  path?: string
  download_url?: string
}

export interface WorkGalleryProject {
  id: number
  title: string
  description: string
  date_of_achievement: string | null
  user_id: number
  user_full_name: string
  files: WorkGalleryFile[]
  created_at: string
  updated_at: string
}

export interface WorkGalleryResponse {
  success: boolean
  data: WorkGalleryProject[]
}

export interface SearchUsersResponse {
  success: boolean
  data: UserListItem[]
}

export interface GetUserResponse {
  success: boolean
  data: UserListItem
}

export interface UserActionResponse {
  success: boolean
  data: UserListItem
  message?: string
}

export interface ComplaintUser {
  id: number
  full_name: string
  current_job: string | null
  address: string | null
  gender: string
  email: string
  phone_number: string | null
  birth_date: string | null
  profile_picture: string | null
  role: string
  is_active: boolean
  block_source?: 'admin' | 'suspension' | 'ban' | null
  email_verified_at: string | null
  created_at: string
  updated_at: string
}

export interface ComplaintDocument {
  id?: number
  user_id?: number
  complaint_id?: number
  name?: string | null
  file_name?: string | null
  attachment_name?: string | null
  path?: string | null
  file_path?: string | null
  stored_path?: string | null
  url?: string | null
  file_url?: string | null
  attachment_url?: string | null
  mime_type?: string | null
  party?: string | null
  owner_type?: string | null
  uploaded_by_role?: string | null
  uploader_id?: number | null
  uploader_role?: string | null
  original_name?: string | null
  originalFilename?: string | null
  created_at?: string | null
}

export type ComplaintStatus = 'pending' | 'awaiting_documents' | 'under_review' | 'resolved'
export type ComplaintOutcome = 'justified' | 'unjustified'
export type DocumentsRequestedFrom = 'complainant' | 'accused' | 'both'

export interface Complaint {
  id: number
  serving_id: number
  complainant_id: number
  accused_user_id: number
  reason: string
  description: string
  status: ComplaintStatus
  outcome?: ComplaintOutcome | null
  admin_note: string | null
  attachment_path: string | null
  attachment_name: string | null
  documents_requested_from: DocumentsRequestedFrom | null
  documents_due_at: string | null
  complainant_documents_uploaded?: boolean
  accused_documents_uploaded?: boolean
  complainant_documents?: ComplaintDocument[] | ComplaintDocument | null
  accused_documents?: ComplaintDocument[] | ComplaintDocument | null
  complainant_document?: ComplaintDocument | null
  accused_document?: ComplaintDocument | null
  documents?: ComplaintDocument[] | null
  complainant_document_url?: string | null
  complainant_document_name?: string | null
  accused_document_url?: string | null
  accused_document_name?: string | null
  serving_request_id?: number | null
  resolved_at?: string | null
  resolved_by?: number | ComplaintUser | null
  created_at: string
  updated_at: string
  attachment_url: string | null
  complainant: ComplaintUser
  accused_user: ComplaintUser
}

export interface ComplaintsMeta {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export interface ComplaintsResponse {
  success: boolean
  data: Complaint[]
  meta?: ComplaintsMeta
}

export interface ComplaintResponse {
  success: boolean
  data: Complaint
}

export interface UpdateComplaintStatusPayload {
  status: ComplaintStatus
  outcome?: ComplaintOutcome | null
  admin_note: string | null
  documents_requested_from?: DocumentsRequestedFrom | null
  documents_due_at?: string | null
}

export interface UpdateComplaintStatusResponse {
  success: boolean
  data: Partial<Complaint>
  message?: string
}

export interface PenaltyComplaint {
  id: number
  serving_id: number | null
  complainant_id: number
  accused_user_id: number
  reason: string
  description: string
  status: string
  admin_note: string | null
  created_at: string
  updated_at: string
}

export interface Penalty {
  id: number
  user_id: number
  complaint_id: number
  type: string
  hours_deducted: number | null
  reason: string
  is_active: boolean
  expires_at: string | null
  created_at: string
  updated_at: string
  user: UserListItem
  complaint: PenaltyComplaint
}

export interface PenaltiesResponse {
  success: boolean
  data: Penalty[]
  meta?: ComplaintsMeta
}

export interface PenaltyResponse {
  success: boolean
  data: Penalty
}

export interface NotificationItem {
  id: number
  user_id: number
  type: string
  title: string
  body: string
  data: Record<string, unknown> | null
  is_read: boolean
  read_at: string | null
  created_at: string
  updated_at: string
}

export interface NotificationPage {
  data: NotificationItem[]
  meta: {
    current_page: number
    per_page: number
    total: number
    last_page: number
  }
}

interface LaravelNotificationPageResponse {
  data: NotificationItem[]
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export interface NotificationsUnreadCountResponse {
  success: boolean
  unread_count?: number
  count?: number
  data?: number | {
    unread_count?: number
    count?: number
  }
}

export interface NotificationActionResponse {
  success: boolean
  message?: string
}

const api = axios.create({
  baseURL: environment.apiBaseUrl,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  withCredentials: false,
})

let refreshPromise: Promise<string | null> | null = null

const refreshAccessToken = async (): Promise<string | null> => {
  const currentToken = localStorage.getItem('token')

  if (!currentToken) {
    return null
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await api.post<{ token?: string; data?: { token?: string } }>('/auth/refresh')
        const nextToken = response.data?.token ?? response.data?.data?.token ?? null

        if (!nextToken) {
          return null
        }

        localStorage.setItem('token', nextToken)
        const { syncEchoConnection } = await import('@/lib/echo')
        syncEchoConnection(nextToken)
        return nextToken
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        const { syncEchoConnection } = await import('@/lib/echo')
        syncEchoConnection(null)
        return null
      }
    })()
  }

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  // لا تبعت Authorization مع تسجيل الدخول
  const isLoginRequest = config.url?.includes('/auth/login')
  const isRefreshRequest = config.url?.includes('/auth/refresh')

  if (token && !isLoginRequest && !isRefreshRequest) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

type RetriableAxiosRequestConfig = AxiosRequestConfig & {
  __isRetry?: boolean
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error)
    }

    const axiosError = error
    const status = axiosError.response?.status
    const originalRequest = axiosError.config as RetriableAxiosRequestConfig | undefined

    if (
      status === 401
      && originalRequest
      && !originalRequest.__isRetry
      && !originalRequest.url?.includes('/auth/login')
      && !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest.__isRetry = true
      const nextToken = await refreshAccessToken()

      if (nextToken) {
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${nextToken}`
        return api(originalRequest)
      }
    }

    return Promise.reject(error)
  },
)

export type ApiError = Error & {
  status?: number
}

export const handleAxiosError = (error: unknown): never => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string
      errors?: Record<string, string[]>
    }>

    const message =
      axiosError.response?.data?.message ||
      axiosError.message ||
      translate('system.connectionFailed')

    const apiError = new Error(message) as ApiError
    apiError.status = axiosError.response?.status

    throw apiError
  }

    throw new Error(translate('system.unknownError'))
}

export const login = async (payload: LoginRequest): Promise<LoginResponse> => {
  try {
    // نظّف أي جلسة قديمة قبل تسجيل دخول جديد
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    const response = await api.post<LoginResponse>('/auth/login', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const logout = async (): Promise<void> => {
  try {
    await api.post('/auth/logout')
  } catch (error) {
    // إذا كان الخادم رفض الطلب، لا نحظر الخروج المحلي؛ نواصل تنظيف الجلسة.
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error
    }
  }
}

export const searchUsers = async (
  payload: UsersSearchParams,
): Promise<SearchUsersResponse> => {
  try {
    const response = await api.post<SearchUsersResponse>('/admin/users/search', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getUserById = async (userId: number): Promise<GetUserResponse> => {
  try {
    const response = await api.get<GetUserResponse>(`/users/${userId}`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const blockUser = async (userId: number): Promise<UserActionResponse> => {
  try {
    const response = await api.put<UserActionResponse>(`/admin/users/${userId}/block`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const unblockUser = async (userId: number): Promise<UserActionResponse> => {
  try {
    const response = await api.put<UserActionResponse>(`/admin/users/${userId}/unblock`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const searchCategories = async (
  payload: CategoriesSearchParams,
): Promise<CategoriesSearchResponse> => {
  try {
    const response = await api.post<CategoriesSearchResponse>('/categories/search', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const createCategory = async (
  payload: CreateCategoryPayload,
): Promise<CategoryResponse> => {
  try {
    const response = await api.post<CategoryResponse>('/categories', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const updateCategory = async (
  categoryId: number,
  payload: UpdateCategoryPayload,
): Promise<CategoryResponse> => {
  try {
    const response = await api.put<CategoryResponse>(`/categories/${categoryId}`, payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getPaymentUnits = async (): Promise<PaymentUnitsResponse> => {
  try {
    const response = await api.get<PaymentUnitsResponse>('/payment-units')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const createPaymentUnit = async (
  payload: CreatePaymentUnitPayload,
): Promise<PaymentUnitResponse> => {
  try {
    const response = await api.post<PaymentUnitResponse>('/payment-units', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getServingTypes = async (): Promise<ServingTypesResponse> => {
  try {
    const response = await api.get<ServingTypesResponse>('/serving-types')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getTopPerformers = async (
  payload: TopPerformersParams,
): Promise<TopPerformersResponse> => {
  try {
    const response = await api.post<TopPerformersResponse>('/servings/top-performers', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getDashboardReport = async (): Promise<DashboardReportResponse> => {
  try {
    const response = await api.get<DashboardReportResponse>('/admin/reports/dashboard')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getUsersReport = async (): Promise<ReportResponse<DashboardReportData['users']>> => {
  try {
    const response = await api.get<ReportResponse<DashboardReportData['users']>>(
      '/admin/reports/users',
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getServingsReport = async (): Promise<ReportResponse<DashboardReportData['servings']>> => {
  try {
    const response = await api.get<ReportResponse<DashboardReportData['servings']>>(
      '/admin/reports/servings',
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getComplaintsReport = async (): Promise<ReportResponse<DashboardReportData['complaints']>> => {
  try {
    const response = await api.get<ReportResponse<DashboardReportData['complaints']>>(
      '/admin/reports/complaints',
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getWeeklyComplaintsReport = async (): Promise<ReportResponse<DashboardComplaintPeriod>> => {
  try {
    const response = await api.get<ReportResponse<DashboardComplaintPeriod>>(
      '/admin/reports/complaints/weekly',
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getMonthlyComplaintsReport = async (): Promise<ReportResponse<DashboardComplaintPeriod>> => {
  try {
    const response = await api.get<ReportResponse<DashboardComplaintPeriod>>(
      '/admin/reports/complaints/monthly',
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const exportReportsExcel = async (): Promise<ExportedReportFile> => {
  try {
    const response = await api.get<Blob>('/admin/reports/export-excel', {
      responseType: 'blob',
      headers: {
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    })
    const disposition = String(response.headers['content-disposition'] || '')
    const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
    const plainName = disposition.match(/filename="?([^";]+)"?/i)?.[1]
    const filename = encodedName
      ? decodeURIComponent(encodedName)
      : plainName || 'in-time-reports.xlsx'

    return { blob: response.data, filename }
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getRewards = async (page = 1): Promise<RewardsResponse> => {
  try {
    const response = await api.get<RewardsResponse>('/admin/rewards', { params: { page } })
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getUserRewards = async (userId: number): Promise<UserRewardsResponse> => {
  try {
    const response = await api.get<UserRewardsResponse>(`/admin/rewards/users/${userId}`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getRewardStatistics = async (): Promise<RewardStatisticsResponse> => {
  try {
    const response = await api.get<RewardStatisticsResponse>('/admin/rewards/statistics')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const searchServings = async (
  payload: ServingsSearchParams,
): Promise<ServingsSearchResponse> => {
  try {
    const response = await api.post<ServingsSearchResponse>('/servings/search', payload)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getServingById = async (servingId: number): Promise<GetServingResponse> => {
  try {
    const response = await api.get<GetServingResponse>(`/servings/${servingId}`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getServingComments = async (
  servingId: number,
): Promise<ServingCommentsResponse> => {
  try {
    const response = await api.get<ServingCommentsResponse>(`/servings/${servingId}/comments`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getPendingVolunteerServices = async (): Promise<PendingVolunteerServicesResponse> => {
  try {
    const response = await api.get<PendingVolunteerServicesResponse>('/admin/servings/pending')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getUserGallery = async (userId: number): Promise<WorkGalleryResponse> => {
  try {
    const response = await api.get<WorkGalleryResponse>(`/work-gallery/user/${userId}?skip=0&take=20`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const approveVolunteerService = async (
  servingId: number,
): Promise<{ success: boolean; message?: string }> => {
  try {
    const response = await api.put<{ success: boolean; message?: string }>(
      `/admin/servings/${servingId}/approve`,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const rejectVolunteerService = async (
  servingId: number,
): Promise<{ success: boolean; message?: string }> => {
  try {
    const response = await api.put<{ success: boolean; message?: string }>(
      `/admin/servings/${servingId}/reject`,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getComplaints = async (): Promise<ComplaintsResponse> => {
  try {
    const response = await api.get<ComplaintsResponse>('/admin/complaints')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const deleteComplaint = async (
  complaintId: number,
): Promise<{ success: boolean; message?: string }> => {
  try {
    const response = await api.delete<{ success: boolean; message?: string }>(
      `/admin/complaints/${complaintId}`,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getComplaintById = async (complaintId: number): Promise<ComplaintResponse> => {
  try {
    const response = await api.get<ComplaintResponse>(`/admin/complaints/${complaintId}`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const updateComplaintStatus = async (
  complaintId: number,
  payload: UpdateComplaintStatusPayload,
): Promise<UpdateComplaintStatusResponse> => {
  try {
    const response = await api.put<UpdateComplaintStatusResponse>(
      `/admin/complaints/${complaintId}/status`,
      payload,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getPenalties = async (page = 1): Promise<PenaltiesResponse> => {
  try {
    const response = await api.get<PenaltiesResponse>('/admin/penalties', {
      params: { page },
    })
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getPenaltyById = async (penaltyId: number): Promise<PenaltyResponse> => {
  try {
    const response = await api.get<PenaltyResponse>(`/admin/penalties/${penaltyId}`)
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getUserPenalties = async (
  userId: number,
  page = 1,
): Promise<PenaltiesResponse> => {
  try {
    const response = await api.get<PenaltiesResponse>(`/admin/users/${userId}/penalties`, {
      params: { page },
    })
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const deletePenalty = async (
  penaltyId: number,
): Promise<{ success: boolean; message?: string }> => {
  try {
    const response = await api.delete<{ success: boolean; message?: string }>(
      `/admin/penalties/${penaltyId}`,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

const normalizeNotificationData = (value: unknown): Record<string, unknown> | null => {
  if (!value) {
    return null
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null
    } catch {
      return null
    }
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }

  return null
}

const normalizeNotificationPage = (payload: unknown): NotificationPage => {
  const source = (payload && typeof payload === 'object' && 'data' in payload)
    ? payload as Record<string, unknown>
    : { data: payload }

  const listSource = source.data && typeof source.data === 'object' && 'data' in (source.data as object)
    ? (source.data as Record<string, unknown>)
    : source

  const items = Array.isArray(listSource.data)
    ? (listSource.data as NotificationItem[]).map((item) => ({
        ...item,
        data: normalizeNotificationData(item.data),
      }))
    : []

  const meta = listSource.meta && typeof listSource.meta === 'object'
    ? listSource.meta as Record<string, unknown>
    : listSource
  const currentPage = Number(meta.current_page ?? 1)
  const perPage = Number(meta.per_page ?? (items.length || 15))
  const total = Number(meta.total ?? (items.length || 0))
  const lastPage = Number(meta.last_page ?? Math.max(1, Math.ceil(total / perPage)))

  return {
    data: items,
    meta: {
      current_page: Number.isFinite(currentPage) ? currentPage : 1,
      per_page: Number.isFinite(perPage) ? perPage : 15,
      total: Number.isFinite(total) ? total : items.length,
      last_page: Number.isFinite(lastPage) ? lastPage : 1,
    },
  }
}

export const listNotifications = async (page = 1): Promise<NotificationPage> => {
  try {
    const response = await api.get<unknown>(`/my-notifications?page=${page}`)
    return normalizeNotificationPage(response.data)
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const getNotificationsUnreadCount = async (): Promise<NotificationsUnreadCountResponse> => {
  try {
    const response = await api.get<NotificationsUnreadCountResponse>('/notifications/unread-count')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const markNotificationAsRead = async (
  notificationId: number | string,
): Promise<NotificationActionResponse> => {
  try {
    const response = await api.put<NotificationActionResponse>(
      `/notifications/${notificationId}/read`,
    )
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const markAllNotificationsAsRead = async (): Promise<NotificationActionResponse> => {
  try {
    const response = await api.put<NotificationActionResponse>('/notifications/read-all')
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const registerFcmToken = async (fcmToken: string): Promise<NotificationActionResponse> => {
  try {
    const response = await api.post<NotificationActionResponse>('/update-fcm-token', {
      fcm_token: fcmToken,
    })
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export default api
