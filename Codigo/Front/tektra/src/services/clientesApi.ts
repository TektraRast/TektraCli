import { api } from './api'
import { parsePageResponse, type PageResponse } from '../types/pagination'
import type { ICliente, ICriarClienteRequest, IAtualizarClienteRequest } from '../types/clientes'

export interface FiltrosCliente {
  busca?: string
  ativo?: boolean
}

export interface ListarClientesPaginadoParams extends FiltrosCliente {
  page?: number
  size?: number
  sort?: string
}

export interface ClienteMetricas {
  total: number
  ativos: number
  inativos: number
  comEmail: number
}

function buildClienteParams(filtros?: FiltrosCliente, page?: number, size?: number, sort?: string) {
  const params: Record<string, string | number | boolean> = {}
  if (filtros?.busca) params.busca = filtros.busca
  if (filtros?.ativo !== undefined) params.ativo = filtros.ativo
  if (page !== undefined) params.page = page
  if (size !== undefined) params.size = size
  if (sort) params.sort = sort
  return params
}

export async function listarClientesPaginado(
  params: ListarClientesPaginadoParams = {},
): Promise<PageResponse<ICliente>> {
  const { page = 0, size = 20, sort = 'updatedAt,desc', ...filtros } = params
  const { data } = await api.get<unknown>('/api/clientes', {
    params: buildClienteParams(filtros, page, size, sort),
  })
  return parsePageResponse<ICliente>(data)
}

export async function buscarMetricasClientes(busca?: string): Promise<ClienteMetricas> {
  const params: Record<string, string> = {}
  if (busca?.trim()) params.busca = busca.trim()
  const { data } = await api.get<ClienteMetricas>('/api/clientes/metricas', { params })
  return data
}

/** @deprecated Prefira listarClientesPaginado na listagem. */
export async function listarClientes(): Promise<ICliente[]> {
  const page = await listarClientesPaginado({ page: 0, size: 500, sort: 'updatedAt,desc' })
  return page.content
}

export async function listarClientesAtivos(): Promise<ICliente[]> {
  const { data } = await api.get<ICliente[]>('/api/clientes/ativos')
  return data
}

export async function buscarClientePorId(id: string): Promise<ICliente> {
  const { data } = await api.get<ICliente>(`/api/clientes/${id}`)
  return data
}

export async function criarCliente(payload: ICriarClienteRequest): Promise<ICliente> {
  const { data } = await api.post<ICliente>('/api/clientes', payload)
  return data
}

export async function atualizarCliente(id: string, payload: IAtualizarClienteRequest): Promise<ICliente> {
  const { data } = await api.put<ICliente>(`/api/clientes/${id}`, payload)
  return data
}

export async function desativarCliente(id: string): Promise<void> {
  await api.delete(`/api/clientes/${id}`)
}
