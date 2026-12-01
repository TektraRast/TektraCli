import { api } from './api'

export type AiConfigResponse = {
  configured: boolean
  provider: string
  model: string
  updatedAt: string | null
}

export type ChatSessionResponse = {
  id: string
  title: string
  messageCount: number
  createdAt: string
  updatedAt: string
}

export type ChatMessageResponse = {
  id: number
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
}

export type SendChatMessageResponse = {
  userMessageId: number
  assistantMessageId: number
  answer: string
  createdAt: string
}

const SESSION_STORAGE_KEY = 'tektra-chat-session-id'

export function getStoredSessionId(): string | null {
  return localStorage.getItem(SESSION_STORAGE_KEY)
}

export function storeSessionId(id: string) {
  localStorage.setItem(SESSION_STORAGE_KEY, id)
}

export function clearStoredSessionId() {
  localStorage.removeItem(SESSION_STORAGE_KEY)
}

export async function fetchAiConfig(): Promise<AiConfigResponse> {
  const { data } = await api.get<AiConfigResponse>('/api/chat/config')
  return data
}

export async function createChatSession(): Promise<ChatSessionResponse> {
  const { data } = await api.post<ChatSessionResponse>('/api/chat/sessions')
  return data
}

export async function fetchChatMessages(sessionId: string): Promise<ChatMessageResponse[]> {
  const { data } = await api.get<ChatMessageResponse[]>(`/api/chat/sessions/${sessionId}/messages`)
  return data
}

export async function sendChatMessage(
  sessionId: string,
  message: string,
): Promise<SendChatMessageResponse> {
  const { data } = await api.post<SendChatMessageResponse>(
    `/api/chat/sessions/${sessionId}/messages`,
    { message },
  )
  return data
}

export async function resetChatSession(sessionId: string): Promise<void> {
  await api.delete(`/api/chat/sessions/${sessionId}`)
  clearStoredSessionId()
}

export async function ensureChatSession(): Promise<string> {
  const stored = getStoredSessionId()
  if (stored) {
    try {
      await fetchChatMessages(stored)
      return stored
    } catch {
      localStorage.removeItem(SESSION_STORAGE_KEY)
    }
  }
  const session = await createChatSession()
  storeSessionId(session.id)
  return session.id
}
