import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  User,
  Phone,
  MapPin,
  FileText,
  Wrench,
  Trash2,
  AlertTriangle,
  Eye,
  Search,
  Wallet,
  CircleDollarSign,
  Check,
} from 'lucide-react'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs, { type Dayjs } from 'dayjs'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { OcorrenciasInstaladorModal } from '../components/modals/Instalador/OcorrenciasInstaladorModal'
import { AppSelect } from '../components/AppSelect/AppSelect'
import showAlert from '../components/ShowAlert/showAlert'
import { buscarInstaladorPorId } from '../services/instaladoresApi'
import { listarMovimentacoes, registrarPagamentoInstalador, type EventoMovimentacao } from '../services/movimentacoesApi'
import { listarOcorrencias } from '../services/ocorrenciaService'
import type { IInstalador } from '../types/instaladores'
import './styles/InstaladorDetalhesPage.css'

interface MovimentacaoUI {
  id: number
  dataOperacao: string
  evento: EventoMovimentacao
  cliente: string
  veiculo: string
  placa: string
  cidade: string
  rastreadorId: string
  kit: string
  observacao: string
  pagamentoInstaladorRealizado: boolean
  pagamentoInstaladorEm?: string | null
  pagamentoInstaladorPor?: string | null
  pagavel: boolean
  valorServico: number
}

interface Estatisticas {
  totalMovimentacoes: number
  instalacoes: number
  manutencoes: number
  retiradas: number
  pagamentosEmAberto: number
  ocorrencias: {
    total: number
    abertas: number
  }
}

const ITENS_POR_PAGINA = 8

const EVENTOS_PAGAVEIS: EventoMovimentacao[] = ['INSTALACAO', 'MANUTENCAO', 'RETIRADA']

const EVENTO_LABEL: Record<EventoMovimentacao, string> = {
  INSTALACAO: 'Instalação',
  MANUTENCAO: 'Manutenção',
  RETIRADA: 'Retirada',
  TRANSFERENCIA: 'Transferência',
}

function formatCurrency(value: number | undefined | null): string {
  return (value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function eventoBadgeClass(evento: EventoMovimentacao): string {
  if (evento === 'INSTALACAO') return 'instalador-detalhes__badge--success'
  if (evento === 'MANUTENCAO') return 'instalador-detalhes__badge--warning'
  if (evento === 'RETIRADA') return 'instalador-detalhes__badge--danger'
  return 'instalador-detalhes__badge--info'
}

function valorServicoPorEvento(instalador: IInstalador, evento: EventoMovimentacao): number {
  if (evento === 'INSTALACAO') return instalador.valorInstalacao
  if (evento === 'MANUTENCAO') return instalador.valorManutencao
  if (evento === 'RETIRADA') return instalador.valorRetirada
  return 0
}

function isMovimentacaoPagavel(evento: EventoMovimentacao): boolean {
  return EVENTOS_PAGAVEIS.includes(evento)
}

function parseDateTimeBR(dataBR: string): Dayjs | null {
  if (!dataBR) return null
  const [dataParte, horaParte] = dataBR.trim().split(' ')
  const partes = dataParte.split('/')
  if (partes.length !== 3) {
    const fallback = dayjs(dataParte)
    return fallback.isValid() ? fallback : null
  }
  const [dia, mes, ano] = partes
  const hora = horaParte?.trim() ? `${horaParte}:00`.slice(0, 8) : '00:00:00'
  const d = dayjs(`${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')} ${hora}`)
  return d.isValid() ? d : null
}

export function InstaladorDetalhesPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [instalador, setInstalador] = useState<IInstalador | null>(null)
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoUI[]>([])
  const [estatisticas, setEstatisticas] = useState<Estatisticas | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(false)

  const [modalOcorrenciasOpen, setModalOcorrenciasOpen] = useState(false)

  const [buscaTexto, setBuscaTexto] = useState('')
  const [tipoMovimentacao, setTipoMovimentacao] = useState('')
  const [cidadeFiltro, setCidadeFiltro] = useState('')
  const [dataInicio, setDataInicio] = useState<Dayjs | null>(null)
  const [dataFim, setDataFim] = useState<Dayjs | null>(null)
  const [dataErro, setDataErro] = useState('')

  const [paginaAtual, setPaginaAtual] = useState(1)

  const carregarDados = useCallback(async () => {
    if (!id) {
      setLoading(false)
      setErro(true)
      return
    }
    setLoading(true)
    setErro(false)
    try {
      const [instaladorResp, movimentacoesResp, ocorrenciasResp] = await Promise.all([
        buscarInstaladorPorId(id),
        listarMovimentacoes(),
        listarOcorrencias().catch(() => []),
      ])

      setInstalador(instaladorResp)

      const localizacao = `${instaladorResp.cidade} - ${instaladorResp.estado}`
      const movsDoInstalador = movimentacoesResp
        .filter((m) => m.instaladorId === id)
        .sort((a, b) => {
          const da = parseDateTimeBR(a.dataOperacao)?.valueOf() ?? 0
          const db = parseDateTimeBR(b.dataOperacao)?.valueOf() ?? 0
          return db - da
        })
        .map<MovimentacaoUI>((m) => {
          const pagavel = isMovimentacaoPagavel(m.evento)
          return {
            id: m.id,
            dataOperacao: m.dataOperacao,
            evento: m.evento,
            cliente: m.cliente ?? '—',
            veiculo: m.veiculo ?? '—',
            placa: m.placa ?? '—',
            cidade: localizacao,
            rastreadorId: m.rastreadorId ?? '—',
            kit: m.kitNome ?? '—',
            observacao: m.observacoes ?? '—',
            pagamentoInstaladorRealizado: Boolean(m.pagamentoInstaladorRealizado),
            pagamentoInstaladorEm: m.pagamentoInstaladorEm,
            pagamentoInstaladorPor: m.pagamentoInstaladorPor,
            pagavel,
            valorServico: valorServicoPorEvento(instaladorResp, m.evento),
          }
        })

      setMovimentacoes(movsDoInstalador)

      const nomeAlvo = instaladorResp.nomeCompleto.trim().toLowerCase()
      const ocorrenciasDoInstalador = ocorrenciasResp.filter(
        (o) => (o.instalador ?? '').trim().toLowerCase() === nomeAlvo,
      )

      const pagamentosEmAberto = movsDoInstalador.filter(
        (m) => m.pagavel && !m.pagamentoInstaladorRealizado,
      ).length

      setEstatisticas({
        totalMovimentacoes: movsDoInstalador.length,
        instalacoes: movsDoInstalador.filter((m) => m.evento === 'INSTALACAO').length,
        manutencoes: movsDoInstalador.filter((m) => m.evento === 'MANUTENCAO').length,
        retiradas: movsDoInstalador.filter((m) => m.evento === 'RETIRADA').length,
        pagamentosEmAberto,
        ocorrencias: {
          total: ocorrenciasDoInstalador.length,
          abertas: ocorrenciasDoInstalador.filter((o) => o.status !== 'RESOLVIDO').length,
        },
      })
    } catch (error) {

      setErro(true)
      setInstalador(null)
      setMovimentacoes([])
      setEstatisticas(null)
      showAlert({ type: 'error', text: 'Não foi possível carregar os dados do instalador.', toast: true })
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  const cidadesDisponiveis = useMemo(() => {
    const set = new Set(movimentacoes.map((m) => m.cidade).filter((c) => c && c !== '—'))
    return Array.from(set)
  }, [movimentacoes])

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
    setPaginaAtual(1)
  }

  function handleDataFim(value: Dayjs | null) {
    setDataFim(value)
    validarDatas(dataInicio, value)
    setPaginaAtual(1)
  }

  const movimentacoesFiltradas = useMemo(() => {
    const busca = buscaTexto.trim().toLowerCase()
    const filtradas = movimentacoes.filter((m) => {
      if (tipoMovimentacao && m.evento !== tipoMovimentacao) return false
      if (cidadeFiltro && m.cidade !== cidadeFiltro) return false
      if (busca) {
        const alvo = `${m.cliente} ${m.veiculo} ${m.placa}`.toLowerCase()
        if (!alvo.includes(busca)) return false
      }
      if (dataInicio || dataFim) {
        const data = parseDateTimeBR(m.dataOperacao)
        if (!data) return false
        if (dataInicio && data.isBefore(dataInicio, 'day')) return false
        if (dataFim && data.isAfter(dataFim, 'day')) return false
      }
      return true
    })

    return [...filtradas].sort((a, b) => {
      const aPendente = a.pagavel && !a.pagamentoInstaladorRealizado ? 1 : 0
      const bPendente = b.pagavel && !b.pagamentoInstaladorRealizado ? 1 : 0
      if (aPendente !== bPendente) return bPendente - aPendente
      const da = parseDateTimeBR(a.dataOperacao)?.valueOf() ?? 0
      const db = parseDateTimeBR(b.dataOperacao)?.valueOf() ?? 0
      return db - da
    })
  }, [movimentacoes, buscaTexto, tipoMovimentacao, cidadeFiltro, dataInicio, dataFim])

  useEffect(() => {
    setPaginaAtual(1)
  }, [buscaTexto, tipoMovimentacao, cidadeFiltro, dataInicio, dataFim])

  const totalPaginas = Math.max(1, Math.ceil(movimentacoesFiltradas.length / ITENS_POR_PAGINA))
  const movimentacoesPaginadas = useMemo(() => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
    return movimentacoesFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA)
  }, [movimentacoesFiltradas, paginaAtual])

  function abrirModalOcorrencias() {
    setModalOcorrenciasOpen(true)
  }

  function confirmarPagamento(movimentacao: MovimentacaoUI) {
    showAlert({
      type: 'warning',
      title: 'Registrar pagamento?',
      text: `Confirma o pagamento de ${formatCurrency(movimentacao.valorServico)} ao instalador referente à ${EVENTO_LABEL[movimentacao.evento].toLowerCase()} de ${movimentacao.dataOperacao}?`,
      showCancelButton: true,
      confirmButtonText: 'Confirmar pagamento',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a5c40',
      cancelButtonColor: '#6b7280',
      onConfirm: async () => {
        try {
          const atualizado = await registrarPagamentoInstalador(movimentacao.id, true)
          setMovimentacoes((prev) =>
            prev.map((item) =>
              item.id === movimentacao.id
                ? {
                    ...item,
                    pagamentoInstaladorRealizado: Boolean(atualizado.pagamentoInstaladorRealizado),
                    pagamentoInstaladorEm: atualizado.pagamentoInstaladorEm,
                    pagamentoInstaladorPor: atualizado.pagamentoInstaladorPor,
                  }
                : item,
            ),
          )
          setEstatisticas((prev) =>
            prev
              ? {
                  ...prev,
                  pagamentosEmAberto: Math.max(0, prev.pagamentosEmAberto - 1),
                }
              : prev,
          )
          showAlert({ type: 'success', text: 'Pagamento registrado com sucesso.', toast: true })
        } catch {
          showAlert({ type: 'error', text: 'Não foi possível registrar o pagamento.', toast: true })
        }
      },
    })
  }

  if (loading) {
    return (
      <div className="instalador-detalhes">
        <LoadingRipple active message="Carregando detalhes do instalador..." />
      </div>
    )
  }

  if (erro || !instalador) {
    return (
      <div className="instalador-detalhes">
        <p className="instalador-detalhes__empty">Instalador não encontrado.</p>
      </div>
    )
  }

  const possuiOcorrencias = (estatisticas?.ocorrencias.total ?? 0) > 0

  return (
    <div className="instalador-detalhes">
      <header className="instalador-detalhes__top">
        <h1 className="instalador-detalhes__title">Detalhes do Instalador</h1>
        <p className="instalador-detalhes__subtitle">
          Consulte dados do instalador, regiões atendidas e histórico de movimentações realizadas.
        </p>
      </header>

      <section className="instalador-detalhes__profile-card">
        <div className="instalador-detalhes__avatar">
          <User size={36} />
        </div>
        <div className="instalador-detalhes__profile-main">
          <div className="instalador-detalhes__profile-name-row">
            <h2 className="instalador-detalhes__profile-name">{instalador.nomeCompleto}</h2>
            <span
              className={`instalador-detalhes__badge ${
                instalador.ativo ? 'instalador-detalhes__badge--active' : 'instalador-detalhes__badge--inactive'
              }`}
            >
              <span className="instalador-detalhes__badge-dot" /> {instalador.ativo ? 'Ativo' : 'Inativo'}
            </span>
            {possuiOcorrencias ? (
              <span className="instalador-detalhes__badge instalador-detalhes__badge--alert">
                <AlertTriangle size={14} /> Possui ocorrências
              </span>
            ) : null}
          </div>

          <div className="instalador-detalhes__profile-contacts">
            <div className="instalador-detalhes__contact">
              <span className="instalador-detalhes__contact-label">
                <Phone size={14} /> Telefone
              </span>
              <span className="instalador-detalhes__contact-value">{instalador.telefone || '—'}</span>
            </div>
            <div className="instalador-detalhes__contact">
              <span className="instalador-detalhes__contact-label">
                <MapPin size={14} /> Cidade base
              </span>
              <span className="instalador-detalhes__contact-value">
                {instalador.cidade} - {instalador.estado}
              </span>
            </div>
          </div>

          <div className="instalador-detalhes__values">
            <div className="instalador-detalhes__value-item">
              <span className="instalador-detalhes__value-label">Valor instalação</span>
              <span className="instalador-detalhes__value-amount">{formatCurrency(instalador.valorInstalacao)}</span>
            </div>
            <div className="instalador-detalhes__value-item">
              <span className="instalador-detalhes__value-label">Valor manutenção</span>
              <span className="instalador-detalhes__value-amount">{formatCurrency(instalador.valorManutencao)}</span>
            </div>
            <div className="instalador-detalhes__value-item">
              <span className="instalador-detalhes__value-label">Valor retirada</span>
              <span className="instalador-detalhes__value-amount">{formatCurrency(instalador.valorRetirada)}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="instalador-detalhes__metrics">
        <div className="instalador-detalhes__metric-card">
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--neutral">
            <FileText size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Total de movimentações</span>
            <span className="instalador-detalhes__metric-value">{estatisticas?.totalMovimentacoes ?? 0}</span>
          </div>
        </div>

        <div className="instalador-detalhes__metric-card">
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--green">
            <Wrench size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Instalações</span>
            <span className="instalador-detalhes__metric-value">{estatisticas?.instalacoes ?? 0}</span>
          </div>
        </div>

        <div className="instalador-detalhes__metric-card">
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--yellow">
            <Wrench size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Manutenções</span>
            <span className="instalador-detalhes__metric-value">{estatisticas?.manutencoes ?? 0}</span>
          </div>
        </div>

        <div className="instalador-detalhes__metric-card">
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--red">
            <Trash2 size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Retiradas</span>
            <span className="instalador-detalhes__metric-value">{estatisticas?.retiradas ?? 0}</span>
          </div>
        </div>

        <div className="instalador-detalhes__metric-card instalador-detalhes__metric-card--highlight">
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--amber">
            <Wallet size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Pagamentos em aberto</span>
            <div className="instalador-detalhes__metric-value-row">
              <span className="instalador-detalhes__metric-value">{estatisticas?.pagamentosEmAberto ?? 0}</span>
              {(estatisticas?.pagamentosEmAberto ?? 0) > 0 ? (
                <span className="instalador-detalhes__badge instalador-detalhes__badge--alert instalador-detalhes__badge--sm">
                  Pendente
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div
          className="instalador-detalhes__metric-card instalador-detalhes__metric-card--clickable"
          onClick={abrirModalOcorrencias}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              abrirModalOcorrencias()
            }
          }}
        >
          <span className="instalador-detalhes__metric-icon instalador-detalhes__metric-icon--red">
            <AlertTriangle size={22} />
          </span>
          <div className="instalador-detalhes__metric-content">
            <span className="instalador-detalhes__metric-label">Ocorrências relacionadas</span>
            <div className="instalador-detalhes__metric-value-row">
              <span className="instalador-detalhes__metric-value">{estatisticas?.ocorrencias.total ?? 0}</span>
              {estatisticas && estatisticas.ocorrencias.abertas > 0 ? (
                <span className="instalador-detalhes__badge instalador-detalhes__badge--alert instalador-detalhes__badge--sm">
                  {estatisticas.ocorrencias.abertas} em aberto
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="instalador-detalhes__history">
        <div className="instalador-detalhes__filters">
          <div className="instalador-detalhes__filter-group instalador-detalhes__filter-group--search">
            <div className="instalador-detalhes__search-wrap">
              <Search size={16} className="instalador-detalhes__search-icon" />
              <input
                className="instalador-detalhes__search"
                type="text"
                placeholder="Buscar por cliente ou veículo..."
                value={buscaTexto}
                onChange={(e) => setBuscaTexto(e.target.value)}
                aria-label="Buscar por cliente ou veículo"
              />
            </div>
          </div>
          <div className="instalador-detalhes__filter-group">
            <label className="instalador-detalhes__filter-label">Tipo de movimentação</label>
            <AppSelect
              value={tipoMovimentacao}
              onChange={setTipoMovimentacao}
              options={[
                { value: '', label: 'Todos' },
                { value: 'INSTALACAO', label: 'Instalação' },
                { value: 'MANUTENCAO', label: 'Manutenção' },
                { value: 'RETIRADA', label: 'Retirada' },
              ]}
              sx={{ width: '100%' }}
            />
          </div>
          <div className="instalador-detalhes__filter-group">
            <label className="instalador-detalhes__filter-label">Cidade</label>
            <AppSelect
              value={cidadeFiltro}
              onChange={setCidadeFiltro}
              options={[
                { value: '', label: 'Todas' },
                ...cidadesDisponiveis.map((c) => ({ value: c, label: c })),
              ]}
              sx={{ width: '100%' }}
            />
          </div>
          <div className="instalador-detalhes__filter-group">
            <label className="instalador-detalhes__filter-label">Data inicial</label>
            <DatePicker
              value={dataInicio}
              onChange={handleDataInicio}
              maxDate={dataFim ?? dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: {
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>
          <div className="instalador-detalhes__filter-group">
            <label className="instalador-detalhes__filter-label">Data final</label>
            <DatePicker
              value={dataFim}
              onChange={handleDataFim}
              minDate={dataInicio ?? undefined}
              maxDate={dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: {
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>
        </div>

        {dataErro ? <p className="instalador-detalhes__date-error">{dataErro}</p> : null}

        <div className="instalador-detalhes__table-card tpf-table-card">
          <div className="instalador-detalhes__table-wrap tpf-table-card__scroll">
            <table className="instalador-detalhes__table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo de movimentação</th>
                  <th>Cliente</th>
                  <th>Veículo / Placa</th>
                  <th>Cidade / Local</th>
                  <th>Rastreador</th>
                  <th>Kit</th>
                  <th>Observação</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {movimentacoesPaginadas.length > 0 ? (
                  movimentacoesPaginadas.map((m) => {
                    const pendentePagamento = m.pagavel && !m.pagamentoInstaladorRealizado
                    const rowClass = pendentePagamento
                      ? 'instalador-detalhes__row--notif'
                      : m.pagavel && m.pagamentoInstaladorRealizado
                        ? 'instalador-detalhes__row--paid'
                        : undefined
                    return (
                    <tr key={m.id} className={rowClass}>
                      <td>
                        {pendentePagamento ? (
                          <span className="instalador-detalhes__notif-dot" aria-hidden />
                        ) : null}
                        {m.dataOperacao}
                      </td>
                      <td>
                        <span className={`instalador-detalhes__badge ${eventoBadgeClass(m.evento)}`}>
                          {EVENTO_LABEL[m.evento] ?? m.evento}
                        </span>
                        {pendentePagamento ? (
                          <span className="instalador-detalhes__notif-hint">
                            Pagamento pendente · {formatCurrency(m.valorServico)}
                          </span>
                        ) : null}
                      </td>
                      <td>{m.cliente}</td>
                      <td>
                        {m.veiculo}
                        <br />
                        <span className="instalador-detalhes__placa">{m.placa}</span>
                      </td>
                      <td>{m.cidade}</td>
                      <td>{m.rastreadorId}</td>
                      <td>{m.kit}</td>
                      <td className="instalador-detalhes__obs">{m.observacao}</td>
                      <td>
                        <div className="instalador-detalhes__actions">
                          {pendentePagamento ? (
                            <button
                              type="button"
                              className="instalador-detalhes__action-btn instalador-detalhes__action-btn--pay"
                              title="Registrar pagamento"
                              aria-label={`Registrar pagamento da movimentação ${m.id}`}
                              onClick={() => confirmarPagamento(m)}
                            >
                              <CircleDollarSign size={16} />
                            </button>
                          ) : m.pagavel && m.pagamentoInstaladorRealizado ? (
                            <span className="instalador-detalhes__pago-badge" title={m.pagamentoInstaladorEm ?? undefined}>
                              <Check size={12} /> Pago
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className="instalador-detalhes__action-btn"
                            title="Visualizar movimentação"
                            aria-label={`Visualizar movimentação ${m.id}`}
                            onClick={() =>
                              navigate(`/equipamentos/estoque/rastreadores/${m.rastreadorId}`, {
                                state: {
                                  backTo: `/instaladores/${id}`,
                                  backLabel: 'Voltar ao instalador',
                                },
                              })
                            }
                          >
                            <Eye size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="instalador-detalhes__empty-row">
                      Nenhuma movimentação encontrada com os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <TablePaginationFooter
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={movimentacoesFiltradas.length}
            itensPorPagina={ITENS_POR_PAGINA}
            onPaginaChange={setPaginaAtual}
          />
        </div>
      </section>

      <OcorrenciasInstaladorModal
        open={modalOcorrenciasOpen}
        instaladorNome={instalador.nomeCompleto}
        onClose={() => setModalOcorrenciasOpen(false)}
        backTo={`/instaladores/${id}`}
        backLabel="Voltar ao instalador"
      />
    </div>
  )
}
