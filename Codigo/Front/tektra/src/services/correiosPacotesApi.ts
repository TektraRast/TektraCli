import { api } from './api'
import { fetchAllPages, parsePageResponse, type PageResponse } from '../types/pagination'

/* ─── Tipos ─────────────────────────────────────────────────────────────── */

export type StatusPacote =
  | 'Pendente'
  | 'Em trânsito'
  | 'Saiu para entrega'
  | 'Entregue'
  | 'Problema'
  | 'Devolvido'

export type EventoRastreio = {
  dataHora: string
  descricao: string
  local: string
}

export type PacoteRastreio = {
  id: number
  codigo: string
  equipamento: string
  destinatario: string
  /** DD/MM/YYYY */
  dataEnvio: string
  /** DD/MM/YYYY — preenchido pela API externa */
  dataEntrega: string
  local: string
  status: StatusPacote
  ultimaAtualizacao: string
  detalhes: string
}

export type PacoteRastreioRequest = {
  codigo: string
  equipamento: string
  destinatario: string
  /** YYYY-MM-DD para o backend */
  dataEnvio: string
  detalhes: string
}

type RastreioBackendResponse = {
  status: StatusPacote
  local?: string
  dataEntrega?: string
  ultimaAtualizacao?: string
  eventos?: EventoRastreio[]
  linkDetalhes?: string
  mensagem?: string
}

/* ─── Helpers de data ────────────────────────────────────────────────────── */

/** YYYY-MM-DD (backend / ISO) → DD/MM/YYYY (front) */
function isoParaDisplay(iso: string | null | undefined): string {
  if (!iso) return ''
  const [ano, mes, dia] = String(iso).split('T')[0].split('-')
  if (!dia) return String(iso)
  return `${dia}/${mes}/${ano}`
}

/** DD/MM/YYYY (front) → YYYY-MM-DD (backend) */
export function displayParaIso(display: string): string {
  const [dia, mes, ano] = display.split('/')
  if (!ano) return display
  return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`
}

export type DadosRastreio = Pick<
  PacoteRastreio,
  'status' | 'local' | 'dataEntrega' | 'ultimaAtualizacao'
> & {
  eventos?: EventoRastreio[]
  linkDetalhes?: string
  mensagem?: string
}

function mensagemRastreio(error: unknown): string {
  const data = (error as { response?: { data?: { mensagem?: string; message?: string; local?: string } } })
    ?.response?.data
  return (
    data?.mensagem?.trim() ||
    data?.message?.trim() ||
    data?.local?.trim() ||
    'Não foi possível consultar o rastreio. Verifique a configuração do servidor.'
  )
}

/** Consulta rastreio pelo backend, com o Bearer do usuário logado. */
export async function rastrearPacote(codigo: string): Promise<DadosRastreio> {
  const normalized = (codigo ?? '').trim().toUpperCase()
  if (!normalized) {
    return {
      status: 'Problema',
      local: 'Código de rastreio vazio',
      dataEntrega: '',
      ultimaAtualizacao: '',
      eventos: [],
    }
  }

  try {
    const { data } = await api.get<RastreioBackendResponse>(
      `/correios/pacotes/rastreio/${encodeURIComponent(normalized)}`,
    )
    const mensagem = String(data.mensagem ?? data.local ?? '').trim()
    return {
      status: data.status ?? 'Pendente',
      local: String(data.local ?? mensagem).trim(),
      dataEntrega: String(data.dataEntrega ?? '').trim(),
      ultimaAtualizacao: String(data.ultimaAtualizacao ?? '').trim(),
      eventos: Array.isArray(data.eventos) ? data.eventos : [],
      linkDetalhes: data.linkDetalhes,
      mensagem,
    }
  } catch (error: unknown) {
    const msg = mensagemRastreio(error)
    return {
      status: 'Problema',
      local: msg,
      dataEntrega: '',
      ultimaAtualizacao: '',
      eventos: [],
      mensagem: msg,
    }
  }
}

/* ─── Backend CRUD ───────────────────────────────────────────────────────── */

function mapPacote(raw: Record<string, unknown>): PacoteRastreio {
  return {
    id: Number(raw.id ?? 0),
    codigo: String(raw.codigo ?? ''),
    equipamento: String(raw.equipamento ?? ''),
    destinatario: String(raw.destinatario ?? ''),
    dataEnvio: isoParaDisplay(raw.dataEnvio as string),
    dataEntrega: '',
    local: '',
    status: 'Pendente',
    ultimaAtualizacao: '',
    detalhes: String(raw.detalhes ?? ''),
  }
}

export interface FiltrosPacote {
  codigo?: string
  dataEnvio?: string
}

export interface ListarPacotesPaginadoParams extends FiltrosPacote {
  page?: number
  size?: number
  sort?: string
}

export async function listarPacotesPaginado(
  params: ListarPacotesPaginadoParams = {},
): Promise<PageResponse<PacoteRastreio>> {
  const { page = 0, size = 20, sort = 'createdAt,desc', codigo, dataEnvio } = params
  const query: Record<string, string | number> = { page, size, sort }
  if (codigo?.trim()) query.codigo = codigo.trim()
  if (dataEnvio) query.dataEnvio = dataEnvio
  const { data } = await api.get<unknown>('/correios/pacotes', { params: query })
  const pageData = parsePageResponse<Record<string, unknown>>(data)
  return {
    ...pageData,
    content: pageData.content.map(mapPacote),
  }
}

/** Carrega todas as páginas — uso em componentes que precisam da lista completa. */
export async function listarPacotes(): Promise<PacoteRastreio[]> {
  return fetchAllPages(
    (page, size) => listarPacotesPaginado({ page, size, sort: 'createdAt,desc' }),
    500,
  )
}

export async function criarPacote(payload: PacoteRastreioRequest): Promise<PacoteRastreio> {
  const { data } = await api.post<Record<string, unknown>>('/correios/pacotes', payload)
  return mapPacote(data)
}

export async function atualizarPacote(
  id: number,
  payload: PacoteRastreioRequest,
): Promise<PacoteRastreio> {
  const { data } = await api.put<Record<string, unknown>>(`/correios/pacotes/${id}`, payload)
  return mapPacote(data)
}

export async function excluirPacote(id: number): Promise<void> {
  await api.delete(`/correios/pacotes/${id}`)
}
