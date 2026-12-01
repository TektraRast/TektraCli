import { api } from './api'

export type AgendamentoResponse = {
  id: number
  rastreadorId: string | null
  acessorioId: number | null
  acessorioIds: number[]
  kitId: number | null
  equipamentoTipo: string | null
  equipamentoNome: string | null
  instaladorId: string
  instaladorNome: string | null
  instaladorCidade: string | null
  cliente: string
  tipoAgendamento: string
  status: string
  dataAgendamento: string
  horarioInicio: string
  observacoes: string | null
  criadoPorId: string | null
  criadoPorNome: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type AgendamentoRequest = {
  rastreadorId?: string | null
  acessorioId?: number | null
  acessorioIds?: number[]
  kitId?: number | null
  instaladorId: string
  cliente: string
  tipoAgendamento: string
  dataAgendamento: string
  horarioInicio: string
  status?: string
  observacoes?: string | null
}

export async function listarAgendamentos(): Promise<AgendamentoResponse[]> {
  const { data } = await api.get<AgendamentoResponse[]>('/agendamentos')
  return Array.isArray(data) ? data : []
}

export async function buscarAgendamento(id: number): Promise<AgendamentoResponse> {
  const { data } = await api.get<AgendamentoResponse>(`/agendamentos/${id}`)
  return data
}

export async function criarAgendamento(payload: AgendamentoRequest): Promise<AgendamentoResponse> {
  const { data } = await api.post<AgendamentoResponse>('/agendamentos', payload)
  return data
}

export async function atualizarAgendamento(
  id: number,
  payload: AgendamentoRequest,
): Promise<AgendamentoResponse> {
  const { data } = await api.put<AgendamentoResponse>(`/agendamentos/${id}`, payload)
  return data
}

export async function excluirAgendamento(id: number): Promise<void> {
  await api.delete(`/agendamentos/${id}`)
}

export async function atualizarStatusAgendamento(
  id: number,
  status: string,
): Promise<AgendamentoResponse> {
  const { data } = await api.patch<AgendamentoResponse>(`/agendamentos/${id}/status`, { status })
  return data
}
