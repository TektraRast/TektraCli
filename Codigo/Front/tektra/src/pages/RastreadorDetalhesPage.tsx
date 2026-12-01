import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  BarChart3,
  Car,
  FileText,
  History,
  Package,
  Plus,
  Trash2,
} from 'lucide-react'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import {
  buscarRastreadorPorId,
  encerrarContratoRastreador,
  finalizarManutencaoRastreador,
  marcarRastreadorConsertado,
  listarAcessoriosRastreador,
  type AcessorioDetalhe,
  type RastreadorRequest,
  type StatusRastreador,
} from '../services/rastreadoresApi'
import {
  excluirMovimentacao,
  listarMovimentacoes,
} from '../services/movimentacoesApi'
import {
  formatarStatusOperacionalRastreador,
  resolverStatusAnteriorManutencao,
  resolverStatusOperacionalRastreador,
  STATUS_OPERACIONAL_RASTREADOR_LABEL,
} from '../utils/rastreadorOperacao'
import { RenovarContratoModal } from '../components/modals/Rastreador/RenovarContratoModal'
import './RastreadorDetalhesPage.css'

type TipoOperacaoApi = 'COMODATO' | 'VENDIDO'
type EventoApi = 'INSTALACAO' | 'RETIRADA' | 'MANUTENCAO' | 'TRANSFERENCIA'

interface RastreadorDetalhesUI {
  id: string
  status: TipoOperacaoApi | null
  statusInstalacao: string
  marca: string
  modelo: string
  dataEntrada: string
  observacao: string
  veiculoAtual: {
    veiculo: string
    placa: string
    cliente: string
    dataInstalacao: string
    instalador: string
  } | null
  resumo: {
    totalVeiculos: number
    primeiraInstalacao: string
    tempoUso: string
    alerta: string
    alertaNivel: 'ok' | 'atencao'
  }
}

interface MovimentacaoHistorico {
  id: number
  tipoEvento: EventoApi
  instalador: string
  tipoOperacao: TipoOperacaoApi
  cliente: string
  veiculoPlaca: string
  data: string
  responsavel: string
  equipamentoRecuperado?: boolean | null
}

type SectionIconVariant = 'info' | 'vehicle' | 'summary' | 'accessories' | 'history'

const SECTION_ICON_CONFIG: Record<
  SectionIconVariant,
  { Icon: LucideIcon; background: string; color: string }
> = {
  info: { Icon: FileText, background: '#ede9fe', color: '#7c3aed' },
  vehicle: { Icon: Car, background: '#dbeafe', color: '#1d4ed8' },
  summary: { Icon: BarChart3, background: '#ffedd5', color: '#ea580c' },
  accessories: { Icon: Package, background: '#d1fae5', color: '#065f46' },
  history: { Icon: History, background: '#e0e7ff', color: '#4338ca' },
}

function SectionCardIcon({ variant }: { variant: SectionIconVariant }) {
  const { Icon, background, color } = SECTION_ICON_CONFIG[variant]
  return (
    <span className="rastreador-detalhes-page__card-icon" style={{ background }}>
      <Icon size={20} color={color} strokeWidth={2} aria-hidden />
    </span>
  )
}

function getTipoEventoBadgeClass(tipo: EventoApi) {
  if (tipo === 'INSTALACAO') return 'rastreador-detalhes-page__badge--instalacao'
  if (tipo === 'RETIRADA') return 'rastreador-detalhes-page__badge--retirada'
  if (tipo === 'MANUTENCAO') return 'rastreador-detalhes-page__badge--manutencao'
  if (tipo === 'TRANSFERENCIA') return 'rastreador-detalhes-page__badge--transferencia'
  return ''
}

function formatStatusParaUsuario(status: TipoOperacaoApi | null): string {
  if (status === 'COMODATO') return 'Comodato'
  if (status === 'VENDIDO') return 'Vendido'
  return 'Sem operação'
}

function formatEventoParaUsuario(evento: EventoApi): string {
  if (evento === 'INSTALACAO') return 'Instalação'
  if (evento === 'RETIRADA') return 'Retirada'
  if (evento === 'MANUTENCAO') return 'Manutenção'
  if (evento === 'TRANSFERENCIA') return 'Transferência'
  return evento
}

function formatTipoOperacaoParaUsuario(op: TipoOperacaoApi): string {
  return op === 'COMODATO' ? 'Comodato' : 'Vendido'
}

function parseDateTimeBR(dataBR: string): Dayjs | null {
  const [dataParte, horaParte] = dataBR.split(' ')
  if (!dataParte) return null
  const parts = dataParte.split('/')
  if (parts.length !== 3) return null
  const [dia, mes, ano] = parts
  const horaNormalizada = horaParte?.trim() ? `${horaParte}:00` : '00:00:00'
  const d = dayjs(`${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')} ${horaNormalizada}`)
  return d.isValid() ? d : null
}

const LIMITE_VEICULOS_RESUMO = 5
const LIMITE_MESES_USO_RESUMO = 12

function mesesDeUso(primeiraInstalacao: Dayjs | null): number {
  if (!primeiraInstalacao) return 0
  return Math.max(0, dayjs().diff(primeiraInstalacao, 'month'))
}

function resolverAlertaResumo(
  totalVeiculos: number,
  primeiraInstalacaoData: Dayjs | null,
  statusRastreador?: StatusRastreador | null,
): { alerta: string; alertaNivel: 'ok' | 'atencao' } {
  if (statusRastreador === 'PRECISA_MANUTENCAO' || statusRastreador === 'EM_MANUTENCAO') {
    return {
      alerta: 'Equipamento em manutenção ou aguardando manutenção.',
      alertaNivel: 'atencao',
    }
  }

  if (totalVeiculos >= LIMITE_VEICULOS_RESUMO) {
    return {
      alerta: 'Esse rastreador já foi utilizado em vários veículos. Verifique a manutenção.',
      alertaNivel: 'atencao',
    }
  }

  if (mesesDeUso(primeiraInstalacaoData) >= LIMITE_MESES_USO_RESUMO) {
    return {
      alerta: 'Este rastreador está em uso há mais de 1 ano. Verifique a manutenção preventiva.',
      alertaNivel: 'atencao',
    }
  }

  return {
    alerta: 'Uso dentro do padrão esperado.',
    alertaNivel: 'ok',
  }
}

function formatTempoUso(primeiraInstalacao: Dayjs | null): string {
  if (!primeiraInstalacao) return '—'
  const hoje = dayjs()
  const totalMeses = Math.max(0, hoje.diff(primeiraInstalacao, 'month'))
  const anos = Math.floor(totalMeses / 12)
  const meses = totalMeses % 12
  if (anos === 0 && meses === 0) return 'Menos de 1 mês'
  if (anos === 0) return `${meses} ${meses === 1 ? 'mês' : 'meses'}`
  if (meses === 0) return `${anos} ${anos === 1 ? 'ano' : 'anos'}`
  return `${anos} ${anos === 1 ? 'ano' : 'anos'} e ${meses} ${meses === 1 ? 'mês' : 'meses'}`
}

function BadgeCategoria({ categoria }: { categoria: string | null }) {
  if (!categoria) return null
  const isChip = categoria === 'CHIP'
  return (
    <span
      className="rastreador-detalhes-page__badge"
      style={{
        background: isChip ? '#dbeafe' : '#dff0e8',
        color: isChip ? '#1e40af' : '#2a6f55',
        fontSize: '0.75rem',
      }}
    >
      {isChip ? 'Chip' : 'Genérico'}
    </span>
  )
}

export function RastreadorDetalhesPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { isAdmin, loading: authLoading } = useAuth()
  const podeGerenciarMovimentacoes = isAdmin && !authLoading
  const totalColunasHistorico = podeGerenciarMovimentacoes ? 8 : 7

  const [tipoOperacaoFiltro, setTipoOperacaoFiltro] = useState('')
  const [tipoEventoFiltro, setTipoEventoFiltro] = useState('')
  const [dataInicio, setDataInicio] = useState<Dayjs | null>(null)
  const [dataFim, setDataFim] = useState<Dayjs | null>(null)
  const [filtrosAplicados, setFiltrosAplicados] = useState({
    tipoOperacao: '',
    tipoEvento: '',
    dataInicio: null as Dayjs | null,
    dataFim: null as Dayjs | null,
  })
  const [dataErro, setDataErro] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5

  // Acessórios
  const [acessorios, setAcessorios] = useState<AcessorioDetalhe[]>([])
  const [acessoriosLoading, setAcessoriosLoading] = useState(true)
  const [paginaAcessorios, setPaginaAcessorios] = useState(1)
  const itensPorPaginaAcessorios = 5

  const [rastreadorBase, setRastreadorBase] = useState<RastreadorRequest | null>(null)
  const [historicoCompleto, setHistoricoCompleto] = useState<MovimentacaoHistorico[]>([])
  const [loadingDados, setLoadingDados] = useState(true)
  const [renovarContratoModalOpen, setRenovarContratoModalOpen] = useState(false)

  const carregarDados = useCallback(async () => {
    if (!id) {
      setLoadingDados(false)
      setRastreadorBase(null)
      setHistoricoCompleto([])
      setAcessorios([])
      return
    }

    setLoadingDados(true)
    setAcessoriosLoading(true)

    try {
      const [rastreadorResp, movimentacoesResp, acessoriosResp] = await Promise.all([
        buscarRastreadorPorId(id),
        listarMovimentacoes(),
        listarAcessoriosRastreador(id),
      ])

      setRastreadorBase(rastreadorResp)
      setAcessorios(acessoriosResp)

      const historicoDoRastreador = movimentacoesResp
        .filter((m) => m.rastreadorId === id)
        .sort((a, b) => {
          const dataA = parseDateTimeBR(a.dataOperacao)?.valueOf() ?? 0
          const dataB = parseDateTimeBR(b.dataOperacao)?.valueOf() ?? 0
          return dataB - dataA
        })
        .map((m) => ({
          id: m.id,
          tipoEvento: m.evento as EventoApi,
          instalador: m.instaladorNome ?? '—',
          tipoOperacao: m.tipoOperacao as TipoOperacaoApi,
          cliente: m.cliente ?? '—',
          veiculoPlaca: `${m.veiculo ?? '—'} / ${m.placa ?? '—'}`,
          data: m.dataOperacao,
          responsavel: m.responsavel ?? '—',
          equipamentoRecuperado: m.equipamentoRecuperado,
        }))

      setHistoricoCompleto(historicoDoRastreador)
    } catch (error) {

      setRastreadorBase(null)
      setHistoricoCompleto([])
      setAcessorios([])
      showAlert({
        type: 'error',
        text: 'Não foi possível carregar os dados do rastreador.',
        toast: true,
      })
    } finally {
      setLoadingDados(false)
      setAcessoriosLoading(false)
    }
  }, [id])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  function validarDatas(inicio: Dayjs | null, fim: Dayjs | null): boolean {
    if (inicio && fim && inicio.isAfter(fim, 'day')) {
      setDataErro('A data inicial não pode ser maior que a data final.')
      return false
    }
    if (fim && fim.isAfter(dayjs(), 'day')) {
      setDataErro('A data final não pode ser uma data futura.')
      return false
    }
    setDataErro('')
    return true
  }

  function handleDataInicio(value: Dayjs | null) {
    setDataInicio(value)
    validarDatas(value, dataFim)
  }

  function handleDataFim(value: Dayjs | null) {
    setDataFim(value)
    validarDatas(dataInicio, value)
  }

  function aplicarFiltrosHistorico() {
    if (!validarDatas(dataInicio, dataFim)) return

    setFiltrosAplicados({
      tipoOperacao: tipoOperacaoFiltro,
      tipoEvento: tipoEventoFiltro,
      dataInicio,
      dataFim,
    })
    setPaginaAtual(1)
  }

  function limparFiltrosHistorico() {
    setTipoOperacaoFiltro('')
    setTipoEventoFiltro('')
    setDataInicio(null)
    setDataFim(null)
    setFiltrosAplicados({
      tipoOperacao: '',
      tipoEvento: '',
      dataInicio: null,
      dataFim: null,
    })
    setDataErro('')
    setPaginaAtual(1)
  }

  const historicoFiltrado = useMemo(() => {
    return historicoCompleto.filter((item) => {
      if (filtrosAplicados.tipoOperacao && item.tipoOperacao !== filtrosAplicados.tipoOperacao) return false
      if (filtrosAplicados.tipoEvento && item.tipoEvento !== filtrosAplicados.tipoEvento) return false
      if (filtrosAplicados.dataInicio || filtrosAplicados.dataFim) {
        const dataItem = parseDateTimeBR(item.data)
        if (!dataItem) return false
        if (filtrosAplicados.dataInicio && dataItem.isBefore(filtrosAplicados.dataInicio, 'day')) return false
        if (filtrosAplicados.dataFim && dataItem.isAfter(filtrosAplicados.dataFim, 'day')) return false
      }
      return true
    })
  }, [historicoCompleto, filtrosAplicados])

  const totalPaginas = Math.max(1, Math.ceil(historicoFiltrado.length / itensPorPagina))

  const historicoPaginado = useMemo(() => {
    const indiceInicio = (paginaAtual - 1) * itensPorPagina
    return historicoFiltrado.slice(indiceInicio, indiceInicio + itensPorPagina)
  }, [historicoFiltrado, paginaAtual])

  useEffect(() => {
    if (paginaAtual > totalPaginas) setPaginaAtual(totalPaginas)
  }, [paginaAtual, totalPaginas])
  useEffect(() => { setPaginaAcessorios(1) }, [acessorios.length])

  // Paginação de acessórios
  const totalPaginasAcessorios = Math.max(1, Math.ceil(acessorios.length / itensPorPaginaAcessorios))
  const acessoriosPaginados = useMemo(() => {
    const inicio = (paginaAcessorios - 1) * itensPorPaginaAcessorios
    return acessorios.slice(inicio, inicio + itensPorPaginaAcessorios)
  }, [acessorios, paginaAcessorios])

  const rastreadorDetalhes = useMemo<RastreadorDetalhesUI | null>(() => {
    if (!rastreadorBase) return null

    const historicoApiOrdenado = historicoCompleto
      .map((item) => {
        const dataMov = parseDateTimeBR(item.data)
        return { item, dataMov }
      })
      .sort((a, b) => (b.dataMov?.valueOf() ?? 0) - (a.dataMov?.valueOf() ?? 0))

    const ultimoEvento = historicoApiOrdenado[0]?.item ?? null
    const ultimoComVeiculoEntry = historicoApiOrdenado.find(
      ({ item }) =>
        item.tipoEvento !== 'RETIRADA' &&
        item.veiculoPlaca !== '— / —' &&
        item.veiculoPlaca !== '—',
    )
    const ultimoComVeiculo = ultimoComVeiculoEntry?.item ?? null
    const ultimoComVeiculoData = ultimoComVeiculoEntry?.dataMov ?? null

    const dadosInstalacao = ultimoComVeiculo
      ? (() => {
          const partes = ultimoComVeiculo.veiculoPlaca.split('/')
          const veiculo = partes[0]?.trim() || '—'
          const placa = partes[1]?.trim() || '—'
          return { veiculo, placa }
        })()
      : null

    const instalacoes = historicoApiOrdenado.filter(({ item }) => item.tipoEvento === 'INSTALACAO' || item.tipoEvento === 'TRANSFERENCIA')
    const primeiraInstalacaoData = instalacoes.length > 0 ? instalacoes[instalacoes.length - 1].dataMov : null

    const veiculosUnicos = new Set(
      historicoApiOrdenado
        .map(({ item }) => item.veiculoPlaca)
        .filter((v) => v && v !== '— / —' && v !== '—'),
    )

    const { alerta, alertaNivel } = resolverAlertaResumo(
      veiculosUnicos.size,
      primeiraInstalacaoData,
      rastreadorBase.status ?? null,
    )

    const statusInstalacao =
      historicoCompleto.length === 0 && !rastreadorBase.status
        ? 'Sem movimentações'
        : formatarStatusOperacionalRastreador(
            rastreadorBase.status ?? null,
            ultimoEvento
              ? {
                  evento: ultimoEvento.tipoEvento,
                  equipamentoRecuperado: ultimoEvento.equipamentoRecuperado,
                }
              : undefined,
          )

    const statusOperacional = resolverStatusOperacionalRastreador(
      rastreadorBase.status ?? null,
      ultimoEvento
        ? {
            evento: ultimoEvento.tipoEvento,
            equipamentoRecuperado: ultimoEvento.equipamentoRecuperado,
          }
        : undefined,
    )

    const veiculoAtual =
      (statusOperacional === 'instalado'
        || statusOperacional === 'em-manutencao'
        || statusOperacional === 'contrato-vencido') &&
      dadosInstalacao
        ? {
            veiculo: dadosInstalacao.veiculo,
            placa: dadosInstalacao.placa,
            cliente: ultimoComVeiculo?.cliente ?? '—',
            dataInstalacao: ultimoComVeiculoData?.format('DD/MM/YYYY') ?? '—',
            instalador: ultimoComVeiculo?.instalador ?? '—',
          }
        : null

    return {
      id: rastreadorBase.id,
      status: ultimoEvento?.tipoOperacao ?? null,
      statusInstalacao,
      marca: rastreadorBase.marca ?? '—',
      modelo: rastreadorBase.modelo ?? '—',
      dataEntrada: rastreadorBase.dataEntrada ?? '—',
      observacao: rastreadorBase.observacao || '—',
      alteradoPor: rastreadorBase.updatedBy || '—',
      veiculoAtual,
      resumo: {
        totalVeiculos: veiculosUnicos.size,
        primeiraInstalacao: primeiraInstalacaoData?.format('DD/MM/YYYY') ?? '—',
        tempoUso: formatTempoUso(primeiraInstalacaoData),
        alerta,
        alertaNivel,
      },
    }
  }, [rastreadorBase, historicoCompleto])

  function novaMovimentacao() {
    navigate('/movimentacoes/nova')
  }

  function handleExcluirMovimentacao(idMovimentacao: number) {
    showAlert({
      type: 'warning',
      title: 'Excluir movimentação?',
      text: `Esta ação não pode ser desfeita. Confirma a exclusão da movimentação #${idMovimentacao}?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: async () => {
        try {
          await excluirMovimentacao(idMovimentacao)
          await carregarDados()
          showAlert({ type: 'success', text: `Movimentação ${idMovimentacao} excluída!`, toast: true })
        } catch {
          showAlert({ type: 'error', text: 'Não foi possível excluir a movimentação.', toast: true })
        }
      },
    })
  }

  const statusRetirada = rastreadorBase?.status ?? null

  const podeGerenciarContrato = useMemo(() => {
    if (statusRetirada !== 'EM_USO' && statusRetirada !== 'CONTRATO_VENCIDO') return false
    if (historicoCompleto.length === 0) return false
    const ultima = historicoCompleto[0]
    if (ultima.tipoEvento === 'RETIRADA') return false
    const teveInstalacao = historicoCompleto.some(
      (m) => m.tipoEvento === 'INSTALACAO' || m.tipoEvento === 'TRANSFERENCIA',
    )
    if (!teveInstalacao) return false
    return ultima.tipoOperacao === 'COMODATO'
  }, [historicoCompleto, statusRetirada])

  const podeEncerrarContrato = podeGerenciarContrato
  const podeRenovarContrato = podeGerenciarContrato

  const manutencaoAtiva =
    rastreadorBase?.status === 'EM_MANUTENCAO' &&
    historicoCompleto[0]?.tipoEvento === 'MANUTENCAO'
  const podeMarcarConsertado = statusRetirada === 'DANIFICADO'
  const statusAnteriorManutencao = STATUS_OPERACIONAL_RASTREADOR_LABEL[
    resolverStatusAnteriorManutencao(
      historicoCompleto.map((m) => ({
        evento: m.tipoEvento,
        equipamentoRecuperado: m.equipamentoRecuperado,
      })),
    )
  ]

  function handleEncerrarContrato() {
    if (!id) return
    showAlert({
      type: 'warning',
      title: 'Encerrar contrato?',
      text: 'O contrato será encerrado e o rastreador ficará com status "Aguardando Retirada" até ser coletado em campo.',
      showCancelButton: true,
      confirmButtonText: 'Encerrar contrato',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: async () => {
        try {
          const result = await encerrarContratoRastreador(id)
          await carregarDados()
          showAlert({
            type: 'success',
            text: result?.mensagem ?? 'Contrato encerrado. Rastreador aguardando retirada em campo.',
            toast: true,
          })
        } catch {
          showAlert({
            type: 'error',
            text: 'Não foi possível encerrar o contrato deste rastreador.',
            toast: true,
          })
        }
      },
    })
  }

  function handleFinalizarManutencao() {
    if (!id) return
    showAlert({
      type: 'warning',
      title: 'Finalizar manutenção?',
      text: `O rastreador voltará para o status anterior: "${statusAnteriorManutencao}".`,
      showCancelButton: true,
      confirmButtonText: 'Finalizar Manutenção',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: async () => {
        try {
          const result = await finalizarManutencaoRastreador(id)
          await carregarDados()
          showAlert({
            type: 'success',
            text: result?.mensagem ?? 'Manutenção finalizada. Status anterior restaurado.',
            toast: true,
          })
        } catch {
          showAlert({
            type: 'error',
            text: 'Não foi possível finalizar a manutenção deste rastreador.',
            toast: true,
          })
        }
      },
    })
  }

  function handleMarcarConsertado() {
    if (!id) return
    showAlert({
      type: 'warning',
      title: 'Rastreador consertado?',
      text: 'O equipamento voltará para o status "Em estoque" e ficará disponível para nova instalação.',
      showCancelButton: true,
      confirmButtonText: 'Confirmar conserto',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: async () => {
        try {
          const result = await marcarRastreadorConsertado(id)
          await carregarDados()
          showAlert({
            type: 'success',
            text: result?.mensagem ?? 'Rastreador consertado e disponível em estoque.',
            toast: true,
          })
        } catch {
          showAlert({
            type: 'error',
            text: 'Não foi possível marcar o rastreador como consertado.',
            toast: true,
          })
        }
      },
    })
  }

  if (!id) {
    return (
      <div className="rastreador-detalhes-page">
        <p className="rastreador-detalhes-page__empty">Rastreador não informado.</p>
      </div>
    )
  }

  if (loadingDados) {
    return (
      <div className="rastreador-detalhes-page">
        <LoadingRipple active message="Carregando detalhes do rastreador..." />
        <p className="rastreador-detalhes-page__empty">Carregando detalhes do rastreador...</p>
      </div>
    )
  }

  if (!rastreadorDetalhes) {
    return (
      <div className="rastreador-detalhes-page">
        <p className="rastreador-detalhes-page__empty">Rastreador não encontrado.</p>
      </div>
    )
  }

  return (
    <div className="rastreador-detalhes-page">
      <div className="rastreador-detalhes-page__header">
        <div>
          <h1 className="rastreador-detalhes-page__title">Detalhes do Rastreador</h1>
          <p className="rastreador-detalhes-page__subtitle">
            Visualize as informações completas do rastreador
          </p>
        </div>
        <button
          type="button"
          className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--primary"
          onClick={novaMovimentacao}
        >
          <Plus size={18} />
          Nova Movimentação
        </button>
      </div>

      <section className="rastreador-detalhes-page__id-card">
        <div>
          <div className="rastreador-detalhes-page__id-label">ID do Rastreador</div>
          <div className="rastreador-detalhes-page__id-row">
            <h2 className="rastreador-detalhes-page__id-value">{rastreadorDetalhes.id}</h2>
            <span className="rastreador-detalhes-page__badge rastreador-detalhes-page__badge--alugado">
              {formatStatusParaUsuario(rastreadorDetalhes.status)}
            </span>
            {statusRetirada === 'AGUARDANDO_RETIRADA' && (
              <span className="rastreador-detalhes-page__badge rastreador-detalhes-page__badge--aguardando-retirada">
                Aguardando Retirada
              </span>
            )}
            {statusRetirada === 'RETIRADA_AGENDADA' && (
              <span className="rastreador-detalhes-page__badge rastreador-detalhes-page__badge--retirada-agendada">
                Retirada Agendada
              </span>
            )}
            {statusRetirada === 'CONTRATO_VENCIDO' && (
              <span className="rastreador-detalhes-page__badge rastreador-detalhes-page__badge--contrato-vencido">
                Contrato vencido
              </span>
            )}
          </div>
          <div className="rastreador-detalhes-page__status-text">Status: {rastreadorDetalhes.statusInstalacao}</div>
        </div>
        {(podeEncerrarContrato || podeRenovarContrato || manutencaoAtiva || podeMarcarConsertado) ? (
          <div className="rastreador-detalhes-page__contract-actions">
            {podeEncerrarContrato ? (
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--secondary"
                onClick={handleEncerrarContrato}
              >
                Encerrar contrato
              </button>
            ) : null}
            {podeRenovarContrato ? (
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--secondary"
                onClick={() => setRenovarContratoModalOpen(true)}
              >
                Renovar contrato
              </button>
            ) : null}
            {manutencaoAtiva ? (
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--secondary rastreador-detalhes-page__btn--finish-maintenance"
                onClick={handleFinalizarManutencao}
              >
                Finalizar Manutenção
              </button>
            ) : null}
            {podeMarcarConsertado ? (
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--secondary rastreador-detalhes-page__btn--finish-maintenance"
                onClick={handleMarcarConsertado}
              >
                Rastreador consertado
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="rastreador-detalhes-page__cards-grid">
        <section className="rastreador-detalhes-page__info-card">
          <h3 className="rastreador-detalhes-page__card-title">
            <SectionCardIcon variant="info" />
            Informações Gerais
          </h3>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Marca</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.marca}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Modelo</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.modelo}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Data de Entrada</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.dataEntrada}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Observação</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.observacao}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Alterado por</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.alteradoPor}</span>
          </div>
        </section>

        <section className="rastreador-detalhes-page__info-card">
          <h3 className="rastreador-detalhes-page__card-title">
            <SectionCardIcon variant="vehicle" />
            Veículo atual
          </h3>
          {rastreadorDetalhes.veiculoAtual ? (
            <>
              <div className="rastreador-detalhes-page__info-row">
                <span className="rastreador-detalhes-page__info-label">Veículo / Placa</span>
                <span className="rastreador-detalhes-page__info-value">
                  {rastreadorDetalhes.veiculoAtual.veiculo}{' '}
                  <span className="rastreador-detalhes-page__placa">{rastreadorDetalhes.veiculoAtual.placa}</span>
                </span>
              </div>
              <div className="rastreador-detalhes-page__info-row">
                <span className="rastreador-detalhes-page__info-label">Cliente</span>
                <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.veiculoAtual.cliente}</span>
              </div>
              <div className="rastreador-detalhes-page__info-row">
                <span className="rastreador-detalhes-page__info-label">Data da Instalação</span>
                <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.veiculoAtual.dataInstalacao}</span>
              </div>
              <div className="rastreador-detalhes-page__info-row">
                <span className="rastreador-detalhes-page__info-label">Instalador</span>
                <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.veiculoAtual.instalador}</span>
              </div>
            </>
          ) : (
            <p className="rastreador-detalhes-page__empty">Nenhum veículo vinculado</p>
          )}
        </section>

        <section className="rastreador-detalhes-page__info-card">
          <h3 className="rastreador-detalhes-page__card-title">
            <SectionCardIcon variant="summary" />
            Resumo
          </h3>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Total de veículos já utilizados</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.resumo.totalVeiculos}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Data da primeira instalação</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.resumo.primeiraInstalacao}</span>
          </div>
          <div className="rastreador-detalhes-page__info-row">
            <span className="rastreador-detalhes-page__info-label">Tempo de uso total</span>
            <span className="rastreador-detalhes-page__info-value">{rastreadorDetalhes.resumo.tempoUso}</span>
          </div>
          <div
            className={`rastreador-detalhes-page__alert${
              rastreadorDetalhes.resumo.alertaNivel === 'ok'
                ? ' rastreador-detalhes-page__alert--ok'
                : ''
            }`}
          >
            <span className="rastreador-detalhes-page__alert-icon">
              <AlertTriangle
                size={18}
                color={rastreadorDetalhes.resumo.alertaNivel === 'ok' ? '#166534' : '#b45309'}
                strokeWidth={2}
                aria-hidden
              />
            </span>
            <span className="rastreador-detalhes-page__alert-text">{rastreadorDetalhes.resumo.alerta}</span>
          </div>
        </section>
      </div>

      {/* ── Acessórios Associados ── */}
      <section className="rastreador-detalhes-page__history-card" style={{ marginBottom: '1.5rem' }}>
        <div className="rastreador-detalhes-page__history-header">
          <h3 className="rastreador-detalhes-page__card-title">
            <SectionCardIcon variant="accessories" />
            Acessórios Associados
          </h3>
        </div>
        <p className="rastreador-detalhes-page__history-subtitle">
          Acessórios vinculados a este rastreador
        </p>

        {acessoriosLoading ? (
          <p className="rastreador-detalhes-page__empty">Carregando acessórios...</p>
        ) : acessorios.length === 0 ? (
          <div className="rastreador-detalhes-page__acessorios-empty">
            <Package size={28} color="#9ca3af" strokeWidth={1.75} aria-hidden />
            <p>Nenhum acessório associado a este rastreador.</p>
          </div>
        ) : (
          <>
            <div className="rastreador-detalhes-page__table-card tpf-table-card">
              <div className="rastreador-detalhes-page__table-wrap tpf-table-card__scroll">
                <table className="rastreador-detalhes-page__table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Categoria</th>
                      <th>Tipo</th>
                      <th>Identificador</th>
                      <th>Nome</th>
                      <th>Marca</th>
                      <th>Modelo</th>
                      <th>Detalhes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {acessoriosPaginados.map((a) => (
                      <tr key={a.id}>
                        <td style={{ fontWeight: 600 }}>{a.id}</td>
                        <td><BadgeCategoria categoria={a.categoria} /></td>
                        <td>{a.tipo ?? '—'}</td>
                        <td>{a.identificador ?? '—'}</td>
                        <td>{a.nome ?? '—'}</td>
                        <td>{a.marca ?? '—'}</td>
                        <td>{a.modelo ?? '—'}</td>
                        <td>
                          {a.categoria === 'CHIP' ? (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-gray)' }}>
                              {a.operadora} · {a.numeroTelefone}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-gray)' }}>
                              {a.observacao ?? '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {acessorios.length > itensPorPaginaAcessorios && (
                <TablePaginationFooter
                  paginaAtual={paginaAcessorios}
                  totalPaginas={totalPaginasAcessorios}
                  totalItens={acessorios.length}
                  itensPorPagina={itensPorPaginaAcessorios}
                  onPaginaChange={setPaginaAcessorios}
                />
              )}
            </div>
          </>
        )}
      </section>

      {/* ── Histórico ── */}
      <section className="rastreador-detalhes-page__history-card">
        <div className="rastreador-detalhes-page__history-header">
          <h3 className="rastreador-detalhes-page__card-title">
            <SectionCardIcon variant="history" />
            Histórico do Rastreador
          </h3>
        </div>
        <p className="rastreador-detalhes-page__history-subtitle">
          Acompanhe o histórico completo de utilização deste rastreador
        </p>

        <div className="rastreador-detalhes-page__filters">
          <div className="rastreador-detalhes-page__filter-group">
            <label className="rastreador-detalhes-page__filter-label">Tipo de Operação</label>
            <select
              className="rastreador-detalhes-page__filter-select"
              value={tipoOperacaoFiltro}
              onChange={(e) => setTipoOperacaoFiltro(e.target.value)}
            >
              <option value="">Tipo</option>
              <option value="COMODATO">Comodato</option>
              <option value="VENDIDO">Vendido</option>
            </select>
          </div>
          <div className="rastreador-detalhes-page__filter-group">
            <label className="rastreador-detalhes-page__filter-label">Tipo de Evento</label>
            <select
              className="rastreador-detalhes-page__filter-select"
              value={tipoEventoFiltro}
              onChange={(e) => setTipoEventoFiltro(e.target.value)}
            >
              <option value="">Tipo</option>
              <option value="INSTALACAO">Instalação</option>
              <option value="RETIRADA">Retirada</option>
              <option value="MANUTENCAO">Manutenção</option>
              <option value="TRANSFERENCIA">Transferência</option>
            </select>
          </div>

          {/* Date range pickers */}
          <div className="rastreador-detalhes-page__filter-group">
            <label className="rastreador-detalhes-page__filter-label">Data Inicial</label>
            <DatePicker
              value={dataInicio}
              onChange={handleDataInicio}
              maxDate={dataFim ?? dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                  sx: {
                    width: '100%',
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>
          <div className="rastreador-detalhes-page__filter-group">
            <label className="rastreador-detalhes-page__filter-label">Data Final</label>
            <DatePicker
              value={dataFim}
              onChange={handleDataFim}
              minDate={dataInicio ?? undefined}
              maxDate={dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                  sx: {
                    width: '100%',
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>

          <div className="rastreador-detalhes-page__filter-group rastreador-detalhes-page__filter-group--btn">
            <span className="rastreador-detalhes-page__filter-label rastreador-detalhes-page__filter-label--actions" aria-hidden>
              Ações
            </span>
            <div className="rastreador-detalhes-page__filter-actions">
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--primary"
                onClick={aplicarFiltrosHistorico}
              >
                Filtrar
              </button>
              <button
                type="button"
                className="rastreador-detalhes-page__btn rastreador-detalhes-page__btn--secondary"
                onClick={limparFiltrosHistorico}
              >
                Limpar Filtro
              </button>
            </div>
          </div>
        </div>

        {dataErro && (
          <p className="rastreador-detalhes-page__date-error">{dataErro}</p>
        )}

        <div className="rastreador-detalhes-page__table-card tpf-table-card">
          <div className="rastreador-detalhes-page__table-wrap tpf-table-card__scroll">
            <table className="rastreador-detalhes-page__table">
              <thead>
                <tr>
                  <th>Tipo de Evento</th>
                  <th>Instalador</th>
                  <th>Cliente responsável</th>
                  <th>Tipo de Operação</th>
                  <th>Veículo/Placa</th>
                  <th>Data</th>
                  <th>Responsável</th>
                  {podeGerenciarMovimentacoes && <th>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {historicoPaginado.length > 0 ? (
                  historicoPaginado.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className={`rastreador-detalhes-page__badge ${getTipoEventoBadgeClass(item.tipoEvento)}`}>
                          {formatEventoParaUsuario(item.tipoEvento)}
                        </span>
                      </td>
                      <td>{item.instalador}</td>
                      <td>{item.cliente}</td>
                      <td>
                        <span className="rastreador-detalhes-page__badge rastreador-detalhes-page__badge--alugado">
                          {formatTipoOperacaoParaUsuario(item.tipoOperacao)}
                        </span>
                      </td>
                      <td>{item.veiculoPlaca}</td>
                      <td>{item.data}</td>
                      <td>{item.responsavel}</td>
                      {podeGerenciarMovimentacoes && (
                        <td>
                          <div className="rastreador-detalhes-page__row-actions">
                            <button
                              type="button"
                              className="rastreador-detalhes-page__action-btn rastreador-detalhes-page__action-btn--delete"
                              title="Excluir"
                              onClick={() => handleExcluirMovimentacao(item.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={totalColunasHistorico} className="rastreador-detalhes-page__empty-row">
                      Nenhum registro encontrado com os filtros aplicados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {historicoFiltrado.length > 0 && (
            <TablePaginationFooter
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalItens={historicoFiltrado.length}
              itensPorPagina={itensPorPagina}
              onPaginaChange={setPaginaAtual}
            />
          )}
        </div>
      </section>

      <RenovarContratoModal
        open={renovarContratoModalOpen}
        rastreadorId={id}
        onClose={() => setRenovarContratoModalOpen(false)}
        onSuccess={carregarDados}
      />
    </div>
  )
}
