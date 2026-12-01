export type Ocorrencia = {
  id: number
  veiculoPlaca: string | null
  data: string
  responsavel: string
  instalador: string | null
  status: StatusOcorrencia
  tipo: TipoOcorrencia
  descricao?: string | null
  rastreadorId?: string | null
  movimentacaoId?: number | null
  equipamentoRecuperado?: boolean | null
}

export type StatusOcorrencia =
  | 'URGENTE'
  | 'EM_ANDAMENTO'
  | 'RESOLVIDO'

export type TipoOcorrencia = string

export type ResolverOcorrenciaResponse = {
  mensagem: string
  status: string
}
