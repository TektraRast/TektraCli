export type UserRole = 'ADMIN' | 'USER'

/** Texto de perfil na sidebar / tabelas. */
export function userRoleLabel(role: UserRole): string {
  return role === 'ADMIN' ? 'Administrador' : 'Funcionário'
}

export interface IUser {
  id: string
  name: string
  email: string
  telefone: string | null
  createdAt: string
  role: UserRole
  permissoesTela: string[]
}

export interface ICreateUserRequest {
  login: string
  name: string
  password: string
  telefone?: string
  role: UserRole
  permissoesTela?: string[]
}

export interface IUpdateUserRequest {
  name: string
  telefone?: string
  role: UserRole
  permissoesTela?: string[]
}

