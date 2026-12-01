import { api } from './api'
import type { Ocorrencia, ResolverOcorrenciaResponse } from '../types/ocorrencia'

export async function listarOcorrencias() {
  const response = await api.get<Ocorrencia[]>('/ocorrencias')
  return response.data
}

export type CriarOcorrenciaPayload = {
  veiculoPlaca?: string | null
  responsavel: string
  instalador?: string | null
  tipo: Ocorrencia['tipo']
  status: Ocorrencia['status']
  rastreadorId?: string | null
}

export type ResponsavelOcorrenciaOption = {
  id: string
  nome: string
  tipo: 'FUNCIONARIO' | 'CLIENTE'
}

export async function listarResponsaveisOcorrencia(): Promise<ResponsavelOcorrenciaOption[]> {
  const response = await api.get<ResponsavelOcorrenciaOption[]>('/ocorrencias/responsaveis')
  return response.data
}

export async function criarOcorrencia(data: CriarOcorrenciaPayload) {
  const response = await api.post<Ocorrencia>('/ocorrencias', data)
  return response.data
}

export async function atualizarOcorrencia(
  id: number,
  data: Omit<Ocorrencia, 'id' | 'data' | 'equipamentoRecuperado' | 'rastreadorId' | 'movimentacaoId'>,
) {
  const response = await api.put<Ocorrencia>(`/ocorrencias/${id}`, data)
  return response.data
}

export async function resolverOcorrencia(
  id: number,
  equipamentoRecuperado?: boolean,
) {
  const response = await api.post<ResolverOcorrenciaResponse>(`/ocorrencias/${id}/resolver`, {
    equipamentoRecuperado,
  })
  return response.data
}

export async function marcarEquipamentoRecuperadoOcorrencia(id: number) {
  const response = await api.post<ResolverOcorrenciaResponse>(
    `/ocorrencias/${id}/marcar-equipamento-recuperado`,
  )
  return response.data
}

export async function excluirOcorrencia(id: number) {
  await api.delete(`/ocorrencias/${id}`)
}
