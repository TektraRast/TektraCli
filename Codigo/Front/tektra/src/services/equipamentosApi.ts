import { api } from './api'
import type {
  CatalogoKitOpcao,
  EquipamentoMarca,
  EquipamentoModelo,
  EquipamentoTipo,
  KitEquipamento,
  KitItem,
  TipoAcessorioResumo,
} from '../types/equipamentos'

const BASE = '/equipamentos/gerenciar'

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const o = data as Record<string, unknown>
    if (Array.isArray(o.content)) return o.content as T[]
    if (Array.isArray(o.data)) return o.data as T[]
    if (Array.isArray(o.items)) return o.items as T[]
  }
  return []
}

function parseAtivoEquip(raw: unknown): boolean {
  if (raw === false || raw === 'false' || raw === 0 || raw === '0') return false
  if (raw === true || raw === 'true' || raw === 1 || raw === '1') return true
  return true
}

function mapMarcaRow(r: Record<string, unknown>): EquipamentoMarca {
  return {
    id: Number(r.id),
    nome: String(r.nome ?? ''),
    ativo: parseAtivoEquip(r.ativo),
  }
}

function mapModeloRow(r: Record<string, unknown>): EquipamentoModelo {
  const marcaObj =
    r.marca && typeof r.marca === 'object' && !Array.isArray(r.marca)
      ? (r.marca as Record<string, unknown>)
      : null
  const marcaIdRaw = r.marcaId ?? r.marca_id ?? marcaObj?.id
  const marcaNomeRaw = r.marcaNome ?? r.marca_nome ?? marcaObj?.nome
  let marcaId = 0
  if (marcaIdRaw != null && marcaIdRaw !== '') {
    const n = Number(marcaIdRaw)
    if (Number.isFinite(n)) marcaId = n
  }
  return {
    id: Number(r.id),
    nome: String(r.nome ?? ''),
    ativo: parseAtivoEquip(r.ativo),
    marcaId,
    marcaNome: String(marcaNomeRaw ?? ''),
  }
}

export type CatalogoMarcasModelosAcessorio = {
  marcas: EquipamentoMarca[]
  modelos: EquipamentoModelo[]
}

/** Marcas + modelos para selects do modal genérico. */
export async function listarCatalogoMarcasModelosAcessorio(): Promise<CatalogoMarcasModelosAcessorio> {
  const { data } = await api.get<unknown>(`${BASE}/catalogo-acessorios`)
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { marcas: [], modelos: [] }
  }
  const o = data as Record<string, unknown>
  const marcasRaw = o.marcas
  const modelosRaw = o.modelos
  const marcasList = Array.isArray(marcasRaw) ? marcasRaw : []
  const modelosList = Array.isArray(modelosRaw) ? modelosRaw : []
  return {
    marcas: (marcasList as Record<string, unknown>[]).map(mapMarcaRow),
    modelos: (modelosList as Record<string, unknown>[]).map(mapModeloRow),
  }
}

export async function listarMarcasEquipamento(): Promise<EquipamentoMarca[]> {
  const { data } = await api.get<unknown>(`${BASE}/marcas`)
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapMarcaRow)
}

export async function criarMarcaEquipamento(payload: { nome: string; ativo: boolean }): Promise<void> {
  await api.post(`${BASE}/marcas`, payload)
}

export async function atualizarMarcaEquipamento(id: number, payload: { nome: string; ativo: boolean }): Promise<void> {
  await api.put(`${BASE}/marcas/${id}`, payload)
}

export async function excluirMarcaEquipamento(id: number): Promise<void> {
  await api.delete(`${BASE}/marcas/${id}`)
}

export async function listarModelosEquipamento(marcaId?: number): Promise<EquipamentoModelo[]> {
  const { data } = await api.get<unknown>(`${BASE}/modelos`, { params: marcaId ? { marcaId } : {} })
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapModeloRow)
}

export async function criarModeloEquipamento(payload: {
  marcaId: number
  nome: string
  ativo: boolean
}): Promise<void> {
  await api.post(`${BASE}/modelos`, payload)
}

export async function atualizarModeloEquipamento(
  id: number,
  payload: { marcaId: number; nome: string; ativo: boolean },
): Promise<void> {
  await api.put(`${BASE}/modelos/${id}`, payload)
}

export async function excluirModeloEquipamento(id: number): Promise<void> {
  await api.delete(`${BASE}/modelos/${id}`)
}

export async function listarTiposEquipamento(): Promise<EquipamentoTipo[]> {
  const { data } = await api.get<unknown>(`${BASE}/tipos`)
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map((r) => ({
    id: Number(r.id),
    nome: String(r.nome ?? ''),
    ativo: parseAtivoEquip(r.ativo),
  }))
}

export async function criarTipoEquipamento(payload: { nome: string; ativo: boolean }): Promise<void> {
  await api.post(`${BASE}/tipos`, payload)
}

export async function atualizarTipoEquipamento(id: number, payload: { nome: string; ativo: boolean }): Promise<void> {
  await api.put(`${BASE}/tipos/${id}`, payload)
}

export async function excluirTipoEquipamento(id: number): Promise<void> {
  await api.delete(`${BASE}/tipos/${id}`)
}

function mapTipoResumo(r: Record<string, unknown>): TipoAcessorioResumo {
  const cadastrosRaw = Array.isArray(r.cadastrosPadrao) ? (r.cadastrosPadrao as unknown[]) : []
  return {
    tipoId: Number(r.tipoId ?? 0),
    tipoNome: String(r.tipoNome ?? ''),
    ativo: parseAtivoEquip(r.ativo),
    totalCadastros: Number(r.totalCadastros ?? 0),
    cadastrosPadrao: cadastrosRaw.map((v) => String(v)),
  }
}

export async function listarResumoTiposAcessorio(): Promise<TipoAcessorioResumo[]> {
  const { data } = await api.get<unknown>(`${BASE}/tipos-acessorio/resumo`)
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapTipoResumo)
}

function mapKitItem(r: Record<string, unknown>): KitItem {
  return {
    id: Number(r.id ?? 0),
    tipoItem: String(r.tipoItem ?? 'ACESSORIO') as KitItem['tipoItem'],
    referenciaId: String(r.referenciaId ?? ''),
    nomeExibicao: String(r.nomeExibicao ?? ''),
  }
}

function mapKit(r: Record<string, unknown>): KitEquipamento {
  const itensRaw = Array.isArray(r.itens) ? (r.itens as Record<string, unknown>[]) : []
  return {
    id: Number(r.id ?? 0),
    nome: String(r.nome ?? ''),
    descricao: String(r.descricao ?? ''),
    ativo: parseAtivoEquip(r.ativo),
    itens: itensRaw.map(mapKitItem),
  }
}

export async function listarKitsEquipamento(): Promise<KitEquipamento[]> {
  const { data } = await api.get<unknown>(`${BASE}/kits`)
  const list = unwrapList<Record<string, unknown>>(data)
  return list.map(mapKit)
}

export async function criarKitEquipamento(payload: {
  nome: string
  descricao?: string
  ativo: boolean
  itens: KitItem[]
}): Promise<void> {
  await api.post(`${BASE}/kits`, payload)
}

export async function atualizarKitEquipamento(
  id: number,
  payload: { nome: string; descricao?: string; ativo: boolean; itens: KitItem[] },
): Promise<void> {
  await api.put(`${BASE}/kits/${id}`, payload)
}

export async function excluirKitEquipamento(id: number): Promise<void> {
  await api.delete(`${BASE}/kits/${id}`)
}

export async function listarCatalogoKits(): Promise<{
  marcas: CatalogoKitOpcao[]
  modelos: CatalogoKitOpcao[]
  tiposAcessorio: CatalogoKitOpcao[]
}> {
  const { data } = await api.get<unknown>(`${BASE}/kits/catalogo`)
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { marcas: [], modelos: [], tiposAcessorio: [] }
  }
  const o = data as Record<string, unknown>
  const mapOpt = (arr: unknown): CatalogoKitOpcao[] =>
    Array.isArray(arr)
      ? (arr as Record<string, unknown>[]).map((x) => ({
          id: String(x.id ?? ''),
          nome: String(x.nome ?? ''),
        }))
      : []
  return {
    marcas: mapOpt(o.marcas),
    modelos: mapOpt(o.modelos),
    tiposAcessorio: mapOpt(o.tiposAcessorio),
  }
}

export type EquipamentoOpcao = {
  tipo: string
  value: string
  label: string
}

function normalizarEquipamentoOpcao(row: Record<string, unknown>): EquipamentoOpcao | null {
  const tipo = String(row.tipo ?? 'Outros').trim()
  const value = String(row.value ?? row.valor ?? '').trim()
  const label = String(row.label ?? row.nome ?? '').trim()
  if (!value || !label) return null
  return { tipo, value, label }
}

function mapKitParaOpcao(kit: KitEquipamento): EquipamentoOpcao {
  const nome = kit.nome.trim() || 'Kit'
  const descricao = kit.descricao?.trim()
  return {
    tipo: 'Kits',
    value: String(kit.id),
    label: descricao ? `${nome} - ${descricao}` : nome,
  }
}

function ordenarEquipamentoOpcoes(lista: EquipamentoOpcao[]) {
  return [...lista].sort((a, b) => {
    const tipoCompare = a.tipo.localeCompare(b.tipo, 'pt-BR', { sensitivity: 'base' })
    if (tipoCompare !== 0) return tipoCompare
    return a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base' })
  })
}

export async function listarOpcoesRastreadoresEquipamento(): Promise<EquipamentoOpcao[]> {
  const [opcoesResponse, kits] = await Promise.all([
    api.get<unknown>('/equipamentos/opcoes/rastreadores').catch(() => ({ data: [] })),
    listarKitsEquipamento().catch(() => [] as KitEquipamento[]),
  ])

  const opcoes = Array.isArray(opcoesResponse.data)
    ? opcoesResponse.data
        .map((row) => normalizarEquipamentoOpcao(row as Record<string, unknown>))
        .filter((item): item is EquipamentoOpcao => item != null)
    : []

  const kitsPorValor = new Map<string, EquipamentoOpcao>()
  opcoes
    .filter((item) => item.tipo === 'Kits')
    .forEach((item) => kitsPorValor.set(item.value, item))

  kits
    .filter((kit) => kit.ativo)
    .forEach((kit) => kitsPorValor.set(String(kit.id), mapKitParaOpcao(kit)))

  const semKits = opcoes.filter((item) => item.tipo !== 'Kits')
  return ordenarEquipamentoOpcoes([...semKits, ...kitsPorValor.values()])
}

