import type { AppSelectOption } from '../AppSelect/AppSelect'

export const STATUS_OCORRENCIA_OPTIONS: AppSelectOption[] = [
  { value: 'EM_ANDAMENTO', label: 'Em andamento' },
  { value: 'URGENTE', label: 'Urgente' },
  { value: 'RESOLVIDO', label: 'Resolvido' },
]

export const ocorrenciaModalSelectSx = {
  width: '100%',
  minWidth: 0,
} as const
