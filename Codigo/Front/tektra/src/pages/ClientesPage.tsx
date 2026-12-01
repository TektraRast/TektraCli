import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  Users,
  Truck,
  CalendarCheck,
  CalendarClock,
  Eye,
  Pencil,
  Trash2,
  RotateCcw,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import showAlert from '../components/ShowAlert/showAlert'
import { CreateClienteModal } from '../components/modals/Cliente/CreateClienteModal'
import { EditClienteModal } from '../components/modals/Cliente/EditClienteModal'
import { listarClientesPaginado, buscarMetricasClientes, desativarCliente } from '../services/clientesApi'
import type { ICliente } from '../types/clientes'
import './styles/ClientesPage.css'

const ITENS_POR_PAGINA = 6

const AVATAR_COLORS = [
  '#1a5c40', '#1d4ed8', '#d97706', '#7c3aed',
  '#0891b2', '#be185d', '#b45309', '#065f46',
]

function getAvatarColor(nome: string): string {
  let hash = 0
  for (let i = 0; i < nome.length; i++) hash = nome.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]!
}

function getIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/)
  if (partes.length === 1) return partes[0]!.slice(0, 2).toUpperCase()
  return (partes[0]![0]! + partes[1]![0]!).toUpperCase()
}

const statusOptions = [
  { value: '', label: 'Todos os Status' },
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

const ordenacaoOptions = [
  { value: 'recentes', label: 'Mais recentes' },
  { value: 'nome-az', label: 'Nome (A - Z)' },
  { value: 'nome-za', label: 'Nome (Z - A)' },
]

export function ClientesPage() {
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [clientes, setClientes] = useState<ICliente[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('')
  const [ordenacao, setOrdenacao] = useState('recentes')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [totalPaginas, setTotalPaginas] = useState(1)
  const [totalItens, setTotalItens] = useState(0)
  const [kpis, setKpis] = useState({ totalClientes: 0, ativos: 0, inativos: 0, comEmail: 0 })

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [clienteSelecionado, setClienteSelecionado] = useState<ICliente | null>(null)

  const carregarClientes = useCallback(async () => {
    setLoading(true)
    try {
      const buscaFiltro = busca.trim() || undefined
      const ativoFiltro =
        statusFiltro === 'ativo' ? true : statusFiltro === 'inativo' ? false : undefined
      const sort =
        ordenacao === 'nome-za'
          ? 'nome,desc'
          : ordenacao === 'nome-az'
            ? 'nome,asc'
            : 'updatedAt,desc'

      const [pagina, metricas] = await Promise.all([
        listarClientesPaginado({
          busca: buscaFiltro,
          ativo: ativoFiltro,
          page: paginaAtual - 1,
          size: ITENS_POR_PAGINA,
          sort,
        }),
        buscarMetricasClientes(buscaFiltro),
      ])

      setClientes(pagina.content)
      setTotalItens(pagina.totalElements)
      setTotalPaginas(Math.max(1, pagina.totalPages))
      setKpis({
        totalClientes: metricas.total,
        ativos: metricas.ativos,
        inativos: metricas.inativos,
        comEmail: metricas.comEmail,
      })
    } catch {
      showAlert({ type: 'error', text: 'Não foi possível carregar os clientes.', toast: true })
      setClientes([])
      setTotalItens(0)
      setTotalPaginas(1)
    } finally {
      setLoading(false)
    }
  }, [busca, statusFiltro, ordenacao, paginaAtual])

  useEffect(() => { void carregarClientes() }, [carregarClientes])

  const clientesPaginados = clientes

  function handleLimparFiltros() {
    setBusca(''); setStatusFiltro(''); setOrdenacao('nome-az'); setPaginaAtual(1)
  }

  function handleOpenEdit(cliente: ICliente) {
    setClienteSelecionado(cliente)
    setEditModalOpen(true)
  }

  function handleDesativar(cliente: ICliente) {
    showAlert({
      type: 'warning',
      title: `Desativar ${cliente.nome}?`,
      text: 'O cliente será marcado como inativo.',
      showCancelButton: true,
      confirmButtonText: 'Desativar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a5c40',
      cancelButtonColor: '#dc3545',
      onConfirm: () => {
        void (async () => {
          try {
            await desativarCliente(cliente.id)
            showAlert({ type: 'success', text: 'Cliente desativado.', toast: true })
            await carregarClientes()
          } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
              const msg = (error.response?.data as { message?: string } | undefined)?.message || 'Erro ao desativar'
              showAlert({ type: 'error', text: msg, toast: true })
            } else {
              showAlert({ type: 'error', text: 'Erro ao desativar cliente.', toast: true })
            }
          }
        })()
      },
    })
  }

  return (
    <div className="cl-page">
      <LoadingRipple active={loading} message="Carregando clientes..." />

      {/* Header */}
      <div className="cl-page__header-row">
        <div>
          <h1 className="cl-page__title">Clientes com Comodato</h1>
          <p className="cl-page__subtitle">Gerencie e acompanhe todos os clientes que possuem equipamentos em comodato.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="cl-page__cards">
        <div className="cl-page__card">
          <div className="cl-page__card-icon" style={{ background: '#d1fae5' }}>
            <Users size={22} color="#065f46" />
          </div>
          <div>
            <div className="cl-page__card-label">Total de Clientes</div>
            <div className="cl-page__card-number">{kpis.totalClientes}<span className="cl-page__card-unit"> clientes</span></div>
          </div>
        </div>

        <div className="cl-page__card">
          <div className="cl-page__card-icon" style={{ background: '#dbeafe' }}>
            <Truck size={22} color="#1d4ed8" />
          </div>
          <div>
            <div className="cl-page__card-label">Clientes Ativos</div>
            <div className="cl-page__card-number">{kpis.ativos}<span className="cl-page__card-unit"> ativos</span></div>
          </div>
        </div>

        <div className="cl-page__card">
          <div className="cl-page__card-icon" style={{ background: '#fef3c7' }}>
            <CalendarCheck size={22} color="#b45309" />
          </div>
          <div>
            <div className="cl-page__card-label">Com E-mail Cadastrado</div>
            <div className="cl-page__card-number">{kpis.comEmail}<span className="cl-page__card-unit"> clientes</span></div>
          </div>
        </div>

        <div className="cl-page__card">
          <div className="cl-page__card-icon" style={{ background: '#ede9fe' }}>
            <CalendarClock size={22} color="#7c3aed" />
          </div>
          <div>
            <div className="cl-page__card-label">Clientes Inativos</div>
            <div className="cl-page__card-number">{kpis.inativos}<span className="cl-page__card-unit"> inativos</span></div>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="cl-page__panel">
        <div className="cl-page__toolbar">
          <div className="cl-page__toolbar-left">
            <div className="cl-page__search-wrap">
              <Search size={15} className="cl-page__search-icon" />
              <input
                type="text" className="cl-page__search"
                placeholder="Buscar por nome, CPF/CNPJ ou e-mail..."
                value={busca}
                onChange={(e) => { setBusca(e.target.value); setPaginaAtual(1) }}
              />
            </div>

            <AppSelect
              value={statusFiltro}
              onChange={(v) => { setStatusFiltro(v); setPaginaAtual(1) }}
              options={statusOptions}
              minWidth={160}
            />

            <div className="cl-page__sort-wrap">
              <span className="cl-page__sort-label">Ordenar por</span>
              <AppSelect
                value={ordenacao}
                onChange={(v) => { setOrdenacao(v); setPaginaAtual(1) }}
                options={ordenacaoOptions}
                minWidth={170}
              />
            </div>

            <button type="button" className="cl-page__btn-icon" title="Filtros">
              <SlidersHorizontal size={16} />
            </button>

            <button type="button" className="cl-page__btn-clear" onClick={handleLimparFiltros}>
              <RotateCcw size={14} />
              Limpar filtros
            </button>
          </div>

          <button type="button" className="cl-page__btn-primary" onClick={() => setCreateModalOpen(true)}>
            <UserPlus size={16} strokeWidth={2} />
            Novo Cliente
          </button>
        </div>

        <div className="cl-page__table-wrap tpf-table-card">
          <div className="cl-page__table-scroll tpf-table-card__scroll">
          <table className="cl-page__table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>CPF / CNPJ</th>
                <th>Contato</th>
                <th>Localização</th>
                <th>Status</th>
                <th className="cl-page__th-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="cl-page__muted">Carregando clientes...</td></tr>
              ) : clientesPaginados.length === 0 ? (
                <tr><td colSpan={6} className="cl-page__muted">Nenhum cliente encontrado.</td></tr>
              ) : (
                clientesPaginados.map((cliente, idx) => (
                  <tr key={cliente.id} className={idx % 2 === 0 ? 'is-alt' : undefined}>
                    <td>
                      <div className="cl-page__cliente-cell">
                        <div className="cl-page__avatar" style={{ background: getAvatarColor(cliente.nome) }} aria-hidden>
                          {getIniciais(cliente.nome)}
                        </div>
                        <div>
                          <button
                            type="button" className="cl-page__name-link"
                            onClick={() =>
                              navigate(`/clientes/${encodeURIComponent(cliente.nome)}`, {
                                state: { backTo: '/clientes', backLabel: 'Voltar aos Clientes' },
                              })
                            }
                          >
                            {cliente.nome}
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="cl-page__mono">{cliente.cpfCnpj}</td>
                    <td>
                      <div className="cl-page__contato">
                        <span>{cliente.email ?? '—'}</span>
                        <span>{cliente.telefone ?? '—'}</span>
                      </div>
                    </td>
                    <td>
                      {cliente.cidade && cliente.estado
                        ? `${cliente.cidade} - ${cliente.estado}`
                        : cliente.cidade ?? cliente.estado ?? '—'}
                    </td>
                    <td>
                      <span className={`cl-page__badge ${cliente.ativo ? 'cl-page__badge--ativo' : 'cl-page__badge--encerrado'}`}>
                        {cliente.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="cl-page__actions">
                      <button
                        type="button" className="cl-page__icon-btn" title="Ver comodatos"
                        onClick={() =>
                          navigate(`/clientes/${encodeURIComponent(cliente.nome)}`, {
                            state: { backTo: '/clientes', backLabel: 'Voltar aos Clientes' },
                          })
                        }
                      >
                        <Eye size={16} strokeWidth={2} />
                      </button>
                      <button
                        type="button" className="cl-page__icon-btn" title="Editar"
                        onClick={() => handleOpenEdit(cliente)}
                      >
                        <Pencil size={16} strokeWidth={2} />
                      </button>
                      {isAdmin ? (
                        <button
                          type="button" className="cl-page__icon-btn cl-page__icon-btn--del" title="Desativar"
                          onClick={() => handleDesativar(cliente)}
                        >
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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

      {createModalOpen && (
        <CreateClienteModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={carregarClientes}
        />
      )}

      {editModalOpen && clienteSelecionado && (
        <EditClienteModal
          open={editModalOpen}
          cliente={clienteSelecionado}
          onClose={() => { setEditModalOpen(false); setClienteSelecionado(null) }}
          onSuccess={carregarClientes}
        />
      )}
    </div>
  )
}
