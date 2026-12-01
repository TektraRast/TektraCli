import { useCallback, useEffect, useState } from 'react'
import { Search, Pencil, Trash2, BarChart3, Truck, Tag } from 'lucide-react'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { DateRangeFilter } from '../components/DateRangeFilter/DateRangeFilter'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { useAuth } from '../contexts/AuthContext'
import {
  listarMovimentacoesPaginado,
  excluirMovimentacao,
  type MovimentacaoResponse,
  type FiltrosMovimentacao,
} from '../services/movimentacoesApi'
import './styles/MovimentacoesPage.css'

const tipoOptions = [
  { value: '', label: 'Tipo' },
  { value: 'VENDIDO', label: 'Vendido' },
  { value: 'COMODATO', label: 'Comodato' },
]

const eventoOptions = [
  { value: '', label: 'Evento' },
  { value: 'INSTALACAO', label: 'Instalação' },
  { value: 'RETIRADA', label: 'Retirada' },
  { value: 'MANUTENCAO', label: 'Manutenção' },
  { value: 'TRANSFERENCIA', label: 'Transferência' },
]

const ITENS_POR_PAGINA = 7

type FiltrosLocais = {
  dataInicio: Dayjs | null
  dataFim: Dayjs | null
  buscaId: string
  buscaCliente: string
  tipoFiltro: string
  eventoFiltro: string
}

function filtrosLocaisParaApi(filtros: FiltrosLocais, aba: 'todos' | 'comodatos' | 'vendidos'): FiltrosMovimentacao {
  const tipoOperacao =
    filtros.tipoFiltro ||
    (aba === 'comodatos' ? 'COMODATO' : aba === 'vendidos' ? 'VENDIDO' : undefined)

  return {
    dataInicio: filtros.dataInicio?.format('YYYY-MM-DD'),
    dataFim: filtros.dataFim?.format('YYYY-MM-DD'),
    rastreadorId: filtros.buscaId.trim() || undefined,
    cliente: filtros.buscaCliente.trim() || undefined,
    tipoOperacao: tipoOperacao || undefined,
    evento: filtros.eventoFiltro || undefined,
  }
}

function BadgeTipo({ tipo }: { tipo: string }) {
  const label = tipo === 'VENDIDO' ? 'Vendido' : tipo === 'COMODATO' ? 'Comodato' : tipo
  const cls = tipo === 'VENDIDO' ? 'mov-page__badge--vendido' : 'mov-page__badge--comodato'
  return <span className={`mov-page__badge ${cls}`}>{label}</span>
}

function BadgeEvento({ evento }: { evento: string }) {
  const labels: Record<string, string> = {
    INSTALACAO: 'Instalação',
    RETIRADA: 'Retirada',
    MANUTENCAO: 'Manutenção',
    TRANSFERENCIA: 'Transferência',
  }
  const clsMap: Record<string, string> = {
    INSTALACAO: 'mov-page__badge--instalacao',
    RETIRADA: 'mov-page__badge--retirada',
    MANUTENCAO: 'mov-page__badge--manutencao',
    TRANSFERENCIA: 'mov-page__badge--transferencia',
  }
  return (
    <span className={`mov-page__badge ${clsMap[evento] ?? ''}`}>
      {labels[evento] ?? evento}
    </span>
  )
}

export function MovimentacoesPage() {
  const navigate = useNavigate()
  const { isAdmin, loading: authLoading } = useAuth()
  const podeGerenciarMovimentacoes = isAdmin && !authLoading
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [abaAtiva, setAbaAtiva] = useState<'todos' | 'comodatos' | 'vendidos'>('todos')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [totalPaginas, setTotalPaginas] = useState(1)
  const [totalItens, setTotalItens] = useState(0)
  const [kpis, setKpis] = useState({ total: 0, comodatos: 0, vendidos: 0 })

  // Filtros temporários (antes de aplicar)
  const [filtrosTemp, setFiltrosTemp] = useState({
    dataInicio: null as Dayjs | null,
    dataFim: null as Dayjs | null,
    buscaId: '',
    buscaCliente: '',
    tipoFiltro: '',
    eventoFiltro: '',
  })

  // Filtros aplicados (usados na query de exibição)
  const [filtrosAplicados, setFiltrosAplicados] = useState({
    dataInicio: null as Dayjs | null,
    dataFim: null as Dayjs | null,
    buscaId: '',
    buscaCliente: '',
    tipoFiltro: '',
    eventoFiltro: '',
  })

  const carregarDados = useCallback(async () => {
    setLoading(true)
    try {
      const baseFiltros = filtrosLocaisParaApi(filtrosAplicados, 'todos')
      const listagemFiltros = filtrosLocaisParaApi(filtrosAplicados, abaAtiva)

      const [pagina, todos, comodatos, vendidos] = await Promise.all([
        listarMovimentacoesPaginado({
          ...listagemFiltros,
          page: paginaAtual - 1,
          size: ITENS_POR_PAGINA,
          sort: 'dataOperacao,desc',
        }),
        listarMovimentacoesPaginado({ ...baseFiltros, page: 0, size: 1, sort: 'dataOperacao,desc' }),
        listarMovimentacoesPaginado({
          ...baseFiltros,
          tipoOperacao: 'COMODATO',
          page: 0,
          size: 1,
          sort: 'dataOperacao,desc',
        }),
        listarMovimentacoesPaginado({
          ...baseFiltros,
          tipoOperacao: 'VENDIDO',
          page: 0,
          size: 1,
          sort: 'dataOperacao,desc',
        }),
      ])

      setMovimentacoes(pagina.content)
      setTotalItens(pagina.totalElements)
      setTotalPaginas(Math.max(1, pagina.totalPages))
      setKpis({
        total: todos.totalElements,
        comodatos: comodatos.totalElements,
        vendidos: vendidos.totalElements,
      })
    } catch {
      showAlert({ type: 'error', text: 'Não foi possível carregar as movimentações.', toast: true })
      setMovimentacoes([])
      setTotalItens(0)
      setTotalPaginas(1)
    } finally {
      setLoading(false)
    }
  }, [filtrosAplicados, abaAtiva, paginaAtual])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  const totalMovimentacoes = kpis.total
  const totalComodatos = kpis.comodatos
  const totalVendidos = kpis.vendidos
  const movimentacoesPaginadas = movimentacoes

  function handleAplicarFiltros() {
    const { dataInicio, dataFim } = filtrosTemp
    if (dataInicio && dataFim && dataInicio.isAfter(dataFim, 'day')) {
      showAlert({ type: 'error', text: 'A data inicial não pode ser maior que a data final.', toast: true })
      return
    }
    if (dataFim && dataFim.isAfter(dayjs(), 'day')) {
      showAlert({ type: 'error', text: 'A data final não pode ser uma data futura.', toast: true })
      return
    }
    setFiltrosAplicados({ ...filtrosTemp })
    setPaginaAtual(1)
  }

  function handleLimparFiltros() {
    const vazio = {
      dataInicio: null,
      dataFim: null,
      buscaId: '',
      buscaCliente: '',
      tipoFiltro: '',
      eventoFiltro: '',
    }
    setFiltrosTemp(vazio)
    setFiltrosAplicados(vazio)
    setPaginaAtual(1)
  }

  function mudarAba(aba: typeof abaAtiva) {
    setAbaAtiva(aba)
    setPaginaAtual(1)
  }

  function confirmarExclusao(mov: MovimentacaoResponse) {
    showAlert({
      type: 'warning',
      title: 'Excluir movimentação?',
      text: `Confirma a exclusão da movimentação #${mov.id}?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: async () => {
        try {
          await excluirMovimentacao(mov.id)
          setPaginaAtual(1)
          await carregarDados()
          showAlert({ type: 'success', text: 'Movimentação excluída!', toast: true })
        } catch {
          showAlert({ type: 'error', text: 'Erro ao excluir movimentação.', toast: true })
        }
      },
    })
  }

  const totalColunasTabela = podeGerenciarMovimentacoes ? 9 : 8

  function irParaDetalhesRastreador(rastreadorId: string) {
    navigate(`/equipamentos/estoque/rastreadores/${rastreadorId}`, {
      state: { backTo: '/movimentacoes', backLabel: 'Voltar às Movimentações' },
    })
  }

  function irParaDetalhesInstalador(instaladorId: string) {
    navigate(`/instaladores/${instaladorId}`, {
      state: { backTo: '/movimentacoes', backLabel: 'Voltar às Movimentações' },
    })
  }

  return (
    <div className="mov-page">
      <LoadingRipple active={loading} message="Carregando movimentações..." />

      <header className="mov-page__top">
        <h1 className="mov-page__title">Movimentações</h1>
        <p className="mov-page__subtitle">Gerencie e consulte as vendas e comodatos</p>
      </header>

      {/* KPIs */}
      <div className="mov-page__cards">
        <div className="mov-page__card">
          <div className="mov-page__card-icon" style={{ background: '#e9d5ff' }}>
            <BarChart3 size={22} color="#7c3aed" />
          </div>
          <div>
            <div className="mov-page__card-label">Total de movimentações</div>
            <div className="mov-page__card-number">{totalMovimentacoes}</div>
          </div>
        </div>
        <div className="mov-page__card">
          <div className="mov-page__card-icon" style={{ background: '#dbeafe' }}>
            <Truck size={22} color="#1d4ed8" />
          </div>
          <div>
            <div className="mov-page__card-label">Comodatos</div>
            <div className="mov-page__card-number">{totalComodatos}</div>
          </div>
        </div>
        <div className="mov-page__card">
          <div className="mov-page__card-icon" style={{ background: '#d1fae5' }}>
            <Tag size={22} color="#065f46" />
          </div>
          <div>
            <div className="mov-page__card-label">Vendidos</div>
            <div className="mov-page__card-number">{totalVendidos}</div>
          </div>
        </div>
      </div>

      {/* Abas */}
      <div className="mov-page__tabs">
        {(
          [
            { key: 'todos', label: 'Todos', count: totalMovimentacoes, badgeClass: 'mov-page__tab-badge--todos' },
            { key: 'comodatos', label: 'Comodatos', count: totalComodatos, badgeClass: 'mov-page__tab-badge--comodatos' },
            { key: 'vendidos', label: 'Vendidos', count: totalVendidos, badgeClass: 'mov-page__tab-badge--vendidos' },
          ] as const
        ).map((aba) => (
          <button
            key={aba.key}
            type="button"
            className={`mov-page__tab${abaAtiva === aba.key ? ' mov-page__tab--active' : ''}`}
            onClick={() => mudarAba(aba.key)}
          >
            {aba.label}
            <span className={`mov-page__tab-badge ${aba.badgeClass}`}>{aba.count}</span>
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="mov-page__toolbar">
        <div className="mov-page__filters">
          <DateRangeFilter
            value={{ start: filtrosTemp.dataInicio, end: filtrosTemp.dataFim }}
            onChange={({ start, end }) =>
              setFiltrosTemp((p) => ({ ...p, dataInicio: start, dataFim: end }))
            }
            placeholder="Data"
          />

          <div className="mov-page__search-wrap">
            <input
              type="text"
              className="mov-page__input mov-page__input--search"
              placeholder="ID Rastreador"
              value={filtrosTemp.buscaId}
              onChange={(e) => setFiltrosTemp((p) => ({ ...p, buscaId: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && handleAplicarFiltros()}
            />
            <Search size={16} className="mov-page__search-icon" aria-hidden />
          </div>

          <div className="mov-page__search-wrap">
            <input
              type="text"
              className="mov-page__input mov-page__input--search"
              placeholder="Cliente"
              value={filtrosTemp.buscaCliente}
              onChange={(e) => setFiltrosTemp((p) => ({ ...p, buscaCliente: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && handleAplicarFiltros()}
            />
            <Search size={16} className="mov-page__search-icon" aria-hidden />
          </div>

          <AppSelect
            value={filtrosTemp.tipoFiltro}
            onChange={(v) => setFiltrosTemp((p) => ({ ...p, tipoFiltro: v }))}
            options={tipoOptions}
            minWidth={140}
          />

          <AppSelect
            value={filtrosTemp.eventoFiltro}
            onChange={(v) => setFiltrosTemp((p) => ({ ...p, eventoFiltro: v }))}
            options={eventoOptions}
            minWidth={150}
          />

          <button
            type="button"
            className="mov-page__btn mov-page__btn--primary"
            onClick={handleAplicarFiltros}
          >
            Filtrar
          </button>

          <button
            type="button"
            className="mov-page__btn mov-page__btn--secondary"
            onClick={handleLimparFiltros}
          >
            Limpar
          </button>
        </div>

        <button
          type="button"
          className="mov-page__btn mov-page__btn--primary"
          onClick={() => navigate('/movimentacoes/nova')}
        >
          + Nova Movimentação
        </button>
      </div>

      {/* Tabela */}
      <div className="mov-page__panel tpf-table-card">
        <div className="mov-page__table-wrap">
          <div className="mov-page__table-scroll tpf-table-card__scroll">
            <table className="mov-page__table">
              <thead>
                <tr>
                  <th>Rastreador</th>
                  <th>Tipo de Operação</th>
                  <th>Cliente</th>
                  <th>Instalador</th>
                  <th>Data de Operação</th>
                  <th>Responsável</th>
                  <th>Evento</th>
                  <th>Contrato</th>
                  {podeGerenciarMovimentacoes && (
                    <th className="mov-page__th-actions">Ações</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={totalColunasTabela} className="mov-page__muted" style={{ padding: '2rem' }}>
                      Carregando movimentações...
                    </td>
                  </tr>
                ) : movimentacoesPaginadas.length === 0 ? (
                  <tr>
                    <td colSpan={totalColunasTabela} className="mov-page__muted" style={{ padding: '2rem' }}>
                      Nenhuma movimentação encontrada.
                    </td>
                  </tr>
                ) : (
                  movimentacoesPaginadas.map((item, posicao) => (
                    <tr key={item.id} className={posicao % 2 === 0 ? 'is-alt' : undefined}>
                      <td>
                        <button
                          type="button"
                          className="mov-page__id-link"
                          onClick={() => irParaDetalhesRastreador(item.rastreadorId)}
                          title="Ver detalhes do rastreador"
                        >
                          {item.rastreadorId}
                        </button>
                      </td>
                      <td><BadgeTipo tipo={item.tipoOperacao} /></td>
                      <td>
                        <button
                          type="button"
                          className="mov-page__id-link"
                          onClick={() =>
                            navigate(`/clientes/${encodeURIComponent(item.cliente)}`, {
                              state: { backTo: '/movimentacoes', backLabel: 'Voltar às Movimentações' },
                            })
                          }
                          title="Ver detalhes do cliente"
                        >
                          {item.cliente}
                        </button>
                      </td>
                      <td>
                        {item.instaladorId && item.instaladorNome ? (
                          <button
                            type="button"
                            className="mov-page__id-link"
                            onClick={() => irParaDetalhesInstalador(item.instaladorId!)}
                            title="Ver detalhes do instalador"
                          >
                            {item.instaladorNome}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{item.dataOperacao}</td>
                      <td>{item.responsavel}</td>
                      <td><BadgeEvento evento={item.evento} /></td>
                      <td>
                        {item.tipoContrato ? (
                          <span className="mov-page__contrato-info">
                            <span className={`mov-page__badge ${item.tipoContrato === 'PADRAO' ? 'mov-page__badge--contrato-padrao' : 'mov-page__badge--contrato-custom'}`}>
                              {item.tipoContrato === 'PADRAO' ? 'Padrão' : 'Customizado'}
                            </span>
                            {item.duracaoMeses ? <span className="mov-page__contrato-meses">{item.duracaoMeses}m</span> : null}
                          </span>
                        ) : '—'}
                      </td>
                      {podeGerenciarMovimentacoes && (
                        <td className="mov-page__actions">
                          <button
                            type="button"
                            className="mov-page__icon-btn"
                            title="Editar"
                            onClick={() => navigate(`/movimentacoes/${item.id}/editar`)}
                          >
                            <Pencil size={17} strokeWidth={2} className="mov-page__icon-edit" />
                          </button>
                          <button
                            type="button"
                            className="mov-page__icon-btn"
                            title="Excluir"
                            onClick={() => confirmarExclusao(item)}
                          >
                            <Trash2 size={17} strokeWidth={2} className="mov-page__icon-del" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginas}
          totalItens={totalItens}
          itensPorPagina={ITENS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
      </div>
    </div>
  )
}
