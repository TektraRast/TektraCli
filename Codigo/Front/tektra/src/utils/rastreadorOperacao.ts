import type {
  EventoMovimentacao,
  TipoContratoMovimentacao,
  TipoOperacaoMovimentacao,
} from '../services/movimentacoesApi'
import type { StatusRastreador } from '../services/rastreadoresApi'

export type MovimentacaoResumoRastreador = {
  rastreadorId: string
  evento: EventoMovimentacao
  tipoOperacao: TipoOperacaoMovimentacao
  cliente: string
  veiculo: string | null
  placa: string | null
  instaladorId: string | null
  kitId: number | null
  kitNome?: string | null
  tipoContrato: TipoContratoMovimentacao | null
  duracaoMeses: number | null
  equipamentoRecuperado: boolean | null
  estadoEquipamento?: string | null
  dataOperacao?: string | null
}

export type UltimaMovimentacaoRastreador = Omit<MovimentacaoResumoRastreador, 'rastreadorId'>

function parseDataOperacaoParaOrdenacao(data: string | null | undefined): number {
  if (!data) return 0
  const [dataParte, horaParte] = data.split(' ')
  if (!dataParte) return 0
  const parts = dataParte.split('/')
  if (parts.length !== 3) return 0
  const [dia, mes, ano] = parts
  const horaNormalizada = horaParte?.trim() ? `${horaParte}:00` : '00:00:00'
  const timestamp = Date.parse(
    `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}T${horaNormalizada}`,
  )
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function ordenarMovimentacoesPorDataDesc<T extends { dataOperacao?: string | null }>(
  movimentacoes: T[],
): T[] {
  return [...movimentacoes].sort(
    (a, b) => parseDataOperacaoParaOrdenacao(b.dataOperacao) - parseDataOperacaoParaOrdenacao(a.dataOperacao),
  )
}

function montarEntradaMovimentacao(
  mov: MovimentacaoResumoRastreador,
): UltimaMovimentacaoRastreador {
  return {
    evento: mov.evento,
    tipoOperacao: mov.tipoOperacao,
    cliente: mov.cliente,
    veiculo: mov.veiculo,
    placa: mov.placa,
    instaladorId: mov.instaladorId,
    kitId: mov.kitId,
    kitNome: mov.kitNome ?? null,
    tipoContrato: mov.tipoContrato,
    duracaoMeses: mov.duracaoMeses,
    equipamentoRecuperado: mov.equipamentoRecuperado,
    estadoEquipamento: mov.estadoEquipamento ?? null,
    dataOperacao: mov.dataOperacao,
  }
}

function enriquecerComDadosDeCampo(
  entrada: UltimaMovimentacaoRastreador,
  historico: MovimentacaoResumoRastreador[],
): UltimaMovimentacaoRastreador {
  const possuiDadosCompletos =
    Boolean(entrada.cliente?.trim()) &&
    Boolean(entrada.veiculo?.trim()) &&
    Boolean(entrada.placa?.trim())

  if (possuiDadosCompletos) return entrada

  const contexto = historico.find(
    (mov) =>
      mov.evento !== 'RETIRADA' &&
      Boolean(mov.cliente?.trim()) &&
      Boolean(mov.veiculo?.trim()) &&
      Boolean(mov.placa?.trim()),
  ) ?? historico.find(
    (mov) => mov.evento !== 'RETIRADA' && Boolean(mov.cliente?.trim()),
  )

  if (!contexto) return entrada

  return {
    ...entrada,
    tipoOperacao: entrada.tipoOperacao ?? contexto.tipoOperacao,
    cliente: entrada.cliente?.trim() ? entrada.cliente : contexto.cliente,
    veiculo: entrada.veiculo?.trim() ? entrada.veiculo : contexto.veiculo,
    placa: entrada.placa?.trim() ? entrada.placa : contexto.placa,
    instaladorId: entrada.instaladorId ?? contexto.instaladorId,
    kitId: entrada.kitId ?? contexto.kitId,
    kitNome: entrada.kitNome ?? contexto.kitNome ?? null,
    tipoContrato: entrada.tipoContrato ?? contexto.tipoContrato,
    duracaoMeses: entrada.duracaoMeses ?? contexto.duracaoMeses,
  }
}

export function obterContextoOperacionalRastreador(
  movimentacoes: MovimentacaoResumoRastreador[],
  rastreadorId: string,
): UltimaMovimentacaoRastreador | null {
  const historico = ordenarMovimentacoesPorDataDesc(
    movimentacoes.filter((mov) => mov.rastreadorId === rastreadorId),
  )

  if (historico.length === 0) return null

  const ultima = historico[0]
  return enriquecerComDadosDeCampo(montarEntradaMovimentacao(ultima), historico)
}

export function montarMapaUltimaMovimentacaoPorRastreador(
  movimentacoes: MovimentacaoResumoRastreador[],
): Record<string, UltimaMovimentacaoRastreador> {
  const mapa: Record<string, UltimaMovimentacaoRastreador> = {}
  const movimentacoesOrdenadas = ordenarMovimentacoesPorDataDesc(movimentacoes)
  const historicoPorRastreador = new Map<string, MovimentacaoResumoRastreador[]>()

  for (const mov of movimentacoesOrdenadas) {
    const historico = historicoPorRastreador.get(mov.rastreadorId) ?? []
    historico.push(mov)
    historicoPorRastreador.set(mov.rastreadorId, historico)

    if (!mapa[mov.rastreadorId]) {
      mapa[mov.rastreadorId] = enriquecerComDadosDeCampo(
        montarEntradaMovimentacao(mov),
        historico,
      )
    }
  }

  return mapa
}

export type StatusExibicaoOperacionalRastreador =
  | 'em-estoque'
  | 'instalado'
  | 'em-manutencao'
  | 'precisa-manutencao'
  | 'danificado'
  | 'aguardando-retirada'
  | 'retirada-agendada'
  | 'nao-recuperado'
  | 'contrato-vencido'

export const STATUS_OPERACIONAL_RASTREADOR_LABEL: Record<StatusExibicaoOperacionalRastreador, string> = {
  'em-estoque': 'Em estoque',
  instalado: 'Instalado',
  'em-manutencao': 'Em manutenção',
  'precisa-manutencao': 'Precisa de manutenção',
  danificado: 'Danificado',
  'aguardando-retirada': 'Aguardando retirada',
  'retirada-agendada': 'Retirada agendada',
  'nao-recuperado': 'Não recuperado',
  'contrato-vencido': 'Contrato vencido',
}

type UltimaMovimentacaoStatusResumo = {
  evento: EventoMovimentacao
  equipamentoRecuperado?: boolean | null
  estadoEquipamento?: string | null
}

/** Status operacional exibido abaixo do ID do rastreador (prioriza campo status da API). */
export function resolverStatusOperacionalRastreador(
  status: StatusRastreador | null | undefined,
  ultima?: UltimaMovimentacaoStatusResumo,
): StatusExibicaoOperacionalRastreador {
  if (status === 'EM_MANUTENCAO') return 'em-manutencao'
  if (status === 'PRECISA_MANUTENCAO') return 'precisa-manutencao'
  if (status === 'DANIFICADO') return 'danificado'
  if (status === 'AGUARDANDO_RETIRADA') return 'aguardando-retirada'
  if (status === 'RETIRADA_AGENDADA') return 'retirada-agendada'
  if (status === 'CONTRATO_VENCIDO') return 'contrato-vencido'
  if (status === 'NAO_RECUPERADO') return 'nao-recuperado'
  if (status === 'EM_USO') return 'instalado'

  if (ultima?.evento === 'RETIRADA' && ultima.equipamentoRecuperado === false) {
    if (ultima.estadoEquipamento !== 'DANIFICADO') return 'nao-recuperado'
  }
  if (ultima?.evento === 'RETIRADA') return 'em-estoque'
  if (ultima?.evento === 'MANUTENCAO') return 'em-manutencao'
  if (ultima?.evento === 'INSTALACAO' || ultima?.evento === 'TRANSFERENCIA') return 'instalado'

  if (status === 'DISPONIVEL') return 'em-estoque'

  return 'em-estoque'
}

export function formatarStatusOperacionalRastreador(
  status: StatusRastreador | null | undefined,
  ultima?: UltimaMovimentacaoStatusResumo,
): string {
  return STATUS_OPERACIONAL_RASTREADOR_LABEL[resolverStatusOperacionalRastreador(status, ultima)]
}

function rastreadorEstaConfigurado(configurado: string | null | undefined): boolean {
  return configurado?.trim().toLowerCase() === 'sim'
}

/** Prioridade de exibição: configurado + em estoque primeiro. */
export function calcularPrioridadeExibicaoEstoqueRastreador(
  configurado: string | null | undefined,
  statusExibicao: StatusExibicaoOperacionalRastreador,
): number {
  const emEstoque = statusExibicao === 'em-estoque'
  const estaConfigurado = rastreadorEstaConfigurado(configurado)

  if (emEstoque && estaConfigurado) return 0
  if (emEstoque) return 1
  if (estaConfigurado) return 2
  return 3
}

export function ordenarRastreadoresPorPrioridadeEstoque<T extends { id: string; configurado?: string | null }>(
  lista: T[],
  obterStatusExibicao: (item: T) => StatusExibicaoOperacionalRastreador,
): T[] {
  return [...lista].sort((a, b) => {
    const prioridadeA = calcularPrioridadeExibicaoEstoqueRastreador(a.configurado, obterStatusExibicao(a))
    const prioridadeB = calcularPrioridadeExibicaoEstoqueRastreador(b.configurado, obterStatusExibicao(b))
    if (prioridadeA !== prioridadeB) return prioridadeA - prioridadeB
    return a.id.localeCompare(b.id, 'pt-BR')
  })
}

/** Status operacional anterior à manutenção ativa (para confirmação ao finalizar). */
export function resolverStatusAnteriorManutencao(
  historico: Array<{ evento: EventoMovimentacao; equipamentoRecuperado?: boolean | null }>,
): StatusExibicaoOperacionalRastreador {
  const anterior = historico.slice(1).find((m) => m.evento !== 'MANUTENCAO')
  if (!anterior) return 'em-estoque'
  return resolverStatusOperacionalRastreador(null, {
    evento: anterior.evento,
    equipamentoRecuperado: anterior.equipamentoRecuperado,
  })
}

/** Rastreador pode entrar em manutenção (em estoque ou instalado). */
export function rastreadorDisponivelParaManutencao(
  status: StatusRastreador | null | undefined,
  ultima?: UltimaMovimentacaoRastreador,
): boolean {
  if (status === 'PRECISA_MANUTENCAO') {
    return true
  }
  if (
    status === 'EM_MANUTENCAO' ||
    status === 'DANIFICADO' ||
    status === 'AGUARDANDO_RETIRADA' ||
    status === 'RETIRADA_AGENDADA'
  ) {
    return false
  }
  if (status === 'EM_USO' || status === 'DISPONIVEL' || status === 'CONTRATO_VENCIDO') {
    return true
  }
  return rastreadorEmCampo(status, ultima)
}

/** Rastreador pode receber nova instalação (em estoque e configurado). */
export function rastreadorDisponivelParaInstalacao(
  status: StatusRastreador | null | undefined,
  ultima?: UltimaMovimentacaoRastreador,
  configurado?: string | null,
): boolean {
  if (configurado && configurado.trim().toLowerCase() !== 'sim') {
    return false
  }

  if (
    status === 'EM_USO' ||
    status === 'EM_MANUTENCAO' ||
    status === 'PRECISA_MANUTENCAO' ||
    status === 'DANIFICADO' ||
    status === 'AGUARDANDO_RETIRADA' ||
    status === 'RETIRADA_AGENDADA' ||
    status === 'CONTRATO_VENCIDO' ||
    status === 'NAO_RECUPERADO'
  ) {
    return false
  }

  // Status operacional explícito: em estoque após manutenção finalizada
  if (status === 'DISPONIVEL') {
    return true
  }

  if (!ultima) {
    return true
  }

  if (ultima.evento === 'RETIRADA') {
    return ultima.equipamentoRecuperado !== false
  }

  return false
}

export type AgendamentoInstalacaoResumo = {
  id: number
  rastreadorId: string | null
  kitId: number | null
  acessorioId: number | null
  acessorioIds: number[]
}

export type PendenciasAgendamentoInstalacao = {
  rastreadorIds: Set<string>
  kitIds: Set<string>
}

/** Equipamentos de movimentação INSTALACAO ainda sem agendamento de instalação. */
export function montarPendenciasAgendamentoInstalacao(
  ultimaMovPorRastreador: Record<string, UltimaMovimentacaoRastreador>,
  agendamentosInstalacao: AgendamentoInstalacaoResumo[],
  agendamentoEmEdicaoId?: number | null,
): PendenciasAgendamentoInstalacao {
  const rastreadorIds = new Set<string>()
  const kitIds = new Set<string>()

  const agendados = agendamentosInstalacao.filter(
    (item) => item.id !== agendamentoEmEdicaoId,
  )
  const rastreadoresJaAgendados = new Set(
    agendados
      .map((item) => item.rastreadorId)
      .filter((id): id is string => Boolean(id)),
  )
  const kitsJaAgendados = new Set(
    agendados
      .map((item) => item.kitId)
      .filter((id): id is number => id != null),
  )

  for (const [rastreadorId, ultima] of Object.entries(ultimaMovPorRastreador)) {
    if (ultima.evento !== 'INSTALACAO') continue
    if (rastreadoresJaAgendados.has(rastreadorId)) continue

    rastreadorIds.add(rastreadorId)

    if (ultima.kitId != null && !kitsJaAgendados.has(ultima.kitId)) {
      kitIds.add(String(ultima.kitId))
    }
  }

  return { rastreadorIds, kitIds }
}

/** Rastreador instalado em campo (manutenção, transferência). */
export function rastreadorEmCampo(
  status: StatusRastreador | null | undefined,
  ultima?: UltimaMovimentacaoRastreador,
): boolean {
  if (status === 'EM_MANUTENCAO' || status === 'PRECISA_MANUTENCAO' || status === 'DANIFICADO' || status === 'DISPONIVEL') {
    return false
  }

  if (
    status === 'EM_USO' ||
    status === 'CONTRATO_VENCIDO' ||
    status === 'NAO_RECUPERADO' ||
    status === 'AGUARDANDO_RETIRADA' ||
    status === 'RETIRADA_AGENDADA'
  ) {
    return true
  }

  if (!ultima) return false

  if (ultima.evento === 'RETIRADA') {
    return ultima.equipamentoRecuperado === false && ultima.estadoEquipamento !== 'DANIFICADO'
  }

  return ultima.evento === 'INSTALACAO' || ultima.evento === 'MANUTENCAO' || ultima.evento === 'TRANSFERENCIA'
}
