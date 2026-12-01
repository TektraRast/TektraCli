import { api } from './api'
import { fetchAllPages, parsePageResponse, type PageResponse } from '../types/pagination'

export type TipoOperacaoMovimentacao = 'VENDIDO' | 'COMODATO'
export type EventoMovimentacao = 'INSTALACAO' | 'MANUTENCAO' | 'RETIRADA' | 'TRANSFERENCIA'
export type TipoContratoMovimentacao = 'PADRAO' | 'CUSTOMIZADO'

export interface MovimentacaoResponse {
  id: number
  rastreadorId: string
  tipoOperacao: TipoOperacaoMovimentacao
  evento: EventoMovimentacao
  cliente: string
  veiculo: string | null
  placa: string | null
  instaladorId: string | null
  instaladorNome: string | null
  kitId: number | null
  kitNome: string | null
  responsavel: string
  observacoes: string | null
  dataOperacao: string
  tipoContrato: TipoContratoMovimentacao | null
  duracaoMeses: number | null
  dataInicioContrato: string | null
  dataFimContrato: string | null
  equipamentoRecuperado: boolean | null
  estadoEquipamento: string | null
  acessoriosDevolvidos: string | null
  agendamentoId: number | null
  pagamentoInstaladorRealizado?: boolean
  pagamentoInstaladorEm?: string | null
  pagamentoInstaladorPor?: string | null
  createdBy?: string | null
  updatedBy?: string | null
}

export interface NovaMovimentacaoRequest {
  rastreadorId: string
  tipoOperacao: TipoOperacaoMovimentacao
  evento: EventoMovimentacao
  cliente: string
  veiculo?: string
  placa?: string
  instaladorId?: string
  kitId?: number | null
  responsavel?: string
  observacoes?: string | null
  tipoContrato?: TipoContratoMovimentacao | null
  duracaoMeses?: number | null
  dataInicioContrato?: string | null
  dataFimContrato?: string | null
  equipamentoRecuperado?: boolean | null
  estadoEquipamento?: string | null
  acessoriosDevolvidos?: string | null
  agendamentoId?: number | null
  acessoriosIds?: number[]
}

export interface FiltrosMovimentacao {
  dataInicio?: string
  dataFim?: string
  tipoOperacao?: string
  evento?: string
  rastreadorId?: string
  cliente?: string
}

export interface ListarMovimentacoesPaginadoParams extends FiltrosMovimentacao {
  page?: number
  size?: number
  sort?: string
}

function buildMovimentacaoParams(filtros?: FiltrosMovimentacao, page?: number, size?: number, sort?: string) {
  const params: Record<string, string | number> = {}
  if (filtros?.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros?.dataFim) params.dataFim = filtros.dataFim
  if (filtros?.tipoOperacao) params.tipoOperacao = filtros.tipoOperacao
  if (filtros?.evento) params.evento = filtros.evento
  if (filtros?.rastreadorId) params.rastreadorId = filtros.rastreadorId
  if (filtros?.cliente) params.cliente = filtros.cliente
  if (page !== undefined) params.page = page
  if (size !== undefined) params.size = size
  if (sort) params.sort = sort
  return params
}

export async function listarMovimentacoesPaginado(
  params: ListarMovimentacoesPaginadoParams = {},
): Promise<PageResponse<MovimentacaoResponse>> {
  const { page = 0, size = 20, sort = 'dataOperacao,desc', ...filtros } = params
  const { data } = await api.get<unknown>('/movimentacoes', {
    params: buildMovimentacaoParams(filtros, page, size, sort),
  })
  return parsePageResponse<MovimentacaoResponse>(data)
}

/** Carrega todas as páginas — uso em formulários e dashboard. */
export async function listarMovimentacoes(filtros?: FiltrosMovimentacao): Promise<MovimentacaoResponse[]> {
  return fetchAllPages(
    (page, size) => listarMovimentacoesPaginado({ ...filtros, page, size, sort: 'dataOperacao,desc' }),
    500,
  )
}

export async function buscarMovimentacaoPorId(id: number): Promise<MovimentacaoResponse> {
  const { data } = await api.get<MovimentacaoResponse>(`/movimentacoes/${id}`)
  return data
}

export async function criarMovimentacao(payload: NovaMovimentacaoRequest): Promise<MovimentacaoResponse> {
  const { data } = await api.post<MovimentacaoResponse>('/movimentacoes', payload)
  return data
}

export async function atualizarMovimentacao(
  id: number,
  payload: NovaMovimentacaoRequest,
): Promise<MovimentacaoResponse> {
  const { data } = await api.put<MovimentacaoResponse>(`/movimentacoes/${id}`, payload)
  return data
}

export async function excluirMovimentacao(id: number): Promise<void> {
  await api.delete(`/movimentacoes/${id}`)
}

export async function registrarPagamentoInstalador(
  id: number,
  realizado: boolean,
): Promise<MovimentacaoResponse> {
  const { data } = await api.patch<MovimentacaoResponse>(`/movimentacoes/${id}/pagamento-instalador`, {
    realizado,
  })
  return data
}
