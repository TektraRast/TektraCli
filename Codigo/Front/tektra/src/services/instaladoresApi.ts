import { api } from './api'
import type { IAtualizarInstaladorRequest, ICriarInstaladorRequest, IInstalador } from '../types/instaladores'

export async function listarInstaladores(): Promise<IInstalador[]> {
  const response = await api.get<IInstalador[]>('/api/instaladores')
  return response.data
}

export async function listarInstaladoresAtivos(): Promise<IInstalador[]> {
  const response = await api.get<IInstalador[]>('/api/instaladores/ativos')
  return response.data
}

export async function buscarInstaladorPorId(id: string): Promise<IInstalador> {
  const response = await api.get<IInstalador>(`/api/instaladores/${id}`)
  return response.data
}

export async function criarInstalador(data: ICriarInstaladorRequest): Promise<IInstalador> {
  const response = await api.post<IInstalador>('/api/instaladores', data)
  return response.data
}

export async function atualizarInstalador(id: string, data: IAtualizarInstaladorRequest): Promise<IInstalador> {
  const response = await api.put<IInstalador>(`/api/instaladores/${id}`, data)
  return response.data
}

export async function desativarInstalador(id: string): Promise<void> {
  await api.delete(`/api/instaladores/${id}`)
}

export interface EstatisticasInstalador {
  totalMovimentacoes: number
  instalacoes: number
  manutencoes: number
  retiradas: number
  ocorrencias: {
    total: number
    abertas: number
  }
}
