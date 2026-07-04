import axios, { AxiosError } from 'axios'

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
  created_at: string
  updated_at: string
  user_full_name: string
  user_email: string
  category_name: string
  unit_name: string
  serving_type_name: string
  requested: boolean
  isOwner: boolean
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
  email_verified_at: string | null
  created_at: string
  updated_at: string
}

export interface Complaint {
  id: number
  serving_id: number
  complainant_id: number
  accused_user_id: number
  reason: string
  description: string
  status: string
  admin_note: string | null
  attachment_path: string | null
  attachment_name: string | null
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
  status: string
  admin_note: string | null
}

export interface UpdateComplaintStatusResponse {
  success: boolean
  data: Partial<Complaint>
  message?: string
}

const baseUrl = 'http://ali.ba-tech.tech/api'

const api = axios.create({
  baseURL: baseUrl,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  withCredentials: false,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  // لا تبعت Authorization مع تسجيل الدخول
  const isLoginRequest = config.url?.includes('/auth/login')

  if (token && !isLoginRequest) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

const handleAxiosError = (error: unknown): never => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string
      errors?: Record<string, string[]>
    }>

    const message =
      axiosError.response?.data?.message ||
      axiosError.message ||
      'فشل الاتصال بالخادم.'

    throw new Error(message)
  }

  throw new Error('حدث خطأ غير معروف أثناء الاتصال.')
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

export const getComplaints = async (): Promise<ComplaintsResponse> => {
  try {
    const response = await api.get<ComplaintsResponse>('/admin/complaints')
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

export default api
