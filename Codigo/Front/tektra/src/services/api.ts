import axios from 'axios'

// Base: VITE_API_URL no .env, senão Spring em localhost:8080
const baseUrl = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}`.replace(/\/$/, '')
  : 'http://localhost:8080'

export const api = axios.create({
  baseURL: baseUrl,
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    const value = `Bearer ${token}`
    const headers = config.headers

    if (headers && typeof (headers as any).set === 'function') {
      ;(headers as any).set('Authorization', value)
    } else {
      config.headers = {
        ...(headers as any),
        Authorization: value,
      } as any
    }
  }
  return config
})

export function extrairMensagemErroApi(error: unknown): string | null {
  const data = (error as { response?: { data?: unknown } } | undefined)?.response?.data
  if (typeof data === 'string' && data.trim()) return data.trim()
  if (data && typeof data === 'object') {
    const body = data as { mensagem?: unknown; message?: unknown; error?: unknown }
    const candidatos = [body.mensagem, body.message, body.error]
    for (const valor of candidatos) {
      if (typeof valor === 'string' && valor.trim()) return valor.trim()
    }
  }
  return null
}

export function formatarErroRequisicao(error: unknown, fallback?: string): string {
  const apiMsg = extrairMensagemErroApi(error)
  if (apiMsg) return apiMsg

  const axiosError = error as {
    code?: string
    message?: string
    response?: { status?: number }
  } | undefined

  if (axiosError?.code === 'ECONNABORTED') {
    return 'Tempo esgotado ao comunicar com o servidor. Tente atualizar a página.'
  }
  if (axiosError?.response?.status === 403) {
    return 'Acesso negado a este recurso.'
  }
  if (axiosError?.response?.status === 401) {
    return 'Sessão expirada. Faça login novamente.'
  }
  if (axiosError?.message?.includes('Network Error')) {
    return 'Não foi possível conectar ao backend. Verifique se o servidor está online.'
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim()
  }

  return fallback ?? 'Verifique se o backend está online e tente novamente.'
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    // 403 pode ser permissão negada ou regra de negócio — não deve deslogar o usuário.
    if (status === 401) {
      const hadToken = !!localStorage.getItem('token')
      localStorage.removeItem('token')
      if (hadToken && typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

