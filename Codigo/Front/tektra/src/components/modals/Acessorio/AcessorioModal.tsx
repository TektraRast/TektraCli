import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { AppSelectOption } from '../../AppSelect/AppSelect'
import type { TipoAcessorio } from '../../../types/acessorios'
import './AcessorioModal.css'
import { AcessorioChipFields } from './AcessorioChipFields'
import { AcessorioGenericoFields } from './AcessorioGenericoFields'
import { ACESSORIO_NAO_SE_APLICA } from './acessorioConstants'
import { formatBrazilianPhone } from '../../../utils/brPhoneMask'

export type AcessorioChipPayload = {
  categoria: 'CHIP'
  operadora: string
  numeroTelefone: string
  iccid: string
  rastreadorVinculado?: string
  observacao?: string
}

export type AcessorioGenericoPayload = {
  categoria: 'GENERICO'
  tipoAcessorioId: number
  nome: string
  identificador?: string
  /** Texto livre (uppercase) ou "Não se aplica". */
  marca: string
  /** Texto livre (uppercase) ou "Não se aplica". */
  modelo: string
  tipoDetalhe?: string | null
}

export type AcessorioPayload = AcessorioChipPayload | AcessorioGenericoPayload

export type AcessorioSubmitPayload =
  | (AcessorioChipPayload & { id?: number })
  | (AcessorioGenericoPayload & { id?: number })

export type AcessorioModalProps = {
  open: boolean
  onClose: () => void
  saving: boolean
  tipos: TipoAcessorio[]
  defaultTipo: { kind: 'chip' } | { kind: 'tipo'; tipoId: number }
  onSalvar: (payload: AcessorioSubmitPayload) => Promise<void>
  rastreadorVinculadoOptions?: AppSelectOption[]
  initialData?: AcessorioSubmitPayload
}

function isChipNome(nome: string) {
  return nome.trim().toLowerCase() === 'chip'
}

/** Normaliza o valor vindo de edição: vazio / "Não se aplica" => marca o checkbox. */
function resolveTextoComNaoAplica(valor: string | undefined): { texto: string; na: boolean } {
  const t = String(valor ?? '').trim()
  if (!t || t === ACESSORIO_NAO_SE_APLICA) {
    return { texto: '', na: true }
  }
  return { texto: t.toUpperCase(), na: false }
}

export function AcessorioModal({
  open,
  onClose,
  saving,
  tipos,
  defaultTipo,
  onSalvar,
  rastreadorVinculadoOptions = [],
  initialData,
}: AcessorioModalProps) {
  const tiposAtivos = useMemo(
    () => tipos.filter((t) => t.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [tipos],
  )

  const optionsTipo = useMemo(() => {
    const base = [{ value: 'chip', label: 'Chip' }]
    const others = tiposAtivos
      .filter((t) => !isChipNome(t.nome))
      .map((t) => ({ value: String(t.id), label: t.nome }))
    return [...base, ...others]
  }, [tiposAtivos])

  const optionsRastreadorChip = useMemo(() => {
    return [{ value: '', label: 'Opção' }, ...rastreadorVinculadoOptions]
  }, [rastreadorVinculadoOptions])

  const [tipoValue, setTipoValue] = useState<string>('chip')

  const [operadora, setOperadora] = useState('')
  const [numeroTelefone, setNumeroTelefone] = useState('')
  const [iccid, setIccid] = useState('')
  const [rastreadorVinculado, setRastreadorVinculado] = useState('')
  const [observacao, setObservacao] = useState('')

  const [identificador, setIdentificador] = useState('')
  const [nome, setNome] = useState('')
  const [modelo, setModelo] = useState('')
  const [marca, setMarca] = useState('')
  const [naIdentificador, setNaIdentificador] = useState(false)
  const [naNome, setNaNome] = useState(false)
  const [naMarca, setNaMarca] = useState(false)
  const [naModelo, setNaModelo] = useState(false)

  const isChip = tipoValue === 'chip'
  const isEdit = initialData?.id != null

  useEffect(() => {
    if (!open) return
    if (initialData) {
      if (initialData.categoria === 'CHIP') {
        setTipoValue('chip')

        setOperadora(initialData.operadora ?? '')
        setNumeroTelefone(formatBrazilianPhone(initialData.numeroTelefone ?? ''))
        setIccid(initialData.iccid ?? '')
        setRastreadorVinculado(initialData.rastreadorVinculado ?? '')
        setObservacao(initialData.observacao ?? '')

        setIdentificador('')
        setNome('')
        setModelo('')
        setMarca('')
        setNaIdentificador(false)
        setNaNome(false)
        setNaMarca(false)
        setNaModelo(false)
      } else {
        setTipoValue(String(initialData.tipoAcessorioId))

        const ident = resolveTextoComNaoAplica(
          (initialData as { identificador?: string }).identificador,
        )
        setNaIdentificador(ident.na)
        setIdentificador(ident.texto)

        const nomeStr = String(initialData.nome ?? '').trim()
        const nomeEhNa = !nomeStr || nomeStr === ACESSORIO_NAO_SE_APLICA
        setNaNome(nomeEhNa)
        setNome(nomeEhNa ? '' : nomeStr)

        const marcaInfo = resolveTextoComNaoAplica(initialData.marca)
        setNaMarca(marcaInfo.na)
        setMarca(marcaInfo.texto)

        const modeloInfo = resolveTextoComNaoAplica(initialData.modelo)
        setNaModelo(modeloInfo.na)
        setModelo(modeloInfo.texto)

        setOperadora('')
        setNumeroTelefone('')
        setIccid('')
        setRastreadorVinculado('')
        setObservacao('')
      }
      return
    }

    setTipoValue(defaultTipo.kind === 'chip' ? 'chip' : String(defaultTipo.tipoId))

    setOperadora('')
    setNumeroTelefone('')
    setIccid('')
    setRastreadorVinculado('')
    setObservacao('')

    setNome('')
    setModelo('')
    setMarca('')
    setIdentificador('')
    setNaIdentificador(false)
    setNaNome(false)
    setNaMarca(false)
    setNaModelo(false)
  }, [open, defaultTipo, initialData])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    try {
      if (isChip) {
        const payload: AcessorioSubmitPayload = {
          id: initialData?.id,
          categoria: 'CHIP',
          operadora: operadora.trim(),
          numeroTelefone: numeroTelefone.trim(),
          iccid: iccid.trim(),
          rastreadorVinculado: rastreadorVinculado.trim() || undefined,
          observacao: observacao.trim() || undefined,
        }
        if (!payload.operadora || !payload.numeroTelefone || !payload.iccid) return
        await onSalvar(payload)
      } else {
        const tipoAcessorioId = Number(tipoValue)
        if (!Number.isFinite(tipoAcessorioId) || tipoAcessorioId <= 0) return
        if ((!marca.trim() && !naMarca) || (!modelo.trim() && !naModelo)) return
        const marcaFinal = naMarca ? ACESSORIO_NAO_SE_APLICA : marca.trim().toUpperCase()
        const modeloFinal = naModelo ? ACESSORIO_NAO_SE_APLICA : modelo.trim().toUpperCase()
        const identFinal = naIdentificador ? ACESSORIO_NAO_SE_APLICA : identificador.trim().toUpperCase()
        const nomeFinal = naNome ? ACESSORIO_NAO_SE_APLICA : nome.trim()
        const payload: AcessorioSubmitPayload = {
          id: initialData?.id,
          categoria: 'GENERICO',
          tipoAcessorioId,
          nome: nomeFinal,
          identificador: identFinal || undefined,
          marca: marcaFinal,
          modelo: modeloFinal,
          tipoDetalhe: null,
        }
        await onSalvar(payload)
      }
      onClose()
    } catch {
      // Erro exibido pelo chamador (lista / toast).
    }
  }

  const canSubmit = isChip
    ? !!operadora.trim() && !!numeroTelefone.trim() && !!iccid.trim()
    : (naNome || !!nome.trim()) &&
        tipoValue !== 'chip' &&
        (!!marca.trim() || naMarca) &&
        (!!modelo.trim() || naModelo)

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
        className="rastreadores-modal-container acessorio-modal"
        role="dialog"
        aria-labelledby="acessorio-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rastreadores-modal-header">
          <h2 id="acessorio-modal-title">{isEdit ? 'Editar Acessório' : 'Novo Acessório'}</h2>
        </div>

        <form onSubmit={handleSubmit}>
          {isChip ? (
            <AcessorioChipFields
              tipoValue={tipoValue}
              setTipoValue={setTipoValue}
              optionsTipo={optionsTipo}
              optionsRastreadorChip={optionsRastreadorChip}
              saving={saving}
              operadora={operadora}
              setOperadora={setOperadora}
              numeroTelefone={numeroTelefone}
              setNumeroTelefone={setNumeroTelefone}
              iccid={iccid}
              setIccid={setIccid}
              rastreadorVinculado={rastreadorVinculado}
              setRastreadorVinculado={setRastreadorVinculado}
              observacao={observacao}
              setObservacao={setObservacao}
            />
          ) : (
            <AcessorioGenericoFields
              tipoValue={tipoValue}
              setTipoValue={setTipoValue}
              optionsTipo={optionsTipo}
              saving={saving}
              idVisual={identificador}
              setIdVisual={setIdentificador}
              nome={nome}
              setNome={setNome}
              marca={marca}
              setMarca={setMarca}
              modelo={modelo}
              setModelo={setModelo}
              naId={naIdentificador}
              setNaId={setNaIdentificador}
              naNome={naNome}
              setNaNome={setNaNome}
              naMarca={naMarca}
              setNaMarca={setNaMarca}
              naModelo={naModelo}
              setNaModelo={setNaModelo}
            />
          )}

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
              {isEdit ? 'Editar Acessório' : 'Adicionar Acessório'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
