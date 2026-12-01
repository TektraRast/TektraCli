import { Checkbox, FormControlLabel } from '@mui/material'
import { AppSelect, type AppSelectOption } from '../../AppSelect/AppSelect'
import { modalSelectSx } from './acessorioModalStyles'

export type AcessorioGenericoFieldsProps = {
  tipoValue: string
  setTipoValue: (v: string) => void
  optionsTipo: AppSelectOption[]
  saving: boolean
  idVisual: string
  setIdVisual: (v: string) => void
  nome: string
  setNome: (v: string) => void
  marca: string
  setMarca: (v: string) => void
  modelo: string
  setModelo: (v: string) => void
  naId: boolean
  setNaId: (v: boolean) => void
  naNome: boolean
  setNaNome: (v: boolean) => void
  naMarca: boolean
  setNaMarca: (v: boolean) => void
  naModelo: boolean
  setNaModelo: (v: boolean) => void
}

function NaAplicaToggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  disabled: boolean
}) {
  return (
    <FormControlLabel
      className="acessorio-modal__na"
      control={
        <Checkbox
          size="small"
          checked={checked}
          onChange={(_, v) => onChange(v)}
          disabled={disabled}
        />
      }
      label="Não se aplica"
    />
  )
}

export function AcessorioGenericoFields({
  tipoValue,
  setTipoValue,
  optionsTipo,
  saving,
  idVisual,
  setIdVisual,
  nome,
  setNome,
  marca,
  setMarca,
  modelo,
  setModelo,
  naId,
  setNaId,
  naNome,
  setNaNome,
  naMarca,
  setNaMarca,
  naModelo,
  setNaModelo,
}: AcessorioGenericoFieldsProps) {
  return (
    <>
      <div className="rastreadores-modal-row">
        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-modal-tipo">Selecione qual é o acessório</label>
          <AppSelect
            value={tipoValue}
            onChange={setTipoValue}
            options={optionsTipo}
            id="acessorio-modal-tipo"
            aria-label="Tipo de acessório"
            disabled={saving}
            sx={modalSelectSx}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-generico-id">Identificador</label>
          <input
            id="acessorio-generico-id"
            className="rastreadores-modal-input"
            placeholder="Ex: AF0123B2C380"
            value={idVisual}
            onChange={(e) => setIdVisual(e.target.value.toUpperCase())}
            disabled={saving || naId}
          />
          <NaAplicaToggle
            checked={naId}
            onChange={(v) => {
              setNaId(v)
              if (v) setIdVisual('')
            }}
            disabled={saving}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-generico-nome">
            Nome {!naNome ? <span className="rastreadores-modal-required">*</span> : null}
          </label>
          <input
            id="acessorio-generico-nome"
            className="rastreadores-modal-input"
            required={!naNome}
            placeholder="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            disabled={saving || naNome}
          />
          <NaAplicaToggle
            checked={naNome}
            onChange={(v) => {
              setNaNome(v)
              if (v) setNome('')
            }}
            disabled={saving}
          />
        </div>
      </div>

      <div className="rastreadores-modal-row">
        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-generico-marca">
            Marca {!naMarca ? <span className="rastreadores-modal-required">*</span> : null}
          </label>
          <input
            id="acessorio-generico-marca"
            className="rastreadores-modal-input"
            required={!naMarca}
            placeholder="Ex: QUECLINK"
            value={marca}
            onChange={(e) => setMarca(e.target.value.toUpperCase())}
            disabled={saving || naMarca}
          />
          <NaAplicaToggle
            checked={naMarca}
            onChange={(v) => {
              setNaMarca(v)
              if (v) setMarca('')
            }}
            disabled={saving}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-generico-modelo">
            Modelo {!naModelo ? <span className="rastreadores-modal-required">*</span> : null}
          </label>
          <input
            id="acessorio-generico-modelo"
            className="rastreadores-modal-input"
            required={!naModelo}
            placeholder="Ex: GV300"
            value={modelo}
            onChange={(e) => setModelo(e.target.value.toUpperCase())}
            disabled={saving || naModelo}
          />
          <NaAplicaToggle
            checked={naModelo}
            onChange={(v) => {
              setNaModelo(v)
              if (v) setModelo('')
            }}
            disabled={saving}
          />
        </div>
      </div>
    </>
  )
}
