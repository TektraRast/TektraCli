import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import type { AbaAcessorios, AcessorioChip, AcessorioGenerico, TipoAcessorio } from '../types/acessorios'
import {
  criarAcessorioChip,
  criarAcessorioGenerico,
  atualizarAcessorioChip,
  atualizarAcessorioGenerico,
  excluirAcessorio,
  listarAcessoriosChip,
  listarAcessoriosPorTipo,
  listarTiposAcessorio,
} from '../services/acessoriosApi'
import { listarRastreadores } from '../services/rastreadoresApi'
import { AcessorioModal, type AcessorioSubmitPayload } from '../components/modals/Acessorio/AcessorioModal'
import { StatusAcessorioBadge } from '../components/StatusAcessorioBadge'
import type { StatusAcessorio } from '../types/acessorios'
import './styles/AccessoriesPage.css'

const ITENS_POR_PAGINA = 9

const STATUS_FILTRO_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'EM_ESTOQUE', label: 'Em estoque' },
  { value: 'EM_USO', label: 'Em uso' },
]

const FILTRO_SELECT_MIN_WIDTH = 176

const ERRO_CARREGAR_TIPOS =
  'Não foi possível carregar os tipos. Verifique o backend e o token.'
const ERRO_CARREGAR_ACESSORIOS =
  'Não foi possível carregar os acessórios. Verifique o backend.'

function isChipNome(nome: string) {
  return nome.trim().toLowerCase() === 'chip'
}

function UltimaModificacaoCell({
  updatedAt,
  updatedBy,
}: {
  updatedAt?: string
  updatedBy?: string
}) {
  if (!updatedAt || !updatedBy) return <>—</>
  return (
    <div style={{ fontSize: '0.875rem' }}>
      <div>
        {new Date(updatedAt).toLocaleDateString('pt-BR')} às{' '}
        {new Date(updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div style={{ color: 'var(--texto-mutado)', fontSize: '0.8rem' }}>por {updatedBy}</div>
    </div>
  )
}

export function AccessoriesPage() {
  const { isAdmin } = useAuth()
  const [tipos, setTipos] = useState<TipoAcessorio[]>([])
  const [aba, setAba] = useState<AbaAcessorios>({ kind: 'chip' })

  const [chipRows, setChipRows] = useState<AcessorioChip[]>([])
  const [genericoRows, setGenericoRows] = useState<AcessorioGenerico[]>([])

  // Filtros chip
  const [chipOperadoraFiltro, setChipOperadoraFiltro] = useState('')
  const [chipOperadoraAplicada, setChipOperadoraAplicada] = useState<string | undefined>(undefined)
  const [operadorasCatalogo, setOperadorasCatalogo] = useState<string[]>([])

  // Filtros genérico (texto livre — não há catálogo de marcas/modelos de acessório)
  const [genIdentBusca, setGenIdentBusca] = useState('')
  const [genIdentAplicado, setGenIdentAplicado] = useState('')
  const [genMarcaBusca, setGenMarcaBusca] = useState('')
  const [genMarcaAplicada, setGenMarcaAplicada] = useState('')
  const [genModeloBusca, setGenModeloBusca] = useState('')
  const [genModeloAplicado, setGenModeloAplicado] = useState('')

  const [statusFiltro, setStatusFiltro] = useState('')
  const [statusFiltroAplicado, setStatusFiltroAplicado] = useState<StatusAcessorio | ''>('')

  const [loading, setLoading] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)

  const [modalAberto, setModalAberto] = useState(false)
  const [acessorioEmEdicao, setAcessorioEmEdicao] = useState<AcessorioSubmitPayload | undefined>(undefined)
  const [salvando, setSalvando] = useState(false)

  const [rastreadores, setRastreadores] = useState<Array<{ id: string }>>([])
  const [chipsParaVinculo, setChipsParaVinculo] = useState<AcessorioChip[]>([])
  const avisouFalhaPreloadRef = useRef({ chips: false, rastreadores: false })

  const avisarFalhaPreload = useCallback((tipo: 'chips' | 'rastreadores', texto: string) => {
    if (avisouFalhaPreloadRef.current[tipo]) return
    avisouFalhaPreloadRef.current[tipo] = true
    showAlert({ type: 'warning', text: texto, toast: true })
  }, [])

  const rastreadorVinculadoOptions = useMemo(() => {
    const rastreadorSelecionado =
      acessorioEmEdicao?.categoria === 'CHIP'
        ? String(acessorioEmEdicao.rastreadorVinculado ?? '').trim().toUpperCase()
        : ''

    const rastreadoresEmUso = new Set(
      chipsParaVinculo
        .map((chip) => chip.rastreadorVinculado.trim().toUpperCase())
        .filter(Boolean)
        .filter((id) => id !== rastreadorSelecionado),
    )

    const options = rastreadores
      .map((r) => r.id.trim().toUpperCase())
      .filter(Boolean)
      .filter((id) => !rastreadoresEmUso.has(id))
      .map((id) => ({ value: id, label: id }))

    if (rastreadorSelecionado && !options.some((opt) => opt.value === rastreadorSelecionado)) {
      return [{ value: rastreadorSelecionado, label: rastreadorSelecionado }, ...options]
    }

    return options
  }, [rastreadores, chipsParaVinculo, acessorioEmEdicao])

  const tabsNavRef = useRef<HTMLElement>(null)
  const [tabsScrollHint, setTabsScrollHint] = useState({ overflow: false, start: false, end: false })

  const atualizarDicasRolagemAbas = useCallback(() => {
    const el = tabsNavRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const maxScroll = scrollWidth - clientWidth
    const eps = 2
    const overflow = maxScroll > eps
    setTabsScrollHint({
      overflow,
      start: overflow && scrollLeft > eps,
      end: overflow && scrollLeft < maxScroll - eps,
    })
  }, [])

  const rolarAbas = useCallback((direcao: 'esquerda' | 'direita') => {
    const el = tabsNavRef.current
    if (!el) return
    const reduzirMovimento =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delta = Math.max(160, Math.round(el.clientWidth * 0.65))
    el.scrollBy({
      left: direcao === 'esquerda' ? -delta : delta,
      behavior: reduzirMovimento ? 'auto' : 'smooth',
    })
  }, [])

  const centralizarAbaAtivaNaFaixa = useCallback(() => {
    const nav = tabsNavRef.current
    if (!nav) return
    const active = nav.querySelector<HTMLButtonElement>('.accessories-page__tab.is-active')
    if (!active) return
    const reduzirMovimento =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    active.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: reduzirMovimento ? 'auto' : 'smooth',
    })
    atualizarDicasRolagemAbas()
  }, [atualizarDicasRolagemAbas])

  const tiposSemChip = useMemo(
    () =>
      tipos
        .filter((t) => !isChipNome(t.nome) && t.ativo)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [tipos],
  )

  const operadorasParaSelect = useMemo(() => {
    const set = new Set(operadorasCatalogo)
    const filtro = chipOperadoraFiltro.trim()
    const aplicada = chipOperadoraAplicada?.trim()
    if (filtro) set.add(filtro)
    if (aplicada) set.add(aplicada)
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [operadorasCatalogo, chipOperadoraFiltro, chipOperadoraAplicada])

  const operadoraSelectOptions = useMemo(
    () => [
      { value: '', label: 'Todas as operadoras' },
      ...operadorasParaSelect.map((op) => ({ value: op, label: op })),
    ],
    [operadorasParaSelect],
  )

  // Paginação
  useEffect(() => {
    setPaginaAtual(1)
  }, [aba, chipOperadoraAplicada, genIdentAplicado, genMarcaAplicada, genModeloAplicado, statusFiltroAplicado])

  const chipRowsPaginados = useMemo(
    () => chipRows.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [chipRows, paginaAtual],
  )

  const genericoRowsPaginados = useMemo(
    () => genericoRows.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [genericoRows, paginaAtual],
  )

  const totalItens = aba.kind === 'chip' ? chipRows.length : genericoRows.length
  const totalPaginas = Math.max(1, Math.ceil(totalItens / ITENS_POR_PAGINA))

  // Carregamentos
  const carregarTipos = useCallback(async () => {
    try {
      const lista = await listarTiposAcessorio()
      setTipos(lista)
    } catch {
      setTipos([])
      showAlert({ type: 'error', text: ERRO_CARREGAR_TIPOS, toast: true })
    }
  }, [])

  useEffect(() => {
    void carregarTipos()
  }, [carregarTipos])

  const carregarChipsParaVinculo = useCallback(async () => {
    try {
      const rows = await listarAcessoriosChip({})
      setChipsParaVinculo(rows)
    } catch {
      setChipsParaVinculo([])
      avisarFalhaPreload(
        'chips',
        'Não foi possível pré-carregar a lista de chips vinculáveis.',
      )
    }
  }, [avisarFalhaPreload])

  useEffect(() => {
    async function carregarRastreadores() {
      try {
        const lista = await listarRastreadores()
        setRastreadores(lista)
      } catch {
        avisarFalhaPreload(
          'rastreadores',
          'Não foi possível pré-carregar os rastreadores disponíveis.',
        )
      }
    }
    void carregarRastreadores()
  }, [])

  useEffect(() => {
    void carregarChipsParaVinculo()
  }, [carregarChipsParaVinculo])

  useEffect(() => {
    if (modalAberto) void carregarChipsParaVinculo()
  }, [modalAberto, carregarChipsParaVinculo])

  // Scroll hints das abas
  useLayoutEffect(() => {
    const el = tabsNavRef.current
    if (!el) return
    atualizarDicasRolagemAbas()
    el.addEventListener('scroll', atualizarDicasRolagemAbas, { passive: true })
    const ro = new ResizeObserver(() => {
      atualizarDicasRolagemAbas()
    })
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', atualizarDicasRolagemAbas)
      ro.disconnect()
    }
  }, [atualizarDicasRolagemAbas, tiposSemChip])

  useLayoutEffect(() => {
    centralizarAbaAtivaNaFaixa()
  }, [aba, tiposSemChip, centralizarAbaAtivaNaFaixa])

  // Debounce busca genérica (identificador, marca e modelo)
  useEffect(() => {
    if (aba.kind !== 'tipo') return
    const t = window.setTimeout(() => {
      setGenIdentAplicado(genIdentBusca.trim())
      setGenMarcaAplicada(genMarcaBusca.trim())
      setGenModeloAplicado(genModeloBusca.trim())
    }, 350)
    return () => window.clearTimeout(t)
  }, [genIdentBusca, genMarcaBusca, genModeloBusca, aba.kind])

  // Tabela
  const carregarTabela = useCallback(async () => {
    setLoading(true)
    try {
      const statusApi: StatusAcessorio | undefined =
        statusFiltroAplicado === 'EM_ESTOQUE' || statusFiltroAplicado === 'EM_USO'
          ? statusFiltroAplicado
          : undefined

      if (aba.kind === 'chip') {
        const rows = await listarAcessoriosChip({ operadora: chipOperadoraAplicada, status: statusApi })
        setChipRows(rows)
        setGenericoRows([])
        setOperadorasCatalogo((prev) => {
          const set = new Set(prev)
          for (const r of rows) {
            const o = r.operadora.trim()
            if (o) set.add(o)
          }
          return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
        })
      } else {
        const rows = await listarAcessoriosPorTipo(aba.tipoId, {
          identificador: genIdentAplicado,
          marca: genMarcaAplicada,
          modelo: genModeloAplicado,
          status: statusApi,
        })
        setGenericoRows(rows)
        setChipRows([])
      }
    } catch (e) {

      showAlert({ type: 'error', text: ERRO_CARREGAR_ACESSORIOS, toast: true })
      if (aba.kind === 'chip') setChipRows([])
      else setGenericoRows([])
    } finally {
      setLoading(false)
    }
  }, [aba, chipOperadoraAplicada, genIdentAplicado, genMarcaAplicada, genModeloAplicado, statusFiltroAplicado])

  useEffect(() => {
    void carregarTabela()
  }, [carregarTabela])

  // Seleção de abas
  function selecionarAbaChip() {
    setAba({ kind: 'chip' })
  }

  function selecionarAbaTipo(tipoId: number) {
    setAba({ kind: 'tipo', tipoId })
    setGenIdentBusca('')
    setGenIdentAplicado('')
    setGenMarcaBusca('')
    setGenMarcaAplicada('')
    setGenModeloBusca('')
    setGenModeloAplicado('')
  }

  // Filtros
  function aplicarFiltrosChip() {
    setChipOperadoraAplicada(chipOperadoraFiltro.trim() || undefined)
    setStatusFiltroAplicado(
      statusFiltro === 'EM_ESTOQUE' || statusFiltro === 'EM_USO' ? statusFiltro : '',
    )
  }

  function limparFiltrosChip() {
    setChipOperadoraFiltro('')
    setChipOperadoraAplicada(undefined)
    setStatusFiltro('')
    setStatusFiltroAplicado('')
  }

  function aplicarFiltrosGenerico() {
    setGenIdentAplicado(genIdentBusca.trim())
    setGenMarcaAplicada(genMarcaBusca.trim())
    setGenModeloAplicado(genModeloBusca.trim())
    setStatusFiltroAplicado(
      statusFiltro === 'EM_ESTOQUE' || statusFiltro === 'EM_USO' ? statusFiltro : '',
    )
  }

  function limparFiltrosGenerico() {
    setGenIdentBusca('')
    setGenIdentAplicado('')
    setGenMarcaBusca('')
    setGenMarcaAplicada('')
    setGenModeloBusca('')
    setGenModeloAplicado('')
    setStatusFiltro('')
    setStatusFiltroAplicado('')
  }

  // Modal
  function abrirModalNovo() {
    setAcessorioEmEdicao(undefined)
    setModalAberto(true)
  }

  function abrirModalEdicaoChip(row: AcessorioChip) {
    if (row.id == null) {
      showAlert({
        type: 'warning',
        text: 'Não foi possível identificar este chip para edição.',
        toast: true,
      })
      return
    }
    setAcessorioEmEdicao({
      id: row.id,
      categoria: 'CHIP',
      operadora: row.operadora,
      numeroTelefone: row.numeroTelefone,
      iccid: row.iccid,
      rastreadorVinculado: row.rastreadorVinculado || undefined,
      observacao: row.observacao || undefined,
    })
    setModalAberto(true)
  }

  function abrirModalEdicaoGenerico(row: AcessorioGenerico) {
    if (aba.kind !== 'tipo') {
      showAlert({
        type: 'warning',
        text: 'Selecione um tipo de acessório para editar este item.',
        toast: true,
      })
      return
    }
    setAcessorioEmEdicao({
      id: row.id,
      categoria: 'GENERICO',
      tipoAcessorioId: aba.tipoId,
      nome: row.nome,
      identificador: row.identificador || undefined,
      marca: row.marca || '',
      modelo: row.modelo || '',
    })
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
  }

  async function handleSalvarAcessorio(payload: AcessorioSubmitPayload) {
    setSalvando(true)
    try {
      const isEdit = payload.id != null
      if (payload.categoria === 'CHIP') {
        if (isEdit) await atualizarAcessorioChip(payload.id!, payload)
        else await criarAcessorioChip(payload)
      } else {
        if (isEdit) await atualizarAcessorioGenerico(payload.id!, payload)
        else await criarAcessorioGenerico(payload)
      }
      await carregarTabela()
      await carregarChipsParaVinculo()
      showAlert({
        type: 'success',
        text: payload.id != null ? 'Acessório atualizado com sucesso.' : 'Acessório cadastrado com sucesso.',
        toast: true,
      })
    } catch (e) {

      showAlert({
        type: 'error',
        text:
          payload.id != null
            ? 'Não foi possível atualizar o acessório.'
            : 'Não foi possível cadastrar o acessório.',
        toast: true,
      })
      throw e
    } finally {
      setSalvando(false)
    }
  }

  function confirmarExclusaoChip(row: AcessorioChip) {
    if (row.id == null) {
      showAlert({
        type: 'warning',
        text: 'Não foi possível identificar este chip para exclusão.',
        toast: true,
      })
      return
    }
    const ref = row.iccid.trim() || row.numeroTelefone.trim() || `ID ${row.id}`
    showAlert({
      type: 'warning',
      title: 'Excluir chip?',
      text: `Confirma a exclusão do registro (${ref})? Esta ação não pode ser desfeita.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirAcessorio(row.id!)
            await carregarTabela()
            await carregarChipsParaVinculo()
            showAlert({ type: 'success', text: 'Acessório excluído com sucesso.', toast: true })
          } catch {
            showAlert({
              type: 'error',
              text: 'Não foi possível excluir o acessório. Tente novamente.',
              toast: true,
            })
          }
        })()
      },
    })
  }

  function confirmarExclusaoGenerico(row: AcessorioGenerico) {
    showAlert({
      type: 'warning',
      title: 'Excluir acessório?',
      text: `Confirma a exclusão de "${row.nome}" (ID ${row.id})? Esta ação não pode ser desfeita.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirAcessorio(row.id)
            await carregarTabela()
            showAlert({ type: 'success', text: 'Acessório excluído com sucesso.', toast: true })
          } catch {
            showAlert({
              type: 'error',
              text: 'Não foi possível excluir o acessório. Tente novamente.',
              toast: true,
            })
          }
        })()
      },
    })
  }

  const tituloAbaAtiva =
    aba.kind === 'chip' ? 'Chip' : tipos.find((t) => t.id === aba.tipoId)?.nome ?? 'Acessório'

  const filtroStatusSelect = (
    <AppSelect
      value={statusFiltro}
      onChange={setStatusFiltro}
      options={STATUS_FILTRO_OPTIONS}
      aria-label="Status"
      minWidth={FILTRO_SELECT_MIN_WIDTH}
    />
  )

  const filtroAcoes = (onFiltrar: () => void, onLimpar: () => void) => (
    <div className="accessories-page__filter-actions">
      <button
        type="button"
        className="accessories-page__btn accessories-page__btn--primary accessories-page__btn--toolbar"
        onClick={onFiltrar}
      >
        Filtrar
      </button>
      <button
        type="button"
        className="accessories-page__btn accessories-page__btn--outline accessories-page__btn--toolbar"
        onClick={onLimpar}
      >
        Limpar
      </button>
    </div>
  )

  return (
    <div className="accessories-page">
      <LoadingRipple active={loading} message="Carregando acessórios..." />

      {/* Cabeçalho */}
      <header className="accessories-page__header">
        <h1 className="accessories-page__title">Acessórios</h1>
        <p className="accessories-page__subtitle">Gerencie e consulte todos os acessórios</p>
      </header>

      {/* Abas de tipo */}
      <div className="accessories-page__tabs-shell">
        <div className="accessories-page__tabs-row">
          {tabsScrollHint.overflow ? (
            <button
              type="button"
              className="accessories-page__tabs-nav-btn"
              aria-label="Ver tipos anteriores"
              disabled={!tabsScrollHint.start}
              onClick={() => rolarAbas('esquerda')}
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden />
            </button>
          ) : null}

          <div
            className={[
              'accessories-page__tabs-viewport',
              tabsScrollHint.start ? 'accessories-page__tabs-viewport--hint-start' : '',
              tabsScrollHint.end ? 'accessories-page__tabs-viewport--hint-end' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <nav
              ref={tabsNavRef}
              className="accessories-page__tabs"
              aria-label="Tipo de acessório"
            >
              <button
                type="button"
                className={aba.kind === 'chip' ? 'accessories-page__tab is-active' : 'accessories-page__tab'}
                onClick={selecionarAbaChip}
              >
                Chip
              </button>
              {tiposSemChip.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={
                    aba.kind === 'tipo' && aba.tipoId === t.id
                      ? 'accessories-page__tab is-active'
                      : 'accessories-page__tab'
                  }
                  onClick={() => selecionarAbaTipo(t.id)}
                >
                  {t.nome}
                </button>
              ))}
            </nav>
          </div>

          {tabsScrollHint.overflow ? (
            <button
              type="button"
              className="accessories-page__tabs-nav-btn"
              aria-label="Ver próximos tipos"
              disabled={!tabsScrollHint.end}
              onClick={() => rolarAbas('direita')}
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      {/* Barra de filtros + ação principal */}
      <div className="accessories-page__toolbar">
        {aba.kind === 'chip' ? (
          <div className="accessories-page__filters accessories-page__filters--wrap">
            <AppSelect
              value={chipOperadoraFiltro}
              onChange={setChipOperadoraFiltro}
              options={operadoraSelectOptions}
              aria-label="Operadora"
              minWidth={FILTRO_SELECT_MIN_WIDTH}
            />
            {filtroStatusSelect}
            {filtroAcoes(aplicarFiltrosChip, limparFiltrosChip)}
          </div>
        ) : (
          <div className="accessories-page__filters accessories-page__filters--wrap">
            <div className="accessories-page__search-wrap accessories-page__search-wrap--grow">
              <input
                type="text"
                className="accessories-page__input accessories-page__input--id accessories-page__input--search-muted"
                placeholder="Identificador"
                value={genIdentBusca}
                onChange={(e) => setGenIdentBusca(e.target.value.toUpperCase())}
                aria-label="Buscar por identificador"
              />
              <Search size={17} className="accessories-page__search-icon" aria-hidden />
            </div>
            <input
              type="text"
              className="accessories-page__input accessories-page__input--id"
              placeholder="Marca"
              value={genMarcaBusca}
              onChange={(e) => setGenMarcaBusca(e.target.value.toUpperCase())}
              aria-label="Filtrar por marca"
            />
            <input
              type="text"
              className="accessories-page__input accessories-page__input--id"
              placeholder="Modelo"
              value={genModeloBusca}
              onChange={(e) => setGenModeloBusca(e.target.value.toUpperCase())}
              aria-label="Filtrar por modelo"
            />
            {filtroStatusSelect}
            {filtroAcoes(aplicarFiltrosGenerico, limparFiltrosGenerico)}
          </div>
        )}
        <button
          type="button"
          className="accessories-page__btn accessories-page__btn--primary"
          onClick={abrirModalNovo}
        >
          + Novo Acessório
        </button>
      </div>

      {/* Modal de criação / edição */}
      <AcessorioModal
        open={modalAberto}
        onClose={fecharModal}
        saving={salvando}
        tipos={tipos}
        defaultTipo={aba.kind === 'chip' ? { kind: 'chip' } : { kind: 'tipo', tipoId: aba.tipoId }}
        onSalvar={handleSalvarAcessorio}
        initialData={acessorioEmEdicao}
        rastreadorVinculadoOptions={rastreadorVinculadoOptions}
      />

      <p className="accessories-page__sr-only" aria-live="polite">
        {loading ? 'Carregando lista…' : `Exibindo ${tituloAbaAtiva}`}
      </p>

      {/* Tabela */}
      <div className="accessories-page__table-wrap tpf-table-card">
        <div className="accessories-page__table-scroll tpf-table-card__scroll">
          <table className="accessories-page__table">
            {aba.kind === 'chip' ? (
              <>
                <thead>
                  <tr>
                    <th>Operadora</th>
                    <th>Número de Telefone</th>
                    <th>ICCID</th>
                    <th>Rastreador Vinculado</th>
                    <th>Observação</th>
                    <th>Status</th>
                    <th>Última Modificação</th>
                    <th className="accessories-page__th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : chipRowsPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="accessories-page__muted">
                        Nenhum chip encontrado.
                      </td>
                    </tr>
                  ) : (
                    chipRowsPaginados.map((row, idx) => (
                      <tr key={row.id ?? `${row.iccid}-${idx}`}>
                        <td>{row.operadora || '—'}</td>
                        <td>{row.numeroTelefone || '—'}</td>
                        <td>{row.iccid || '—'}</td>
                        <td>{row.rastreadorVinculado || '—'}</td>
                        <td>{row.observacao || '—'}</td>
                        <td>
                          <StatusAcessorioBadge status={row.status} />
                        </td>
                        <td>
                          <UltimaModificacaoCell updatedAt={row.updatedAt} updatedBy={row.updatedBy} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="accessories-page__icon-btn"
                            title="Editar"
                            onClick={() => abrirModalEdicaoChip(row)}
                          >
                            <Pencil size={17} strokeWidth={2} className="accessories-page__icon-edit" />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="accessories-page__icon-btn"
                              title="Excluir"
                              onClick={() => confirmarExclusaoChip(row)}
                            >
                              <Trash2 size={17} strokeWidth={2} className="accessories-page__icon-del" />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <th>Identificador</th>
                    <th>Nome</th>
                    <th>Marca</th>
                    <th>Modelo</th>
                    <th>Status</th>
                    <th>Última Modificação</th>
                    <th className="accessories-page__th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : genericoRowsPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="accessories-page__muted">
                        Nenhum acessório deste tipo.
                      </td>
                    </tr>
                  ) : (
                    genericoRowsPaginados.map((row) => (
                      <tr key={row.id}>
                        <td>{row.identificador || '—'}</td>
                        <td>{row.nome || '—'}</td>
                        <td>{row.marca || '—'}</td>
                        <td>{row.modelo || '—'}</td>
                        <td>
                          <StatusAcessorioBadge status={row.status} />
                        </td>
                        <td>
                          <UltimaModificacaoCell updatedAt={row.updatedAt} updatedBy={row.updatedBy} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="accessories-page__icon-btn"
                            title="Editar"
                            onClick={() => abrirModalEdicaoGenerico(row)}
                          >
                            <Pencil size={17} strokeWidth={2} className="accessories-page__icon-edit" />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="accessories-page__icon-btn"
                              title="Excluir"
                              onClick={() => confirmarExclusaoGenerico(row)}
                            >
                              <Trash2 size={17} strokeWidth={2} className="accessories-page__icon-del" />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>
        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginas}
          totalItens={totalItens}
          itensPorPagina={ITENS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
      </div>
    </div>
  )
}
