import type { AppSelectOption } from '../components/AppSelect/AppSelect'

export type TipoOcorrenciaItem = {
  id: number
  nome: string
}

export function formatarLabelTipoOcorrencia(codigo: string): string {
  if (!codigo.trim()) return ''
  return codigo
    .split('_')
    .map((palavra) => {
      const lower = palavra.toLowerCase()
      if (lower === 'nao') return 'Não'
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join(' ')
}

export function normalizarNomeTipoOcorrencia(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
}

export function montarOpcoesTipoOcorrencia(
  tipos: TipoOcorrenciaItem[],
  placeholder = 'Selecione o tipo',
): AppSelectOption[] {
  return [
    { value: '', label: placeholder },
    ...tipos.map((tipo) => ({
      value: tipo.nome,
      label: formatarLabelTipoOcorrencia(tipo.nome),
    })),
  ]
}

export function montarOpcoesFiltroTipoOcorrencia(tipos: TipoOcorrenciaItem[]): AppSelectOption[] {
  return [
    { value: '', label: 'Tipo' },
    ...tipos.map((tipo) => ({
      value: tipo.nome,
      label: formatarLabelTipoOcorrencia(tipo.nome),
    })),
  ]
}
