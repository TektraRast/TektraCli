import { Autocomplete, TextField } from '@mui/material'
import { AppSelect, type AppSelectOption } from '../../AppSelect/AppSelect'
import { formatBrazilianPhone } from '../../../utils/brPhoneMask'
import {
  modalAutocompleteSx,
  modalSelectSx,
} from './acessorioModalStyles'

export type AcessorioChipFieldsProps = {
  tipoValue: string
  setTipoValue: (v: string) => void
  optionsTipo: AppSelectOption[]
  optionsRastreadorChip: AppSelectOption[]
  saving: boolean
  operadora: string
  setOperadora: (v: string) => void
  numeroTelefone: string
  setNumeroTelefone: (v: string) => void
  iccid: string
  setIccid: (v: string) => void
  rastreadorVinculado: string
  setRastreadorVinculado: (v: string) => void
  observacao: string
  setObservacao: (v: string) => void
}

export function AcessorioChipFields({
  tipoValue,
  setTipoValue,
  optionsTipo,
  optionsRastreadorChip,
  saving,
  operadora,
  setOperadora,
  numeroTelefone,
  setNumeroTelefone,
  iccid,
  setIccid,
  rastreadorVinculado,
  setRastreadorVinculado,
  observacao,
  setObservacao,
}: AcessorioChipFieldsProps) {
  const rastreadorOptions = optionsRastreadorChip.filter((opt) => opt.value)
  const rastreadorSelecionado =
    rastreadorOptions.find((opt) => opt.value === rastreadorVinculado) ?? null

  return (
    <>
      <div className="rastreadores-modal-row">
        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-modal-tipo-chip">Selecione qual é o acessório</label>
          <AppSelect
            value={tipoValue}
            onChange={setTipoValue}
            options={optionsTipo}
            id="acessorio-modal-tipo-chip"
            aria-label="Tipo de acessório"
            disabled={saving}
            sx={modalSelectSx}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-chip-operadora">
            Operadora <span className="rastreadores-modal-required">*</span>
          </label>
          <input
            id="acessorio-chip-operadora"
            className="rastreadores-modal-input"
            required
            placeholder="Operadora"
            value={operadora}
            onChange={(e) => setOperadora(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-chip-telefone">
            Número de telefone <span className="rastreadores-modal-required">*</span>
          </label>
          <input
            id="acessorio-chip-telefone"
            className="rastreadores-modal-input"
            required
            placeholder="(00) 00000-0000"
            value={numeroTelefone}
            onChange={(e) => setNumeroTelefone(formatBrazilianPhone(e.target.value))}
            disabled={saving}
            inputMode="tel"
            autoComplete="tel-national"
          />
        </div>
      </div>

      <div className="rastreadores-modal-row">
        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-chip-iccid">
            Número de ICCID <span className="rastreadores-modal-required">*</span>
          </label>
          <input
            id="acessorio-chip-iccid"
            className="rastreadores-modal-input"
            required
            placeholder="31 34131371"
            value={iccid}
            onChange={(e) => setIccid(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-chip-rastreador">Rastreador vinculado</label>
          <Autocomplete
            id="acessorio-chip-rastreador"
            value={rastreadorSelecionado}
            onChange={(_, option) => setRastreadorVinculado(option?.value ?? '')}
            options={rastreadorOptions}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.value === value.value}
            noOptionsText="Nenhum rastreador disponível"
            aria-label="Rastreador vinculado"
            disabled={saving}
            size="small"
            sx={modalAutocompleteSx}
            renderInput={(params) => (
              <TextField
                {...params}
                hiddenLabel
                placeholder="Pesquisar rastreador"
              />
            )}
          />
        </div>

        <div className="rastreadores-modal-field">
          <label htmlFor="acessorio-chip-obs">Observação (Opcional)</label>
          <input
            id="acessorio-chip-obs"
            className="rastreadores-modal-input"
            placeholder="Observação"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            disabled={saving}
          />
        </div>
      </div>
    </>
  )
}
