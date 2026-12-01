import type { LucideIcon } from 'lucide-react'
import {
  ArrowDownToLine,
  ArrowLeftRight,
  Package,
  Percent,
} from 'lucide-react'
import type { TipoOperacaoRastreador } from '../../types/movimentacao'

export type OpcaoTipoOperacaoMovimentacao = {
  valor: TipoOperacaoRastreador
  titulo: string
  /** Texto do subtítulo da página ao selecionar este tipo */
  subtituloPagina: string
  descricaoCard: string
  badgeClass: string
  iconBg: string
  iconColor: string
  Icon: LucideIcon
  /** Permite aninhar opções (mesma UI em árvore); hoje vazio, pronto para evoluir */
  subopcoes?: OpcaoTipoOperacaoMovimentacao[]
}

export const OPCOES_TIPO_OPERACAO_MOVIMENTACAO: OpcaoTipoOperacaoMovimentacao[] = [
  {
    valor: 'INSTALACAO',
    titulo: 'Instalação',
    subtituloPagina: 'Registre uma instalação de equipamento em um veículo.',
    descricaoCard: 'Rastreador instalado em um veículo',
    badgeClass: 'mov-page__badge--instalacao',
    iconBg: '#d1fae5',
    iconColor: '#065f46',
    Icon: ArrowDownToLine,
  },
  {
    valor: 'MANUTENCAO',
    titulo: 'Manutenção',
    subtituloPagina: 'Registre manutenção ou reparo de um equipamento.',
    descricaoCard: 'Manutenção ou reparo de um equipamento',
    badgeClass: 'mov-page__badge--manutencao',
    iconBg: '#fee2e2',
    iconColor: '#b91c1c',
    Icon: Percent,
  },
  {
    valor: 'RETIRADA',
    titulo: 'Retirada',
    subtituloPagina: 'Registre a retirada de um equipamento de um veículo.',
    descricaoCard: 'Retirada de um equipamento de um veículo',
    badgeClass: 'mov-page__badge--retirada',
    iconBg: '#ffedd5',
    iconColor: '#c2410c',
    Icon: Package,
  },
  {
    valor: 'TRANSFERENCIA',
    titulo: 'Transferência',
    subtituloPagina: 'Registre a transferência do rastreador para outro veículo.',
    descricaoCard: 'Transferência para outro veículo',
    badgeClass: 'mov-page__badge--transferencia',
    iconBg: '#ede9fe',
    iconColor: '#6d28d9',
    Icon: ArrowLeftRight,
  },
]

/** Busca recursiva na árvore de opções (raiz ou `subopcoes`). */
export function buscarOpcaoTipoOperacaoMovimentacao(
  valor: TipoOperacaoRastreador,
  opcoes: OpcaoTipoOperacaoMovimentacao[] = OPCOES_TIPO_OPERACAO_MOVIMENTACAO,
): OpcaoTipoOperacaoMovimentacao | undefined {
  for (const op of opcoes) {
    if (op.valor === valor) return op
    if (op.subopcoes?.length) {
      const found = buscarOpcaoTipoOperacaoMovimentacao(valor, op.subopcoes)
      if (found) return found
    }
  }
  return undefined
}

/** Campos úteis para enviar ao backend junto com o enum `tipoOperacao`. */
export function dadosTipoOperacaoParaBackend(valor: TipoOperacaoRastreador) {
  const op = buscarOpcaoTipoOperacaoMovimentacao(valor)
  return {
    tipoOperacao: valor,
    tipoOperacaoTitulo: op?.titulo ?? valor,
    tipoOperacaoDescricao: op?.descricaoCard ?? '',
  }
}

export type CamposFormularioMovimentacao = {
  rastreadorId: string
  cliente: string
  veiculo: string
  placa: string
  instaladorId: string
  /** Preenchido conforme `tipoOperacao` a partir do instalador (`valor_instalacao`). */
  valorInstalacao: number | null
  /** Preenchido em manutenção (`valor_manutencao`). */
  valorManutencao: number | null
  /** Preenchido em retirada (`valor_retirada`). */
  valorRetirada: number | null
  kitId: string | null
  observacoes: string | null
}

/** Junta enum + rótulos da opção com os campos do formulário para o POST. */
export function prepararCorpoMovimentacaoNova(
  tipo: TipoOperacaoRastreador,
  campos: CamposFormularioMovimentacao,
) {
  return {
    ...dadosTipoOperacaoParaBackend(tipo),
    ...campos,
  }
}
