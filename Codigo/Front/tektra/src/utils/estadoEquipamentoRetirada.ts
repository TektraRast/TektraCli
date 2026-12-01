export type EstadoEquipamentoRetirada = 'BOM_ESTADO' | 'PRECISA_MANUTENCAO' | 'DANIFICADO'

export const ESTADOS_EQUIPAMENTO_RETIRADA: Array<{ value: EstadoEquipamentoRetirada; label: string }> = [
  { value: 'BOM_ESTADO', label: 'Bom estado' },
  { value: 'PRECISA_MANUTENCAO', label: 'Precisa de manutenção' },
  { value: 'DANIFICADO', label: 'Danificado - cliente vai ser responsabilizado' },
]

export const ESTADO_EQUIPAMENTO_RETIRADA_LABEL: Record<EstadoEquipamentoRetirada, string> = {
  BOM_ESTADO: 'Bom estado',
  PRECISA_MANUTENCAO: 'Precisa de manutenção',
  DANIFICADO: 'Danificado - cliente responsabilizado',
}

export function isEstadoEquipamentoRetirada(valor: string | null | undefined): valor is EstadoEquipamentoRetirada {
  return valor === 'BOM_ESTADO' || valor === 'PRECISA_MANUTENCAO' || valor === 'DANIFICADO'
}
