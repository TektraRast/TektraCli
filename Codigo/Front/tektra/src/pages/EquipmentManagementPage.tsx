import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, CheckCircle2, Package, Pencil, Plus, Search, Trash2, XCircle } from 'lucide-react'
import showAlert from '../components/ShowAlert/showAlert'
import { useAuth } from '../contexts/AuthContext'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import type { AppSelectOption } from '../components/AppSelect/AppSelect'
import type {
  AbaGerenciarEquipamentos,
  CatalogoKitOpcao,
  EquipamentoMarca,
  EquipamentoModelo,
  KitEquipamento,
  TipoAcessorioResumo,
} from '../types/equipamentos'
import {
  atualizarMarcaEquipamento,
  atualizarKitEquipamento,
  atualizarModeloEquipamento,
  criarKitEquipamento,
  criarMarcaEquipamento,
  criarModeloEquipamento,
  excluirKitEquipamento,
  excluirMarcaEquipamento,
  excluirModeloEquipamento,
  listarCatalogoKits,
  listarKitsEquipamento,
  listarMarcasEquipamento,
  listarResumoTiposAcessorio,
  listarModelosEquipamento,
} from '../services/equipamentosApi'
import {
  atualizarTipoAcessorio,
  criarTipoAcessorio,
  excluirTipoAcessorio,
} from '../services/acessoriosApi'
import { GerenciarEquipamentosEntityModal } from '../components/modals/GerenciarEquipamentos/GerenciarEquipamentosEntityModal'
import { GerenciarEquipamentosKitModal } from '../components/modals/GerenciarEquipamentos/GerenciarEquipamentosKitModal'
import './styles/AccessoriesPage.css'
import './styles/EquipmentManagementPage.css'

const ITENS_POR_PAGINA = 9

function AtivoBadge({ ativo }: { ativo: boolean }) {
  return (
    <span className={`equip-mgmt__ativo-badge equip-mgmt__ativo-badge--${ativo ? 'sim' : 'nao'}`}>
      {ativo && <Check size={11} strokeWidth={3} />}
      {ativo ? 'Ativo' : 'Inativo'}
    </span>
  )
}

export function EquipmentManagementPage() {
  const { isAdmin } = useAuth()
  const [aba, setAba] = useState<AbaGerenciarEquipamentos>('rastreadores')
  const [abaRastreadores, setAbaRastreadores] = useState<'marcas' | 'modelos'>('marcas')
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const [marcas, setMarcas] = useState<EquipamentoMarca[]>([])
  const [modelos, setModelos] = useState<EquipamentoModelo[]>([])
  const [tiposResumo, setTiposResumo] = useState<TipoAcessorioResumo[]>([])
  const [kits, setKits] = useState<KitEquipamento[]>([])
  const [catalogoKits, setCatalogoKits] = useState<{
    marcas: CatalogoKitOpcao[]
    modelos: CatalogoKitOpcao[]
    tiposAcessorio: CatalogoKitOpcao[]
  }>({
    marcas: [],
    modelos: [],
    tiposAcessorio: [],
  })

  const [busca, setBusca] = useState('')
  const [marcaFiltro, setMarcaFiltro] = useState<string>('')
  const [statusFiltro, setStatusFiltro] = useState<string>('ALL')
  const [ordenacao, setOrdenacao] = useState<string>('ID_DESC')
  const [paginaAtual, setPaginaAtual] = useState(1)

  const [entityModalOpen, setEntityModalOpen] = useState(false)
  const [modalKind, setModalKind] = useState<'marca' | 'modelo' | 'tipo'>('tipo')
  const [modalId, setModalId] = useState<number | undefined>(undefined)
  const [modalNome, setModalNome] = useState<string | undefined>(undefined)
  const [modalAtivo, setModalAtivo] = useState<boolean | undefined>(undefined)
  const [modalMarcaId, setModalMarcaId] = useState<number | undefined>(undefined)
  const [kitModalOpen, setKitModalOpen] = useState(false)
  const [kitEditando, setKitEditando] = useState<KitEquipamento | undefined>(undefined)

  const marcaOptions: AppSelectOption[] = useMemo(
    () => marcas.map((m) => ({ value: String(m.id), label: m.nome })),
    [marcas],
  )

  const marcaFiltroOptions: AppSelectOption[] = useMemo(
    () => [{ value: '', label: 'Todas as marcas' }, ...marcaOptions],
    [marcaOptions],
  )

  const statusOptions: AppSelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'Status' },
      { value: 'ATIVO', label: 'Ativo' },
      { value: 'INATIVO', label: 'Inativo' },
    ],
    [],
  )

  const ordenacaoOptions: AppSelectOption[] = useMemo(
    () => [
      { value: 'ID_DESC', label: 'Mais recentes' },
      { value: 'NOME_ASC', label: 'Nome (A-Z)' },
      { value: 'NOME_DESC', label: 'Nome (Z-A)' },
      { value: 'STATUS_ATIVO', label: 'Ativos primeiro' },
      { value: 'STATUS_INATIVO', label: 'Inativos primeiro' },
    ],
    [],
  )

  function aplicarFiltrosEOrdenacao<T extends { id: number; nome: string; ativo: boolean }>(list: T[]) {
    let resultado = [...list]

    if (statusFiltro === 'ATIVO') resultado = resultado.filter((item) => item.ativo)
    if (statusFiltro === 'INATIVO') resultado = resultado.filter((item) => !item.ativo)

    switch (ordenacao) {
      case 'NOME_ASC':
        resultado.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        break
      case 'NOME_DESC':
        resultado.sort((a, b) => b.nome.localeCompare(a.nome, 'pt-BR'))
        break
      case 'STATUS_ATIVO':
        resultado.sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'))
        break
      case 'STATUS_INATIVO':
        resultado.sort((a, b) => Number(a.ativo) - Number(b.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'))
        break
      case 'ID_DESC':
      default:
        resultado.sort((a, b) => b.id - a.id)
    }

    return resultado
  }

  const tiposAcessorioExibidos = useMemo(() => {
    const q = busca.trim().toLowerCase()
    let list = tiposResumo.map((t) => ({ id: t.tipoId, nome: t.tipoNome, ativo: t.ativo, raw: t }))
    if (q) list = list.filter((t) => t.nome.toLowerCase().includes(q))
    return aplicarFiltrosEOrdenacao(list).map((t) => t.raw)
  }, [tiposResumo, busca, statusFiltro, ordenacao])

  const kitsExibidos = useMemo(() => {
    const q = busca.trim().toLowerCase()
    let list = [...kits]
    if (q) {
      list = list.filter((k) => {
        if (k.nome.toLowerCase().includes(q)) return true
        if ((k.descricao ?? '').toLowerCase().includes(q)) return true
        return k.itens.some((i) => i.nomeExibicao.toLowerCase().includes(q))
      })
    }
    return aplicarFiltrosEOrdenacao(list)
  }, [kits, busca, statusFiltro, ordenacao])

  const carregar = useCallback(async () => {
    setLoading(true)
    let teveErro = false
    try {
      const [marcasResult, tiposResult, kitsResult] = await Promise.allSettled([
        listarMarcasEquipamento(),
        listarResumoTiposAcessorio(),
        listarKitsEquipamento(),
      ])

      if (marcasResult.status === 'fulfilled') setMarcas(marcasResult.value)
      else {

        setMarcas([])
        teveErro = true
      }

      if (tiposResult.status === 'fulfilled') setTiposResumo(tiposResult.value)
      else {

        setTiposResumo([])
        teveErro = true
      }

      if (kitsResult.status === 'fulfilled') setKits(kitsResult.value)
      else {

        setKits([])
        teveErro = true
      }

      if (abaRastreadores === 'modelos' || aba === 'rastreadores') {
        try {
          const id = marcaFiltro ? Number(marcaFiltro) : undefined
          const list = await listarModelosEquipamento(id && Number.isFinite(id) ? id : undefined)
          setModelos(list)
        } catch (e) {
  
          setModelos([])
          teveErro = true
        }
      } else {
        setModelos([])
      }

      try {
        const catalogo = await listarCatalogoKits()
        setCatalogoKits(catalogo)
      } catch (e) {

        setCatalogoKits({ marcas: [], modelos: [], tiposAcessorio: [] })
        teveErro = true
      }

      if (teveErro) {
        showAlert({
          type: 'error',
          text: 'Não foi possível carregar todos os dados. Verifique o backend e faça login novamente.',
          toast: true,
        })
      }
    } finally {
      setLoading(false)
    }
  }, [aba, abaRastreadores, marcaFiltro])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const marcasExibidas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    let list = [...marcas]
    if (q) list = list.filter((m) => m.nome.toLowerCase().includes(q))
    return aplicarFiltrosEOrdenacao(list)
  }, [marcas, busca, statusFiltro, ordenacao])

  const modelosExibidos = useMemo(() => {
    const q = busca.trim().toLowerCase()
    let list = [...modelos]
    if (q) list = list.filter((m) => m.nome.toLowerCase().includes(q))
    return aplicarFiltrosEOrdenacao(list)
  }, [modelos, busca, statusFiltro, ordenacao])

  useEffect(() => {
    setPaginaAtual(1)
  }, [aba, abaRastreadores, busca, marcaFiltro])

  const resumoAtual = useMemo(() => {
    const base =
      aba === 'rastreadores' && abaRastreadores === 'marcas'
        ? marcas
        : aba === 'rastreadores' && abaRastreadores === 'modelos'
          ? modelos
          : aba === 'acessorios'
            ? tiposResumo.map((t) => ({ ativo: t.ativo }))
            : kits
    const total = base.length
    const ativos = base.filter((item) => item.ativo).length
    const inativos = total - ativos
    return { total, ativos, inativos }
  }, [aba, abaRastreadores, marcas, modelos, tiposResumo, kits])

  const totalItensAtual = useMemo(() => {
    if (aba === 'rastreadores' && abaRastreadores === 'marcas') return marcasExibidas.length
    if (aba === 'rastreadores' && abaRastreadores === 'modelos') return modelosExibidos.length
    if (aba === 'acessorios') return tiposAcessorioExibidos.length
    return kitsExibidos.length
  }, [aba, abaRastreadores, marcasExibidas, modelosExibidos, tiposAcessorioExibidos, kitsExibidos])

  const totalPaginas = Math.max(1, Math.ceil(totalItensAtual / ITENS_POR_PAGINA))

  const marcasPaginadas = useMemo(
    () => marcasExibidas.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [marcasExibidas, paginaAtual],
  )
  const modelosPaginados = useMemo(
    () => modelosExibidos.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [modelosExibidos, paginaAtual],
  )
  const tiposPaginados = useMemo(
    () => tiposAcessorioExibidos.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [tiposAcessorioExibidos, paginaAtual],
  )
  const kitsPaginados = useMemo(
    () => kitsExibidos.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [kitsExibidos, paginaAtual],
  )

  function abrirNovo() {
    setModalId(undefined)
    setModalNome(undefined)
    setModalAtivo(true)
    setModalMarcaId(undefined)
    if (aba === 'acessorios') {
      setModalKind('tipo')
    } else if (abaRastreadores === 'marcas') {
      setModalKind('marca')
    } else {
      setModalKind('modelo')
    }
    setEntityModalOpen(true)
  }

  function abrirEdicaoMarca(m: EquipamentoMarca) {
    setModalKind('marca')
    setModalId(m.id)
    setModalNome(m.nome)
    setModalAtivo(m.ativo)
    setModalMarcaId(undefined)
    setEntityModalOpen(true)
  }

  function abrirEdicaoModelo(m: EquipamentoModelo) {
    setModalKind('modelo')
    setModalId(m.id)
    setModalNome(m.nome)
    setModalAtivo(m.ativo)
    setModalMarcaId(m.marcaId)
    setEntityModalOpen(true)
  }

  function abrirEdicaoTipo(t: { id: number; nome: string; ativo: boolean }) {
    setModalKind('tipo')
    setModalId(t.id)
    setModalNome(t.nome)
    setModalAtivo(t.ativo)
    setModalMarcaId(undefined)
    setEntityModalOpen(true)
  }

  function fecharEntityModal() {
    if (salvando) return
    setEntityModalOpen(false)
  }

  async function handleSalvarModal(
    payload: { nome: string; ativo: boolean; marcaId?: number },
    idEdicao?: number,
  ) {
    setSalvando(true)
    try {
      if (modalKind === 'marca') {
        if (idEdicao != null) await atualizarMarcaEquipamento(idEdicao, { nome: payload.nome, ativo: payload.ativo })
        else await criarMarcaEquipamento({ nome: payload.nome, ativo: payload.ativo })
      } else if (modalKind === 'modelo') {
        if (!payload.marcaId) throw new Error('marcaId obrigatório')
        if (idEdicao != null)
          await atualizarModeloEquipamento(idEdicao, {
            marcaId: payload.marcaId,
            nome: payload.nome,
            ativo: payload.ativo,
          })
        else
          await criarModeloEquipamento({
            marcaId: payload.marcaId,
            nome: payload.nome,
            ativo: payload.ativo,
          })
      } else {
        if (idEdicao != null) await atualizarTipoAcessorio(idEdicao, { nome: payload.nome, ativo: payload.ativo })
        else await criarTipoAcessorio({ nome: payload.nome, ativo: payload.ativo })
      }
      await carregar()
      showAlert({ type: 'success', text: 'Registro salvo com sucesso.', toast: true })
    } catch (e) {
      showAlert({ type: 'error', text: 'Não foi possível salvar o registro.', toast: true })
      throw e
    } finally {
      setSalvando(false)
    }
  }

  function confirmarExclusaoMarca(m: EquipamentoMarca) {
    showAlert({
      type: 'warning',
      title: 'Excluir marca?',
      text: `A marca "${m.nome}" será removida permanentemente.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirMarcaEquipamento(m.id)
            await carregar()
            showAlert({ type: 'success', text: 'Marca excluída com sucesso.', toast: true })
          } catch (e) {
    
            showAlert({ type: 'error', text: 'Não foi possível excluir a marca.', toast: true })
          }
        })()
      },
    })
  }

  function confirmarExclusaoModelo(m: EquipamentoModelo) {
    showAlert({
      type: 'warning',
      title: 'Excluir modelo?',
      text: `O modelo "${m.nome}" será removido permanentemente.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirModeloEquipamento(m.id)
            await carregar()
            showAlert({ type: 'success', text: 'Modelo excluído com sucesso.', toast: true })
          } catch (e) {
    
            showAlert({ type: 'error', text: 'Não foi possível excluir o modelo.', toast: true })
          }
        })()
      },
    })
  }

  function confirmarExclusaoTipo(t: { id: number; nome: string }) {
    showAlert({
      type: 'warning',
      title: 'Excluir tipo?',
      text: `O tipo "${t.nome}" será removido permanentemente.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirTipoAcessorio(t.id)
            await carregar()
            showAlert({ type: 'success', text: 'Tipo excluído com sucesso.', toast: true })
          } catch (e) {
    
            showAlert({ type: 'error', text: 'Não foi possível excluir o tipo.', toast: true })
          }
        })()
      },
    })
  }

  async function salvarKit(payload: { nome: string; descricao?: string; ativo: boolean; itens: KitEquipamento['itens'] }, idEdicao?: number) {
    setSalvando(true)
    try {
      if (idEdicao != null) await atualizarKitEquipamento(idEdicao, payload)
      else await criarKitEquipamento(payload)
      await carregar()
      showAlert({ type: 'success', text: 'Kit salvo com sucesso.', toast: true })
    } catch (e) {
      showAlert({ type: 'error', text: 'Não foi possível salvar o kit.', toast: true })
      throw e
    } finally {
      setSalvando(false)
    }
  }

  function confirmarExclusaoKit(kit: KitEquipamento) {
    showAlert({
      type: 'warning',
      title: 'Excluir kit?',
      text: `O kit "${kit.nome}" será removido permanentemente.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirKitEquipamento(kit.id)
            await carregar()
            showAlert({ type: 'success', text: 'Kit excluído com sucesso.', toast: true })
          } catch (e) {
    
            showAlert({ type: 'error', text: 'Não foi possível excluir o kit.', toast: true })
          }
        })()
      },
    })
  }

  const modalTitle =
    modalKind === 'marca'
      ? modalId != null
        ? 'Editar Marca'
        : 'Nova Marca'
      : modalKind === 'modelo'
        ? modalId != null
          ? 'Editar Modelo'
          : 'Novo Modelo'
        : modalId != null
          ? 'Editar Tipo'
          : 'Novo Tipo'

  const modalPrimary =
    modalKind === 'marca'
      ? modalId != null
        ? 'Salvar'
        : 'Nova Marca'
      : modalKind === 'modelo'
        ? modalId != null
          ? 'Salvar'
          : 'Novo Modelo'
        : modalId != null
          ? 'Salvar'
          : 'Novo Tipo'

  return (
    <div className="accessories-page equipment-mgmt-page">
      <LoadingRipple active={loading} message="Carregando gerenciamento..." />

      <header className="accessories-page__top equip-mgmt__top">
        <div className="equip-mgmt__title-row">
          <div className="equip-mgmt__title-text">
            <h1 className="accessories-page__title">Gerenciamento de Equipamentos</h1>
            <p className="equip-mgmt__subtitle">Cadastre e gerencie modelos de rastreadores e acessórios</p>
          </div>
        </div>
        <div className="accessories-page__tabs-shell equipment-mgmt-page__tabs-shell">
          <div className="accessories-page__tabs-viewport">
            <nav className="accessories-page__tabs" role="tablist" aria-label="Gerenciamento de equipamentos">
              <button
                type="button"
                className={aba === 'rastreadores' ? 'accessories-page__tab is-active' : 'accessories-page__tab'}
                onClick={() => setAba('rastreadores')}
              >
                Rastreadores
              </button>
              <button
                type="button"
                className={aba === 'acessorios' ? 'accessories-page__tab is-active' : 'accessories-page__tab'}
                onClick={() => setAba('acessorios')}
              >
                Acessórios
              </button>
              <button
                type="button"
                className={aba === 'kits' ? 'accessories-page__tab is-active' : 'accessories-page__tab'}
                onClick={() => setAba('kits')}
              >
                Kits
              </button>
            </nav>
          </div>
        </div>
      </header>

      <GerenciarEquipamentosEntityModal
        open={entityModalOpen}
        onClose={fecharEntityModal}
        saving={salvando}
        kind={modalKind}
        title={modalTitle}
        primaryButton={modalPrimary}
        idEdicao={modalId}
        initialNome={modalNome}
        initialAtivo={modalAtivo}
        marcaOptions={marcaOptions}
        initialMarcaId={modalMarcaId}
        onSalvar={handleSalvarModal}
      />

      <GerenciarEquipamentosKitModal
        open={kitModalOpen}
        onClose={() => {
          if (salvando) return
          setKitModalOpen(false)
        }}
        saving={salvando}
        title={kitEditando ? 'Editar Kit' : 'Novo Kit'}
        kitEditando={kitEditando}
        marcasRastreador={catalogoKits.marcas}
        modelosRastreador={catalogoKits.modelos}
        tiposAcessorio={catalogoKits.tiposAcessorio}
        onSalvar={salvarKit}
      />

      {aba === 'rastreadores' ? (
        <div className="equip-mgmt__panel-subtabs">
          <nav className="equip-mgmt__subtabs" role="tablist" aria-label="Rastreadores">
            <button
              type="button"
              className={abaRastreadores === 'marcas' ? 'equip-mgmt__subtab is-active' : 'equip-mgmt__subtab'}
              onClick={() => setAbaRastreadores('marcas')}
            >
              Marcas
            </button>
            <button
              type="button"
              className={abaRastreadores === 'modelos' ? 'equip-mgmt__subtab is-active' : 'equip-mgmt__subtab'}
              onClick={() => setAbaRastreadores('modelos')}
            >
              Modelos
            </button>
          </nav>
        </div>
      ) : null}

      <section className="equip-mgmt__stats" aria-label="Resumo de status">
        <article className="equip-mgmt__stat-card">
          <span className="equip-mgmt__stat-icon equip-mgmt__stat-icon--total" aria-hidden>
            <Package size={18} />
          </span>
          <div className="equip-mgmt__stat-text">
            <span>Total de registros</span>
            <strong>{resumoAtual.total}</strong>
          </div>
        </article>
        <article className="equip-mgmt__stat-card">
          <span className="equip-mgmt__stat-icon equip-mgmt__stat-icon--ativo" aria-hidden>
            <CheckCircle2 size={18} />
          </span>
          <div className="equip-mgmt__stat-text">
            <span>Ativas</span>
            <strong>{resumoAtual.ativos}</strong>
          </div>
        </article>
        <article className="equip-mgmt__stat-card">
          <span className="equip-mgmt__stat-icon equip-mgmt__stat-icon--inativo" aria-hidden>
            <XCircle size={18} />
          </span>
          <div className="equip-mgmt__stat-text">
            <span>Inativas</span>
            <strong>{resumoAtual.inativos}</strong>
          </div>
        </article>
      </section>

      <div className="equip-mgmt__panel accessories-page__panel-reveal">

        <div className="equip-mgmt__toolbar">
          <div className="equip-mgmt__toolbar-left">
            <div className="equip-mgmt__search-wrap">
              <Search size={16} className="equip-mgmt__search-icon" aria-hidden />
              <input
                type="text"
                className="equip-mgmt__search-input"
                placeholder="Buscar por nome..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                aria-label="Buscar por nome"
              />
            </div>
            <AppSelect
              value={statusFiltro}
              onChange={setStatusFiltro}
              options={statusOptions}
              aria-label="Filtrar por status"
              minWidth={160}
            />
            <AppSelect
              value={ordenacao}
              onChange={setOrdenacao}
              options={ordenacaoOptions}
              aria-label="Ordenar lista"
              minWidth={180}
            />
            {aba === 'rastreadores' && abaRastreadores === 'modelos' ? (
              <AppSelect
                value={marcaFiltro}
                onChange={setMarcaFiltro}
                options={marcaFiltroOptions}
                aria-label="Filtrar por marca"
              />
            ) : null}
          </div>

          {aba === 'kits' ? (
            <button
              type="button"
              className="equip-mgmt__btn-new"
              onClick={() => {
                setKitEditando(undefined)
                setKitModalOpen(true)
              }}
            >
              <Plus size={15} strokeWidth={2} />
              Novo Kit
            </button>
          ) : (
            <button type="button" className="equip-mgmt__btn-new" onClick={abrirNovo}>
              <Plus size={15} strokeWidth={2} />
              {aba === 'acessorios' ? 'Novo Tipo' : abaRastreadores === 'marcas' ? 'Nova Marca' : 'Novo Modelo'}
            </button>
          )}
        </div>

        <div className="tpf-table-card">
        <div className="equip-mgmt__table-scroll tpf-table-card__scroll">
          <table className="accessories-page__table">
            {aba === 'rastreadores' && abaRastreadores === 'marcas' ? (
              <>
                <thead>
                  <tr>
                    <th>Marca</th>
                    <th>Status</th>
                    <th className="equipment-mgmt-page__table-th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={3} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : marcasPaginadas.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="accessories-page__muted">
                        Nenhuma marca encontrada.
                      </td>
                    </tr>
                  ) : (
                    marcasPaginadas.map((m, idx) => (
                      <tr key={m.id} className={idx % 2 === 1 ? 'is-alt' : undefined}>
                        <td>{m.nome}</td>
                        <td>
                          <AtivoBadge ativo={m.ativo} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="equip-mgmt__icon-btn equip-mgmt__icon-btn--edit"
                            title="Editar"
                            onClick={() => abrirEdicaoMarca(m)}
                          >
                            <Pencil size={16} strokeWidth={2} />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="equip-mgmt__icon-btn equip-mgmt__icon-btn--del"
                              title="Excluir"
                              onClick={() => confirmarExclusaoMarca(m)}
                            >
                              <Trash2 size={16} strokeWidth={2} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            ) : aba === 'rastreadores' && abaRastreadores === 'modelos' ? (
              <>
                <thead>
                  <tr>
                    <th>Modelo</th>
                    <th>Marca</th>
                    <th>Status</th>
                    <th className="equipment-mgmt-page__table-th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : modelosPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="accessories-page__muted">
                        Nenhum modelo encontrado.
                      </td>
                    </tr>
                  ) : (
                    modelosPaginados.map((m, idx) => (
                      <tr key={m.id} className={idx % 2 === 1 ? 'is-alt' : undefined}>
                        <td>{m.nome}</td>
                        <td>{m.marcaNome}</td>
                        <td>
                          <AtivoBadge ativo={m.ativo} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="equip-mgmt__icon-btn equip-mgmt__icon-btn--edit"
                            title="Editar"
                            onClick={() => abrirEdicaoModelo(m)}
                          >
                            <Pencil size={16} strokeWidth={2} />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="equip-mgmt__icon-btn equip-mgmt__icon-btn--del"
                              title="Excluir"
                              onClick={() => confirmarExclusaoModelo(m)}
                            >
                              <Trash2 size={16} strokeWidth={2} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            ) : aba === 'acessorios' ? (
              <>
                <thead>
                  <tr>
                    <th>Tipo de Acessório</th>
                    <th>Status</th>
                    <th className="equipment-mgmt-page__table-th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={3} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : tiposPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="accessories-page__muted">
                        Nenhum tipo encontrado.
                      </td>
                    </tr>
                  ) : (
                    tiposPaginados.map((t, idx) => (
                      <tr key={t.tipoId} className={idx % 2 === 1 ? 'is-alt' : undefined}>
                        <td>{t.tipoNome}</td>
                        <td>
                          <AtivoBadge ativo={t.ativo} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="equip-mgmt__icon-btn equip-mgmt__icon-btn--edit"
                            title="Editar"
                            onClick={() => abrirEdicaoTipo({ id: t.tipoId, nome: t.tipoNome, ativo: t.ativo })}
                          >
                            <Pencil size={16} strokeWidth={2} />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="equip-mgmt__icon-btn equip-mgmt__icon-btn--del"
                              title="Excluir"
                              onClick={() => confirmarExclusaoTipo({ id: t.tipoId, nome: t.tipoNome })}
                            >
                              <Trash2 size={16} strokeWidth={2} />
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
                    <th>Nome do Kit</th>
                    <th>Composição</th>
                    <th>Status</th>
                    <th className="equipment-mgmt-page__table-th-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="accessories-page__muted">
                        Carregando…
                      </td>
                    </tr>
                  ) : kitsPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="accessories-page__muted">
                        Nenhum kit encontrado.
                      </td>
                    </tr>
                  ) : (
                    kitsPaginados.map((k, idx) => (
                      <tr key={k.id} className={idx % 2 === 1 ? 'is-alt' : undefined}>
                        <td>{k.nome}</td>
                        <td>
                          {k.itens.length === 0
                            ? '-'
                            : k.itens.map((i) => i.nomeExibicao).slice(0, 4).join(' + ')}
                        </td>
                        <td>
                          <AtivoBadge ativo={k.ativo} />
                        </td>
                        <td className="accessories-page__actions">
                          <button
                            type="button"
                            className="equip-mgmt__icon-btn equip-mgmt__icon-btn--edit"
                            title="Editar"
                            onClick={() => {
                              setKitEditando(k)
                              setKitModalOpen(true)
                            }}
                          >
                            <Pencil size={16} strokeWidth={2} />
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="equip-mgmt__icon-btn equip-mgmt__icon-btn--del"
                              title="Excluir"
                              onClick={() => confirmarExclusaoKit(k)}
                            >
                              <Trash2 size={16} strokeWidth={2} />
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
          totalItens={totalItensAtual}
          itensPorPagina={ITENS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
        </div>
      </div>
    </div>
  )
}
