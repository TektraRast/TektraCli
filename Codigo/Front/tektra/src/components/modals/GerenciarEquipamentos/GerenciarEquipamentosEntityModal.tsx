import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import { StatusToggle } from '../../StatusToggle/StatusToggle'
import { type AppSelectOption } from '../../AppSelect/AppSelect'
import { modalAutocompleteSx } from '../Acessorio/acessorioModalStyles'
import '../FormModal.css'

export type EntityKind = 'marca' | 'modelo' | 'tipo'

export type GerenciarEquipamentosEntityModalProps = {
  open: boolean
  onClose: () => void
  saving: boolean
  kind: EntityKind
  title: string
  primaryButton: string
  idEdicao?: number
  initialNome?: string
  initialAtivo?: boolean
  /** Só para kind === 'modelo'. */
  marcaOptions?: AppSelectOption[]
  initialMarcaId?: number
  onSalvar: (payload: { nome: string; ativo: boolean; marcaId?: number }, idEdicao?: number) => Promise<void>
}

export function GerenciarEquipamentosEntityModal({
  open,
  onClose,
  saving,
  kind,
  title,
  primaryButton,
  idEdicao,
  initialNome,
  initialAtivo,
  marcaOptions = [],
  initialMarcaId,
  onSalvar,
}: GerenciarEquipamentosEntityModalProps) {
  const modoEdicao = idEdicao != null
  const [nome, setNome] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [marcaId, setMarcaId] = useState<string>('')
  const [tentouSalvar, setTentouSalvar] = useState(false)

  useEffect(() => {
    if (!open) return
    setNome(initialNome ?? '')
    setAtivo(initialAtivo ?? true)
    setMarcaId(initialMarcaId != null ? String(initialMarcaId) : '')
    setTentouSalvar(false)
  }, [open, initialNome, initialAtivo, initialMarcaId])

  const canSubmit = useMemo(() => {
    if (!nome.trim()) return false
    if (kind === 'modelo') return !!marcaId
    return true
  }, [nome, kind, marcaId])

  const marcasDisponiveis = useMemo(
    () => marcaOptions.filter((option) => option.value !== ''),
    [marcaOptions],
  )

  const marcaSelecionada = useMemo(
    () => marcasDisponiveis.find((option) => option.value === marcaId) ?? null,
    [marcasDisponiveis, marcaId],
  )

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTentouSalvar(true)

    const n = nome.trim()
    if (!n) return

    if (kind === 'modelo' && !marcaId) {
      return
    }

    try {
      await onSalvar(
        { nome: n, ativo, marcaId: kind === 'modelo' ? Number(marcaId) : undefined },
        modoEdicao ? idEdicao : undefined,
      )
      onClose()
    } catch {
      // Erro exibido pela página.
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
        aria-labelledby="gerenciar-equipamentos-entity-modal-title"
        style={{ maxWidth: kind === 'marca' ? '520px' : '850px' }}
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="rastreadores-modal-header">
            <h2 id="gerenciar-equipamentos-entity-modal-title">{title}</h2>
          </div>

          <div className="rastreadores-modal-row">
            {kind === 'modelo' ? (
              <div className="rastreadores-modal-field">
                <label htmlFor="gm-entity-marca">
                  Marca <span className="rastreadores-modal-required">*</span>
                </label>
                <Autocomplete
                  id="gm-entity-marca"
                  options={marcasDisponiveis}
                  value={marcaSelecionada}
                  onChange={(_, option) => {
                    setMarcaId(option?.value ?? '')
                    if (option?.value) setTentouSalvar(false)
                  }}
                  getOptionLabel={(option) => option.label}
                  isOptionEqualToValue={(a, b) => a.value === b.value}
                  disabled={saving}
                  noOptionsText="Nenhuma marca encontrada"
                  sx={{
                    ...modalAutocompleteSx,
                    ...(tentouSalvar && !marcaId
                      ? { '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--cor-perigo) !important' } }
                      : {}),
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Selecione ou pesquise uma marca"
                      size="small"
                      inputProps={{
                        ...params.inputProps,
                        'aria-label': 'Marca',
                      }}
                    />
                  )}
                />
                {tentouSalvar && !marcaId ? (
                  <span className="rastreadores-modal-field-error">
                    Selecione uma marca antes de salvar.
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="rastreadores-modal-field">
              <label htmlFor="gm-entity-nome">
                Nome <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="gm-entity-nome"
                className={`rastreadores-modal-input${tentouSalvar && !nome.trim() ? ' rastreadores-modal-input--error' : ''}`}
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Nome"
                maxLength={120}
                disabled={saving}
                required
              />
            </div>
          </div>

          <StatusToggle label="Ativo" value={ativo} onChange={setAtivo} disabled={saving} />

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
              {primaryButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
