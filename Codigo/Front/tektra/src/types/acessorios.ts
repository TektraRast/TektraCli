/** Tipos cadastrados (Chip é fixo no front). */
export type TipoAcessorio = {
  id: number
  nome: string
  /** Se false, some das abas. */
  ativo: boolean
}

export type StatusAcessorio = 'EM_ESTOQUE' | 'EM_USO'

/** Linha da aba Chip. */
export type AcessorioChip = {
  id?: number
  operadora: string
  numeroTelefone: string
  iccid: string
  rastreadorVinculado: string
  observacao: string
  status?: StatusAcessorio
  updatedAt?: string
  updatedBy?: string
}

/** Linha genérica (demais tipos). */
export type AcessorioGenerico = {
  id: number
  nome: string
  identificador: string
  modelo: string
  marca: string
  /** 0 = não se aplica. */
  marcaId: number
  /** 0 = não se aplica. */
  modeloId: number
  tipo: string
  tipoDetalhe: string
  ativo: boolean
  status?: StatusAcessorio
  updatedAt?: string
  updatedBy?: string
}

export type AbaAcessorios = { kind: 'chip' } | { kind: 'tipo'; tipoId: number }
