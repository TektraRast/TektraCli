import { api, extrairMensagemErroApi } from './api'

export type LoginRequest = {
  login: string
  password: string
}

export type LoginResponse = {
  token: string
}

export async function login(request: LoginRequest): Promise<LoginResponse> {
  try {
    const response = await api.post<Partial<LoginResponse>>('/auth/login', request)
    const data = response.data

    if (!data?.token || typeof data.token !== 'string') {
      throw new Error('Resposta de login inválida')
    }
    return { token: data.token }
  } catch (error) {
    const mensagemApi = extrairMensagemErroApi(error)
    throw new Error(mensagemApi ?? 'Falha ao autenticar')
  }
}
