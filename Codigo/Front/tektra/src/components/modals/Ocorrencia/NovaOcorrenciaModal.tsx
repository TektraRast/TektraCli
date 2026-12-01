import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import { AppSelect } from '../../AppSelect/AppSelect'
import { OcorrenciasInstaladorModal } from '../Instalador/OcorrenciasInstaladorModal'
import { ocorrenciaModalSelectSx } from '../../Ocorrencias/ocorrenciaModalConstants'
import { listarInstaladores } from '../../../services/instaladoresApi'
import { listarMovimentacoes } from '../../../services/movimentacoesApi'
import { listarRastreadores } from '../../../services/rastreadoresApi'
import { criarTipoOcorrencia, listarTiposOcorrencia } from '../../../services/tipoOcorrenciaApi'
import { listarResponsaveisOcorrencia, type ResponsavelOcorrenciaOption } from '../../../services/ocorrenciaService'
import showAlert from '../../ShowAlert/showAlert'
import type { Ocorrencia, TipoOcorrencia } from '../../../types/ocorrencia'
import type { IInstalador } from '../../../types/instaladores'
import {
  formatarLabelTipoOcorrencia,
  montarOpcoesTipoOcorrencia,
  normalizarNomeTipoOcorrencia,
  type TipoOcorrenciaItem,
} from '../../../utils/ocorrenciaTipo'
import {
  formatarStatusOperacionalRastreador,
  montarMapaUltimaMovimentacaoPorRastreador,
  resolverStatusOperacionalRastreador,
  type MovimentacaoResumoRastreador,
} from '../../../utils/rastreadorOperacao'
import type { RastreadorRequest } from '../../../services/rastreadoresApi'
type FormNovaOcorrencia = {
  rastreadorId: string
  instaladorId: string
  veiculoPlaca: string
  responsavelKey: string
  tipo: TipoOcorrencia | ''
}

const INITIAL_FORM: FormNovaOcorrencia = {
  rastreadorId: '',
  instaladorId: '',
  veiculoPlaca: '',
  responsavelKey: '',
  tipo: '',
}

function chaveResponsavel(item: ResponsavelOcorrenciaOption): string {
  return `${item.tipo}:${item.id}`
}

function labelResponsavel(item: ResponsavelOcorrenciaOption): string {
  const sufixo = item.tipo === 'FUNCIONARIO' ? 'funcionário' : 'cliente'
  return `${item.nome} (${sufixo})`
}

type InstaladorOcorrenciasResumo = {
  total: number
  abertas: number
  resolvidas: number
}

export type NovaOcorrenciaModalProps = {
  open: boolean
  ocorrencias: Ocorrencia[]
  onClose: () => void
  onTipoCriado?: (tipo: TipoOcorrenciaItem) => void
  onCriar: (payload: {
    veiculoPlaca?: string | null
    responsavel: string
    instalador?: string | null
    tipo: TipoOcorrencia
    status: 'EM_ANDAMENTO'
    rastreadorId: string
  }) => Promise<void>
}

function montarResumoOcorrenciasPorInstalador(
  ocorrencias: Ocorrencia[],
): Map<string, InstaladorOcorrenciasResumo> {
  const mapa = new Map<string, InstaladorOcorrenciasResumo>()
  for (const ocorrencia of ocorrencias) {
    const chave = (ocorrencia.instalador ?? '').trim().toLowerCase()
    if (!chave) continue
    const atual = mapa.get(chave) ?? { total: 0, abertas: 0, resolvidas: 0 }
    atual.total += 1
    if (ocorrencia.status === 'RESOLVIDO') {
      atual.resolvidas += 1
    } else {
      atual.abertas += 1
    }
    mapa.set(chave, atual)
  }
  return mapa
}

function rastreadorElegivelParaOcorrencia(
  rastreador: RastreadorRequest,
  ultimaMovimentacao?: { evento: MovimentacaoResumoRastreador['evento']; equipamentoRecuperado?: boolean | null },
): boolean {
  const exibicao = resolverStatusOperacionalRastreador(
    rastreador.status ?? null,
    ultimaMovimentacao,
  )
  return exibicao === 'em-estoque' || exibicao === 'instalado' || exibicao === 'contrato-vencido'
}

export function NovaOcorrenciaModal({
  open,
  ocorrencias,
  onClose,
  onTipoCriado,
  onCriar,
}: NovaOcorrenciaModalProps) {
  const [formData, setFormData] = useState<FormNovaOcorrencia>(INITIAL_FORM)
  const [salvando, setSalvando] = useState(false)
  const [carregandoDados, setCarregandoDados] = useState(false)
  const [instaladores, setInstaladores] = useState<IInstalador[]>([])
  const [responsaveis, setResponsaveis] = useState<ResponsavelOcorrenciaOption[]>([])
  const [rastreadores, setRastreadores] = useState<RastreadorRequest[]>([])
  const [tiposOcorrencia, setTiposOcorrencia] = useState<TipoOcorrenciaItem[]>([])
  const [modoNovoTipo, setModoNovoTipo] = useState(false)
  const [novoTipoNome, setNovoTipoNome] = useState('')
  const [criandoTipo, setCriandoTipo] = useState(false)
  const [ultimaMovPorRastreador, setUltimaMovPorRastreador] = useState<
    ReturnType<typeof montarMapaUltimaMovimentacaoPorRastreador>
  >({})
  const [modalHistoricoInstaladorOpen, setModalHistoricoInstaladorOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setFormData(INITIAL_FORM)
    setModoNovoTipo(false)
    setNovoTipoNome('')
    setCarregandoDados(true)
    void (async () => {
      try {
        const [listaInstaladores, listaRastreadores, movimentacoes, tipos, listaResponsaveis] = await Promise.all([
          listarInstaladores(),
          listarRastreadores(),
          listarMovimentacoes(),
          listarTiposOcorrencia(),
          listarResponsaveisOcorrencia(),
        ])
        const movimentacoesResumo: MovimentacaoResumoRastreador[] = movimentacoes.map((mov) => ({
          rastreadorId: mov.rastreadorId,
          evento: mov.evento,
          tipoOperacao: mov.tipoOperacao,
          cliente: mov.cliente,
          veiculo: mov.veiculo,
          placa: mov.placa,
          instaladorId: mov.instaladorId,
          kitId: mov.kitId,
          kitNome: mov.kitNome,
          tipoContrato: mov.tipoContrato,
          duracaoMeses: mov.duracaoMeses,
          equipamentoRecuperado: mov.equipamentoRecuperado,
          dataOperacao: mov.dataOperacao,
        }))
        setInstaladores(listaInstaladores.filter((item) => item.ativo))
        setResponsaveis(listaResponsaveis)
        setRastreadores(listaRastreadores)
        setTiposOcorrencia(tipos)
        setUltimaMovPorRastreador(montarMapaUltimaMovimentacaoPorRastreador(movimentacoesResumo))
      } finally {
        setCarregandoDados(false)
      }
    })()
  }, [open])

  const resumoPorInstalador = useMemo(
    () => montarResumoOcorrenciasPorInstalador(ocorrencias),
    [ocorrencias],
  )

  const rastreadoresElegiveis = useMemo(() => {
    return rastreadores
      .filter((rastreador) => {
        const ultima = ultimaMovPorRastreador[rastreador.id]
        return rastreadorElegivelParaOcorrencia(rastreador, ultima)
      })
      .sort((a, b) => a.id.localeCompare(b.id, 'pt-BR'))
  }, [rastreadores, ultimaMovPorRastreador])

  const rastreadorOptions = useMemo(() => {
    return [
      { value: '', label: 'Selecione o rastreador' },
      ...rastreadoresElegiveis.map((rastreador) => {
        const ultima = ultimaMovPorRastreador[rastreador.id]
        const statusLabel = formatarStatusOperacionalRastreador(rastreador.status ?? null, ultima)
        const detalhe = ultima?.placa?.trim()
          ? ` · ${ultima.placa}`
          : `${rastreador.marca ?? ''} ${rastreador.modelo ?? ''}`.trim()
            ? ` · ${`${rastreador.marca ?? ''} ${rastreador.modelo ?? ''}`.trim()}`
            : ''
        return {
          value: rastreador.id,
          label: `${rastreador.id} — ${statusLabel}${detalhe}`,
        }
      }),
    ]
  }, [rastreadoresElegiveis, ultimaMovPorRastreador])

  const instaladorOptions = useMemo(() => {
    return [
      { value: '', label: 'Nenhum (opcional)' },
      ...[...instaladores]
        .sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR'))
        .map((instalador) => {
          const resumo = resumoPorInstalador.get(instalador.nomeCompleto.trim().toLowerCase())
          const sufixo = resumo
            ? ` (${resumo.total} ocorrência${resumo.total === 1 ? '' : 's'})`
            : ''
          return {
            value: instalador.id,
            label: `${instalador.nomeCompleto}${sufixo}`,
          }
        }),
    ]
  }, [instaladores, resumoPorInstalador])

  const instaladorSelecionado = useMemo(
    () => instaladores.find((item) => item.id === formData.instaladorId) ?? null,
    [instaladores, formData.instaladorId],
  )

  const resumoInstaladorSelecionado = useMemo(() => {
    if (!instaladorSelecionado) return null
    return resumoPorInstalador.get(instaladorSelecionado.nomeCompleto.trim().toLowerCase()) ?? null
  }, [instaladorSelecionado, resumoPorInstalador])

  const rastreadorSelecionado = useMemo(
    () => rastreadoresElegiveis.find((item) => item.id === formData.rastreadorId) ?? null,
    [rastreadoresElegiveis, formData.rastreadorId],
  )

  const statusRastreadorSelecionado = useMemo(() => {
    if (!rastreadorSelecionado) return null
    return resolverStatusOperacionalRastreador(
      rastreadorSelecionado.status ?? null,
      ultimaMovPorRastreador[rastreadorSelecionado.id],
    )
  }, [rastreadorSelecionado, ultimaMovPorRastreador])

  const rastreadorEmEstoque = statusRastreadorSelecionado === 'em-estoque'
  const placaObrigatoria = Boolean(formData.rastreadorId) && !rastreadorEmEstoque

  const responsavelOptions = useMemo(() => {
    return [
      { value: '', label: 'Selecione o responsável' },
      ...responsaveis.map((item) => ({
        value: chaveResponsavel(item),
        label: labelResponsavel(item),
      })),
    ]
  }, [responsaveis])

  const responsavelSelecionado = useMemo(
    () => responsaveis.find((item) => chaveResponsavel(item) === formData.responsavelKey) ?? null,
    [responsaveis, formData.responsavelKey],
  )

  useEffect(() => {
    if (!formData.rastreadorId || rastreadorEmEstoque) return
    const ultima = ultimaMovPorRastreador[formData.rastreadorId]
    if (!ultima?.placa?.trim()) return
    setFormData((prev) => {
      if (prev.rastreadorId !== formData.rastreadorId) return prev
      return { ...prev, veiculoPlaca: ultima.placa!.trim().toUpperCase() }
    })
  }, [formData.rastreadorId, rastreadorEmEstoque, ultimaMovPorRastreador])

  const tipoOptions = useMemo(
    () => montarOpcoesTipoOcorrencia(tiposOcorrencia),
    [tiposOcorrencia],
  )

  const previewNovoTipo = useMemo(
    () => normalizarNomeTipoOcorrencia(novoTipoNome),
    [novoTipoNome],
  )

  const podeCriarNovoTipo = previewNovoTipo.length >= 3 && !criandoTipo && !salvando

  function cancelarNovoTipo() {
    setModoNovoTipo(false)
    setNovoTipoNome('')
  }

  async function handleCriarNovoTipo() {
    if (!podeCriarNovoTipo) return

    setCriandoTipo(true)
    try {
      const existente = tiposOcorrencia.find((item) => item.nome === previewNovoTipo)
      if (existente) {
        setFormData((prev) => ({ ...prev, tipo: existente.nome }))
        cancelarNovoTipo()
        showAlert({ type: 'info', text: 'Este tipo já existe e foi selecionado.', toast: true })
        return
      }

      const criado = await criarTipoOcorrencia(novoTipoNome.trim())
      setTiposOcorrencia((prev) => {
        if (prev.some((item) => item.nome === criado.nome)) return prev
        return [...prev, criado].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      })
      onTipoCriado?.(criado)
      setFormData((prev) => ({ ...prev, tipo: criado.nome }))
      cancelarNovoTipo()
      showAlert({ type: 'success', text: 'Tipo de ocorrência criado!', toast: true })
    } catch (error) {
      const mensagem = axios.isAxiosError(error)
        ? (error.response?.data as { mensagem?: string } | undefined)?.mensagem
        : undefined
      showAlert({
        type: 'error',
        text: mensagem ?? 'Não foi possível criar o tipo de ocorrência.',
        toast: true,
      })
    } finally {
      setCriandoTipo(false)
    }
  }

  const canSubmit = useMemo(() => {
    const placaValida = !placaObrigatoria || formData.veiculoPlaca.trim().length > 0
    return (
      formData.rastreadorId.trim().length > 0 &&
      placaValida &&
      formData.responsavelKey.trim().length > 0 &&
      formData.tipo !== '' &&
      !modoNovoTipo
    )
  }, [formData, modoNovoTipo, placaObrigatoria])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit || salvando || !responsavelSelecionado || formData.tipo === '') return

    setSalvando(true)
    try {
      const placa = formData.veiculoPlaca.trim()
      await onCriar({
        veiculoPlaca: placa ? placa.toUpperCase() : null,
        responsavel: responsavelSelecionado.nome,
        instalador: instaladorSelecionado?.nomeCompleto ?? null,
        tipo: formData.tipo,
        status: 'EM_ANDAMENTO',
        rastreadorId: formData.rastreadorId,
      })
      onClose()
    } finally {
      setSalvando(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div
        className="rastreadores-modal-overlay"
        role="presentation"
        onClick={() => {
          if (salvando) return
          onClose()
        }}
      >
        <div
          className="rastreadores-modal-container"
          role="dialog"
          aria-labelledby="ocorrencia-modal-title"
          onClick={(ev) => ev.stopPropagation()}
        >
          <form onSubmit={handleSubmit}>
            <div className="rastreadores-modal-header">
              <h2 id="ocorrencia-modal-title">Nova Ocorrência</h2>
            </div>

            {carregandoDados ? (
              <p className="ocorrencias-page__modal-loading">Carregando rastreadores e instaladores...</p>
            ) : (
              <>
                <div className="rastreadores-modal-row">
                  <div className="rastreadores-modal-field">
                    <label htmlFor="oc-rastreador">
                      Rastreador <span className="rastreadores-modal-required">*</span>
                    </label>
                    <AppSelect
                      id="oc-rastreador"
                      value={formData.rastreadorId}
                      onChange={(value) =>
                        setFormData((prev) => ({ ...prev, rastreadorId: value, veiculoPlaca: '' }))
                      }
                      options={rastreadorOptions}
                      aria-label="Rastreador"
                      sx={ocorrenciaModalSelectSx}
                      disabled={salvando}
                    />
                    {rastreadorSelecionado ? (
                      <p className="ocorrencias-page__field-hint">
                        Status: {formatarStatusOperacionalRastreador(
                          rastreadorSelecionado.status ?? null,
                          ultimaMovPorRastreador[rastreadorSelecionado.id],
                        )}
                      </p>
                    ) : null}
                  </div>
                  <div className="rastreadores-modal-field">
                    <label htmlFor="oc-instalador">Instalador</label>
                    <AppSelect
                      id="oc-instalador"
                      value={formData.instaladorId}
                      onChange={(value) => setFormData((prev) => ({ ...prev, instaladorId: value }))}
                      options={instaladorOptions}
                      aria-label="Instalador"
                      sx={ocorrenciaModalSelectSx}
                      disabled={salvando}
                    />
                    {instaladorSelecionado && resumoInstaladorSelecionado ? (
                      <p className="ocorrencias-page__field-hint">
                        Este instalador já possui {resumoInstaladorSelecionado.total} ocorrência
                        {resumoInstaladorSelecionado.total === 1 ? '' : 's'} registrada
                        {resumoInstaladorSelecionado.total === 1 ? '' : 's'}
                        {resumoInstaladorSelecionado.abertas > 0
                          ? ` (${resumoInstaladorSelecionado.abertas} em aberto)`
                          : ' (todas resolvidas)'}
                        .{' '}
                        <button
                          type="button"
                          className="ocorrencias-page__link-btn"
                          onClick={() => setModalHistoricoInstaladorOpen(true)}
                        >
                          Ver histórico
                        </button>
                      </p>
                    ) : instaladorSelecionado ? (
                      <p className="ocorrencias-page__field-hint">
                        Nenhuma ocorrência anterior registrada para este instalador.
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="rastreadores-modal-row">
                  <div className="rastreadores-modal-field">
                    <label htmlFor="oc-veiculo">
                      Veículo / Placa
                      {placaObrigatoria ? <span className="rastreadores-modal-required"> *</span> : null}
                    </label>
                    <input
                      id="oc-veiculo"
                      className="rastreadores-modal-input"
                      placeholder={rastreadorEmEstoque ? 'Sem placa — rastreador em estoque' : 'ABC-1234'}
                      value={formData.veiculoPlaca}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, veiculoPlaca: e.target.value.toUpperCase() }))
                      }
                      style={{ textTransform: 'uppercase' }}
                      required={placaObrigatoria}
                      disabled={salvando || rastreadorEmEstoque}
                    />
                    {rastreadorEmEstoque ? (
                      <p className="ocorrencias-page__field-hint">
                        Rastreador em estoque — placa não é obrigatória.
                      </p>
                    ) : null}
                  </div>
                  <div className="rastreadores-modal-field">
                    <label htmlFor="oc-responsavel">
                      Responsável <span className="rastreadores-modal-required">*</span>
                    </label>
                    <AppSelect
                      id="oc-responsavel"
                      value={formData.responsavelKey}
                      onChange={(value) => setFormData((prev) => ({ ...prev, responsavelKey: value }))}
                      options={responsavelOptions}
                      aria-label="Responsável"
                      sx={ocorrenciaModalSelectSx}
                      disabled={salvando || responsaveis.length === 0}
                    />
                  </div>
                </div>

                <div className="rastreadores-modal-row rastreadores-modal-row--tipo">
                  <div className="rastreadores-modal-field ocorrencia-tipo-field">
                    <div className="ocorrencia-tipo-field__header">
                      <label htmlFor={modoNovoTipo ? 'oc-novo-tipo' : 'oc-tipo'}>
                        Tipo da ocorrência <span className="rastreadores-modal-required">*</span>
                      </label>
                      {!modoNovoTipo ? (
                        <button
                          type="button"
                          className="ocorrencias-page__link-btn ocorrencia-tipo-field__novo-btn"
                          onClick={() => setModoNovoTipo(true)}
                          disabled={salvando || criandoTipo}
                        >
                          + Novo tipo
                        </button>
                      ) : null}
                    </div>

                    {modoNovoTipo ? (
                      <div className="ocorrencia-tipo-novo">
                        <input
                          id="oc-novo-tipo"
                          className="rastreadores-modal-input"
                          placeholder="Ex.: Equipamento extraviado"
                          value={novoTipoNome}
                          onChange={(e) => setNovoTipoNome(e.target.value)}
                          disabled={criandoTipo || salvando}
                          autoFocus
                        />
                        {previewNovoTipo ? (
                          <p className="ocorrencia-tipo-novo__preview">
                            Será registrado como: <strong>{formatarLabelTipoOcorrencia(previewNovoTipo)}</strong>
                          </p>
                        ) : (
                          <p className="ocorrencia-tipo-novo__preview">
                            Informe um nome descritivo com pelo menos 3 caracteres.
                          </p>
                        )}
                        <div className="ocorrencia-tipo-novo__actions">
                          <button
                            type="button"
                            className="ocorrencia-tipo-novo__btn ocorrencia-tipo-novo__btn--ghost"
                            onClick={cancelarNovoTipo}
                            disabled={criandoTipo}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className="ocorrencia-tipo-novo__btn ocorrencia-tipo-novo__btn--primary"
                            onClick={() => void handleCriarNovoTipo()}
                            disabled={!podeCriarNovoTipo}
                          >
                            {criandoTipo ? 'Salvando...' : 'Adicionar tipo'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <AppSelect
                        id="oc-tipo"
                        value={formData.tipo}
                        onChange={(value) =>
                          setFormData((prev) => ({ ...prev, tipo: value as TipoOcorrencia | '' }))
                        }
                        options={tipoOptions}
                        aria-label="Tipo da ocorrência"
                        sx={ocorrenciaModalSelectSx}
                        disabled={salvando || tiposOcorrencia.length === 0}
                      />
                    )}
                  </div>
                </div>
              </>
            )}

            <div className="rastreadores-modal-footer">
              <button
                type="button"
                className="rastreadores-modal__btn-cancel"
                onClick={onClose}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rastreadores-modal__btn-save"
                disabled={!canSubmit || salvando || carregandoDados}
              >
                {salvando ? 'Salvando...' : 'Criar ocorrência'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {instaladorSelecionado ? (
        <OcorrenciasInstaladorModal
          open={modalHistoricoInstaladorOpen}
          instaladorNome={instaladorSelecionado.nomeCompleto}
          onClose={() => setModalHistoricoInstaladorOpen(false)}
        />
      ) : null}
    </>
  )
}
