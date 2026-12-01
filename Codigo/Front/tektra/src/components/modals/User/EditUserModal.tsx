import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import { AppSelect } from '../../AppSelect/AppSelect'
import type { IUpdateUserRequest, IUser, UserRole } from '../../../types/users'
import { atualizarUsuario, resetSenhaUsuario } from '../../../services/usersApi'
import '../FormModal.css'
import { ROLE_OPTIONS, userModalSelectSx } from './userModalConstants'
import { UserScreenPermissionsFields } from './UserScreenPermissionsFields'
import {
  permissionsFromScreenAccessMap,
  screenAccessMapFromPermissions,
  type ScreenAccessValue,
  type ScreenPermissionKey,
} from '../../../config/screenPermissions'

const ERROR_MESSAGES = {
  UPDATE_FAILED: 'Não foi possível atualizar o usuário',
  PASSWORD_MIN: 'A senha deve ter no mínimo 6 caracteres.',
  PASSWORD_MISMATCH: 'A confirmação de senha deve ser igual à senha.',
  PERMISSIONS_REQUIRED: 'Selecione ao menos uma tela com acesso para o funcionário.',
} as const

export type EditUserModalProps = {
  open: boolean
  user: IUser
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

function formatPhone(value: string): string {
  const numbers = value.replace(/\D/g, '').slice(0, 11)
  if (numbers.length <= 2) return numbers
  if (numbers.length <= 6) return numbers.replace(/(\d{2})(\d+)/, '($1) $2')
  if (numbers.length <= 10) return numbers.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3')
  return numbers.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3')
}

export function EditUserModal({ open, user, onClose, onSuccess }: EditUserModalProps) {
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState(user.name)
  const [telefone, setTelefone] = useState(user.telefone ?? '')
  const [role, setRole] = useState<UserRole>(user.role)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [screenAccess, setScreenAccess] = useState(() =>
    screenAccessMapFromPermissions(user.permissoesTela),
  )

  useEffect(() => {
    if (!open) return
    setSaving(false)
    setName(user.name)
    setTelefone(user.telefone ?? '')
    setRole(user.role)
    setPassword('')
    setConfirmPassword('')
    setScreenAccess(screenAccessMapFromPermissions(user.permissoesTela))
  }, [open, user.id, user.role, user.permissoesTela.join('|')])

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole)
    if (nextRole === 'USER') {
      setScreenAccess(screenAccessMapFromPermissions(user.permissoesTela))
    }
  }

  function handleScreenAccessChange(key: ScreenPermissionKey, value: ScreenAccessValue) {
    setScreenAccess((prev) => ({ ...prev, [key]: value }))
  }

  const permissoesSelecionadas = useMemo(
    () => permissionsFromScreenAccessMap(screenAccess),
    [screenAccess],
  )

  const canSubmit = useMemo(() => {
    if (name.trim().length === 0) return false
    if (!role) return false
    if (role === 'USER' && permissoesSelecionadas.length === 0) return false

    const wantsPasswordChange = password.trim().length > 0 || confirmPassword.trim().length > 0
    if (!wantsPasswordChange) return true

    return password.length >= 6 && confirmPassword.length >= 6 && confirmPassword === password
  }, [name, role, password, confirmPassword, permissoesSelecionadas])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return

    const n = name.trim()
    const tel = telefone.trim()
    const wantsPasswordChange = password.trim().length > 0 || confirmPassword.trim().length > 0

    if (wantsPasswordChange) {
      if (password.length < 6) {
        showAlert({ type: 'warning', text: ERROR_MESSAGES.PASSWORD_MIN, toast: true })
        return
      }
      if (confirmPassword !== password) {
        showAlert({ type: 'warning', text: ERROR_MESSAGES.PASSWORD_MISMATCH, toast: true })
        return
      }
    }

    if (role === 'USER' && permissoesSelecionadas.length === 0) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.PERMISSIONS_REQUIRED, toast: true })
      return
    }

    const payload: IUpdateUserRequest = {
      name: n,
      role,
      ...(tel ? { telefone: tel } : {}),
      ...(role === 'USER' ? { permissoesTela: permissoesSelecionadas } : {}),
    }

    setSaving(true)
    try {
      await atualizarUsuario(user.id, payload)
      if (wantsPasswordChange) {
        await resetSenhaUsuario(user.id, password)
      }
      showAlert({ type: 'success', text: 'Usuário atualizado com sucesso', toast: true })
      await onSuccess()
      onClose()
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { message?: string } | undefined)?.message || ERROR_MESSAGES.UPDATE_FAILED
        showAlert({ type: 'error', text: message, toast: true })
      } else {
        showAlert({ type: 'error', text: 'Erro inesperado', toast: true })
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="rastreadores-modal-overlay"
      role="presentation"
      onClick={() => {
        if (!saving) onClose()
      }}
    >
      <div
        className={`rastreadores-modal-container${role === 'USER' ? ' rastreadores-modal-container--user-wide' : ''}`}
        role="dialog"
        aria-labelledby="edit-user-title"
        onClick={(ev) => ev.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="rastreadores-modal-header">
            <h2 id="edit-user-title">Editar Usuário</h2>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-name">
                Nome do Usuário <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="edit-user-name"
                className="rastreadores-modal-input"
                type="text"
                placeholder="Nome"
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                required
                disabled={saving}
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-phone">Telefone</label>
              <input
                id="edit-user-phone"
                className="rastreadores-modal-input"
                type="tel"
                placeholder="(00) 00000-0000"
                value={telefone}
                onChange={(ev) => setTelefone(formatPhone(ev.target.value))}
                disabled={saving}
                inputMode="tel"
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-role">
                Tipo de usuário <span className="rastreadores-modal-required">*</span>
              </label>
              <AppSelect
                id="edit-user-role"
                value={role}
                onChange={(val) => handleRoleChange(val as UserRole)}
                options={ROLE_OPTIONS}
                aria-label="Tipo de usuário"
                disabled={saving}
                sx={userModalSelectSx}
              />
            </div>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-email">E-mail</label>
              <input
                id="edit-user-email"
                className="rastreadores-modal-input"
                type="email"
                value={user.email}
                disabled
                readOnly
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-password">Senha</label>
              <input
                id="edit-user-password"
                className="rastreadores-modal-input"
                type="password"
                placeholder="Nova senha (opcional)"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                minLength={6}
                disabled={saving}
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="edit-user-confirm">Confirme a senha</label>
              <input
                id="edit-user-confirm"
                className="rastreadores-modal-input"
                type="password"
                placeholder="Confirme a senha"
                value={confirmPassword}
                onChange={(ev) => setConfirmPassword(ev.target.value)}
                minLength={6}
                disabled={saving}
              />
            </div>
          </div>

          {role === 'USER' ? (
            <div className="user-permissions-wrap">
              <UserScreenPermissionsFields
                accessMap={screenAccess}
                onChange={handleScreenAccessChange}
                disabled={saving}
              />
            </div>
          ) : null}

          <div className="rastreadores-modal-footer">
            <button
              type="button"
              className="rastreadores-modal__btn-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rastreadores-modal__btn-save"
              disabled={saving || !canSubmit}
            >
              Editar Usuário
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
