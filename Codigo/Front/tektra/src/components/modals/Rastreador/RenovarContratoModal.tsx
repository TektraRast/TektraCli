import { useEffect, useState } from 'react'
import { Dialog } from '@mui/material'
import axios from 'axios'
import { AppSelect } from '../../AppSelect/AppSelect'
import showAlert from '../../ShowAlert/showAlert'
import { renovarContratoRastreador } from '../../../services/rastreadoresApi'
import '../InstModal.css'

const PRAZO_OPTIONS = [
  { value: '3', label: '3 meses' },
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses (padrão)' },
  { value: '18', label: '18 meses' },
  { value: '24', label: '24 meses' },
  { value: '36', label: '36 meses' },
]

export type RenovarContratoModalProps = {
  open: boolean
  rastreadorId: string
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

export function RenovarContratoModal({
  open,
  rastreadorId,
  onClose,
  onSuccess,
}: RenovarContratoModalProps) {
  const [duracaoMeses, setDuracaoMeses] = useState('12')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setDuracaoMeses('12')
      setSaving(false)
    }
  }, [open])

  async function handleConfirmar() {
    if (saving || !rastreadorId) return

    const meses = Number.parseInt(duracaoMeses, 10)
    if (!Number.isFinite(meses) || meses < 1) {
      showAlert({ type: 'warning', text: 'Selecione um prazo válido.', toast: true })
      return
    }

    setSaving(true)
    try {
      const result = await renovarContratoRastreador(rastreadorId, meses)
      showAlert({
        type: 'success',
        text: result?.mensagem
          ? `${result.mensagem} Novo vencimento: ${result.dataFimContrato}.`
          : 'Contrato renovado com sucesso.',
        toast: true,
      })
      await onSuccess()
      onClose()
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { mensagem?: string } | undefined)?.mensagem
          ?? 'Não foi possível renovar o contrato.'
        : 'Não foi possível renovar o contrato.'
      showAlert({ type: 'error', text: message, toast: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={(_, reason) => {
        if (reason === 'backdropClick' && saving) return
        onClose()
      }}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: 'inst-modal' }}
      aria-labelledby="renovar-contrato-title"
    >
      <div className="inst-modal__form">
        <div className="inst-modal__header">
          <h2 id="renovar-contrato-title" className="inst-modal__title">
            Renovar contrato
          </h2>
        </div>

        <div className="inst-modal__body">
          <p className="inst-modal__section-title">Prazo do novo contrato</p>
          <div className="inst-modal__field">
            <label className="inst-modal__label" htmlFor="renovar-contrato-prazo">
              Duração <span className="inst-modal__required">*</span>
            </label>
            <AppSelect
              id="renovar-contrato-prazo"
              value={duracaoMeses}
              onChange={setDuracaoMeses}
              options={PRAZO_OPTIONS}
              disabled={saving}
            />
          </div>
        </div>

        <div className="inst-modal__footer">
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--cancel"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--primary"
            onClick={() => void handleConfirmar()}
            disabled={saving}
          >
            {saving ? 'Renovando...' : 'Renovar contrato'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
