import { api } from './api'
import type { ICreateUserRequest, IUpdateUserRequest, IUser } from '../types/users'

function extractPermissoesTela(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string')
  }
  return []
}

function normalizeUser(raw: IUser & Record<string, unknown>): IUser {
  const permissoesTela = extractPermissoesTela(
    raw.permissoesTela ?? raw.permissoes_tela ?? raw.screenPermissions,
  )

  return {
    ...raw,
    id: String(raw.id),
    email: raw.email ?? (typeof raw.login === 'string' ? raw.login : ''),
    permissoesTela,
  }
}

export async function buscarPerfilUsuarioAtual(): Promise<IUser> {
  const response = await api.get<IUser & Record<string, unknown>>('/api/users/me')
  return normalizeUser(response.data)
}

export async function listarUsuarios(): Promise<IUser[]> {
  const response = await api.get<(IUser & Record<string, unknown>)[]>('/api/users')
  return response.data.map(normalizeUser)
}

export async function buscarUsuarioPorId(id: string): Promise<IUser> {
  const response = await api.get<IUser & Record<string, unknown>>(`/api/users/${id}`)
  return normalizeUser(response.data)
}

export async function criarUsuario(data: ICreateUserRequest): Promise<IUser> {
  const response = await api.post<IUser & Record<string, unknown>>('/api/users', data)
  return normalizeUser(response.data)
}

export async function atualizarUsuario(id: string, data: IUpdateUserRequest): Promise<IUser> {
  const response = await api.put<IUser & Record<string, unknown>>(`/api/users/${id}`, data)
  return normalizeUser(response.data)
}

export async function excluirUsuario(id: string): Promise<void> {
  await api.delete(`/api/users/${id}`)
}

export async function resetSenhaUsuario(id: string, newPassword: string): Promise<void> {
  await api.patch(`/api/users/${id}/password/reset`, { newPassword })
}

export async function alterarPropriaSenha(currentPassword: string, newPassword: string): Promise<void> {
  await api.patch('/api/users/me/password', { currentPassword, newPassword })
}
