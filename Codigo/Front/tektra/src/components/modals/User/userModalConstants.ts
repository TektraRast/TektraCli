import type { AppSelectOption } from '../../AppSelect/AppSelect'
import type { UserRole } from '../../../types/users'

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  USER: 'Funcionário',
}

export const ROLE_OPTIONS: AppSelectOption[] = [
  { value: 'ADMIN', label: ROLE_LABELS.ADMIN },
  { value: 'USER', label: ROLE_LABELS.USER },
]

export const userModalSelectSx = {
  width: '100%',
  minWidth: 0,
} as const
