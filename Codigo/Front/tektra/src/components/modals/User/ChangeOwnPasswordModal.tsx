import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import { alterarPropriaSenha } from '../../../services/usersApi'
import '../FormModal.css'

const ERROR_MESSAGES = {
  UPDATE_FAILED: 'Não foi possível alterar a senha',
  PASSWORD_MIN: 'A senha deve ter no mínimo 6 caracteres.',
  PASSWORD_MISMATCH: 'A confirmação de senha deve ser igual à senha.',
  CURRENT_REQUIRED: 'Informe a senha atual.',
} as const

type ChangeOwnPasswordModalProps = {
  open: boolean
  onClose: () => void
}

export function ChangeOwnPasswordModal({ open, onClose }: ChangeOwnPasswordModalProps) {
  const [saving, setSaving] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (!open) return
    setSaving(false)
    setCurrentPassword('')
    setPassword('')
    setConfirmPassword('')
  }, [open])

  const canSubmit = useMemo(() => {
    return (
      currentPassword.trim().length > 0 &&
      password.length >= 6 &&
      confirmPassword.length >= 6 &&
      confirmPassword === password
    )
  }, [currentPassword, password, confirmPassword])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    if (currentPassword.trim().length === 0) {
      showAlert({ type: 'warning', text: ERROR_MESSAGES.CURRENT_REQUIRED, toast: true })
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

    setSaving(true)
    try {
      await alterarPropriaSenha(currentPassword, password)
      showAlert({ type: 'success', text: 'Senha alterada com sucesso.', toast: true })
      onClose()
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: string; mensagem?: string } | undefined
        const message = data?.message || data?.mensagem || ERROR_MESSAGES.UPDATE_FAILED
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
        className="rastreadores-modal-container"
        role="dialog"
        aria-labelledby="own-password-title"
        onClick={(ev) => ev.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="rastreadores-modal-header">
            <h2 id="own-password-title">Alterar senha</h2>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="own-password-current">
                Senha atual <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="own-password-current"
                className="rastreadores-modal-input"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(ev) => setCurrentPassword(ev.target.value)}
                disabled={saving}
              />
            </div>
          </div>

          <div className="rastreadores-modal-row">
            <div className="rastreadores-modal-field">
              <label htmlFor="own-password-new">
                Nova senha <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="own-password-new"
                className="rastreadores-modal-input"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo de 6 caracteres"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                minLength={6}
                disabled={saving}
              />
            </div>

            <div className="rastreadores-modal-field">
              <label htmlFor="own-password-confirm">
                Confirme a senha <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="own-password-confirm"
                className="rastreadores-modal-input"
                type="password"
                autoComplete="new-password"
                placeholder="Confirme a senha"
                value={confirmPassword}
                onChange={(ev) => setConfirmPassword(ev.target.value)}
                minLength={6}
                disabled={saving}
              />
            </div>
          </div>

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
              Salvar senha
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
