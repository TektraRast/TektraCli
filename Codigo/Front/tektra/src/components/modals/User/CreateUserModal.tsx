import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import { AppSelect } from '../../AppSelect/AppSelect'
import type { ICreateUserRequest, UserRole } from '../../../types/users'
import { criarUsuario } from '../../../services/usersApi'
import '../FormModal.css'
import { ROLE_OPTIONS, userModalSelectSx } from './userModalConstants'
import { UserScreenPermissionsFields } from './UserScreenPermissionsFields'
import {
  createEmptyScreenAccessMap,
  permissionsFromScreenAccessMap,
  type ScreenAccessValue,
  type ScreenPermissionKey,
} from '../../../config/screenPermissions'

const ERROR_MESSAGES = {
  CREATE_FAILED: 'Não foi possível criar o usuário',
  INVALID_EMAIL: 'Informe um e-mail válido.',
  PASSWORD_MIN: 'A senha deve ter no mínimo 6 caracteres.',
  PASSWORD_MISMATCH: 'A confirmação de senha deve ser igual à senha.',
  PERMISSIONS_REQUIRED: 'Selecione ao menos uma tela com acesso para o funcionário.',
} as const

export type CreateUserModalProps = {
  open: boolean
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

function isValidEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

function formatPhone(value: string): string {
  const numbers = value.replace(/\D/g, '').slice(0, 11)
  if (numbers.length <= 2) return numbers
  if (numbers.length <= 6) return numbers.replace(/(\d{2})(\d+)/, '($1) $2')
  if (numbers.length <= 10) return numbers.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3')
  return numbers.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3')
}

export function CreateUserModal({ open, onClose, onSuccess }: CreateUserModalProps) {
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [telefone, setTelefone] = useState('')
  const [role, setRole] = useState<UserRole>('ADMIN')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [screenAccess, setScreenAccess] = useState(createEmptyScreenAccessMap)

  useEffect(() => {
    if (!open) return
    setSaving(false)
    setName('')
    setTelefone('')
    setRole('ADMIN')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setScreenAccess(createEmptyScreenAccessMap())
  }, [open])

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole)
    if (nextRole === 'USER') {
      setScreenAccess(createEmptyScreenAccessMap())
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
    const e = email.trim()
    const n = name.trim()
    const permissionsOk = role !== 'USER' || permissoesSelecionadas.length > 0
    return (
      n.length > 0 &&
      isValidEmail(e) &&
      role != null &&
      password.length >= 6 &&
      confirmPassword.length >= 6 &&
      confirmPassword === password &&
      permissionsOk
    )
  }, [email, name, role, password, confirmPassword, permissoesSelecionadas])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return

    const eMail = email.trim()
    const n = name.trim()
    const tel = telefone.trim()

    if (!isValidEmail(eMail)) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.INVALID_EMAIL, toast: true })
      return
    }
    if (password.length < 6) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.PASSWORD_MIN, toast: true })
      return
    }
    if (confirmPassword !== password) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.PASSWORD_MISMATCH, toast: true })
      return
    }

    if (role === 'USER' && permissoesSelecionadas.length === 0) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.PERMISSIONS_REQUIRED, toast: true })
      return
    }

    const payload: ICreateUserRequest = {
      login: eMail,
      name: n,
      password,
      role,
      ...(tel ? { telefone: tel } : {}),
      ...(role === 'USER' ? { permissoesTela: permissoesSelecionadas } : {}),
    }

    setSaving(true)
    try {
      await criarUsuario(payload)
      showAlert({ type: 'success', text: 'Usuário criado com sucesso', toast: true })
      await onSuccess()
      onClose()
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { message?: string } | undefined)?.message || ERROR_MESSAGES.CREATE_FAILED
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
        aria-labelledby="create-user-title"
        onClick={(ev) => ev.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="rastreadores-modal-header">
            <h2 id="create-user-title">Criar Usuário</h2>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="create-user-name">
                Nome do Usuário <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="create-user-name"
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
              <label htmlFor="create-user-phone">Telefone</label>
              <input
                id="create-user-phone"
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
              <label htmlFor="create-user-role">
                Tipo de usuário <span className="rastreadores-modal-required">*</span>
              </label>
              <AppSelect
                id="create-user-role"
                value={role}
                onChange={(val) => handleRoleChange(val as UserRole)}
                options={ROLE_OPTIONS}
                placeholder="Tipo"
                aria-label="Tipo de usuário"
                disabled={saving}
                sx={userModalSelectSx}
              />
            </div>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="create-user-email">
                E-mail <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="create-user-email"
                className="rastreadores-modal-input"
                type="email"
                placeholder="nome@email.com"
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                required
                disabled={saving}
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="create-user-password">
                Senha <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="create-user-password"
                className="rastreadores-modal-input"
                type="password"
                placeholder="Senha"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                required
                minLength={6}
                disabled={saving}
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="create-user-confirm">
                Confirme a senha <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="create-user-confirm"
                className="rastreadores-modal-input"
                type="password"
                placeholder="Senha"
                value={confirmPassword}
                onChange={(ev) => setConfirmPassword(ev.target.value)}
                required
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
              Criar Usuário
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
