import type { RouteLocationRaw } from 'vue-router'
import type { NotificationItem } from '@/api'

const toPositiveInteger = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()

    if (!trimmed || !/^\d+$/.test(trimmed)) {
      return null
    }

    const parsed = Number(trimmed)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  }

  return null
}

const normalizeNotificationData = (input: NotificationItem['data']): Record<string, unknown> | null => {
  if (!input) {
    return null
  }

  if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null
    } catch {
      return null
    }
  }

  if (typeof input === 'object' && !Array.isArray(input)) {
    return input as Record<string, unknown>
  }

  return null
}

const getRouteId = (data: Record<string, unknown> | null, key: string): number | null => {
  if (!data || typeof data !== 'object') {
    return null
  }

  return toPositiveInteger(data[key])
}

export const resolveNotificationRoute = (
  notification: NotificationItem,
): RouteLocationRaw | null => {
  const data = normalizeNotificationData(notification.data)

  const complaintId = getRouteId(data, 'complaint_id')
  if (complaintId !== null) {
    return {
      name: 'ComplaintDetails',
      params: { id: complaintId },
    }
  }

  const requestId = getRouteId(data, 'request_id')
    ?? getRouteId(data, 'serving_request_id')
  if (requestId !== null) {
    return {
      name: 'PendingVolunteerServices',
    }
  }

  const servingId = getRouteId(data, 'serving_id')
  if (servingId !== null) {
    return {
      name: 'ServiceDetails',
      params: { id: servingId },
    }
  }

  const userId = getRouteId(data, 'user_id')
  const chatId = getRouteId(data, 'chat_id')
  if (chatId !== null) {
    const messageId = getRouteId(data, 'message_id')

    return {
      name: 'Chats',
      query: {
        chat: String(chatId),
        ...(messageId === null ? {} : { message: String(messageId) }),
      },
    }
  }

  if (userId !== null) {
    return {
      name: 'UserProfile',
      params: { id: userId },
    }
  }

  return null
}
