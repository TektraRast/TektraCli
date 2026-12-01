import { useEffect } from 'react'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import type { IUser } from '../../../types/users'
import { excluirUsuario } from '../../../services/usersApi'

const ERROR_MESSAGES = {
  DELETE_FAILED: 'Erro ao excluir usuário',
  SELF_DELETE: 'Não é permitido excluir o próprio usuário',
} as const

export type DeleteUserModalProps = {
  open: boolean
  user: IUser | null
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

export function DeleteUserModal({ open, user, onClose, onSuccess }: DeleteUserModalProps) {
  useEffect(() => {
    if (!open || !user) return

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
            await onSuccess()
          } catch (error: unknown) {

            if (axios.isAxiosError(error)) {
              const message = (error.response?.data as { message?: string } | undefined)?.message
              const text =
                message && /pr[oó]prio/i.test(message) ? ERROR_MESSAGES.SELF_DELETE : message || ERROR_MESSAGES.DELETE_FAILED
              showAlert({ type: 'error', text, toast: true })
            } else {
              showAlert({ type: 'error', text: 'Erro inesperado', toast: true })
            }
          } finally {
            onClose()
          }
        })()
      },
      onCancel: onClose,
    })
  }, [open, user, onClose, onSuccess])

  return null
}

