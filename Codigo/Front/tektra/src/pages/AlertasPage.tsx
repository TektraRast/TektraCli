import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, AlertTriangle, AlertCircle, Info,
  SlidersHorizontal, Trash2,
} from 'lucide-react'
import showAlert from '../components/ShowAlert/showAlert'
import { useAuth } from '../contexts/AuthContext'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { excluirAlerta, listarAlertas } from '../services/alertasApi'
import type { Alerta } from '../types/alertas'
import './styles/AlertasPage.css'

const ITENS_POR_PAGINA = 7

const tipoOptions = [
  { value: '', label: 'Tipo' },
  { value: 'Aluguel', label: 'Aluguel' },
  { value: 'Operacional', label: 'Operacional' },
  { value: 'Manutenção', label: 'Manutenção' },
  { value: 'Instalação', label: 'Instalação' },
  { value: 'Retirada', label: 'Retirada' },
  { value: 'Estoque', label: 'Estoque' },
  { value: 'Pacote', label: 'Pacote' },
  { value: 'Contrato', label: 'Contrato' },
  { value: 'Equipamento', label: 'Equipamento' },
]

export function AlertasPage() {
  const { isAdmin } = useAuth()
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [loading, setLoading] = useState(true)

  const carregarAlertas = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true)
    try {
      const data = await listarAlertas({ sincronizarPacotes: !silencioso })
      setAlertas(data)
    } catch {
      if (!silencioso) {
        showAlert({ type: 'error', text: 'Não foi possível carregar os alertas.', toast: true })
      }
    } finally {
      if (!silencioso) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void carregarAlertas()
  }, [carregarAlertas])

  useEffect(() => {
    const aoVoltarParaAba = () => {
      if (document.visibilityState === 'visible') {
        void carregarAlertas(true)
      }
    }
    document.addEventListener('visibilitychange', aoVoltarParaAba)
    return () => document.removeEventListener('visibilitychange', aoVoltarParaAba)
  }, [carregarAlertas])

  const [busca, setBusca] = useState('')
  const [abaAtiva, setAbaAtiva] = useState('Todos')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)

  const alertasFiltrados = useMemo(() => {
    return alertas.filter(alerta => {
      const termo = busca.toLowerCase()
      const matchBusca =
        alerta.titulo.toLowerCase().includes(termo) ||
        alerta.cliente.toLowerCase().includes(termo) ||
        alerta.rastreador.toLowerCase().includes(termo) ||
        alerta.veiculo.toLowerCase().includes(termo)

      const mapaAbas: Record<string, string> = { 'Críticos': 'Crítico', 'Atenção': 'Atenção', 'Informativos': 'Informativo' }
      const matchAba = abaAtiva === 'Todos' || alerta.prioridade === mapaAbas[abaAtiva]
      const matchTipo = filtroTipo === '' || alerta.tipo.toLowerCase() === filtroTipo.toLowerCase()

      return matchBusca && matchAba && matchTipo
    })
  }, [busca, abaAtiva, filtroTipo, alertas])

  const totalPaginas = Math.max(1, Math.ceil(alertasFiltrados.length / ITENS_POR_PAGINA))
  const indiceInicio = (paginaAtual - 1) * ITENS_POR_PAGINA
  const itensAtuais = alertasFiltrados.slice(indiceInicio, indiceInicio + ITENS_POR_PAGINA)

  const handleMudarFiltro = (setter: React.Dispatch<React.SetStateAction<string>>, valor: string) => {
    setter(valor)
    setPaginaAtual(1)
  }

  const limparFiltros = () => {
    setBusca('')
    setAbaAtiva('Todos')
    setFiltroTipo('')
    setPaginaAtual(1)
  }

  const confirmarExclusao = (id: number, titulo: string) => {
    showAlert({
      type: 'warning',
      title: 'Excluir Alerta?',
      text: `Deseja realmente excluir o alerta "${titulo}"?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#123929',
      cancelButtonColor: '#FB0000',
      onConfirm: async () => {
        try {
          await excluirAlerta(id)
          setAlertas(prev => prev.filter(a => a.id !== id))
          if (itensAtuais.length === 1 && paginaAtual > 1) setPaginaAtual(paginaAtual - 1)
          showAlert({ type: 'success', text: 'Alerta excluído!', toast: true })
        } catch {
          showAlert({ type: 'error', text: 'Não foi possível excluir o alerta.', toast: true })
        }
      },
    })
  }

  const getPillClass = (p: string) => {
    if (p === 'Crítico') return 'alertas-page__pill--critico'
    if (p === 'Atenção') return 'alertas-page__pill--atencao'
    if (p === 'Informativo') return 'alertas-page__pill--informativo'
    return ''
  }

  const getTipoClass = (t: string) => {
    if (t === 'Aluguel') return 'alertas-page__tag--aluguel'
    if (t === 'Operacional') return 'alertas-page__tag--operacional'
    if (t === 'Manutenção') return 'alertas-page__tag--manutencao'
    if (t === 'Instalação') return 'alertas-page__tag--instalacao'
    if (t === 'Retirada') return 'alertas-page__tag--retirada'
    if (t === 'Estoque') return 'alertas-page__tag--estoque'
    if (t === 'Pacote') return 'alertas-page__tag--pacote'
    if (t === 'Contrato') return 'alertas-page__tag--contrato'
    if (t === 'Equipamento') return 'alertas-page__tag--equipamento'
    return ''
  }

  const countTodos = alertas.length
  const countCriticos = alertas.filter(a => a.prioridade === 'Crítico').length
  const countAtencao = alertas.filter(a => a.prioridade === 'Atenção').length
  const countInformativos = alertas.filter(a => a.prioridade === 'Informativo').length

  return (
    <div className="alertas-page">
      <LoadingRipple active={loading} message="Carregando alertas..." />

      <header className="alertas-page__top">
        <div>
          <h1 className="alertas-page__title">Alertas</h1>
          <p className="alertas-page__subtitle">Acompanhe e gerencie os alertas importantes do sistema</p>
        </div>
      </header>

      <div className="alertas-page__cards">
        {[
          { key: 'Críticos', label: 'Críticos', count: countCriticos, iconCls: 'alertas-page__card-icon--critico', descCls: 'alertas-page__card-desc--critico', desc: 'Requer ação imediata', Icon: AlertTriangle },
          { key: 'Atenção', label: 'Atenção', count: countAtencao, iconCls: 'alertas-page__card-icon--atencao', descCls: 'alertas-page__card-desc--atencao', desc: 'Ação recomendada', Icon: AlertCircle },
          { key: 'Informativos', label: 'Informativos', count: countInformativos, iconCls: 'alertas-page__card-icon--info', descCls: 'alertas-page__card-desc--info', desc: 'Acompanhe', Icon: Info },
          { key: 'Todos', label: 'Todos', count: countTodos, iconCls: 'alertas-page__card-icon--todos', descCls: '', desc: 'Total de alertas', Icon: SlidersHorizontal },
        ].map(({ key, label, count, iconCls, descCls, desc, Icon }) => (
          <div key={key} className="alertas-page__card" onClick={() => handleMudarFiltro(setAbaAtiva, key)}>
            <div className={`alertas-page__card-icon ${iconCls}`}><Icon size={22} /></div>
            <div className="alertas-page__card-body">
              <span className="alertas-page__card-label">{label}</span>
              <span className="alertas-page__card-number">{count}</span>
              <span className={`alertas-page__card-desc ${descCls}`}>{desc}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="alertas-page__tabs">
        {[
          { key: 'Todos', label: 'Todos', count: countTodos, badge: 'alertas-page__tab-badge--todos' },
          { key: 'Críticos', label: 'Críticos', count: countCriticos, badge: 'alertas-page__tab-badge--criticos' },
          { key: 'Atenção', label: 'Atenção', count: countAtencao, badge: 'alertas-page__tab-badge--atencao' },
          { key: 'Informativos', label: 'Informativos', count: countInformativos, badge: 'alertas-page__tab-badge--informativos' },
        ].map(({ key, label, count, badge }) => (
          <button
            key={key}
            type="button"
            className={`alertas-page__tab${abaAtiva === key ? ' alertas-page__tab--active' : ''}`}
            onClick={() => handleMudarFiltro(setAbaAtiva, key)}
          >
            {label} <span className={`alertas-page__tab-badge ${badge}`}>{count}</span>
          </button>
        ))}
      </div>

      <div className="alertas-page__toolbar">
        <div className="alertas-page__filters">
          <div className="alertas-page__search-wrap">
            <input
              type="text"
              className="alertas-page__input"
              placeholder="Buscar por rastreador, veículo, cliente..."
              value={busca}
              onChange={(e) => handleMudarFiltro(setBusca, e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && setPaginaAtual(1)}
            />
            <Search size={16} className="alertas-page__search-icon" aria-hidden />
          </div>
          <AppSelect value={filtroTipo} onChange={(v) => handleMudarFiltro(setFiltroTipo, v)} options={tipoOptions} minWidth={140} />
          <button type="button" className="alertas-page__btn alertas-page__btn--primary" onClick={() => setPaginaAtual(1)}>
            Filtrar
          </button>
          <button type="button" className="alertas-page__btn alertas-page__btn--secondary" onClick={limparFiltros}>
            Limpar
          </button>
        </div>
      </div>

      <div className="alertas-page__panel">
        <div className="alertas-page__table-wrap tpf-table-card">
          <div className="alertas-page__table-scroll tpf-table-card__scroll">
          <table className="alertas-page__table">
            <thead>
              <tr>
                <th>Prioridade</th>
                <th>Título do Alerta</th>
                <th>Rastreador</th>
                <th>Veículo / Placa</th>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Data / Hora</th>
                {isAdmin ? <th className="alertas-page__th-actions">Ações</th> : null}
              </tr>
            </thead>
            <tbody>
              {itensAtuais.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="alertas-page__empty">
                    Nenhum alerta encontrado para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                itensAtuais.map((alerta, idx) => (
                  <tr key={alerta.id} className={idx % 2 === 0 ? 'is-alt' : undefined}>
                    <td>
                      <span className={`alertas-page__pill ${getPillClass(alerta.prioridade)}`}>
                        {alerta.prioridade === 'Crítico' && <AlertTriangle size={13} />}
                        {alerta.prioridade === 'Atenção' && <AlertCircle size={13} />}
                        {alerta.prioridade === 'Informativo' && <Info size={13} />}
                        {alerta.prioridade}
                      </span>
                    </td>
                    <td className="alertas-page__col-titulo">
                      <strong>{alerta.titulo}</strong>
                      <span>{alerta.subtitulo}</span>
                    </td>
                    <td>{alerta.rastreador}</td>
                    <td className="alertas-page__col-multiline">
                      {alerta.veiculo.split('\n').map((l, i) => <div key={i}>{l}</div>)}
                    </td>
                    <td>{alerta.cliente}</td>
                    <td>
                      <span className={`alertas-page__tag-tipo ${getTipoClass(alerta.tipo)}`}>{alerta.tipo}</span>
                    </td>
                    <td>{alerta.data}</td>
                    {isAdmin ? (
                      <td className="alertas-page__col-acoes">
                        <button type="button" className="alertas-page__icon-btn" title="Excluir" onClick={() => confirmarExclusao(alerta.id, alerta.titulo)}>
                          <Trash2 size={17} strokeWidth={2} className="alertas-page__icon-del" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginas}
          totalItens={alertasFiltrados.length}
          itensPorPagina={ITENS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
        </div>
      </div>
    </div>
  )
}
