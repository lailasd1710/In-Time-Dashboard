export type ChatType = 'personal' | 'group'

export interface ChatUser {
  id: number
  full_name: string
  profile_picture: string | null
  email?: string
  role?: string
}

export interface MessageSender {
  id: number
  full_name: string
  profile_picture: string | null
}

export interface ChatMessage {
  id: number
  chat_id: number
  sender_id: number
  content: string
  created_at: string
  updated_at?: string
  sender: MessageSender
  my_received_at?: string | null
  my_read_at?: string | null
  total_recipients?: number
  received_count?: number
  read_count?: number
}

export interface Chat {
  id: number
  type: ChatType
  name: string | null
  created_by: number | null
  last_message_at: string | null
  unread_count: number
  otherUser?: ChatUser | null
  users: ChatUser[]
  last_message?: ChatMessage | null
  created_at?: string
  updated_at?: string
}

export interface ChatListResponse {
  success: boolean
  data: Chat[]
  message?: string
}

export interface MessagesResponse {
  success: boolean
  has_more: boolean
  data: ChatMessage[]
  message?: string
}

export interface NewMessageEvent {
  id: number
  chat_id: number
  chat_type: ChatType
  chat_name: string
  sender_id: number
  content: string
  created_at: string
  sender: MessageSender
}

export interface MessagesReadEvent {
  message_ids: number[]
  user_id: number
  read_at: string
}

export interface MessagesDeliveredEvent {
  message_ids: number[]
  user_id: number
  received_at: string
}

export interface TypingEvent {
  chat_id: number
  user_id: number
  user_name: string
  is_typing: boolean
}

interface GroupCreatedEvent {
  chat_id: number
  type: 'group_created'
  data: {
    chat_id: number
    name: string
    type: 'group'
    created_by: number
    member_ids: number[]
  }
}

interface GroupUpdatedEvent {
  chat_id: number
  type: 'group_updated'
  data: {
    name: string
  }
}

interface MemberAddedEvent {
  chat_id: number
  type: 'member_added'
  data: {
    added_user_ids: number[]
    added_by: number
  }
}

interface MemberRemovedEvent {
  chat_id: number
  type: 'member_removed'
  data: {
    removed_user_id: number
    removed_by: number
  }
}

interface MemberLeftEvent {
  chat_id: number
  type: 'member_left'
  data: {
    left_user_id: number
  }
}

export type ChatUpdatedEvent
  = GroupCreatedEvent
    | GroupUpdatedEvent
    | MemberAddedEvent
    | MemberRemovedEvent
    | MemberLeftEvent

export interface MessagesQuery {
  before?: number
  after?: number
}

export interface CreatePersonalChatPayload {
  receiver_id: number
  content: string
}

export interface CreateGroupChatPayload {
  name: string
  member_ids: number[]
}

export interface CreateChatResponse {
  success: boolean
  data: {
    chat: Chat
    message?: ChatMessage
  }
  message?: string
}

export interface SendMessagePayload {
  content: string
}

export interface SendMessageResponse {
  success: boolean
  data: {
    message: ChatMessage
    recipient_ids: number[]
  }
  message?: string
}

export interface ChatActionResponse {
  success: boolean
  message?: string
  data?: Chat
}

export interface UpdateGroupPayload {
  name: string
}

export interface AddGroupMembersPayload {
  user_ids: number[]
}
