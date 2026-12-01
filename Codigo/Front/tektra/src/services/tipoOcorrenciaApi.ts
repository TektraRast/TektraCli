import { api } from './api'
import type { TipoOcorrenciaItem } from '../utils/ocorrenciaTipo'

export async function listarTiposOcorrencia(): Promise<TipoOcorrenciaItem[]> {
  const response = await api.get<TipoOcorrenciaItem[]>('/tipos-ocorrencia')
  return response.data
}

export async function criarTipoOcorrencia(nome: string): Promise<TipoOcorrenciaItem> {
  const response = await api.post<TipoOcorrenciaItem>('/tipos-ocorrencia', { nome })
  return response.data
}
