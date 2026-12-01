import { api } from './api'
import type { AcessorioChip, AcessorioGenerico, TipoAcessorio, StatusAcessorio } from '../types/acessorios'

/**
 * Backend esperado (ajuste se o controller mudar o prefixo).
 * Tipos: GET/POST/PUT/DELETE /tipos-acessorio
 * Acessórios: GET /acessorios?categoria=CHIP | tipoAcessorioId=…
 * Catálogo: GET /equipamentos/gerenciar/catalogo-acessorios
 * Lista paginada Spring: corpo com `content`.
 */
const TIPOS_PATH = '/tipos-acessorio'
const ACESSORIOS_PATH = '/acessorios'

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object' && Array.isArray((data as { content?: T[] }).content)) {
    return (data as { content: T[] }).content
  }
  return []
}

function mapChipRow(raw: Record<string, unknown>): AcessorioChip {
  return {
    id: typeof raw.id === 'number' ? raw.id : undefined,
    operadora: String(raw.operadora ?? raw.operadoraNome ?? ''),
    numeroTelefone: String(raw.numeroTelefone ?? raw.telefone ?? ''),
    iccid: String(raw.iccid ?? raw.numeroIccid ?? ''),
    rastreadorVinculado: String(raw.rastreadorVinculado ?? raw.rastreador ?? ''),
    observacao: String(raw.observacao ?? ''),
    status: (raw.status as StatusAcessorio) ?? 'EM_ESTOQUE',
  }
}

function mapGenericoRow(raw: Record<string, unknown>): AcessorioGenerico {
  return {
    id: Number(raw.id ?? 0),
    nome: String(raw.nome ?? ''),
    identificador: String(raw.identificador ?? ''),
    modelo: String(raw.modelo ?? ''),
    marca: String(raw.marca ?? ''),
    marcaId: Number(raw.marcaId ?? 0),
    modeloId: Number(raw.modeloId ?? 0),
    tipo: String(raw.tipo ?? raw.tipoNome ?? ''),
    tipoDetalhe: String(raw.tipoDetalhe ?? ''),
    ativo: parseAcessorioAtivo(raw),
    status: (raw.status as StatusAcessorio) ?? 'EM_ESTOQUE',
  }
}

function parseInativo(raw: unknown): boolean {
  if (raw === true || raw === 'true' || raw === 1 || raw === '1') return true
  if (typeof raw === 'string') return raw.trim().toUpperCase() === 'INATIVO'
  return false
}

function parseAcessorioAtivo(raw: Record<string, unknown>): boolean {
  if (parseInativo(raw.inativo ?? raw.inactive ?? raw.status)) return false
  if (raw.ativo != null || raw.active != null) return parseAtivo(raw.ativo ?? raw.active)
  return true
}

function parseAtivo(raw: unknown): boolean {
  if (raw === false || raw === 'false' || raw === 0 || raw === '0') return false
  if (raw === true || raw === 'true' || raw === 1 || raw === '1') return true
  return true
}

function mapTipoRow(row: Record<string, unknown>): TipoAcessorio {
  return {
    id: Number(row.id),
    nome: String(row.nome ?? ''),
    ativo: parseAtivo(row.ativo ?? row.active),
  }
}

export async function listarTiposAcessorio(): Promise<TipoAcessorio[]> {
  const { data } = await api.get<unknown>(TIPOS_PATH)
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapTipoRow)
}

export async function criarTipoAcessorio(payload: {
  nome: string
  ativo: boolean
}): Promise<TipoAcessorio> {
  const { data } = await api.post<Record<string, unknown>>(TIPOS_PATH, payload)
  return mapTipoRow(data as Record<string, unknown>)
}

export async function atualizarTipoAcessorio(
  id: number,
  payload: { nome: string; ativo: boolean },
): Promise<void> {
  await api.put(`${TIPOS_PATH}/${id}`, payload)
}

export async function excluirTipoAcessorio(id: number): Promise<void> {
  await api.delete(`${TIPOS_PATH}/${id}`)
}

export type FiltrosChip = { operadora?: string; status?: StatusAcessorio }

export type FiltrosGenerico = {
  identificador?: string
  modelo?: string
  marca?: string
  status?: StatusAcessorio
}

export async function listarAcessoriosChip(filtros: FiltrosChip): Promise<AcessorioChip[]> {
  const { data } = await api.get<unknown>(ACESSORIOS_PATH, {
    params: {
      categoria: 'CHIP',
      ...(filtros.operadora ? { operadora: filtros.operadora } : {}),
      ...(filtros.status ? { status: filtros.status } : {}),
    },
  })
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapChipRow)
}

export async function listarAcessoriosPorTipo(
  tipoAcessorioId: number,
  filtros: FiltrosGenerico,
): Promise<AcessorioGenerico[]> {
  const { data } = await api.get<unknown>(ACESSORIOS_PATH, {
    params: {
      tipoAcessorioId,
      ...(filtros.identificador?.trim() ? { identificador: filtros.identificador.trim() } : {}),
      ...(filtros.modelo?.trim() ? { modelo: filtros.modelo.trim() } : {}),
      ...(filtros.marca?.trim() ? { marca: filtros.marca.trim() } : {}),
      ...(filtros.status ? { status: filtros.status } : {}),
    },
  })
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapGenericoRow).filter((item) => item.ativo)
}

export async function excluirAcessorio(id: number): Promise<void> {
  await api.delete(`${ACESSORIOS_PATH}/${id}`)
}

export type CriarAcessorioChipPayload = {
  categoria: 'CHIP'
  operadora: string
  numeroTelefone: string
  iccid: string
  rastreadorVinculado?: string
  observacao?: string
}

export type CriarAcessorioGenericoPayload = {
  categoria: 'GENERICO'
  tipoAcessorioId: number
  nome: string
  identificador?: string
  /** Texto livre (uppercase) ou "Não se aplica" — sem catálogo de marcas/modelos. */
  marca: string
  /** Texto livre (uppercase) ou "Não se aplica" — sem catálogo de marcas/modelos. */
  modelo: string
  tipoDetalhe?: string | null
}

export async function criarAcessorioChip(payload: CriarAcessorioChipPayload): Promise<AcessorioChip> {
  const { data } = await api.post<Record<string, unknown>>(ACESSORIOS_PATH, payload)
  return mapChipRow(data as Record<string, unknown>)
}

export async function criarAcessorioGenerico(
  payload: CriarAcessorioGenericoPayload,
): Promise<AcessorioGenerico> {
  const { data } = await api.post<Record<string, unknown>>(ACESSORIOS_PATH, payload)
  return mapGenericoRow(data as Record<string, unknown>)
}

export async function atualizarAcessorioChip(
  id: number,
  payload: CriarAcessorioChipPayload,
): Promise<AcessorioChip> {
  const { data } = await api.put<Record<string, unknown>>(`${ACESSORIOS_PATH}/${id}`, payload)
  return mapChipRow(data as Record<string, unknown>)
}

export async function atualizarAcessorioGenerico(
  id: number,
  payload: CriarAcessorioGenericoPayload,
): Promise<AcessorioGenerico> {
  const { data } = await api.put<Record<string, unknown>>(`${ACESSORIOS_PATH}/${id}`, payload)
  return mapGenericoRow(data as Record<string, unknown>)
}
