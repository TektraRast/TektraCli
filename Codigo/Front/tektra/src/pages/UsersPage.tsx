import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Trash2, UserPlus } from 'lucide-react'
import axios from 'axios'
import showAlert from '../components/ShowAlert/showAlert'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import type { IUser, UserRole } from '../types/users'
import { buscarUsuarioPorId, excluirUsuario, listarUsuarios } from '../services/usersApi'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { CreateUserModal } from '../components/modals/User/CreateUserModal'
import { EditUserModal } from '../components/modals/User/EditUserModal'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import './UsersPage.css'

const USUARIOS_POR_PAGINA = 10

const ERROR_MESSAGES = {
  FETCH_FAILED: 'Não foi possível carregar os usuários',
  DELETE_FAILED: 'Erro ao excluir usuário',
  SELF_DELETE: 'Não é permitido excluir o próprio usuário',
} as const

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  USER: 'Funcionário',
}

const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: '#5c6bc0',
  USER: '#42a5f5',
}

const ROLE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos' },
  { value: 'USER', label: 'Funcionários' },
  { value: 'ADMIN', label: 'Administradores' },
]

function formatPermissoesResumo(user: IUser): string {
  if (user.role === 'ADMIN') return 'Todas as telas'
  const count = user.permissoesTela?.length ?? 0
  if (count === 0) return 'Nenhuma tela'
  return `${count} ${count === 1 ? 'tela' : 'telas'}`
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

export function UsersPage() {
  const [users, setUsers] = useState<IUser[]>([])
  const [loading, setLoading] = useState(false)
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL')

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)

  const [selectedUser, setSelectedUser] = useState<IUser | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listarUsuarios()
      setUsers(data)
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { message?: string } | undefined)?.message || ERROR_MESSAGES.FETCH_FAILED
        showAlert({ type: 'error', text: message, toast: true })
      } else {
        showAlert({ type: 'error', text: ERROR_MESSAGES.FETCH_FAILED, toast: true })
      }
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  const [paginaAtual, setPaginaAtual] = useState(1)

  const sortedUsers = useMemo(() => {
    return [...users].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [users])

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'ALL') return sortedUsers
    return sortedUsers.filter((user) => user.role === roleFilter)
  }, [sortedUsers, roleFilter])

  const totalPaginas = Math.ceil(filteredUsers.length / USUARIOS_POR_PAGINA) || 1

  const usuariosPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * USUARIOS_POR_PAGINA
    return filteredUsers.slice(inicio, inicio + USUARIOS_POR_PAGINA)
  }, [filteredUsers, paginaAtual])

  useEffect(() => {
    const maxP = Math.ceil(filteredUsers.length / USUARIOS_POR_PAGINA) || 1
    setPaginaAtual((p) => (p > maxP ? maxP : p))
  }, [filteredUsers.length])

  async function handleOpenEdit(user: IUser) {
    try {
      const fresh = await buscarUsuarioPorId(user.id)
      setSelectedUser(fresh)
    } catch {
      setSelectedUser(user)
    }
    setEditModalOpen(true)
  }

  function handleDelete(user: IUser) {
    showAlert({
      type: 'warning',
      title: `Deseja excluir Usuário ${user.name || user.email}?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a5c40',
      cancelButtonColor: '#dc3545',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirUsuario(user.id)
            showAlert({ type: 'success', text: 'Usuário excluído com sucesso', toast: true })
          } catch (error: unknown) {

            if (axios.isAxiosError(error)) {
              const message = (error.response?.data as { message?: string } | undefined)?.message
              const text =
                message && /pr[oó]prio/i.test(message)
                  ? ERROR_MESSAGES.SELF_DELETE
                  : message || ERROR_MESSAGES.DELETE_FAILED
              showAlert({ type: 'error', text, toast: true })
            } else {
              showAlert({ type: 'error', text: 'Erro inesperado', toast: true })
            }
          } finally {
            await fetchUsers()
          }
        })()
      },
    })
  }

  return (
    <div className="users-page">
      <LoadingRipple active={loading} message="Carregando usuários..." />

      <header className="users-page__top">
        <h1 className="users-page__title">Gerenciar Usuários</h1>
        <p className="users-page__subtitle">Gerencie e consulte todos os funcionários e administradores</p>
      </header>

      <div className="users-page__toolbar">
        <div className="users-page__filters">
          <AppSelect
            value={roleFilter}
            onChange={(val) => {
              setRoleFilter(val as 'ALL' | UserRole)
              setPaginaAtual(1)
            }}
            options={ROLE_FILTER_OPTIONS}
            aria-label="Filtrar por tipo de usuário"
            minWidth={200}
          />
        </div>

        <button
          type="button"
          className="users-page__btn users-page__btn--primary"
          onClick={() => setCreateModalOpen(true)}
        >
          <UserPlus size={18} strokeWidth={2} aria-hidden />
          <span>Novo Usuário</span>
        </button>
      </div>

      <p className="users-page__sr-only" aria-live="polite">
        {loading ? 'Carregando lista…' : `Exibindo ${filteredUsers.length} usuários`}
      </p>

      <div className="users-page__table-wrap tpf-table-card">
        <div className="users-page__table-scroll tpf-table-card__scroll">
        <table className="users-page__table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Email</th>
              <th>Telefone</th>
              <th>Criado Em</th>
              <th>Tipo</th>
              <th>Acessos às telas</th>
              <th className="users-page__th-actions">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="users-page__muted">
                  Carregando...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={7} className="users-page__muted">
                  Nenhum usuário encontrado.
                </td>
              </tr>
            ) : (
              usuariosPaginados.map((user, idx) => (
                <tr key={user.id} className={idx % 2 === 0 ? 'is-alt' : undefined}>
                  <td className="users-page__cell-strong">{user.name}</td>
                  <td className="users-page__cell-ellipsis" title={user.email}>
                    {user.email}
                  </td>
                  <td>{user.telefone || '-'}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <span
                      className="users-page__badge"
                      style={{ backgroundColor: ROLE_COLORS[user.role] }}
                    >
                      {ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="users-page__cell-permissions">{formatPermissoesResumo(user)}</td>
                  <td className="users-page__actions">
                    <button
                      type="button"
                      className="users-page__icon-btn"
                      title="Editar"
                      aria-label={`Editar ${user.name}`}
                      onClick={() => handleOpenEdit(user)}
                    >
                      <Pencil size={18} strokeWidth={2} className="users-page__icon-edit" />
                    </button>
                    <button
                      type="button"
                      className="users-page__icon-btn"
                      title="Excluir"
                      aria-label={`Excluir ${user.name}`}
                      onClick={() => handleDelete(user)}
                    >
                      <Trash2 size={18} strokeWidth={2} className="users-page__icon-del" />
                    </button>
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
          totalItens={filteredUsers.length}
          itensPorPagina={USUARIOS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
      </div>

      {createModalOpen ? (
        <CreateUserModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={fetchUsers}
        />
      ) : null}

      {editModalOpen && selectedUser ? (
        <EditUserModal
          open={editModalOpen}
          user={selectedUser}
          onClose={() => {
            setEditModalOpen(false)
            setSelectedUser(null)
          }}
          onSuccess={fetchUsers}
        />
      ) : null}
    </div>
  )
}

