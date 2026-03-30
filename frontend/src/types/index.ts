export interface ApiResponse<T = any> {
  success: boolean
  data: T
  error?: string
  message?: string
}

export interface Department {
  id: number
  code: string
  name: string
  category?: string
  display_order?: number
}

export interface DepartmentPermission {
  [departmentId: string]: Record<string, boolean>
}

export interface PrimaryAssistant {
  id: string
  name: string
  description?: string
  display_order?: number
}

export interface SecondaryAssistant {
  id: string
  primary_assistant_id: string
  name: string
  description?: string
  url?: string
  mode?: 'embed' | 'chat'
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  api_url?: string
  api_key?: string
  user_identifier?: string
  conversation_id?: string
  display_order?: number
  last_sync_time?: string
  sync_status?: 'idle' | 'pending' | 'success' | 'failed'
  sync_error?: string
  has_api_key?: boolean
  api_key_mask?: string
}

export interface User {
  id: string
  username: string
  displayName: string
  department?: string
  role?: string
  status?: 'active' | 'disabled'
  createdAt?: string
  updatedAt?: string
}

export interface LoginLog {
  id: string
  username: string
  ip: string
  userAgent?: string
  success: boolean
  createdAt: string
}

export interface ConversationLog {
  id: string
  user: string
  assistant: string
  platform: string
  message: string
  response: string
  createdAt: string
}
