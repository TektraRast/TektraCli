import { useState, useEffect } from 'react'
import { Button, Dialog, Typography } from '@mui/material'
import { Add } from '@mui/icons-material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs, { type Dayjs } from 'dayjs'
import type { Pacote } from './RastreamentoCorreios'
import './NewPackageDialog.css'

interface NewPackageDialogProps {
  open: boolean
  onClose: () => void
  onAdd: (pkg: Pacote) => Promise<void> | void
  pacoteEditando?: Pacote | null
  onEdit?: (pkg: Pacote) => Promise<void> | void
}

export function NewPackageDialog({
  open,
  onClose,
  onAdd,
  pacoteEditando,
  onEdit,
}: NewPackageDialogProps) {
  const [codigo, setCodigo] = useState('')
  const [equipamento, setEquipamento] = useState('')
  const [destinatario, setDestinatario] = useState('')
  const [detalhes, setDetalhes] = useState('')
  const [dataEnvio, setDataEnvio] = useState('')
  const [saving, setSaving] = useState(false)
  const [codigoError, setCodigoError] = useState<string | null>(null)
  const [erroEquipamento, setErroEquipamento] = useState<string | null>(null)
  const [erroDestinatario, setErroDestinatario] = useState<string | null>(null)
  const [erroDataEnvio, setErroDataEnvio] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  function limparErrosValidacao() {
    setCodigoError(null)
    setErroEquipamento(null)
    setErroDestinatario(null)
    setErroDataEnvio(null)
    setFormError(null)
  }

  /** Validação apenas no frontend; todos os campos são obrigatórios. */
  function validarFormulario(): boolean {
    limparErrosValidacao()
    const nCodigo = codigo.trim().toUpperCase()
    let ok = true
    if (!nCodigo) {
      setCodigoError('Informe o código de rastreio.')
      ok = false
    }
    if (!equipamento.trim()) {
      setErroEquipamento('Informe o equipamento.')
      ok = false
    }
    if (!destinatario.trim()) {
      setErroDestinatario('Informe o destinatário.')
      ok = false
    }
    if (!dataEnvio.trim()) {
      setErroDataEnvio('Informe a data de envio.')
      ok = false
    }
    if (!ok) {
      setFormError('Preencha todos os campos obrigatórios antes de salvar.')
    }
    return ok
  }

  // Preenche ou limpa ao abrir / trocar pacote em edição.
  useEffect(() => {
    if (pacoteEditando) {
      setCodigo(pacoteEditando.codigo)
      setEquipamento(pacoteEditando.equipamento ?? '')
      setDestinatario(pacoteEditando.destinatario ?? '')
      setDetalhes(pacoteEditando.detalhes ?? '')
      setDataEnvio(pacoteEditando.dataEnvio ?? '')
    } else {
      setCodigo('')
      setEquipamento('')
      setDestinatario('')
      setDetalhes('')
      setDataEnvio('')
    }
    limparErrosValidacao()
  }, [pacoteEditando, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validarFormulario()) return

    const normalizedCodigo = codigo.trim().toUpperCase()

    setSaving(true)
    if (pacoteEditando && onEdit) {
      // PUT: código já existente no backend.
      const atualizado: Pacote = {
        ...pacoteEditando,
        codigo: normalizedCodigo,
        equipamento: equipamento.trim(),
        destinatario: destinatario.trim(),
        detalhes: detalhes.trim() || undefined,
        dataEnvio: dataEnvio || '',
      }
      try {
        await onEdit(atualizado)
      } catch (e) {
        setFormError(e instanceof Error ? e.message : 'Falha ao salvar pacote')
        setSaving(false)
        return
      }
    } else {
      // POST: novo pacote (status inicial local).
      const novo: Pacote = {
        codigo: normalizedCodigo,
        equipamento: equipamento.trim(),
        destinatario: destinatario.trim(),
        detalhes: detalhes.trim() || undefined,
        dataEnvio: dataEnvio || '',
        status: 'Pendente',
        local: 'Aguardando postagem',
        ultimaAtualizacao: '',
        eventos: [],
      }
      try {
        await onAdd(novo)
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Falha ao cadastrar pacote'
        if (/código/i.test(message) && /cadastrad/i.test(message)) {
          setCodigoError(message)
        } else {
          setFormError(message)
        }
        setSaving(false)
        return
      }
    }

    setCodigo('')
    setEquipamento('')
    setDestinatario('')
    setDetalhes('')
    setDataEnvio('')
    limparErrosValidacao()
    setSaving(false)
    onClose()
  }

  const handleClose = () => {
    setCodigo('')
    setEquipamento('')
    setDestinatario('')
    setDetalhes('')
    setDataEnvio('')
    limparErrosValidacao()
    setSaving(false)
    onClose()
  }

  const isEditando = !!pacoteEditando

  return (
    <Dialog
      open={open}
      onClose={(_, reason) => {
        if (reason === 'backdropClick' && saving) return
        handleClose()
      }}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: 'package-modal' }}
      aria-labelledby="new-package-title"
    >
      <form className="package-modal__form" onSubmit={handleSubmit}>
        <div className="package-modal__header">
          <h2 id="new-package-title" className="package-modal__title">
            {isEditando ? 'Editar Pacote' : 'Cadastrar Novo Pacote'}
          </h2>
        </div>

        <div className="package-modal__body">
          {isEditando ? (
            <Typography variant="body2" className="package-modal__subtitle">
              Edite os dados do pacote.
            </Typography>
          ) : null}

          {formError ? (
            <Typography variant="body2" className="package-modal__error" color="error" role="alert">
              {formError}
            </Typography>
          ) : null}

          <div className="package-modal__grid package-modal__grid--1">
            <div className="package-modal__field">
              <label className="package-modal__label" htmlFor="new-package-code">
                Código de Rastreio <span className="package-modal__label-required">*</span>
              </label>
              <input
                id="new-package-code"
                className={`package-modal__input${codigoError ? ' package-modal__input--error' : ''}`}
                type="text"
                placeholder="Ex: AD270552340BR"
                value={codigo}
                onChange={(e) => {
                  setCodigoError(null)
                  setFormError(null)
                  setCodigo(e.target.value.toUpperCase())
                }}
                disabled={saving || isEditando}
                autoFocus
              />
              {isEditando ? (
                <div className="package-modal__helper">O código de rastreio não pode ser alterado</div>
              ) : null}
              {codigoError ? <div className="package-modal__field-error">{codigoError}</div> : null}
            </div>

            <div className="package-modal__field">
              <label className="package-modal__label" htmlFor="new-package-equipment">
                Equipamento <span className="package-modal__label-required">*</span>
              </label>
              <input
                id="new-package-equipment"
                className={`package-modal__input${erroEquipamento ? ' package-modal__input--error' : ''}`}
                type="text"
                placeholder="Ex: Rastreador DMOW782"
                value={equipamento}
                onChange={(e) => {
                  setErroEquipamento(null)
                  setFormError(null)
                  setEquipamento(e.target.value)
                }}
                disabled={saving}
              />
              {erroEquipamento ? <div className="package-modal__field-error">{erroEquipamento}</div> : null}
            </div>

            <div className="package-modal__field">
              <label className="package-modal__label" htmlFor="new-package-recipient">
                Destinatário <span className="package-modal__label-required">*</span>
              </label>
              <input
                id="new-package-recipient"
                className={`package-modal__input${erroDestinatario ? ' package-modal__input--error' : ''}`}
                type="text"
                placeholder="Ex: Matheus Silva"
                value={destinatario}
                onChange={(e) => {
                  setErroDestinatario(null)
                  setFormError(null)
                  setDestinatario(e.target.value)
                }}
                disabled={saving}
              />
              {erroDestinatario ? <div className="package-modal__field-error">{erroDestinatario}</div> : null}
            </div>

            <div className="package-modal__field">
              <label className="package-modal__label" htmlFor="new-package-detalhes">
                Detalhes
              </label>
              <textarea
                id="new-package-detalhes"
                className="package-modal__input package-modal__textarea"
                placeholder="Observações sobre o envio (opcional)"
                value={detalhes}
                onChange={(e) => {
                  setFormError(null)
                  setDetalhes(e.target.value)
                }}
                disabled={saving}
                rows={3}
              />
            </div>
          </div>

          <div className="package-modal__grid package-modal__grid--1 package-modal__grid--mt">
            <div className="package-modal__field">
              <label className="package-modal__label" id="new-package-data-envio-label" htmlFor="new-package-data-envio">
                Data de Envio <span className="package-modal__label-required">*</span>
              </label>
                <DatePicker
                  value={dataEnvio ? (dayjs(dataEnvio, 'YYYY-MM-DD') as Dayjs) : null}
                  onChange={(value) => {
                    setErroDataEnvio(null)
                    setFormError(null)
                    setDataEnvio(value ? value.format('YYYY-MM-DD') : '')
                  }}
                  format="DD/MM/YYYY"
                  dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
                  slotProps={{
                    textField: {
                      id: 'new-package-data-envio',
                      'aria-labelledby': 'new-package-data-envio-label',
                      fullWidth: true,
                      size: 'small',
                      hiddenLabel: true,
                      error: !!erroDataEnvio,
                      helperText: erroDataEnvio ?? undefined,
                      sx: {
                        '& input': { fontSize: '0.875rem' },
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '8px',
                          bgcolor: '#f5f5f5',
                        },
                        ...(erroDataEnvio
                          ? { '& .MuiOutlinedInput-notchedOutline': { borderColor: '#d32f2f !important' } }
                          : {}),
                      },
                    },
                  }}
                />
            </div>
          </div>
        </div>

        <div className="package-modal__footer">
          <button
            type="button"
            className="package-modal__btn package-modal__btn--cancel"
            onClick={handleClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="package-modal__btn package-modal__btn--primary"
            disabled={saving}
          >
            {saving ? 'Salvando...' : isEditando ? 'Salvar Alterações' : 'Cadastrar'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function NewPackageButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="contained"
      color="primary"
      size="small"
      startIcon={<Add sx={{ fontSize: 19 }} />}
      onClick={onClick}
      sx={{ borderRadius: 1, fontSize: '0.7rem', py: 0.65 }}
    >
      Novo Pacote
    </Button>
  )
}
