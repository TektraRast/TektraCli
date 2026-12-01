import { useEffect, useMemo, useState } from 'react'
import { Pencil, Search, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import {
  listarRastreadores,
  listarRastreadoresPaginado,
  criarRastreador,
  atualizarRastreador,
  excluirRastreador,
  type StatusRastreador,
} from '../services/rastreadoresApi'
import { listarMovimentacoes } from '../services/movimentacoesApi'
import {
  montarMapaUltimaMovimentacaoPorRastreador,
  resolverStatusOperacionalRastreador,
  STATUS_OPERACIONAL_RASTREADOR_LABEL,
  type StatusExibicaoOperacionalRastreador,
  type UltimaMovimentacaoRastreador,
} from '../utils/rastreadorOperacao'
import {
  listarMarcasEquipamento,
  listarModelosEquipamento,
} from '../services/equipamentosApi'
import type { EquipamentoMarca, EquipamentoModelo } from '../types/equipamentos'
import './RastreadoresPage.css'

type UltimaMovimentacaoResumo = Pick<UltimaMovimentacaoRastreador, 'evento' | 'equipamentoRecuperado'>

const STATUS_RASTREADOR_BADGE_CLASS: Record<StatusExibicaoOperacionalRastreador, string> = {
  'em-estoque': 'em-estoque',
  instalado: 'instalado',
  'em-manutencao': 'manutencao',
  'precisa-manutencao': 'manutencao',
  danificado: 'danificado',
  'aguardando-retirada': 'aguardando-retirada',
  'retirada-agendada': 'retirada-agendada',
  'nao-recuperado': 'nao-recuperado',
  'contrato-vencido': 'contrato-vencido',
}

type Rastreador = {
  id: string
  marca: string
  modelo: string
  dataEntrada: string
  configurado: string
  observacao: string
  status?: StatusRastreador | null
  updatedAt?: string
  updatedBy?: string
}

function StatusRastreadorBadge({
  status,
  ultimaMovimentacao,
}: {
  status?: StatusRastreador | null
  ultimaMovimentacao?: UltimaMovimentacaoResumo
}) {
  const exibicao = resolverStatusOperacionalRastreador(status, ultimaMovimentacao)
  const badgeClass = STATUS_RASTREADOR_BADGE_CLASS[exibicao]
  return (
    <span className={`rastreadores-table__status-badge rastreadores-table__status-badge--${badgeClass}`}>
      {STATUS_OPERACIONAL_RASTREADOR_LABEL[exibicao]}
    </span>
  )
}

const configOptions = [
  { value: 'Sim', label: 'Sim' },
  { value: 'Não', label: 'Não' },
]

const statusFiltroOptions = (
  Object.entries(STATUS_OPERACIONAL_RASTREADOR_LABEL) as Array<[StatusExibicaoOperacionalRastreador, string]>
).map(([value, label]) => ({ value, label }))

const INITIAL_FORM_DATA: Rastreador = {
  id: '', marca: '', modelo: '', dataEntrada: '', configurado: 'Não', observacao: '',
}

// TODO: revisar obrigatoriedade quando o cliente definir as regras completas de cadastro.
const CAMPOS_OBRIGATORIOS = [
  { key: 'id', label: 'ID', requiredOnEdit: false },
  { key: 'marca', label: 'Marca', requiredOnEdit: true },
  { key: 'modelo', label: 'Modelo', requiredOnEdit: true },
  { key: 'dataEntrada', label: 'Data de Entrada', requiredOnEdit: true },
  { key: 'configurado', label: 'Configurado', requiredOnEdit: true },
] satisfies Array<{ key: keyof Rastreador; label: string; requiredOnEdit: boolean }>

function formatarDataParaInput(data: string) {
  const [dia, mes, ano] = data.split('/')
  return (dia && mes && ano) ? `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}` : ''
}

function normalizarRastreadorFormData(data: Partial<Record<keyof Rastreador, unknown>>): Rastreador {
  return {
    id: String(data.id ?? ''),
    marca: String(data.marca ?? ''),
    modelo: String(data.modelo ?? ''),
    dataEntrada: String(data.dataEntrada ?? ''),
    configurado: String(data.configurado ?? ''),
    observacao: String(data.observacao ?? ''),
  }
}


export function RastreadoresPage() {
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [rastreadores, setRastreadores] = useState<Rastreador[]>([])
  const [marcasCatalogo, setMarcasCatalogo] = useState<EquipamentoMarca[]>([])
  const [modelosCatalogo, setModelosCatalogo] = useState<EquipamentoModelo[]>([])
  const [loading, setLoading] = useState(true)

  // Filtros temporários
  const [filtrosTemp, setFiltrosTemp] = useState({ buscaId: '', marcaFiltro: '', modeloFiltro: '', configFiltro: '', statusFiltro: '' })
  // Filtros aplicados
  const [buscaId, setBuscaId] = useState('')
  const [marcaFiltro, setMarcaFiltro] = useState('')
  const [modeloFiltro, setModeloFiltro] = useState('')
  const [configFiltro, setConfigFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editandoItem, setEditandoItem] = useState<Rastreador | null>(null)
  const [formData, setFormData] = useState<Rastreador>(INITIAL_FORM_DATA)
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const [erroFormulario, setErroFormulario] = useState('')

  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 9
  const [totalItens, setTotalItens] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(1)
  const [modoPaginacaoLocal, setModoPaginacaoLocal] = useState(false)
  const [ultimaMovimentacaoPorRastreador, setUltimaMovimentacaoPorRastreador] = useState<
    Record<string, UltimaMovimentacaoRastreador>
  >({})

  useEffect(() => {
    async function carregarCatalogos() {
      try {
        const [marcasList, modelosList] = await Promise.all([
          listarMarcasEquipamento(),
          listarModelosEquipamento(),
        ])
        setMarcasCatalogo(marcasList)
        setModelosCatalogo(modelosList)
      } catch {
        showAlert({
          type: 'error',
          text: 'Não foi possível carregar marcas e modelos (GET /equipamentos/gerenciar/marcas e /modelos). Verifique o backend.',
          toast: true,
        })
      }
    }
    void carregarCatalogos()
  }, [])

  useEffect(() => {
    async function carregar() {
      setLoading(true)
      try {
        const movimentacoes = await listarMovimentacoes()
        setUltimaMovimentacaoPorRastreador(montarMapaUltimaMovimentacaoPorRastreador(movimentacoes))

        const apiFiltros = {
          buscaId: buscaId.trim() || undefined,
          marca: marcaFiltro.trim() || undefined,
          modelo: modeloFiltro.trim() || undefined,
          configurado: configFiltro.trim() || undefined,
        }

        if (statusFiltro) {
          const lista = await listarRastreadores()
          setRastreadores(lista)
          setModoPaginacaoLocal(true)
          setTotalItens(lista.length)
          setTotalPaginas(Math.max(1, Math.ceil(lista.length / itensPorPagina)))
        } else {
          const pagina = await listarRastreadoresPaginado({
            ...apiFiltros,
            page: paginaAtual - 1,
            size: itensPorPagina,
            sort: 'updatedAt,desc',
          })
          setRastreadores(pagina.content)
          setModoPaginacaoLocal(false)
          setTotalItens(pagina.totalElements)
          setTotalPaginas(Math.max(1, pagina.totalPages))
        }
      } catch {
        showAlert({ type: 'error', text: 'Não foi possível carregar os rastreadores.', toast: true })
        setRastreadores([])
        setTotalItens(0)
        setTotalPaginas(1)
      } finally {
        setLoading(false)
      }
    }
    void carregar()
  }, [buscaId, marcaFiltro, modeloFiltro, configFiltro, statusFiltro, paginaAtual])

  useEffect(() => { setPaginaAtual(1) }, [buscaId, marcaFiltro, modeloFiltro, configFiltro, statusFiltro])

  function handleAplicarFiltros() {
    setBuscaId(filtrosTemp.buscaId)
    setMarcaFiltro(filtrosTemp.marcaFiltro)
    setModeloFiltro(filtrosTemp.modeloFiltro)
    setConfigFiltro(filtrosTemp.configFiltro)
    setStatusFiltro(filtrosTemp.statusFiltro)
    setPaginaAtual(1)
  }

  function handleLimparFiltros() {
    const vazio = { buscaId: '', marcaFiltro: '', modeloFiltro: '', configFiltro: '', statusFiltro: '' }
    setFiltrosTemp(vazio)
    setBuscaId('')
    setMarcaFiltro('')
    setModeloFiltro('')
    setConfigFiltro('')
    setStatusFiltro('')
    setPaginaAtual(1)
  }

  function abrirModalNovo() {
    setEditandoItem(null)
    setTentouSalvar(false)
    setErroFormulario('')
    setFormData({ ...INITIAL_FORM_DATA, dataEntrada: dayjs().format('DD/MM/YYYY') })
    setIsModalOpen(true)
  }

  function abrirModalEditar(row: Rastreador) {
    setEditandoItem(row)
    setTentouSalvar(false)
    setErroFormulario('')
    setFormData(normalizarRastreadorFormData(row))
    setIsModalOpen(true)
  }

  function atualizarCampo<K extends keyof Rastreador>(campo: K, valor: Rastreador[K]) {
    setFormData((prev) => {
      if (campo === 'marca') {
        const novaMarca = String(valor ?? '')
        if (novaMarca !== prev.marca) {
          return { ...prev, marca: novaMarca, modelo: '' }
        }
        return { ...prev, marca: novaMarca }
      }
      return { ...prev, [campo]: valor }
    })
  }

  function campoObrigatorioVazio(campo: keyof Rastreador) {
    return !String(formData[campo] ?? '').trim()
  }

  function deveExibirErroCampo(campo: keyof Rastreador) {
    return tentouSalvar && campoObrigatorioVazio(campo)
  }

  function selectSx(hasError: boolean) {
    return {
      width: '100%',
      '& .MuiOutlinedInput-root': { borderRadius: '8px' },
      ...(hasError
        ? { '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--cor-perigo) !important' } }
        : {}),
    }
  }

  function validarFormulario() {
    if (editandoItem && !isAdmin) {
      if (!formData.configurado.trim()) {
        setTentouSalvar(true)
        setErroFormulario('Selecione se o rastreador está configurado.')
        return false
      }
      setErroFormulario('')
      return true
    }

    const camposInvalidos = CAMPOS_OBRIGATORIOS.filter((campo) => {
      if (editandoItem && !campo.requiredOnEdit) return false
      return campoObrigatorioVazio(campo.key)
    })

    if (camposInvalidos.length === 0) {
      setErroFormulario('')
      return true
    }

    setTentouSalvar(true)
    setErroFormulario(`Preencha os campos obrigatórios: ${camposInvalidos.map((campo) => campo.label).join(', ')}.`)
    return false
  }

  async function salvarRastreador() {
    if (!validarFormulario()) return

    try {
      if (editandoItem) {
        const payload = isAdmin
          ? normalizarRastreadorFormData(formData)
          : { ...editandoItem, configurado: formData.configurado }
        const atualizado = await atualizarRastreador(editandoItem.id, payload)
        setRastreadores(prev => prev.map(r => r.id === atualizado.id ? atualizado : r))
        showAlert({ type: 'success', text: isAdmin ? 'Rastreador atualizado!' : 'Configuração atualizada!', toast: true })
      } else {
        const payload = normalizarRastreadorFormData(formData)
        const criado = await criarRastreador(payload)
        const criadoComStatus = { ...criado, status: criado.status ?? 'DISPONIVEL' }
        setRastreadores((prev) => [criadoComStatus, ...prev])
        showAlert({ type: 'success', text: 'Rastreador cadastrado!', toast: true })
      }
      setIsModalOpen(false)
    } catch (error) {
      showAlert({ type: 'error', text: 'Erro ao salvar rastreador' })
    }
  }

  function confirmarExclusao(row: Rastreador) {
    showAlert({
      type: 'warning',
      title: 'Excluir Rastreador?',
      text: `Deseja realmente excluir o Rastreador ${row.id}?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#123929',
      cancelButtonColor: '#FB0000',
      onConfirm: async () => {
        try {
          await excluirRastreador(row.id)
          setRastreadores(prev => prev.filter(r => r.id !== row.id))
          
          const novoTotal = totalItensExibicao - 1
          const totalPaginasPosExclusao = Math.ceil(novoTotal / itensPorPagina) || 1
          if (paginaAtual > totalPaginasPosExclusao) setPaginaAtual(totalPaginasPosExclusao)
          
          showAlert({ type: 'success', text: 'Rastreador excluído!', toast: true })
        } catch (error) {
          showAlert({ type: 'error', text: 'Erro ao excluir rastreador' })
        }
      }
    })
  }

  const marcaOptions = useMemo(
    () => marcasCatalogo.map((m) => ({ value: m.nome, label: m.nome })),
    [marcasCatalogo],
  )

  const modeloOptions = useMemo(
    () => modelosCatalogo.map((m) => ({ value: m.nome, label: m.nome })),
    [modelosCatalogo],
  )

  const modeloOptionsFormulario = useMemo(() => {
    const marcaAlvo = formData.marca.trim()
    if (!marcaAlvo) return []

    const marcaSel = marcasCatalogo.find((x) => x.nome.trim() === marcaAlvo)
    const filtrados = modelosCatalogo.filter((mo) => {
      if (marcaSel) {
        return mo.marcaId === marcaSel.id || mo.marcaNome.trim() === marcaSel.nome.trim()
      }
      // Marca digitada/legada sem linha correspondente no catálogo: ainda assim amarrar por nome da marca no modelo
      return mo.marcaNome.trim() === marcaAlvo
    })

    const opts = filtrados.map((mo) => ({ value: mo.nome, label: mo.nome }))
    const m = formData.modelo.trim()
    if (m && !opts.some((o) => o.value === m)) {
      return [{ value: m, label: m }, ...opts]
    }
    return opts
  }, [formData.marca, formData.modelo, marcasCatalogo, modelosCatalogo])

  const rastreadoresOrdenados = useMemo(() => {
    let lista = [...rastreadores]

    if (modoPaginacaoLocal) {
      lista = lista.filter((r) => {
        const statusExibicao = resolverStatusOperacionalRastreador(
          r.status,
          ultimaMovimentacaoPorRastreador[r.id],
        )
        const passaStatus = statusFiltro === '' || statusExibicao === statusFiltro

        return (
          r.id.toLowerCase().includes(buscaId.toLowerCase()) &&
          (marcaFiltro === '' || r.marca === marcaFiltro) &&
          (modeloFiltro === '' || r.modelo === modeloFiltro) &&
          (configFiltro === '' || r.configurado === configFiltro) &&
          passaStatus
        )
      })
    }

    if (modoPaginacaoLocal) {
      return [...lista].sort((a, b) => {
        const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
        const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
        return tb - ta || b.id.localeCompare(a.id, 'pt-BR')
      })
    }

    return lista
  }, [
    rastreadores,
    modoPaginacaoLocal,
    buscaId,
    marcaFiltro,
    modeloFiltro,
    configFiltro,
    statusFiltro,
    ultimaMovimentacaoPorRastreador,
  ])

  const totalItensExibicao = modoPaginacaoLocal ? rastreadoresOrdenados.length : totalItens
  const totalPaginasExibicao = modoPaginacaoLocal
    ? Math.ceil(rastreadoresOrdenados.length / itensPorPagina) || 1
    : totalPaginas
  const itensExibidos = modoPaginacaoLocal
    ? rastreadoresOrdenados.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina)
    : rastreadoresOrdenados

  return (
    <div className="rastreadores-page">
      <LoadingRipple active={loading} message="Carregando rastreadores..." />

      <header className="rastreadores-page__header">
        <h1 className="rastreadores-page__title">Rastreadores</h1>
        <p className="rastreadores-page__subtitle">Gerencie e consulte todos os rastreadores</p>
      </header>

      <div className="rastreadores-page__toolbar">
        <div className="rastreadores-page__filters">
          <div className="rastreadores-page__search-wrap">
            <input
              className="rastreadores-page__input-search"
              placeholder="ID"
              value={filtrosTemp.buscaId}
              onChange={e => setFiltrosTemp(p => ({ ...p, buscaId: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && handleAplicarFiltros()}
            />
            <Search size={17} className="rastreadores-page__search-icon" />
          </div>

          <AppSelect
            value={filtrosTemp.marcaFiltro}
            onChange={v => setFiltrosTemp(p => ({ ...p, marcaFiltro: v }))}
            options={[{value: '', label: 'Marca'}, ...marcaOptions]}
          />
          <AppSelect
            value={filtrosTemp.modeloFiltro}
            onChange={v => setFiltrosTemp(p => ({ ...p, modeloFiltro: v }))}
            options={[{value: '', label: 'Modelo'}, ...modeloOptions]}
          />
          <AppSelect
            value={filtrosTemp.configFiltro}
            onChange={v => setFiltrosTemp(p => ({ ...p, configFiltro: v }))}
            options={[{value: '', label: 'Configurado'}, ...configOptions]}
            sx={
              filtrosTemp.configFiltro === 'Sim'
                ? {
                    '& .MuiOutlinedInput-root': { backgroundColor: '#dcfce7', color: '#15803d' },
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#86efac !important' },
                    '& .MuiSvgIcon-root': { color: '#15803d' },
                  }
                : filtrosTemp.configFiltro === 'Não'
                  ? {
                      '& .MuiOutlinedInput-root': { backgroundColor: '#fee2e2', color: '#dc2626' },
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#fca5a5 !important' },
                      '& .MuiSvgIcon-root': { color: '#dc2626' },
                    }
                  : undefined
            }
          />
          <AppSelect
            value={filtrosTemp.statusFiltro}
            onChange={v => setFiltrosTemp(p => ({ ...p, statusFiltro: v }))}
            options={[{ value: '', label: 'Status' }, ...statusFiltroOptions]}
          />

          <button className="btn-filtrar" onClick={handleAplicarFiltros}>Filtrar</button>
          <button className="btn-limpar" onClick={handleLimparFiltros}>Limpar</button>
        </div>
        {isAdmin ? (
          <button className="btn-novo" onClick={abrirModalNovo}>+ Novo Rastreador</button>
        ) : null}
      </div>

      <div className="rastreadores-page__table-wrap tpf-table-card">
        <div className="rastreadores-page__table-scroll tpf-table-card__scroll">
          <table className="rastreadores-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Marca</th>
                <th>Modelo</th>
                <th>Data de Entrada</th>
                <th>Configurado</th>
                <th>Status</th>
                <th>Observação</th>
                <th>Última Modificação</th>
                <th style={{ textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--texto-mutado)' }}>
                    Carregando rastreadores...
                  </td>
                </tr>
              ) : itensExibidos.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--texto-mutado)' }}>
                    Nenhum rastreador encontrado.
                  </td>
                </tr>
              ) : (
                itensExibidos.map(row => (
                  <tr key={row.id}>
                    <td>
                      <button
                        type="button"
                        className="rastreadores-table__id-link"
                        onClick={() => navigate(`/equipamentos/estoque/rastreadores/${row.id}`, { state: { backTo: '/equipamentos/estoque/rastreadores', backLabel: 'Voltar aos Rastreadores' } })}
                      >
                        {row.id}
                      </button>
                    </td>
                    <td>{row.marca}</td>
                    <td>{row.modelo}</td>
                    <td>{row.dataEntrada}</td>
                    <td>
                      <span className={`rastreadores-table__config-badge${row.configurado === 'Sim' ? ' rastreadores-table__config-badge--sim' : ' rastreadores-table__config-badge--nao'}`}>
                        {row.configurado || '—'}
                      </span>
                    </td>
                    <td>
                      <StatusRastreadorBadge
                        status={row.status}
                        ultimaMovimentacao={ultimaMovimentacaoPorRastreador[row.id]}
                      />
                    </td>
                    <td>{row.observacao || '—'}</td>
                    <td>
                      {row.updatedAt && row.updatedBy ? (
                        <div style={{ fontSize: '0.875rem' }}>
                          <div>{new Date(row.updatedAt).toLocaleDateString('pt-BR')} às {new Date(row.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                          <div style={{ color: 'var(--texto-mutado)', fontSize: '0.8rem' }}>por {row.updatedBy}</div>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <div className="rastreadores-table__actions">
                        <button type="button" className="btn-icon" onClick={() => abrirModalEditar(row)} aria-label={isAdmin ? 'Editar rastreador' : 'Editar configuração'}>
                          <Pencil size={17} strokeWidth={2} className="icon-edit" />
                        </button>
                        {isAdmin ? (
                          <button type="button" className="btn-icon" onClick={() => confirmarExclusao(row)} aria-label="Excluir rastreador">
                            <Trash2 size={17} strokeWidth={2} className="icon-delete" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginasExibicao}
          totalItens={totalItensExibicao}
          itensPorPagina={itensPorPagina}
          onPaginaChange={setPaginaAtual}
        />
      </div>

      {isModalOpen && (
        <div className="rastreadores-modal-overlay">
          <div className="rastreadores-modal-container">
            <div className="rastreadores-modal-header">
              <h2>
                {editandoItem
                  ? isAdmin
                    ? 'Editar Rastreador'
                    : 'Editar Configuração'
                  : 'Novo Rastreador'}
              </h2>
            </div>
            {erroFormulario ? (
              <div className="rastreadores-modal-alert" role="alert">
                {erroFormulario}
              </div>
            ) : null}
            
            <div className="rastreadores-modal-row">
              <div className="rastreadores-modal-field">
                <label>
                  ID
                  {!editandoItem ? (
                    <span className="rastreadores-modal-required"> *</span>
                  ) : null}
                </label>
                <input className={`rastreadores-modal-input${deveExibirErroCampo('id') ? ' rastreadores-modal-input--error' : ''}`} value={formData.id} onChange={e => atualizarCampo('id', e.target.value)} disabled={!!editandoItem} placeholder="ID" />
              </div>
              <div className="rastreadores-modal-field">
                <label>Marca {isAdmin ? <span className="rastreadores-modal-required">*</span> : null}</label>
                <AppSelect 
                  value={formData.marca} 
                  onChange={val => atualizarCampo('marca', val)} 
                  options={marcaOptions} 
                  placeholder="Marca"
                  disabled={!!editandoItem && !isAdmin}
                  sx={selectSx(deveExibirErroCampo('marca'))}
                />
              </div>
              <div className="rastreadores-modal-field">
                <label>Modelo {isAdmin ? <span className="rastreadores-modal-required">*</span> : null}</label>
                <AppSelect
                  value={formData.modelo}
                  onChange={(val) => atualizarCampo('modelo', val)}
                  options={modeloOptionsFormulario}
                  placeholder={formData.marca.trim() ? 'Modelo' : 'Selecione a marca primeiro'}
                  disabled={!isAdmin || !formData.marca.trim()}
                  sx={selectSx(deveExibirErroCampo('modelo'))}
                />
              </div>
            </div>
            
            <div className="rastreadores-modal-row">
              <div className="rastreadores-modal-field">
                <label>Data de Entrada {isAdmin ? <span className="rastreadores-modal-required">*</span> : null}</label>
                {editandoItem && !isAdmin ? (
                  <input
                    className="rastreadores-modal-input"
                    value={formData.dataEntrada}
                    disabled
                    readOnly
                  />
                ) : (
                  <DatePicker
                    value={formData.dataEntrada ? (dayjs(formatarDataParaInput(formData.dataEntrada)) as Dayjs) : null}
                    onChange={(value) => atualizarCampo('dataEntrada', value ? value.format('DD/MM/YYYY') : '')}
                    format="DD/MM/YYYY"
                    dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: 'small',
                        error: deveExibirErroCampo('dataEntrada'),
                        sx: {
                          width: '100%',
                          '& .MuiInputLabel-root': { display: 'none' },
                          '& .MuiOutlinedInput-root': {
                            borderRadius: '8px',
                            backgroundColor: 'var(--input-fundo)',
                            height: '40px',
                            fontFamily: 'inherit',
                            '& fieldset': { borderColor: 'transparent' },
                            '&:hover fieldset': { borderColor: 'var(--cor-secundaria)' },
                            '&.Mui-focused fieldset': { borderColor: 'var(--cor-secundaria)' },
                            '&.Mui-error fieldset': { borderColor: 'var(--cor-perigo) !important' },
                          },
                          '& input': {
                            fontSize: '0.875rem',
                            padding: '0.45rem 0.75rem',
                            fontWeight: 'var(--peso-filtro)',
                          },
                        },
                      },
                    }}
                  />
                )}
              </div>
              <div className="rastreadores-modal-field">
                <label>Configurado? <span className="rastreadores-modal-required">*</span></label>
                <AppSelect 
                  value={formData.configurado} 
                  onChange={val => atualizarCampo('configurado', val)} 
                  options={configOptions}
                  placeholder="Configurado?"
                  sx={selectSx(deveExibirErroCampo('configurado'))}
                />
              </div>
              <div className="rastreadores-modal-field">
                <label>Observação (Opcional)</label>
                <input className="rastreadores-modal-input" value={formData.observacao} onChange={e => atualizarCampo('observacao', e.target.value)} placeholder="Observação" disabled={!!editandoItem && !isAdmin} />
              </div>
            </div>
            
            <div className="rastreadores-modal-footer">
              <button className="rastreadores-modal__btn-cancel" onClick={() => setIsModalOpen(false)}>Cancelar</button>
              <button className="rastreadores-modal__btn-save" onClick={salvarRastreador}>
                {editandoItem ? (isAdmin ? 'Editar Rastreador' : 'Salvar Configuração') : 'Criar Rastreador'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}