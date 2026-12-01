import { api } from './api'
import { fetchAllPages, parsePageResponse, type PageResponse } from '../types/pagination'

export type StatusRastreador =
  | 'DISPONIVEL'
  | 'EM_USO'
  | 'EM_MANUTENCAO'
  | 'PRECISA_MANUTENCAO'
  | 'DANIFICADO'
  | 'AGUARDANDO_RETIRADA'
  | 'RETIRADA_AGENDADA'
  | 'CONTRATO_VENCIDO'
  | 'NAO_RECUPERADO'

export type RastreadorRequest = {
  id: string
  marca: string
  modelo: string
  dataEntrada: string
  configurado: string
  observacao: string
  status?: StatusRastreador | null
  updatedBy?: string | null
}

export type AcessorioDetalhe = {
  id: number
  categoria: string | null
  tipo: string | null
  identificador: string | null
  nome: string | null
  marca: string | null
  modelo: string | null
  operadora: string | null
  numeroTelefone: string | null
  iccid: string | null
  observacao: string | null
  status?: string | null
  rastreadorVinculado?: string | null
}

export interface FiltrosRastreador {
  status?: StatusRastreador
  buscaId?: string
  marca?: string
  modelo?: string
  configurado?: string
}

export interface ListarRastreadoresPaginadoParams extends FiltrosRastreador {
  page?: number
  size?: number
  sort?: string
}

function buildRastreadorParams(
  filtros?: FiltrosRastreador,
  page?: number,
  size?: number,
  sort?: string,
) {
  const params: Record<string, string | number> = {}
  if (filtros?.status) params.status = filtros.status
  if (filtros?.buscaId) params.buscaId = filtros.buscaId
  if (filtros?.marca) params.marca = filtros.marca
  if (filtros?.modelo) params.modelo = filtros.modelo
  if (filtros?.configurado) params.configurado = filtros.configurado
  if (page !== undefined) params.page = page
  if (size !== undefined) params.size = size
  if (sort) params.sort = sort
  return params
}

export async function listarRastreadoresPaginado(
  params: ListarRastreadoresPaginadoParams = {},
): Promise<PageResponse<RastreadorRequest>> {
  const { page = 0, size = 20, sort = 'updatedAt,desc', ...filtros } = params
  const { data } = await api.get<unknown>('/rastreadores', {
    params: buildRastreadorParams(filtros, page, size, sort),
  })
  return parsePageResponse<RastreadorRequest>(data)
}

/** Carrega todas as páginas — uso em formulários e dashboard. */
export async function listarRastreadores(status?: StatusRastreador): Promise<RastreadorRequest[]> {
  const filtros: FiltrosRastreador = status ? { status } : {}
  return fetchAllPages(
    (page, size) => listarRastreadoresPaginado({ ...filtros, page, size, sort: 'updatedAt,desc' }),
    500,
  )
}

export async function buscarRastreadorPorId(id: string) {
  const { data } = await api.get<RastreadorRequest>(`/rastreadores/${id}`)
  return data
}

export async function listarAcessoriosRastreador(id: string): Promise<AcessorioDetalhe[]> {
  const { data } = await api.get<AcessorioDetalhe[]>(`/rastreadores/${id}/acessorios`)
  return Array.isArray(data) ? data : []
}

export async function criarRastreador(payload: RastreadorRequest) {
  const { data } = await api.post<RastreadorRequest>('/rastreadores', payload)
  return data
}

export async function atualizarRastreador(id: string, payload: RastreadorRequest) {
  const { data } = await api.put<RastreadorRequest>(`/rastreadores/${id}`, payload)
  return data
}

export async function excluirRastreador(id: string) {
  await api.delete(`/rastreadores/${id}`)
}

export async function encerrarContratoRastreador(id: string) {
  const { data } = await api.post<{ mensagem: string; status: string }>(
    `/rastreadores/${id}/encerrar-contrato`,
  )
  return data
}

export async function renovarContratoRastreador(id: string, duracaoMeses: number) {
  const { data } = await api.post<{
    mensagem: string
    status: string
    dataFimContrato: string
    duracaoMeses: number
  }>(`/rastreadores/${id}/renovar-contrato`, { duracaoMeses })
  return data
}

export async function finalizarManutencaoRastreador(id: string) {
  const { data } = await api.post<{ mensagem: string; status: string }>(
    `/rastreadores/${id}/finalizar-manutencao`,
  )
  return data
}

export async function marcarRastreadorConsertado(id: string) {
  const { data } = await api.post<{ mensagem: string; status: string }>(
    `/rastreadores/${id}/marcar-consertado`,
  )
  return data
}

export type AgendamentoRetiradaAtivo = {
  id: number
  rastreadorId: string | null
  instaladorId: string | null
  instaladorNome: string | null
  cliente: string
  tipoAgendamento: string
  status: string
  dataAgendamento: string
  horarioInicio: string
  observacoes: string | null
}

export async function buscarAgendamentoRetiradaAtivo(rastreadorId: string): Promise<AgendamentoRetiradaAtivo | null> {
  try {
    const { data } = await api.get<AgendamentoRetiradaAtivo>(`/rastreadores/${rastreadorId}/agendamento-retirada`)
    return data
  } catch {
    return null
  }
}
