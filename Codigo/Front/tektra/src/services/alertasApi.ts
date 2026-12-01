import { api } from './api'
import type { Alerta } from '../types/alertas'

type AlertaApiResponse = Omit<Alerta, 'data'> & { data: string }

function formatarData(dataIso: string): string {
  const parsed = new Date(dataIso)
  if (Number.isNaN(parsed.getTime())) return dataIso
  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function normalizeAlerta(input: AlertaApiResponse): Alerta {
  return {
    ...input,
    subtitulo: input.subtitulo ?? '',
    rastreador: input.rastreador ?? '-',
    veiculo: input.veiculo ?? '-',
    cliente: input.cliente ?? '-',
    data: formatarData(input.data),
  }
}

export async function listarAlertas(options?: { sincronizarPacotes?: boolean }): Promise<Alerta[]> {
  const sincronizarPacotes = options?.sincronizarPacotes === true
  const response = await api.get<AlertaApiResponse[]>('/alertas', {
    params: sincronizarPacotes ? { sincronizarPacotes: true } : undefined,
  })
  return response.data.map(normalizeAlerta)
}

export async function excluirAlerta(id: number): Promise<void> {
  await api.delete(`/alertas/${id}`)
}

