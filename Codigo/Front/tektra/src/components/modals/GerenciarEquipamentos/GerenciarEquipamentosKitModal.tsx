import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import { Checkbox } from '@mui/material'
import { StatusToggle } from '../../StatusToggle/StatusToggle'
import { modalAutocompleteSx } from '../Acessorio/acessorioModalStyles'
import type { CatalogoKitOpcao, KitEquipamento, KitItem } from '../../../types/equipamentos'
import '../FormModal.css'
import './GerenciarEquipamentosKitModal.css'

type Props = {
  open: boolean
  onClose: () => void
  saving: boolean
  title: string
  kitEditando?: KitEquipamento
  marcasRastreador: CatalogoKitOpcao[]
  modelosRastreador: CatalogoKitOpcao[]
  tiposAcessorio: CatalogoKitOpcao[]
  onSalvar: (payload: { nome: string; descricao?: string; ativo: boolean; itens: KitItem[] }, id?: number) => Promise<void>
}

function toggleInSet(current: Set<string>, id: string): Set<string> {
  const next = new Set(current)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

function marcaIdFromModeloId(id: string): string | null {
  const colon = id.indexOf(':')
  return colon >= 0 ? id.slice(0, colon) : null
}

function nomeModeloSemMarca(nome: string): string {
  const idx = nome.indexOf(' - ')
  return idx >= 0 ? nome.slice(idx + 3) : nome
}

export function GerenciarEquipamentosKitModal({
  open,
  onClose,
  saving,
  title,
  kitEditando,
  marcasRastreador,
  modelosRastreador,
  tiposAcessorio,
  onSalvar,
}: Props) {
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [marcaSelecionada, setMarcaSelecionada] = useState<CatalogoKitOpcao | null>(null)
  const [modeloIds, setModeloIds] = useState<Set<string>>(new Set())
  const [tipoAcessorioIds, setTipoAcessorioIds] = useState<Set<string>>(new Set())
  const [buscaAcessorio, setBuscaAcessorio] = useState('')
  const [tentouSalvar, setTentouSalvar] = useState(false)

  useEffect(() => {
    if (!open) return
    setNome(kitEditando?.nome ?? '')
    setDescricao(kitEditando?.descricao ?? '')
    setAtivo(kitEditando?.ativo ?? true)
    setBuscaAcessorio('')

    const modelosSet = new Set<string>()
    const tiposSet = new Set<string>()
    for (const item of kitEditando?.itens ?? []) {
      if (item.tipoItem === 'RASTREADOR') modelosSet.add(item.referenciaId)
      else tiposSet.add(item.referenciaId)
    }
    setModeloIds(modelosSet)
    setTipoAcessorioIds(tiposSet)

    const primeiroModeloId = Array.from(modelosSet)[0]
    const marcaIdInicial = primeiroModeloId ? marcaIdFromModeloId(primeiroModeloId) : null
    setMarcaSelecionada(
      marcaIdInicial ? marcasRastreador.find((marca) => marca.id === marcaIdInicial) ?? null : null,
    )
    setTentouSalvar(false)
  }, [open, kitEditando, marcasRastreador])

  const mapModelos = useMemo(
    () => new Map(modelosRastreador.map((m) => [m.id, m.nome])),
    [modelosRastreador],
  )
  const mapTipos = useMemo(
    () => new Map(tiposAcessorio.map((t) => [t.id, t.nome])),
    [tiposAcessorio],
  )

  const modelosDaMarca = useMemo(() => {
    if (!marcaSelecionada) return []
    return modelosRastreador.filter((modelo) => marcaIdFromModeloId(modelo.id) === marcaSelecionada.id)
  }, [modelosRastreador, marcaSelecionada])

  const tiposFiltrados = useMemo(() => {
    const termo = buscaAcessorio.trim().toLowerCase()
    if (!termo) return tiposAcessorio
    return tiposAcessorio.filter((tipo) => tipo.nome.toLowerCase().includes(termo))
  }, [tiposAcessorio, buscaAcessorio])

  const modelosSelecionados = useMemo(
    () =>
      Array.from(modeloIds).map((id) => ({
        id,
        nome: mapModelos.get(id) ?? id,
      })),
    [modeloIds, mapModelos],
  )

  const tiposSelecionados = useMemo(
    () =>
      Array.from(tipoAcessorioIds).map((id) => ({
        id,
        nome: mapTipos.get(id) ?? id,
      })),
    [tipoAcessorioIds, mapTipos],
  )

  const canSubmit = nome.trim().length > 0 && (modeloIds.size > 0 || tipoAcessorioIds.size > 0)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTentouSalvar(true)
    if (!canSubmit) return

    const itens: KitItem[] = [
      ...Array.from(modeloIds).map((id) => ({
        tipoItem: 'RASTREADOR' as const,
        referenciaId: id,
        nomeExibicao: mapModelos.get(id) ?? id,
      })),
      ...Array.from(tipoAcessorioIds).map((id) => ({
        tipoItem: 'ACESSORIO' as const,
        referenciaId: id,
        nomeExibicao: mapTipos.get(id) ?? id,
      })),
    ]

    try {
      await onSalvar(
        {
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
          ativo,
          itens,
        },
        kitEditando?.id,
      )
      onClose()
    } catch {
      // erro tratado na página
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
        className="rastreadores-modal-container rastreadores-modal-container--kit"
        role="dialog"
        aria-labelledby="gm-kit-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="rastreadores-modal-header">
            <h2 id="gm-kit-modal-title">{title}</h2>
          </div>

          <div className="rastreadores-modal-row rastreadores-modal-row--2">
            <div className="rastreadores-modal-field">
              <label htmlFor="gm-kit-nome">
                Nome do kit <span className="rastreadores-modal-required">*</span>
              </label>
              <input
                id="gm-kit-nome"
                className={`rastreadores-modal-input${tentouSalvar && !nome.trim() ? ' rastreadores-modal-input--error' : ''}`}
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Nome do kit"
                disabled={saving}
                required
              />
            </div>
            <div className="rastreadores-modal-field">
              <label htmlFor="gm-kit-descricao">Descrição</label>
              <input
                id="gm-kit-descricao"
                className="rastreadores-modal-input"
                value={descricao}
                onChange={(event) => setDescricao(event.target.value)}
                placeholder="Descrição"
                disabled={saving}
              />
            </div>
          </div>

          <StatusToggle label="Ativo" value={ativo} onChange={setAtivo} disabled={saving} />

          {modelosSelecionados.length > 0 || tiposSelecionados.length > 0 ? (
            <div className="gm-kit-modal__section gm-kit-modal__section--selected">
              <h3 className="gm-kit-modal__section-title">Itens selecionados</h3>
              <div className="gm-kit-modal__selected">
                {modelosSelecionados.map((modelo) => (
                  <button
                    key={`modelo-${modelo.id}`}
                    type="button"
                    className="gm-kit-modal__chip"
                    onClick={() => setModeloIds((current) => toggleInSet(current, modelo.id))}
                    disabled={saving}
                    title="Remover modelo"
                  >
                    <span className="gm-kit-modal__chip-label">{modelo.nome}</span>
                    <span className="gm-kit-modal__chip-remove" aria-hidden>×</span>
                  </button>
                ))}
                {tiposSelecionados.map((tipo) => (
                  <button
                    key={`tipo-${tipo.id}`}
                    type="button"
                    className="gm-kit-modal__chip gm-kit-modal__chip--acessorio"
                    onClick={() => setTipoAcessorioIds((current) => toggleInSet(current, tipo.id))}
                    disabled={saving}
                    title="Remover acessório"
                  >
                    <span className="gm-kit-modal__chip-label">{tipo.nome}</span>
                    <span className="gm-kit-modal__chip-remove" aria-hidden>×</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="gm-kit-modal__section">
            <h3 className="gm-kit-modal__section-title">Rastreadores</h3>
            <div className="rastreadores-modal-field gm-kit-modal__field">
              <label htmlFor="gm-kit-marca">
                Marca <span className="rastreadores-modal-required">*</span>
              </label>
              <Autocomplete
                id="gm-kit-marca"
                options={marcasRastreador}
                value={marcaSelecionada}
                onChange={(_, option) => setMarcaSelecionada(option)}
                getOptionLabel={(option) => option.nome}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                disabled={saving}
                noOptionsText="Nenhuma marca encontrada"
                sx={modalAutocompleteSx}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Selecione ou pesquise uma marca"
                    size="small"
                    inputProps={{
                      ...params.inputProps,
                      'aria-label': 'Marca do rastreador',
                    }}
                  />
                )}
              />
            </div>

            {!marcaSelecionada ? (
              <p className="gm-kit-modal__hint">Selecione uma marca para ver os modelos disponíveis.</p>
            ) : modelosDaMarca.length === 0 ? (
              <p className="gm-kit-modal__hint">Nenhum modelo ativo encontrado para esta marca.</p>
            ) : (
              <div className="gm-kit-modal__checks gm-kit-modal__checks--scroll">
                {modelosDaMarca.map((modelo) => (
                  <label key={modelo.id} className="gm-kit-modal__check-row">
                    <Checkbox
                      checked={modeloIds.has(modelo.id)}
                      onChange={() => setModeloIds((current) => toggleInSet(current, modelo.id))}
                      disabled={saving}
                      size="small"
                    />
                    <span>{nomeModeloSemMarca(modelo.nome)}</span>
                  </label>
                ))}
              </div>
            )}

            {tentouSalvar && modeloIds.size === 0 && tipoAcessorioIds.size === 0 ? (
              <p className="gm-kit-modal__error">Selecione ao menos um item para o kit.</p>
            ) : null}
          </div>

          <div className="gm-kit-modal__section">
            <h3 className="gm-kit-modal__section-title">Acessórios</h3>
            <div className="rastreadores-modal-field gm-kit-modal__field">
              <label htmlFor="gm-kit-busca-acessorio">Pesquisar acessório</label>
              <input
                id="gm-kit-busca-acessorio"
                className="rastreadores-modal-input"
                value={buscaAcessorio}
                onChange={(event) => setBuscaAcessorio(event.target.value)}
                placeholder="Digite para filtrar"
                disabled={saving}
              />
            </div>
            {tiposFiltrados.length === 0 ? (
              <p className="gm-kit-modal__hint">Nenhum acessório encontrado.</p>
            ) : (
              <div className="gm-kit-modal__checks gm-kit-modal__checks--scroll">
                {tiposFiltrados.map((tipo) => (
                  <label key={tipo.id} className="gm-kit-modal__check-row">
                    <Checkbox
                      checked={tipoAcessorioIds.has(tipo.id)}
                      onChange={() => setTipoAcessorioIds((current) => toggleInSet(current, tipo.id))}
                      disabled={saving}
                      size="small"
                    />
                    <span>{tipo.nome}</span>
                  </label>
                ))}
              </div>
            )}
            {tentouSalvar && modeloIds.size === 0 && tipoAcessorioIds.size === 0 ? (
              <p className="gm-kit-modal__error">Selecione ao menos um item para o kit.</p>
            ) : null}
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
              {kitEditando ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
