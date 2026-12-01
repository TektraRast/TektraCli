import { Dialog } from '@mui/material'
import '../InstModal.css'

export type ResolverEquipamentoModalProps = {
  open: boolean
  onClose: () => void
  onConfirmar: (recuperado: boolean) => void
  salvando?: boolean
}

export function ResolverEquipamentoModal({
  open,
  onClose,
  onConfirmar,
  salvando = false,
}: ResolverEquipamentoModalProps) {
  return (
    <Dialog
      open={open}
      onClose={(_, reason) => {
        if (reason === 'backdropClick' && salvando) return
        onClose()
      }}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: 'inst-modal' }}
      aria-labelledby="resolver-equipamento-title"
    >
      <div className="inst-modal__form">
        <div className="inst-modal__header">
          <h2 id="resolver-equipamento-title" className="inst-modal__title">
            Equipamento recuperado?
          </h2>
        </div>

        <div className="inst-modal__body">
          <p className="inst-modal__section-title">
            Informe se o equipamento foi recuperado em campo para concluir a ocorrência.
          </p>
        </div>

        <div className="inst-modal__footer">
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--cancel"
            onClick={onClose}
            disabled={salvando}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--cancel"
            onClick={() => onConfirmar(false)}
            disabled={salvando}
          >
            Não recuperado
          </button>
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--primary"
            onClick={() => onConfirmar(true)}
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : 'Sim, recuperado'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
