import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import type { IUser } from '../types/users'
import { buscarPerfilUsuarioAtual } from '../services/usersApi'
import {
  getPermissionForPath,
  userCanAccessPath,
  userHasScreenPermission,
  type ScreenPermissionKey,
} from '../config/screenPermissions'

type AuthContextValue = {
  user: IUser | null
  loading: boolean
  refreshUser: () => Promise<void>
  isAdmin: boolean
  hasPermission: (key: ScreenPermissionKey) => boolean
  canAccessPath: (pathname: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider() {
  const [user, setUser] = useState<IUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const profile = await buscarPerfilUsuarioAtual()
      setUser(profile)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const isAdmin = user?.role === 'ADMIN'

  const value = useMemo<AuthContextValue>(() => {
    const permissoes = user?.permissoesTela
    const role = user?.role ?? 'USER'
    return {
      user,
      loading,
      refreshUser,
      isAdmin: role === 'ADMIN',
      hasPermission: (key: ScreenPermissionKey) => userHasScreenPermission(permissoes, role, key),
      canAccessPath: (pathname: string) => userCanAccessPath(pathname, permissoes, role),
    }
  }, [user, loading, refreshUser, isAdmin])

  return (
    <AuthContext.Provider value={value}>
      <Outlet />
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider')
  }
  return ctx
}

export function useRequiredPermission(pathname: string): ScreenPermissionKey | null {
  return getPermissionForPath(pathname)
}
