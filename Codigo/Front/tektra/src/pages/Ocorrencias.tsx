import './styles/Ocorrencias.css'
import '../components/modals/FormModal.css'

import { Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { AppSelect } from '../components/AppSelect/AppSelect'

import MetricaCard from '../components/Ocorrencias/MetricaCard'
import TabelaOcorrencias from '../components/Ocorrencias/TabelaOcorrencias'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'

import type { Ocorrencia, TipoOcorrencia } from '../types/ocorrencia'

import {
  listarOcorrencias,
  criarOcorrencia,
  excluirOcorrencia,
  resolverOcorrencia,
  marcarEquipamentoRecuperadoOcorrencia,
} from '../services/ocorrenciaService'
import { listarTiposOcorrencia } from '../services/tipoOcorrenciaApi'
import { montarOpcoesFiltroTipoOcorrencia, type TipoOcorrenciaItem } from '../utils/ocorrenciaTipo'

import showAlert from '../components/ShowAlert/showAlert'
import { ResolverEquipamentoModal } from '../components/modals/Ocorrencia/ResolverEquipamentoModal'
import { NovaOcorrenciaModal } from '../components/modals/Ocorrencia/NovaOcorrenciaModal'
import axios from 'axios'

const ITENS_POR_PAGINA = 7

type OcorrenciasNavState = {
  backTo?: string
  backLabel?: string
  busca?: string
  ocorrenciaId?: number
}

export function OcorrenciasPage() {
  const location = useLocation()
  const navState = location.state as OcorrenciasNavState | null
  const { isAdmin, loading: authLoading } = useAuth()
  const podeExcluirOcorrencias = isAdmin && !authLoading

  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([])
  const [tiposOcorrencia, setTiposOcorrencia] = useState<TipoOcorrenciaItem[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)

  const [filtroStatus, setFiltroStatus] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroData, setFiltroData] = useState('')
  const [busca, setBusca] = useState('')

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    status: '',
    tipo: '',
    data: '',
    busca: '',
  })

  const [paginaAtual, setPaginaAtual] = useState(1)
  const [resolverModalOpen, setResolverModalOpen] = useState(false)
  const [ocorrenciaParaResolver, setOcorrenciaParaResolver] = useState<Ocorrencia | null>(null)
  const [resolvendoOcorrencia, setResolvendoOcorrencia] = useState(false)

  async function recarregarOcorrencias() {
    const lista = await listarOcorrencias()
    setOcorrencias((atual) => mesclarOcorrenciasPreservandoOrdem(atual, lista))
  }

  function mesclarOcorrenciasPreservandoOrdem(
    atual: Ocorrencia[],
    novas: Ocorrencia[],
  ): Ocorrencia[] {
    if (atual.length === 0) {
      return [...novas].sort((a, b) => b.id - a.id)
    }

    const porId = new Map(novas.map((item) => [item.id, item]))
    const mantidas = atual
      .map((item) => porId.get(item.id))
      .filter((item): item is Ocorrencia => item != null)
    const idsAtuais = new Set(atual.map((item) => item.id))
    const inseridas = novas
      .filter((item) => !idsAtuais.has(item.id))
      .sort((a, b) => b.id - a.id)

    return [...inseridas, ...mantidas]
  }

  function atualizarOcorrenciaNaLista(
    id: number,
    dados: Partial<Ocorrencia>,
  ) {
    setOcorrencias((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...dados } : item)),
    )
  }

  useEffect(() => {
    async function carregar() {
      try {
        const tipos = await listarTiposOcorrencia()
        setTiposOcorrencia(tipos)
        await recarregarOcorrencias()
      } catch {
        showAlert({ type: 'error', text: 'Erro ao carregar ocorrências', toast: true })
      }
    }
    void carregar()
  }, [])

  useEffect(() => {
    if (!navState?.busca) return
    setBusca(navState.busca)
    setFiltrosAplicados((prev) => ({ ...prev, busca: navState.busca! }))
  }, [navState?.busca])

  const opcoesFiltroTipo = useMemo(
    () => montarOpcoesFiltroTipoOcorrencia(tiposOcorrencia),
    [tiposOcorrencia],
  )

  function abrirModalNovo() {
    setIsModalOpen(true)
  }

  async function handleCriarOcorrencia(payload: {
    veiculoPlaca?: string | null
    responsavel: string
    instalador?: string | null
    tipo: TipoOcorrencia
    status: 'EM_ANDAMENTO'
    rastreadorId: string
  }) {
    const criado = await criarOcorrencia(payload)
    setOcorrencias((prev) => [criado, ...prev])
    showAlert({ type: 'success', text: 'Ocorrência criada!', toast: true })
  }

  async function executarResolucao(ocorrencia: Ocorrencia, equipamentoRecuperado?: boolean) {
    setResolvendoOcorrencia(true)
    try {
      const result = await resolverOcorrencia(ocorrencia.id, equipamentoRecuperado)
      atualizarOcorrenciaNaLista(ocorrencia.id, {
        status: 'RESOLVIDO',
        equipamentoRecuperado:
          equipamentoRecuperado !== undefined
            ? equipamentoRecuperado
            : ocorrencia.equipamentoRecuperado,
      })
      showAlert({
        type: 'success',
        text: result.mensagem ?? 'Ocorrência resolvida com sucesso.',
        toast: true,
      })
      setResolverModalOpen(false)
      setOcorrenciaParaResolver(null)
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { mensagem?: string } | undefined)?.mensagem
          ?? 'Não foi possível resolver a ocorrência.'
        : 'Não foi possível resolver a ocorrência.'
      showAlert({ type: 'error', text: message, toast: true })
    } finally {
      setResolvendoOcorrencia(false)
    }
  }

  function handleResolverOcorrencia(ocorrencia: Ocorrencia) {
    if (ocorrencia.tipo === 'EQUIPAMENTO_NAO_DEVOLVIDO') {
      setOcorrenciaParaResolver(ocorrencia)
      setResolverModalOpen(true)
      return
    }

    showAlert({
      type: 'warning',
      title: 'Resolver ocorrência?',
      text: 'Confirma que esta ocorrência foi resolvida?',
      showCancelButton: true,
      confirmButtonText: 'Ocorrência resolvida',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void executarResolucao(ocorrencia)
      },
    })
  }

  function handleMarcarEquipamentoRecuperado(ocorrencia: Ocorrencia) {
    showAlert({
      type: 'warning',
      title: 'Equipamento recuperado?',
      text: 'O equipamento será retornado ao estoque.',
      showCancelButton: true,
      confirmButtonText: 'Confirmar recuperação',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            const result = await marcarEquipamentoRecuperadoOcorrencia(ocorrencia.id)
            atualizarOcorrenciaNaLista(ocorrencia.id, { equipamentoRecuperado: true })
            showAlert({
              type: 'success',
              text: result.mensagem ?? 'Equipamento retornado ao estoque',
              toast: true,
            })
          } catch (error: unknown) {
            const message = axios.isAxiosError(error)
              ? (error.response?.data as { mensagem?: string } | undefined)?.mensagem
                ?? 'Não foi possível registrar a recuperação do equipamento.'
              : 'Não foi possível registrar a recuperação do equipamento.'
            showAlert({ type: 'error', text: message, toast: true })
          }
        })()
      },
    })
  }

  function confirmarExclusaoOcorrencia(ocorrencia: Ocorrencia) {
    showAlert({
      type: 'warning',
      title: 'Excluir ocorrência?',
      text: `Confirma a exclusão da ocorrência${ocorrencia.veiculoPlaca ? ` do veículo ${ocorrencia.veiculoPlaca}` : ''}? Esta ação não pode ser desfeita.`,
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            await excluirOcorrencia(ocorrencia.id)
            setOcorrencias((prev) => prev.filter((item) => item.id !== ocorrencia.id))
            showAlert({ type: 'success', text: 'Ocorrência excluída!', toast: true })
          } catch {
            showAlert({ type: 'error', text: 'Erro ao excluir ocorrência', toast: true })
          }
        })()
      },
    })
  }

  function aplicarFiltros() {
    setFiltrosAplicados({ status: filtroStatus, tipo: filtroTipo, data: filtroData, busca })
    setPaginaAtual(1)
  }

  function limparFiltros() {
    setFiltroStatus('')
    setFiltroTipo('')
    setFiltroData('')
    setBusca('')
    setFiltrosAplicados({ status: '', tipo: '', data: '', busca: '' })
    setPaginaAtual(1)
  }

  const ocorrenciasFiltradas = useMemo(() => {
    return ocorrencias.filter(o => {
      const statusOk = filtrosAplicados.status === '' || o.status === filtrosAplicados.status
      const tipoOk = filtrosAplicados.tipo === '' || o.tipo === filtrosAplicados.tipo
      const dataOk = filtrosAplicados.data === '' || o.data === filtrosAplicados.data
      const buscaOk = filtrosAplicados.busca === '' ||
        (o.veiculoPlaca ?? '').toLowerCase().includes(filtrosAplicados.busca.toLowerCase()) ||
        o.responsavel.toLowerCase().includes(filtrosAplicados.busca.toLowerCase())
      return statusOk && tipoOk && dataOk && buscaOk
    })
  }, [ocorrencias, filtrosAplicados])

  const totalPaginas = Math.max(1, Math.ceil(ocorrenciasFiltradas.length / ITENS_POR_PAGINA))
  const ocorrenciasPaginadas = ocorrenciasFiltradas.slice(
    (paginaAtual - 1) * ITENS_POR_PAGINA,
    paginaAtual * ITENS_POR_PAGINA,
  )

  useEffect(() => {
    if (!navState?.ocorrenciaId || ocorrenciasFiltradas.length === 0) return
    const indice = ocorrenciasFiltradas.findIndex((o) => o.id === navState.ocorrenciaId)
    if (indice >= 0) {
      setPaginaAtual(Math.floor(indice / ITENS_POR_PAGINA) + 1)
    }
  }, [navState?.ocorrenciaId, ocorrenciasFiltradas])

  const metricas = useMemo(() => ({
    urgentes: ocorrencias.filter(o => o.status === 'URGENTE').length,
    andamento: ocorrencias.filter(o => o.status === 'EM_ANDAMENTO').length,
    resolvidos: ocorrencias.filter(o => o.status === 'RESOLVIDO').length,
  }), [ocorrencias])

  const porcentagem = useMemo(() => {
    const total = metricas.andamento + metricas.resolvidos + metricas.urgentes
    if (total === 0) return { urgentes: 0, andamento: 0, resolvidos: 0 }
    return {
      urgentes: metricas.urgentes / total * 100,
      andamento: metricas.andamento / total * 100,
      resolvidos: metricas.resolvidos / total * 100,
    }
  }, [metricas])

  return (
    <div className="ocorrencias-page">
      <div className="ocorrencias-page__header">
        <h1 className="ocorrencias-page__title">Ocorrências</h1>
        <p className="ocorrencias-page__subtitle">Acompanhe e gerencie todas as ocorrências registradas</p>
      </div>

      <div className="ocorrencias-page__metrics">
        <MetricaCard
          title="Urgentes"
          value={metricas.urgentes}
          subtitle="Requerem atenção imediata"
          type="danger"
          percentage={parseFloat(porcentagem.urgentes.toFixed(1))}
        />
        <MetricaCard
          title="Em andamento"
          value={metricas.andamento}
          subtitle="Aguardando resolução"
          type="warning"
          percentage={parseFloat(porcentagem.andamento.toFixed(1))}
        />
        <MetricaCard
          title="Resolvidos"
          value={metricas.resolvidos}
          subtitle="Ocorrências finalizadas"
          type="success"
          percentage={parseFloat(porcentagem.resolvidos.toFixed(1))}
        />
      </div>

      <div className="ocorrencias-page__toolbar">
        <div className="ocorrencias-page__filters">
          <div className="ocorrencias-page__search-wrap">
            <input
              type="text"
              className="ocorrencias-page__input-search"
              placeholder="Veículo/placa ou responsável..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && aplicarFiltros()}
            />
            <Search size={16} className="ocorrencias-page__search-icon" aria-hidden />
          </div>
          <AppSelect
            value={filtroTipo}
            onChange={(value) => setFiltroTipo(value)}
            options={opcoesFiltroTipo}
            minWidth={200}
          />
          <AppSelect
            value={filtroStatus}
            onChange={(value) => setFiltroStatus(value)}
            options={[
              { value: '', label: 'Status' },
              { value: 'EM_ANDAMENTO', label: 'Em andamento' },
              { value: 'URGENTE', label: 'Urgente' },
              { value: 'RESOLVIDO', label: 'Resolvida' },
            ]}
            minWidth={150}
          />
          <input
            type="date"
            className="ocorrencias-page__input-date"
            value={filtroData}
            onChange={(e) => setFiltroData(e.target.value)}
          />
          <button type="button" className="ocorrencias-page__btn ocorrencias-page__btn--primary" onClick={aplicarFiltros}>
            Filtrar
          </button>
          <button type="button" className="ocorrencias-page__btn ocorrencias-page__btn--secondary" onClick={limparFiltros}>
            Limpar
          </button>
        </div>
        <button type="button" className="ocorrencias-page__btn ocorrencias-page__btn--new" onClick={abrirModalNovo}>
          <Plus size={16} /> Nova ocorrência
        </button>
      </div>

      <div className="ocorrencias-page__panel tpf-table-card">
        <div className="tpf-table-card__scroll">
        <TabelaOcorrencias
          ocorrencias={ocorrenciasPaginadas}
          podeExcluir={podeExcluirOcorrencias}
          onExcluir={confirmarExclusaoOcorrencia}
          onResolver={handleResolverOcorrencia}
          onMarcarEquipamentoRecuperado={handleMarcarEquipamentoRecuperado}
        />
        </div>
        <TablePaginationFooter
          paginaAtual={paginaAtual}
          totalPaginas={totalPaginas}
          totalItens={ocorrenciasFiltradas.length}
          itensPorPagina={ITENS_POR_PAGINA}
          onPaginaChange={setPaginaAtual}
        />
      </div>

      <NovaOcorrenciaModal
        open={isModalOpen}
        ocorrencias={ocorrencias}
        onClose={() => setIsModalOpen(false)}
        onTipoCriado={(tipo) => {
          setTiposOcorrencia((prev) => {
            if (prev.some((item) => item.nome === tipo.nome)) return prev
            return [...prev, tipo].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
          })
        }}
        onCriar={async (payload) => {
          try {
            await handleCriarOcorrencia(payload)
          } catch {
            showAlert({ type: 'error', text: 'Erro ao salvar ocorrência', toast: true })
            throw new Error('Falha ao criar ocorrência')
          }
        }}
      />

      <ResolverEquipamentoModal
        open={resolverModalOpen}
        salvando={resolvendoOcorrencia}
        onClose={() => {
          if (resolvendoOcorrencia) return
          setResolverModalOpen(false)
          setOcorrenciaParaResolver(null)
        }}
        onConfirmar={(recuperado) => {
          if (!ocorrenciaParaResolver) return
          void executarResolucao(ocorrenciaParaResolver, recuperado)
        }}
      />
    </div>
  )
}
