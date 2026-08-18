import type {
  AddGroupMembersPayload,
  ChatActionResponse,
  ChatListResponse,
  CreateChatResponse,
  CreateGroupChatPayload,
  CreatePersonalChatPayload,
  MessagesQuery,
  MessagesResponse,
  SendMessagePayload,
  SendMessageResponse,
  UpdateGroupPayload,
} from '@/types/chat'
import type { AxiosResponse } from 'axios'
import api, { handleAxiosError } from '@/api'

async function unwrap<T> (request: Promise<AxiosResponse<T>>): Promise<T> {
  try {
    const response = await request
    return response.data
  } catch (error) {
    return handleAxiosError(error)
  }
}

export const chatApi = {
  getChats: (): Promise<ChatListResponse> =>
    unwrap(api.get<ChatListResponse>('/chats')),

  getPersonalChats: (): Promise<ChatListResponse> =>
    unwrap(api.get<ChatListResponse>('/chats/personal')),

  getGroupChats: (): Promise<ChatListResponse> =>
    unwrap(api.get<ChatListResponse>('/chats/groups')),

  createPersonalChat: (payload: CreatePersonalChatPayload): Promise<CreateChatResponse> =>
    unwrap(api.post<CreateChatResponse>('/chats', {
      type: 'personal',
      ...payload,
    })),

  createGroupChat: (payload: CreateGroupChatPayload): Promise<CreateChatResponse> =>
    unwrap(api.post<CreateChatResponse>('/chats', {
      type: 'group',
      ...payload,
    })),

  getMessages: (
    chatId: number,
    query: MessagesQuery = {},
  ): Promise<MessagesResponse> =>
    unwrap(api.get<MessagesResponse>(`/chats/${chatId}/messages`, {
      params: query,
    })),

  sendMessage: (
    chatId: number,
    payload: SendMessagePayload,
  ): Promise<SendMessageResponse> =>
    unwrap(api.post<SendMessageResponse>(`/chats/${chatId}/messages`, payload)),

  markAsRead: (chatId: number): Promise<ChatActionResponse> =>
    unwrap(api.put<ChatActionResponse>(`/chats/${chatId}/read`)),

  markAsReceived: (chatId: number): Promise<ChatActionResponse> =>
    unwrap(api.put<ChatActionResponse>(`/chats/${chatId}/received`)),

  startTyping: (chatId: number): Promise<ChatActionResponse> =>
    unwrap(api.post<ChatActionResponse>(`/chats/${chatId}/typing`)),

  stopTyping: (chatId: number): Promise<ChatActionResponse> =>
    unwrap(api.post<ChatActionResponse>(`/chats/${chatId}/stop-typing`)),

  updateGroupName: (
    chatId: number,
    payload: UpdateGroupPayload,
  ): Promise<ChatActionResponse> =>
    unwrap(api.put<ChatActionResponse>(`/chats/${chatId}`, payload)),

  addGroupMembers: (
    chatId: number,
    payload: AddGroupMembersPayload,
  ): Promise<ChatActionResponse> =>
    unwrap(api.post<ChatActionResponse>(`/chats/${chatId}/members`, payload)),

  removeGroupMember: (
    chatId: number,
    userId: number,
  ): Promise<ChatActionResponse> =>
    unwrap(api.delete<ChatActionResponse>(`/chats/${chatId}/members/${userId}`)),

  leaveGroup: (chatId: number): Promise<ChatActionResponse> =>
    unwrap(api.post<ChatActionResponse>(`/chats/${chatId}/leave`)),
}

export default chatApi
