import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle, Clock, Package, Pencil, Search, Trash2, Truck } from 'lucide-react'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import { useAuth } from '../contexts/AuthContext'
import {
  listarPacotesPaginado,
  criarPacote,
  atualizarPacote,
  excluirPacote,
  rastrearPacote,
  displayParaIso,
  type PacoteRastreio,
  type PacoteRastreioRequest,
  type StatusPacote,
} from '../services/correiosPacotesApi'
import { consultarSeuRastreio, type EventoCargaPacotes } from '../components/Correios/cargaPacotes'
import './CorreiosPacotesPage.css'

const INITIAL_FORM: PacoteRastreioRequest = {
  codigo: '',
  equipamento: '',
  destinatario: '',
  dataEnvio: '',
  detalhes: '',
}

const CAMPOS_OBRIGATORIOS = [
  { key: 'codigo' as const,      label: 'Código',       requiredOnEdit: false },
  { key: 'equipamento' as const, label: 'Equipamento',  requiredOnEdit: true  },
  { key: 'destinatario' as const,label: 'Destinatário', requiredOnEdit: true  },
  { key: 'dataEnvio' as const,   label: 'Data de Envio',requiredOnEdit: true  },
]

const STATUS_BADGE: Record<string, { cls: string }> = {
  'Entregue':          { cls: 'badge--entregue'  },
  'Em trânsito':       { cls: 'badge--transito'  },
  'Saiu para entrega': { cls: 'badge--transito'  },
  'Pendente':          { cls: 'badge--pendente'  },
  'Problema':          { cls: 'badge--problema'  },
  'Devolvido':         { cls: 'badge--problema'  },
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_BADGE[status]
  if (!cfg) return <span style={{ color: 'var(--texto-mutado)' }}>{status || '—'}</span>
  return <span className={`cp-badge ${cfg.cls}`}>{status}</span>
}

export function CorreiosPacotesPage() {
  const { isAdmin } = useAuth()
  const [pacotes, setPacotes] = useState<PacoteRastreio[]>([])
  const [loading, setLoading] = useState(true)

  /* filtros temporários */
  const [filtrosTemp, setFiltrosTemp] = useState({
    buscaCodigo: '',
    statusFiltro: '' as StatusPacote | '',
    dataFiltro: null as Dayjs | null,
  })

  /* filtros aplicados */
  const [buscaCodigo, setBuscaCodigo] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<StatusPacote | ''>('')
  const [dataFiltro, setDataFiltro] = useState<Dayjs | null>(null)

  /* modal */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editandoItem, setEditandoItem] = useState<PacoteRastreio | null>(null)
  const [formData, setFormData] = useState<PacoteRastreioRequest>(INITIAL_FORM)
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const [erroFormulario, setErroFormulario] = useState('')

  /* paginação */
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 7
  const [totalItens, setTotalItens] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(1)

  const carregarPacotes = useCallback(async (evento: EventoCargaPacotes) => {
    setLoading(true)
    try {
      const dataEnvio = dataFiltro ? dataFiltro.format('YYYY-MM-DD') : undefined
      const pagina = await listarPacotesPaginado({
        codigo: buscaCodigo.trim() || undefined,
        dataEnvio,
        page: paginaAtual - 1,
        size: itensPorPagina,
        sort: 'createdAt,desc',
      })

      const enriquecidos = consultarSeuRastreio(evento)
        ? await Promise.all(
            pagina.content.map(async (p) => {
              const rastreio = await rastrearPacote(p.codigo)
              return { ...p, ...rastreio }
            }),
          )
        : pagina.content.map((p) => {
            const anterior = pacotes.find((item) => item.codigo === p.codigo)
            if (!anterior) return { ...p, status: p.status ?? 'Pendente' }
            return {
              ...anterior,
              equipamento: p.equipamento,
              destinatario: p.destinatario,
              dataEnvio: p.dataEnvio,
              detalhes: p.detalhes,
            }
          })

      const filtrados = statusFiltro
        ? enriquecidos.filter((p) => p.status === statusFiltro)
        : enriquecidos

      setPacotes(filtrados)
      setTotalItens(pagina.totalElements)
      setTotalPaginas(Math.max(1, pagina.totalPages))
    } catch {
      showAlert({ type: 'error', text: 'Não foi possível carregar os pacotes.', toast: true })
      setPacotes([])
      setTotalItens(0)
      setTotalPaginas(1)
    } finally {
      setLoading(false)
    }
  }, [buscaCodigo, dataFiltro, paginaAtual, statusFiltro, pacotes])

  useEffect(() => {
    void carregarPacotes('entrada')
  }, [buscaCodigo, statusFiltro, dataFiltro, paginaAtual])

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return
      void carregarPacotes('aba-visivel')
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [carregarPacotes])

  /* ── filtros ──────────────────────────────────────────────────── */
  function handleAplicarFiltros() {
    setBuscaCodigo(filtrosTemp.buscaCodigo)
    setStatusFiltro(filtrosTemp.statusFiltro)
    setDataFiltro(filtrosTemp.dataFiltro)
    setPaginaAtual(1)
  }

  function handleLimparFiltros() {
    const vazio = { buscaCodigo: '', statusFiltro: '' as const, dataFiltro: null }
    setFiltrosTemp(vazio)
    setBuscaCodigo('')
    setStatusFiltro('')
    setDataFiltro(null)
    setPaginaAtual(1)
  }

  /* ── modais ───────────────────────────────────────────────────── */
  function abrirModalNovo() {
    setEditandoItem(null)
    setTentouSalvar(false)
    setErroFormulario('')
    setFormData({ ...INITIAL_FORM, dataEnvio: dayjs().format('DD/MM/YYYY') })
    setIsModalOpen(true)
  }

  function abrirModalEditar(pacote: PacoteRastreio) {
    setEditandoItem(pacote)
    setTentouSalvar(false)
    setErroFormulario('')
    setFormData({
      codigo:       pacote.codigo,
      equipamento:  pacote.equipamento,
      destinatario: pacote.destinatario,
      dataEnvio:    pacote.dataEnvio,
      detalhes:     pacote.detalhes,
    })
    setIsModalOpen(true)
  }

  /* ── validação / salvar ───────────────────────────────────────── */
  function campoVazio(key: keyof PacoteRastreioRequest) {
    return !String(formData[key] ?? '').trim()
  }

  function validarFormulario(): boolean {
    const invalidos = CAMPOS_OBRIGATORIOS.filter((c) => {
      if (editandoItem && !c.requiredOnEdit) return false
      return campoVazio(c.key)
    })
    if (invalidos.length === 0) { setErroFormulario(''); return true }
    setTentouSalvar(true)
    setErroFormulario(`Preencha os campos obrigatórios: ${invalidos.map((c) => c.label).join(', ')}.`)
    return false
  }

  async function salvarPacote() {
    if (!validarFormulario()) return
    try {
      const payload: PacoteRastreioRequest = {
        ...formData,
        dataEnvio: displayParaIso(formData.dataEnvio),
      }
      if (editandoItem) {
        const atualizado = await atualizarPacote(editandoItem.id, payload)
        const rastreio = await rastrearPacote(atualizado.codigo)
        setPacotes((prev) =>
          prev.map((p) => (p.id === atualizado.id ? { ...atualizado, ...rastreio } : p)),
        )
        showAlert({ type: 'success', text: 'Pacote atualizado!', toast: true })
      } else {
        const criado = await criarPacote(payload)
        const rastreio = await rastrearPacote(criado.codigo)
        setPacotes((prev) => [{ ...criado, ...rastreio }, ...prev])
        showAlert({ type: 'success', text: 'Pacote cadastrado!', toast: true })
      }
      setIsModalOpen(false)
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { mensagem?: string } } })?.response?.data?.mensagem ??
        'Erro ao salvar pacote'
      showAlert({ type: 'error', text: msg })
    }
  }

  /* ── exclusão ─────────────────────────────────────────────────── */
  function confirmarExclusao(pacote: PacoteRastreio) {
    showAlert({
      type: 'warning',
      title: 'Excluir Pacote?',
      text: `Deseja realmente excluir o pacote ${pacote.codigo}?`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#123929',
      cancelButtonColor: '#FB0000',
      onConfirm: async () => {
        try {
          await excluirPacote(pacote.id)
          setPaginaAtual(1)
          await carregarPacotes()
          showAlert({ type: 'success', text: 'Pacote excluído!', toast: true })
        } catch {
          showAlert({ type: 'error', text: 'Erro ao excluir pacote' })
        }
      },
    })
  }

  function abrirDetalhesSeuRastreio(codigo: string) {
    const codigoNormalizado = codigo.trim().toUpperCase()
    if (!codigoNormalizado) return

    window.open(
      `https://seurastreio.com.br/objetos/${encodeURIComponent(codigoNormalizado)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  /* ── dados computados ─────────────────────────────────────────── */
  const stats = useMemo(
    () => ({
      total:      pacotes.length,
      entregues:  pacotes.filter((p) => p.status === 'Entregue').length,
      emTransito: pacotes.filter((p) => p.status === 'Em trânsito' || p.status === 'Saiu para entrega').length,
      pendentes:  pacotes.filter((p) => p.status === 'Pendente').length,
      problema:   pacotes.filter((p) => p.status === 'Problema' || p.status === 'Devolvido').length,
    }),
    [pacotes],
  )

  const itensExibidos = pacotes

  /* ── render ───────────────────────────────────────────────────── */
  return (
    <div className="cp-page">
      <LoadingRipple active={loading} message="Carregando pacotes..." />

      {/* Cabeçalho */}
      <header className="cp-page__header">
        <h1 className="cp-page__title">Rastreio de Pacotes</h1>
        <p className="cp-page__subtitle">Acompanhe suas entregas em tempo real</p>
      </header>

      {/* Toolbar */}
      <div className="cp-page__toolbar">
        <div className="cp-page__filters">
          <div className="cp-page__search-wrap">
            <input
              className="cp-page__input-search"
              placeholder="Código"
              value={filtrosTemp.buscaCodigo}
              onChange={(e) => setFiltrosTemp((p) => ({ ...p, buscaCodigo: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && handleAplicarFiltros()}
            />
            <Search size={17} className="cp-page__search-icon" />
          </div>

          <AppSelect
            value={filtrosTemp.statusFiltro}
            onChange={(v) => setFiltrosTemp((p) => ({ ...p, statusFiltro: v as StatusPacote | '' }))}
            options={[
              { value: '',                  label: 'Status'           },
              { value: 'Entregue',          label: 'Entregue'         },
              { value: 'Em trânsito',       label: 'Em trânsito'      },
              { value: 'Saiu para entrega', label: 'Saiu para entrega'},
              { value: 'Pendente',          label: 'Pendente'         },
              { value: 'Problema',          label: 'Problema'         },
              { value: 'Devolvido',         label: 'Devolvido'        },
            ]}
          />

          <DatePicker
            value={filtrosTemp.dataFiltro}
            onChange={(v) => setFiltrosTemp((p) => ({ ...p, dataFiltro: v }))}
            format="DD/MM/YYYY"
            slotProps={{
              textField: {
                size: 'small',
                sx: {
                  width: '160px',
                  '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.875rem', height: '37px' },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
                  '& .MuiInputBase-root': { backgroundColor: 'var(--input-fundo)' },
                },
              },
            }}
          />

          <button className="btn-filtrar" onClick={handleAplicarFiltros}>Filtrar</button>
          <button className="btn-limpar" onClick={handleLimparFiltros}>Limpar</button>
        </div>
        <button className="btn-novo" onClick={abrirModalNovo}>+ Novo Pacote</button>
      </div>

      {/* Cards de estatísticas */}
      <div className="cp-stats">
        <div className="cp-stat-card">
          <div className="cp-stat-icon cp-stat-icon--total"><Package size={24} strokeWidth={2} /></div>
          <div className="cp-stat-content">
            <span className="cp-stat-number">{stats.total}</span>
            <span className="cp-stat-label">Total de Pacotes</span>
          </div>
        </div>
        <div className="cp-stat-card">
          <div className="cp-stat-icon cp-stat-icon--entregue"><CheckCircle size={24} strokeWidth={2} /></div>
          <div className="cp-stat-content">
            <span className="cp-stat-number">{stats.entregues}</span>
            <span className="cp-stat-label">Pacotes Entregues</span>
          </div>
        </div>
        <div className="cp-stat-card">
          <div className="cp-stat-icon cp-stat-icon--transito"><Truck size={24} strokeWidth={2} /></div>
          <div className="cp-stat-content">
            <span className="cp-stat-number">{stats.emTransito}</span>
            <span className="cp-stat-label">Pacotes em Trânsito</span>
          </div>
        </div>
        <div className="cp-stat-card">
          <div className="cp-stat-icon cp-stat-icon--pendente"><Clock size={24} strokeWidth={2} /></div>
          <div className="cp-stat-content">
            <span className="cp-stat-number">{stats.pendentes}</span>
            <span className="cp-stat-label">Pacotes Pendentes</span>
          </div>
        </div>
        <div className="cp-stat-card">
          <div className="cp-stat-icon cp-stat-icon--problema"><AlertTriangle size={24} strokeWidth={2} /></div>
          <div className="cp-stat-content">
            <span className="cp-stat-number">{stats.problema}</span>
            <span className="cp-stat-label">Problema</span>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="cp-page__table-wrap tpf-table-card">
        <div className="cp-page__table-scroll tpf-table-card__scroll">
          <table className="cp-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Equipamento</th>
                <th>Destinatário</th>
                <th>Data de Envio ↓</th>
                <th>Data de Entrega</th>
                <th>Local</th>
                <th>Status</th>
                <th>Última Atualização</th>
                <th style={{ textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--texto-mutado)' }}>
                    Carregando pacotes...
                  </td>
                </tr>
              ) : itensExibidos.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--texto-mutado)' }}>
                    Nenhum pacote encontrado.
                  </td>
                </tr>
              ) : (
                itensExibidos.map((pacote) => (
                  <tr key={pacote.id}>
                    <td>
                      <button
                        type="button"
                        className="cp-table__codigo cp-table__codigo-link"
                        onClick={() => abrirDetalhesSeuRastreio(pacote.codigo)}
                      >
                        {pacote.codigo}
                      </button>
                    </td>
                    <td>{pacote.equipamento || '—'}</td>
                    <td>{pacote.destinatario || '—'}</td>
                    <td>{pacote.dataEnvio || '—'}</td>
                    <td>{pacote.dataEntrega || '—'}</td>
                    <td className="cp-table__local">{pacote.local || '—'}</td>
                    <td><StatusBadge status={pacote.status} /></td>
                    <td className="cp-table__atualizacao">{pacote.ultimaAtualizacao || '—'}</td>
                    <td>
                      <div className="cp-table__actions">
                        <button type="button" className="btn-icon" onClick={() => abrirModalEditar(pacote)}>
                          <Pencil size={17} strokeWidth={2} className="icon-edit" />
                        </button>
                        {isAdmin ? (
                          <button type="button" className="btn-icon" onClick={() => confirmarExclusao(pacote)}>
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
          totalPaginas={totalPaginas}
          totalItens={totalItens}
          itensPorPagina={itensPorPagina}
          onPaginaChange={setPaginaAtual}
        />
      </div>

      {/* Modal criar / editar */}
      {isModalOpen && (
        <div className="cp-modal-overlay">
          <div className="cp-modal-container">
            <div className="cp-modal-header">
              <h2>{editandoItem ? 'Editar Pacote' : 'Novo Pacote'}</h2>
            </div>

            {erroFormulario ? (
              <div className="cp-modal-alert" role="alert">{erroFormulario}</div>
            ) : null}

            <div className="cp-modal-row">
              {/* Código */}
              <div className="cp-modal-field">
                <label>
                  Código
                  {!editandoItem && <span className="cp-modal-required"> *</span>}
                </label>
                <input
                  className={`cp-modal-input${tentouSalvar && !formData.codigo.trim() && !editandoItem ? ' cp-modal-input--error' : ''}`}
                  value={formData.codigo}
                  onChange={(e) => setFormData((p) => ({ ...p, codigo: e.target.value }))}
                  disabled={!!editandoItem}
                  placeholder="Código do pacote"
                />
              </div>

              {/* Equipamento */}
              <div className="cp-modal-field">
                <label>Equipamento <span className="cp-modal-required">*</span></label>
                <input
                  className={`cp-modal-input${tentouSalvar && campoVazio('equipamento') ? ' cp-modal-input--error' : ''}`}
                  value={formData.equipamento}
                  onChange={(e) => setFormData((p) => ({ ...p, equipamento: e.target.value }))}
                  placeholder="Equipamento"
                />
              </div>

              {/* Destinatário */}
              <div className="cp-modal-field">
                <label>Destinatário <span className="cp-modal-required">*</span></label>
                <input
                  className={`cp-modal-input${tentouSalvar && campoVazio('destinatario') ? ' cp-modal-input--error' : ''}`}
                  value={formData.destinatario}
                  onChange={(e) => setFormData((p) => ({ ...p, destinatario: e.target.value }))}
                  placeholder="Destinatário"
                />
              </div>
            </div>

            <div className="cp-modal-row">
              {/* Data de Envio */}
              <div className="cp-modal-field">
                <label>Data de Envio <span className="cp-modal-required">*</span></label>
                <DatePicker
                  value={formData.dataEnvio ? dayjs(formData.dataEnvio, 'DD/MM/YYYY') : null}
                  onChange={(v) => setFormData((p) => ({ ...p, dataEnvio: v ? v.format('DD/MM/YYYY') : '' }))}
                  format="DD/MM/YYYY"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: 'small',
                      error: tentouSalvar && campoVazio('dataEnvio'),
                      sx: {
                        '& .MuiInputLabel-root': { display: 'none' },
                        '& .MuiOutlinedInput-root': { borderRadius: '8px' },
                        '& input': { fontSize: '0.875rem', padding: '0.45rem 0.75rem' },
                        ...(tentouSalvar && campoVazio('dataEnvio')
                          ? { '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--cor-perigo) !important' } }
                          : {}),
                      },
                    },
                  }}
                />
              </div>

              {/* Detalhes */}
              <div className="cp-modal-field cp-modal-field--span2">
                <label>Detalhes (Opcional)</label>
                <input
                  className="cp-modal-input"
                  value={formData.detalhes}
                  onChange={(e) => setFormData((p) => ({ ...p, detalhes: e.target.value }))}
                  placeholder="Detalhes adicionais"
                />
              </div>
            </div>

            <div className="cp-modal-footer">
              <button className="cp-modal__btn-cancel" onClick={() => setIsModalOpen(false)}>Cancelar</button>
              <button className="cp-modal__btn-save" onClick={salvarPacote}>
                {editandoItem ? 'Editar Pacote' : 'Criar Pacote'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
