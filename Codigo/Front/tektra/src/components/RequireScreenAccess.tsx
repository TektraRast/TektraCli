import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoadingRipple } from './LoadingRipple/LoadingRipple'
import { useAuth } from '../contexts/AuthContext'
import { getFirstAllowedPath } from '../config/screenPermissions'

export function RequireScreenAccess() {
  const { user, loading, canAccessPath } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingRipple active message="Carregando permissões..." />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (location.pathname === '/acesso-negado') {
    return <Outlet />
  }

  if (!canAccessPath(location.pathname)) {
    const fallback = getFirstAllowedPath(user.permissoesTela, user.role === 'ADMIN')
    if (fallback === '/acesso-negado') {
      return <Navigate to="/acesso-negado" replace />
    }
    return <Navigate to={fallback} replace />
  }

  return <Outlet />
}
