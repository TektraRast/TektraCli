import { api } from './api'
import { fetchAllPages, parsePageResponse } from '../types/pagination'

export type PacoteCadastro = {
  id: number
  codigo: string
  equipamento?: string | null
  destinatario?: string | null
  /** yyyy-MM-dd */
  dataEnvio?: string | null
  detalhes?: string | null
}

export type CriarPacoteCadastroPayload = {
  codigo: string
  equipamento?: string
  destinatario?: string
  /** yyyy-MM-dd */
  dataEnvio?: string
  detalhes?: string
}

const BASE = '/correios/pacotes'

function mapPacoteCadastro(r: Record<string, unknown>): PacoteCadastro {
  return {
    id: Number(r.id),
    codigo: String(r.codigo ?? ''),
    equipamento: (r.equipamento as string | null | undefined) ?? null,
    destinatario: (r.destinatario as string | null | undefined) ?? null,
    dataEnvio: (r.dataEnvio as string | null | undefined) ?? null,
    detalhes: (r.detalhes as string | null | undefined) ?? null,
  }
}

export async function listarPacotesCadastro(): Promise<PacoteCadastro[]> {
  const rows = await fetchAllPages(async (page, size) => {
    const { data } = await api.get<unknown>(BASE, { params: { page, size, sort: 'createdAt,desc' } })
    const pageData = parsePageResponse<Record<string, unknown>>(data)
    return { ...pageData, content: pageData.content }
  }, 500)
  return rows.map(mapPacoteCadastro)
}

export async function criarPacoteCadastro(payload: CriarPacoteCadastroPayload): Promise<PacoteCadastro> {
  const body = {
    codigo: payload.codigo.trim(),
    equipamento: payload.equipamento?.trim() || null,
    destinatario: payload.destinatario?.trim() || null,
    dataEnvio: payload.dataEnvio || null,
    detalhes: payload.detalhes?.trim() || null,
  }
  const { data } = await api.post<any>(BASE, body)
  return {
    id: Number(data.id),
    codigo: String(data.codigo ?? ''),
    equipamento: data.equipamento ?? null,
    destinatario: data.destinatario ?? null,
    dataEnvio: data.dataEnvio ?? null,
    detalhes: data.detalhes ?? null,
  }
}

export async function atualizarPacoteCadastro(
  id: number,
  payload: Omit<CriarPacoteCadastroPayload, 'codigo'>,
): Promise<PacoteCadastro> {
  const body = {
    equipamento: payload.equipamento?.trim() || null,
    destinatario: payload.destinatario?.trim() || null,
    dataEnvio: payload.dataEnvio || null,
    detalhes: payload.detalhes?.trim() || null,
  }
  const { data } = await api.put<any>(`${BASE}/${id}`, body)
  return {
    id: Number(data.id),
    codigo: String(data.codigo ?? ''),
    equipamento: data.equipamento ?? null,
    destinatario: data.destinatario ?? null,
    dataEnvio: data.dataEnvio ?? null,
    detalhes: data.detalhes ?? null,
  }
}

export async function excluirPacoteCadastro(id: number): Promise<void> {
  await api.delete(`${BASE}/${id}`)
}

