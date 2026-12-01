import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, ChevronsUpDown, Eye, Pencil, Search, Trash2, UserPlus } from 'lucide-react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import showAlert from '../components/ShowAlert/showAlert'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import type { IInstalador } from '../types/instaladores'
import { desativarInstalador, listarInstaladores } from '../services/instaladoresApi'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { CreateInstaladorModal } from '../components/modals/Instalador/CreateInstaladorModal'
import { EditInstaladorModal } from '../components/modals/Instalador/EditInstaladorModal'
import './InstaladoresPage.css'

const INSTALADORES_POR_PAGINA = 10

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function InstaladoresPage() {
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [instaladores, setInstaladores] = useState<IInstalador[]>([])
  const [loading, setLoading] = useState(false)

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedInstalador, setSelectedInstalador] = useState<IInstalador | null>(null)

  const [buscaNome, setBuscaNome] = useState('')
  const [buscaCidade, setBuscaCidade] = useState('')

  type SortCol = 'valorInstalacao' | 'valorManutencao' | 'valorRetirada'
  type SortDir = 'asc' | 'desc'
  const [sortCol, setSortCol] = useState<SortCol | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const [paginaAtual, setPaginaAtual] = useState(1)

  const fetchInstaladores = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listarInstaladores()
      setInstaladores(data)
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { message?: string } | undefined)?.message ||
          'Não foi possível carregar os instaladores'
        showAlert({ type: 'error', text: message, toast: true })
      } else {
        showAlert({ type: 'error', text: 'Não foi possível carregar os instaladores', toast: true })
      }
      setInstaladores([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchInstaladores()
  }, [fetchInstaladores])

  function handleSortClick(col: SortCol) {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(col)
      setSortDir('asc')
    }
    setPaginaAtual(1)
  }

  function SortIcon({ col }: { col: SortCol }) {
    if (sortCol !== col) return <ChevronsUpDown size={14} className="inst-page__sort-icon inst-page__sort-icon--idle" />
    return sortDir === 'asc'
      ? <ChevronUp size={14} className="inst-page__sort-icon inst-page__sort-icon--active" />
      : <ChevronDown size={14} className="inst-page__sort-icon inst-page__sort-icon--active" />
  }

  const instaladoresFiltrados = useMemo(() => {
    const nome = buscaNome.trim().toLowerCase()
    const cidade = buscaCidade.trim().toLowerCase()
    const filtered = instaladores.filter((i) => {
      const nomeMatch = nome === '' || i.nomeCompleto.toLowerCase().includes(nome)
      const cidadeMatch = cidade === '' || i.cidade.toLowerCase().includes(cidade)
      return nomeMatch && cidadeMatch
    })
    if (!sortCol) {
      return [...filtered].sort((a, b) => {
        const abertosA = a.pagamentosEmAberto ?? 0
        const abertosB = b.pagamentosEmAberto ?? 0
        if (abertosA !== abertosB) return abertosB - abertosA
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      })
    }
    return [...filtered].sort((a, b) => {
      const diff = a[sortCol] - b[sortCol]
      return sortDir === 'asc' ? diff : -diff
    })
  }, [instaladores, buscaNome, buscaCidade, sortCol, sortDir])

  const totalPaginas = Math.ceil(instaladoresFiltrados.length / INSTALADORES_POR_PAGINA) || 1

  const instaladoresPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * INSTALADORES_POR_PAGINA
    return instaladoresFiltrados.slice(inicio, inicio + INSTALADORES_POR_PAGINA)
  }, [instaladoresFiltrados, paginaAtual])

  useEffect(() => {
    const maxP = Math.ceil(instaladoresFiltrados.length / INSTALADORES_POR_PAGINA) || 1
    setPaginaAtual((p) => (p > maxP ? maxP : p))
  }, [instaladoresFiltrados.length])

  function handleLimparFiltros() {
    setBuscaNome('')
    setBuscaCidade('')
    setPaginaAtual(1)
  }

  function handleOpenEdit(instalador: IInstalador) {
    setSelectedInstalador(instalador)
    setEditModalOpen(true)
  }

  function handleVerDetalhes(instalador: IInstalador) {
    navigate(`/instaladores/${instalador.id}`, {
      state: { backTo: '/instaladores', backLabel: 'Voltar para lista' },
    })
  }

  function handleDesativar(instalador: IInstalador) {
    showAlert({
      type: 'warning',
      title: `Deseja desativar o instalador ${instalador.nomeCompleto}?`,
      text: 'O instalador será marcado como inativo e não aparecerá em listagens futuras.',
      showCancelButton: true,
      confirmButtonText: 'Desativar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a5c40',
      cancelButtonColor: '#dc3545',
      onConfirm: () => {
        void (async () => {
          try {
            await desativarInstalador(instalador.id)
            showAlert({ type: 'success', text: 'Instalador desativado com sucesso', toast: true })
          } catch (error: unknown) {

            if (axios.isAxiosError(error)) {
              const message =
                (error.response?.data as { message?: string } | undefined)?.message ||
                'Erro ao desativar instalador'
              showAlert({ type: 'error', text: message, toast: true })
            } else {
              showAlert({ type: 'error', text: 'Erro ao desativar instalador', toast: true })
            }
          } finally {
            await fetchInstaladores()
          }
        })()
      },
    })
  }

  return (
    <div className="inst-page">
      <LoadingRipple active={loading} message="Carregando instaladores..." />

      <header className="inst-page__top">
        <div>
          <h1 className="inst-page__title">Instaladores</h1>
          <p className="inst-page__subtitle">Gerencie e consulte todos os instaladores</p>
        </div>
      </header>

      <div className="inst-page__toolbar">
        <div className="inst-page__filters">
          <div className="inst-page__search-wrap">
            <input
              className="inst-page__search"
              type="text"
              placeholder="Nome"
              value={buscaNome}
              onChange={(e) => {
                setBuscaNome(e.target.value)
                setPaginaAtual(1)
              }}
              aria-label="Filtrar por nome"
            />
            <Search size={17} className="inst-page__search-icon" />
          </div>
          <div className="inst-page__search-wrap">
            <input
              className="inst-page__search"
              type="text"
              placeholder="Cidade"
              value={buscaCidade}
              onChange={(e) => {
                setBuscaCidade(e.target.value)
                setPaginaAtual(1)
              }}
              aria-label="Filtrar por cidade"
            />
            <Search size={17} className="inst-page__search-icon" />
          </div>
          <button
            type="button"
            className="inst-page__btn inst-page__btn--filter"
            onClick={handleLimparFiltros}
          >
            Filtrar
          </button>
        </div>

        <button
          type="button"
          className="inst-page__btn inst-page__btn--primary"
          onClick={() => setCreateModalOpen(true)}
        >
          <UserPlus size={18} strokeWidth={2} aria-hidden />
          <span>Novo Instalador</span>
        </button>
      </div>

      <p className="inst-page__sr-only" aria-live="polite">
        {loading ? 'Carregando lista…' : `Exibindo ${instaladoresFiltrados.length} instaladores`}
      </p>

      <div className="inst-page__table-wrap tpf-table-card">
        <div className="inst-page__table-scroll tpf-table-card__scroll">
        <table className="inst-page__table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Localização</th>
              <th>
                <button
                  type="button"
                  className="inst-page__sort-btn"
                  onClick={() => handleSortClick('valorInstalacao')}
                  aria-label="Ordenar por Valor Instalação"
                >
                  Valor Instalação <SortIcon col="valorInstalacao" />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="inst-page__sort-btn"
                  onClick={() => handleSortClick('valorManutencao')}
                  aria-label="Ordenar por Valor Manutenção"
                >
                  Valor Manutenção <SortIcon col="valorManutencao" />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="inst-page__sort-btn"
                  onClick={() => handleSortClick('valorRetirada')}
                  aria-label="Ordenar por Valor Retirada"
                >
                  Valor Retirada <SortIcon col="valorRetirada" />
                </button>
              </th>
              <th className="inst-page__th-actions">Ação</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="inst-page__muted">
                  Carregando...
                </td>
              </tr>
            ) : instaladoresFiltrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="inst-page__muted">
                  Nenhum instalador encontrado.
                </td>
              </tr>
            ) : (
              instaladoresPaginados.map((inst, idx) => {
                const temPagamentosAbertos = (inst.pagamentosEmAberto ?? 0) > 0
                const rowClass = [
                  idx % 2 === 0 ? 'is-alt' : '',
                  temPagamentosAbertos ? 'inst-page__row--notif' : '',
                ].filter(Boolean).join(' ') || undefined
                return (
                <tr key={inst.id} className={rowClass}>
                  <td className="inst-page__cell-strong">
                    <div className="inst-page__name-cell">
                      {temPagamentosAbertos ? (
                        <span className="inst-page__notif-dot" aria-hidden />
                      ) : null}
                      <button
                        type="button"
                        className="inst-page__name-link"
                        onClick={() => handleVerDetalhes(inst)}
                        title="Ver detalhes do instalador"
                      >
                        {inst.nomeCompleto}
                      </button>
                      {temPagamentosAbertos ? (
                        <span className="inst-page__notif-badge">
                          {inst.pagamentosEmAberto} em aberto
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td>{inst.telefone}</td>
                  <td className="inst-page__cell-location" title={inst.localizacaoCompleta}>
                    {inst.cidade} - {inst.estado}
                  </td>
                  <td>{formatCurrency(inst.valorInstalacao)}</td>
                  <td>{formatCurrency(inst.valorManutencao)}</td>
                  <td>{formatCurrency(inst.valorRetirada)}</td>
                  <td className="inst-page__actions">
                    <button
                      type="button"
                      className="inst-page__icon-btn"
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${inst.nomeCompleto}`}
                      onClick={() => handleVerDetalhes(inst)}
                    >
                      <Eye size={17} strokeWidth={2} className="inst-page__icon-view" />
                    </button>
                    <button
                      type="button"
                      className="inst-page__icon-btn"
                      title="Editar"
                      aria-label={`Editar ${inst.nomeCompleto}`}
                      onClick={() => handleOpenEdit(inst)}
                    >
                      <Pencil size={17} strokeWidth={2} className="inst-page__icon-edit" />
                    </button>
                    {isAdmin ? (
                      <button
                        type="button"
                        className="inst-page__icon-btn"
                        title="Desativar"
                        aria-label={`Desativar ${inst.nomeCompleto}`}
                        onClick={() => handleDesativar(inst)}
                      >
                        <Trash2 size={17} strokeWidth={2} className="inst-page__icon-del" />
                      </button>
                    ) : null}
                  </td>
                </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginas}
          totalItens={instaladoresFiltrados.length}
          itensPorPagina={INSTALADORES_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
      </div>

      {createModalOpen ? (
        <CreateInstaladorModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={fetchInstaladores}
        />
      ) : null}

      {editModalOpen && selectedInstalador ? (
        <EditInstaladorModal
          open={editModalOpen}
          instalador={selectedInstalador}
          onClose={() => {
            setEditModalOpen(false)
            setSelectedInstalador(null)
          }}
          onSuccess={fetchInstaladores}
        />
      ) : null}
    </div>
  )
}
