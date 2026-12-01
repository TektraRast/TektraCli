import { useEffect, useMemo, useState } from 'react'
import { Calendar, Check, Info, Plus, X } from 'lucide-react'
import { ArrowBack } from '@mui/icons-material'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import { useNavigate, useParams } from 'react-router-dom'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { AppSelect } from '../components/AppSelect/AppSelect'
import { TipoOperacaoMovimentacaoCards } from '../components/Movimentacao/TipoOperacaoMovimentacaoCards'
import {
  buscarOpcaoTipoOperacaoMovimentacao,
  OPCOES_TIPO_OPERACAO_MOVIMENTACAO,
} from '../components/Movimentacao/tipoOperacaoMovimentacaoOpcoes'
import showAlert from '../components/ShowAlert/showAlert'
import { listarInstaladores } from '../services/instaladoresApi'
import {
  listarRastreadores,
  listarAcessoriosRastreador,
  buscarAgendamentoRetiradaAtivo,
  type RastreadorRequest,
  type AcessorioDetalhe,
} from '../services/rastreadoresApi'
import { buscarPerfilUsuarioAtual } from '../services/usersApi'
import { listarKitsEquipamento } from '../services/equipamentosApi'
import { listarClientesAtivos } from '../services/clientesApi'
import { listarTiposAcessorio, listarAcessoriosPorTipo } from '../services/acessoriosApi'
import { extrairMensagemErroApi } from '../services/api'
import {
  atualizarMovimentacao,
  buscarMovimentacaoPorId,
  criarMovimentacao,
  listarMovimentacoes,
  type MovimentacaoResponse,
  type TipoContratoMovimentacao,
} from '../services/movimentacoesApi'
import {
  montarMapaUltimaMovimentacaoPorRastreador,
  obterContextoOperacionalRastreador,
  rastreadorDisponivelParaInstalacao,
  rastreadorDisponivelParaManutencao,
  rastreadorEmCampo,
  type UltimaMovimentacaoRastreador,
} from '../utils/rastreadorOperacao'
import { rastreadorAtendeKit } from '../utils/kitRastreador'
import {
  ESTADOS_EQUIPAMENTO_RETIRADA,
  isEstadoEquipamentoRetirada,
  type EstadoEquipamentoRetirada,
} from '../utils/estadoEquipamentoRetirada'
import type { IInstalador } from '../types/instaladores'
import type { TipoOperacaoRastreador } from '../types/movimentacao'
import type { IUser } from '../types/users'
import type { KitEquipamento, KitItem } from '../types/equipamentos'
import type { ICliente } from '../types/clientes'
import type { TipoAcessorio, AcessorioGenerico } from '../types/acessorios'
import './styles/MovimentacoesPage.css'
import './styles/NovaMovimentacaoPage.css'

// ─── Helpers ─────────────────────────────────────────────────────────────────

type JwtPayload = { sub?: string; name?: string; [key: string]: unknown }

function parseJwt(token: string): JwtPayload | null {
  try {
    const b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(
      decodeURIComponent(
        atob(b).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''),
      ),
    ) as JwtPayload
  } catch {
    return null
  }
}

const MERCOSUL_RE = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/

function normalizarPlaca(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
}

function placaValida(placa: string): boolean {
  return placa.length === 0 || MERCOSUL_RE.test(placa)
}

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function valorInstaladorPorTipo(tipo: TipoOperacaoRastreador, inst: IInstalador | undefined): number | null {
  if (!inst) return null
  switch (tipo) {
    case 'INSTALACAO': return Number(inst.valorInstalacao)
    case 'MANUTENCAO': return Number(inst.valorManutencao)
    case 'RETIRADA':   return Number(inst.valorRetirada)
    default:           return null
  }
}

function labelValorPorTipo(tipo: TipoOperacaoRastreador): string {
  switch (tipo) {
    case 'INSTALACAO': return 'Valor da instalação'
    case 'MANUTENCAO': return 'Valor da manutenção'
    case 'RETIRADA':   return 'Valor da retirada'
    default:           return 'Valor'
  }
}

let _uidSeq = 0
function newUid() { return `adc-${++_uidSeq}` }

function formatarComposicaoKit(itens: KitItem[]): string {
  if (itens.length === 0) return 'Sem itens cadastrados'
  return itens.map((item) => item.nomeExibicao).join(' · ')
}

function normalizarTextoComparacao(value: string): string {
  return value.trim().toLocaleLowerCase('pt-BR')
}

function formatarTipoContrato(tipo: TipoContratoMovimentacao | null | undefined, duracaoMeses?: number | string | null): string {
  if (tipo === 'PADRAO') return 'Padrão (12 meses)'
  if (tipo === 'CUSTOMIZADO') return `Customizado (${duracaoMeses || '?'} meses)`
  return '—'
}

// ─── Tipos internos ───────────────────────────────────────────────────────────

type KitAcessorioSlot = {
  kitItem: KitItem
  opcoes: AcessorioGenerico[]
  selecionado: AcessorioGenerico | null
  carregando: boolean
}

type AcessorioAdicionalSlot = {
  uid: string
  tipo: TipoAcessorio | null
  opcoes: AcessorioGenerico[]
  selecionado: AcessorioGenerico | null
  carregando: boolean
}

// ─── MUI Autocomplete sx reutilizável ─────────────────────────────────────────

const acSx = {
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#fff',
    fontSize: '0.9375rem',
    borderRadius: '12px',
    transition: 'box-shadow 0.2s, border-color 0.2s, background-color 0.2s',
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#dce5df' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#b8c9be' },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: '#1a5c40',
    borderWidth: '1.5px',
  },
  '& .MuiOutlinedInput-root.Mui-focused': { boxShadow: '0 0 0 3px rgba(26, 92, 64, 0.12)' },
}

const paperSx = { sx: { fontSize: '0.9375rem', borderRadius: '12px', mt: 0.5, boxShadow: '0 8px 28px rgba(26, 60, 55, 0.12)' } }

// ─── Componente ───────────────────────────────────────────────────────────────

export function NovaMovimentacaoPage() {
  const navigate = useNavigate()
  const { id: idParam } = useParams<{ id?: string }>()
  const modoEdicao = Boolean(idParam)
  const movimentacaoEdicaoId = modoEdicao && idParam ? Number(idParam) : null
  const token = localStorage.getItem('token')
  const jwtPayload = token ? parseJwt(token) : null
  const fallbackName = jwtPayload?.name || jwtPayload?.sub || 'Usuário'

  // Sessão
  const [sessionUser, setSessionUser] = useState<IUser | null>(null)

  // Tipo de operação
  const [tipoOperacao, setTipoOperacao] = useState<TipoOperacaoRastreador>('INSTALACAO')
  const [tipoOperacaoNegocio, setTipoOperacaoNegocio] = useState<'VENDIDO' | 'COMODATO'>('COMODATO')
  const [realizarInstalacao, setRealizarInstalacao] = useState(true)

  // Clientes
  const [clientes, setClientes] = useState<ICliente[]>([])
  const [clientesCarregando, setClientesCarregando] = useState(true)
  const [clienteSelecionado, setClienteSelecionado] = useState<ICliente | null>(null)

  // Veículo / placa
  const [veiculo, setVeiculo] = useState('')
  const [placa, setPlaca] = useState('')
  const [placaTocada, setPlacaTocada] = useState(false)

  // Transferência (texto livre para origem / destino)
  const [clienteOrigem, setClienteOrigem] = useState('')
  const [veiculoOrigem, setVeiculoOrigem] = useState('')
  const [placaOrigem, setPlacaOrigem] = useState('')
  const [clienteDestinoSelecionado, setClienteDestinoSelecionado] = useState<ICliente | null>(null)
  const [veiculoDestino, setVeiculoDestino] = useState('')
  const [placaDestino, setPlacaDestino] = useState('')

  // Rastreadores
  const [rastreadores, setRastreadores] = useState<RastreadorRequest[]>([])
  const [rastreadoresCarregando, setRastreadoresCarregando] = useState(true)
  const [rastreadorSelecionado, setRastreadorSelecionado] = useState<RastreadorRequest | null>(null)
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoResponse[]>([])
  const [ultimaMovPorRastreador, setUltimaMovPorRastreador] = useState<Record<string, UltimaMovimentacaoRastreador>>({})

  // Instaladores
  const [instaladores, setInstaladores] = useState<IInstalador[]>([])
  const [instaladoresCarregando, setInstaladoresCarregando] = useState(true)
  const [instaladorId, setInstaladorId] = useState('')

  // Kits
  const [kits, setKits] = useState<KitEquipamento[]>([])
  const [kitsCarregando, setKitsCarregando] = useState(true)
  const [kitSelecionado, setKitSelecionado] = useState<KitEquipamento | null>(null)
  const [kitAcessoriosSlots, setKitAcessoriosSlots] = useState<KitAcessorioSlot[]>([])

  // Acessórios adicionais
  const [tiposAcessorio, setTiposAcessorio] = useState<TipoAcessorio[]>([])
  const [acessoriosAdicionais, setAcessoriosAdicionais] = useState<AcessorioAdicionalSlot[]>([])

  // Contrato
  const [tipoContrato, setTipoContrato] = useState<TipoContratoMovimentacao>('PADRAO')
  const [duracaoMeses, setDuracaoMeses] = useState<string>('12')

  // Retirada
  const [equipamentoRecuperado, setEquipamentoRecuperado] = useState<boolean>(true)
  const [clienteResponsabilizado, setClienteResponsabilizado] = useState<boolean>(false)
  const [estadoEquipamento, setEstadoEquipamento] = useState<EstadoEquipamentoRetirada>('BOM_ESTADO')
  const [acessoriosRastreador, setAcessoriosRastreador] = useState<AcessorioDetalhe[]>([])
  const [acessoriosDevolvidos, setAcessoriosDevolvidos] = useState<Set<number>>(new Set())
  const [agendamentoRetiradaCarregado, setAgendamentoRetiradaCarregado] = useState(false)
  const [agendamentoRetiradaId, setAgendamentoRetiradaId] = useState<number | null>(null)

  // Misc
  const [salvando, setSalvando] = useState(false)
  const [edicaoCarregando, setEdicaoCarregando] = useState(modoEdicao)
  const [acessoriosEdicaoIds, setAcessoriosEdicaoIds] = useState<number[]>([])

  // ─── Effects ──────────────────────────────────────────────────────

  useEffect(() => {
    if (!token) return
    let cancelled = false
    buscarPerfilUsuarioAtual().then((u) => {
      if (!cancelled) {
        setSessionUser(u)
        if (modoEdicao && u.role !== 'ADMIN') {
          showAlert({ type: 'error', text: 'Apenas administradores podem editar movimentações.' })
          navigate('/movimentacoes')
        }
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [token, modoEdicao, navigate])

  useEffect(() => {
    if (!modoEdicao || movimentacaoEdicaoId == null || Number.isNaN(movimentacaoEdicaoId)) {
      if (modoEdicao) navigate('/movimentacoes')
      return
    }
    if (rastreadoresCarregando || clientesCarregando || kitsCarregando || instaladoresCarregando) return

    let cancelled = false
    setEdicaoCarregando(true)

    buscarMovimentacaoPorId(movimentacaoEdicaoId)
      .then(async (mov) => {
        if (cancelled) return

        setTipoOperacao(mov.evento as TipoOperacaoRastreador)
        setTipoOperacaoNegocio(mov.tipoOperacao as 'VENDIDO' | 'COMODATO')
        setVeiculo(mov.veiculo ?? '')
        setPlaca(mov.placa ?? '')
        setInstaladorId(mov.instaladorId ?? '')
        if (mov.tipoContrato) setTipoContrato(mov.tipoContrato)
        if (mov.duracaoMeses != null) setDuracaoMeses(String(mov.duracaoMeses))
        if (mov.equipamentoRecuperado !== null && mov.equipamentoRecuperado !== undefined) {
          setEquipamentoRecuperado(mov.equipamentoRecuperado)
          setClienteResponsabilizado(
            mov.equipamentoRecuperado === false && mov.estadoEquipamento === 'DANIFICADO',
          )
        }
        if (mov.estadoEquipamento && isEstadoEquipamentoRetirada(mov.estadoEquipamento)) {
          setEstadoEquipamento(mov.estadoEquipamento)
        }
        if (mov.agendamentoId) setAgendamentoRetiradaId(mov.agendamentoId)

        const cliente = clientes.find((c) => c.nome === mov.cliente)
        if (cliente) setClienteSelecionado(cliente)

        const rastreador = rastreadores.find((r) => r.id === mov.rastreadorId)
        if (rastreador) setRastreadorSelecionado(rastreador)

        if (mov.kitId) {
          const kit = kits.find((k) => k.id === mov.kitId)
          if (kit) setKitSelecionado(kit)
        }

        if (mov.evento === 'RETIRADA' && mov.acessoriosDevolvidos) {
          try {
            const ids = JSON.parse(mov.acessoriosDevolvidos) as Array<string | number>
            setAcessoriosDevolvidos(new Set(ids.map((v) => Number(v))))
          } catch {
            setAcessoriosDevolvidos(new Set())
          }
        }

        if (mov.evento === 'INSTALACAO') {
          const vinculados = await listarAcessoriosRastreador(mov.rastreadorId).catch(() => [])
          if (!cancelled) setAcessoriosEdicaoIds(vinculados.map((a) => a.id))
        }
      })
      .catch(() => {
        if (!cancelled) {
          showAlert({ type: 'error', text: 'Não foi possível carregar a movimentação.' })
          navigate('/movimentacoes')
        }
      })
      .finally(() => {
        if (!cancelled) setEdicaoCarregando(false)
      })

    return () => { cancelled = true }
  }, [
    modoEdicao,
    movimentacaoEdicaoId,
    rastreadoresCarregando,
    clientesCarregando,
    kitsCarregando,
    instaladoresCarregando,
    clientes,
    rastreadores,
    kits,
    navigate,
  ])

  useEffect(() => {
    let cancelled = false
    setClientesCarregando(true)
    listarClientesAtivos()
      .then((lista) => { if (!cancelled) setClientes(lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) })
      .catch(() => { if (!cancelled) setClientes([]) })
      .finally(() => { if (!cancelled) setClientesCarregando(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    setRastreadoresCarregando(true)
    Promise.all([listarRastreadores(), listarMovimentacoes()])
      .then(([lista, movimentacoesResp]) => {
        if (cancelled) return
        setRastreadores([...lista].sort((a, b) => a.id.localeCompare(b.id, 'pt-BR')))
        setMovimentacoes(movimentacoesResp)
        setUltimaMovPorRastreador(montarMapaUltimaMovimentacaoPorRastreador(movimentacoesResp))
      })
      .catch(() => {
        if (!cancelled) {
          setRastreadores([])
          setMovimentacoes([])
          setUltimaMovPorRastreador({})
        }
      })
      .finally(() => { if (!cancelled) setRastreadoresCarregando(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    setInstaladoresCarregando(true)
    listarInstaladores()
      .then((lista) => {
        if (!cancelled)
          setInstaladores(lista.filter((i) => i.ativo).sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR')))
      })
      .catch(() => { if (!cancelled) setInstaladores([]) })
      .finally(() => { if (!cancelled) setInstaladoresCarregando(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    setKitsCarregando(true)
    listarKitsEquipamento()
      .then((lista) => { if (!cancelled) setKits(lista.filter((k) => k.ativo)) })
      .catch(() => { if (!cancelled) setKits([]) })
      .finally(() => { if (!cancelled) setKitsCarregando(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    listarTiposAcessorio()
      .then((lista) => { if (!cancelled) setTiposAcessorio(lista.filter((t) => t.ativo)) })
      .catch(() => { if (!cancelled) setTiposAcessorio([]) })
    return () => { cancelled = true }
  }, [])

  // Quando rastreador muda em RETIRADA/MANUTENCAO → carrega dados vinculados ao equipamento.
  useEffect(() => {
    const deveCarregarVinculos = tipoOperacao === 'RETIRADA' || tipoOperacao === 'MANUTENCAO'
    if (!deveCarregarVinculos || !rastreadorSelecionado) {
      setAcessoriosRastreador([])
      setAcessoriosDevolvidos(new Set())
      setAgendamentoRetiradaCarregado(false)
      setAgendamentoRetiradaId(null)
      return
    }

    let cancelled = false

    listarAcessoriosRastreador(rastreadorSelecionado.id)
      .then((lista) => {
        if (!cancelled) {
          setAcessoriosRastreador(lista)
          setAcessoriosDevolvidos(
            tipoOperacao === 'RETIRADA' ? new Set(lista.map((a) => a.id)) : new Set(),
          )
        }
      })
      .catch(() => { if (!cancelled) setAcessoriosRastreador([]) })

    if (tipoOperacao !== 'RETIRADA') {
      setAgendamentoRetiradaCarregado(false)
      setAgendamentoRetiradaId(null)
      return () => { cancelled = true }
    }

    buscarAgendamentoRetiradaAtivo(rastreadorSelecionado.id)
      .then((ag) => {
        if (!cancelled && ag) {
          setAgendamentoRetiradaCarregado(true)
          setAgendamentoRetiradaId(ag.id)
          if (ag.cliente && !clienteSelecionado) {
            const clienteEncontrado = clientes.find((c) => c.nome === ag.cliente)
            if (clienteEncontrado) setClienteSelecionado(clienteEncontrado)
          }
          // Instalador da retirada NÃO deve ser copiado do agendamento.
          // O instalador que realizou a retirada deve ser informado explicitamente.
        }
      })
      .catch(() => {})

    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipoOperacao, rastreadorSelecionado?.id])

  // Quando o kit muda → limpa rastreador e reconstrói slots de acessórios
  useEffect(() => {
    if (tipoOperacao !== 'MANUTENCAO' && !modoEdicao) {
      setRastreadorSelecionado(null)
    }

    if (!kitSelecionado) {
      setKitAcessoriosSlots([])
      return
    }

    const acessorioItems = kitSelecionado.itens.filter((i) => i.tipoItem === 'ACESSORIO')
    if (acessorioItems.length === 0) {
      setKitAcessoriosSlots([])
      return
    }

    setKitAcessoriosSlots(
      acessorioItems.map((item) => ({ kitItem: item, opcoes: [], selecionado: null, carregando: true })),
    )

    acessorioItems.forEach((item, idx) => {
      const tipoId = Number(item.referenciaId)
      if (!tipoId || isNaN(tipoId)) {
        setKitAcessoriosSlots((prev) => {
          const next = [...prev]
          if (next[idx]) next[idx] = { ...next[idx], carregando: false }
          return next
        })
        return
      }
      listarAcessoriosPorTipo(tipoId, { status: 'EM_ESTOQUE' })
        .then((opcoes) => {
          setKitAcessoriosSlots((prev) => {
            const next = [...prev]
            if (next[idx]) next[idx] = { ...next[idx], opcoes, carregando: false }
            return next
          })
        })
        .catch(() => {
          setKitAcessoriosSlots((prev) => {
            const next = [...prev]
            if (next[idx]) next[idx] = { ...next[idx], opcoes: [], carregando: false }
            return next
          })
        })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kitSelecionado, tipoOperacao])

  // ─── Memos ────────────────────────────────────────────────────────

  const instaladorSelecionado = useMemo(
    () => instaladores.find((i) => i.id === instaladorId),
    [instaladores, instaladorId],
  )

  const itensRastreadorKit = useMemo(
    () => kitSelecionado?.itens.filter((i) => i.tipoItem === 'RASTREADOR') ?? [],
    [kitSelecionado],
  )

  const rastreadorKitItem = useMemo(
    () => itensRastreadorKit[0] ?? null,
    [itensRastreadorKit],
  )

  const filtrarPorKit = (lista: RastreadorRequest[]) => {
    if (itensRastreadorKit.length === 0) return lista
    return lista.filter((r) => rastreadorAtendeKit(r, itensRastreadorKit))
  }

  // Rastreadores filtrados por status para retirada (AGUARDANDO_RETIRADA ou RETIRADA_AGENDADA)
  const rastreadoresParaRetirada = useMemo(() => {
    return rastreadores.filter((r) =>
      r.status === 'AGUARDANDO_RETIRADA' || r.status === 'RETIRADA_AGENDADA',
    )
  }, [rastreadores])

  // Apenas em estoque — disponíveis para nova instalação
  const rastreadoresParaInstalacao = useMemo(() => {
    return rastreadores.filter((r) =>
      rastreadorDisponivelParaInstalacao(r.status, ultimaMovPorRastreador[r.id], r.configurado),
    )
  }, [rastreadores, ultimaMovPorRastreador])

  // Instalados em campo — manutenção e transferência
  const rastreadoresEmCampo = useMemo(() => {
    return rastreadores.filter((r) =>
      rastreadorEmCampo(r.status, ultimaMovPorRastreador[r.id]),
    )
  }, [rastreadores, ultimaMovPorRastreador])

  const rastreadoresManutencaoPorCliente = useMemo(() => {
    const elegiveis = rastreadores.filter((r) =>
      rastreadorDisponivelParaManutencao(r.status, ultimaMovPorRastreador[r.id]),
    )
    if (!clienteSelecionado) {
      return elegiveis.filter((r) => r.status === 'DISPONIVEL')
    }
    const clienteAtual = normalizarTextoComparacao(clienteSelecionado.nome)
    return elegiveis.filter((r) => {
      if (r.status === 'DISPONIVEL') return false
      const ultima = ultimaMovPorRastreador[r.id]
      return ultima?.cliente && normalizarTextoComparacao(ultima.cliente) === clienteAtual
    })
  }, [clienteSelecionado, rastreadores, ultimaMovPorRastreador])

  const rastreadoresFiltrados = useMemo(() => {
    let lista: RastreadorRequest[]
    if (tipoOperacao === 'RETIRADA') lista = rastreadoresParaRetirada
    else if (tipoOperacao === 'INSTALACAO') lista = filtrarPorKit(rastreadoresParaInstalacao)
    else if (tipoOperacao === 'MANUTENCAO') lista = rastreadoresManutencaoPorCliente
    else if (tipoOperacao === 'TRANSFERENCIA') lista = filtrarPorKit(rastreadoresEmCampo)
    else lista = filtrarPorKit(rastreadores)

    if (modoEdicao && rastreadorSelecionado && !lista.some((r) => r.id === rastreadorSelecionado.id)) {
      return [rastreadorSelecionado, ...lista]
    }
    return lista
  }, [
    rastreadores,
    rastreadorKitItem,
    itensRastreadorKit,
    tipoOperacao,
    rastreadoresParaRetirada,
    rastreadoresParaInstalacao,
    rastreadoresEmCampo,
    rastreadoresManutencaoPorCliente,
    modoEdicao,
    rastreadorSelecionado,
  ])

  const rastreadoresOpcoesTransferencia = useMemo(() => rastreadoresEmCampo, [rastreadoresEmCampo])

  useEffect(() => {
    if (!rastreadorSelecionado) return
    const idsPermitidos = new Set(rastreadoresFiltrados.map((r) => r.id))
    if (!idsPermitidos.has(rastreadorSelecionado.id)) {
      setRastreadorSelecionado(null)
    }
  }, [tipoOperacao, rastreadoresFiltrados, rastreadorSelecionado?.id])

  const displayName = sessionUser?.name ?? fallbackName
  const responsavelLinha = `${displayName} (Você)`

  const opcaoTipo = useMemo(() => buscarOpcaoTipoOperacaoMovimentacao(tipoOperacao), [tipoOperacao])
  const movimentacao = opcaoTipo ?? {
    titulo: tipoOperacao,
    subtituloPagina: '',
    badgeClass: 'mov-page__badge--instalacao' as const,
  }

  const isTransferencia = tipoOperacao === 'TRANSFERENCIA'
  const isManutencao = tipoOperacao === 'MANUTENCAO'
  const isRetirada = tipoOperacao === 'RETIRADA'
  const exigeInstalador = !isTransferencia && (
    isManutencao || (isRetirada ? equipamentoRecuperado : tipoOperacaoNegocio !== 'VENDIDO' || realizarInstalacao)
  )
  const mostrarCaixaValor = ['INSTALACAO', 'MANUTENCAO', 'RETIRADA'].includes(tipoOperacao)
  const placaOk = placaValida(placa)

  const ultimaMovimentacaoRastreadorSelecionado = useMemo(() => {
    if (!rastreadorSelecionado) return null
    if (movimentacoes.length > 0) {
      return obterContextoOperacionalRastreador(movimentacoes, rastreadorSelecionado.id)
    }
    return ultimaMovPorRastreador[rastreadorSelecionado.id] ?? null
  }, [rastreadorSelecionado, movimentacoes, ultimaMovPorRastreador])
  const ultimaMovimentacaoTransferencia = ultimaMovimentacaoRastreadorSelecionado
  const clienteManutencao = isManutencao
    ? ultimaMovimentacaoRastreadorSelecionado?.cliente ?? clienteSelecionado?.nome ?? ''
    : ''
  const kitManutencao = useMemo(() => {
    if (!isManutencao || !ultimaMovimentacaoRastreadorSelecionado) return null
    const kitId = ultimaMovimentacaoRastreadorSelecionado.kitId
    if (kitId) {
      const kitEncontrado = kits.find((kit) => kit.id === kitId)
      if (kitEncontrado) return kitEncontrado
    }
    if (ultimaMovimentacaoRastreadorSelecionado.kitNome) {
      return {
        id: kitId ?? 0,
        nome: ultimaMovimentacaoRastreadorSelecionado.kitNome,
        descricao: undefined,
        ativo: true,
        itens: [],
      } satisfies KitEquipamento
    }
    return null
  }, [isManutencao, kits, ultimaMovimentacaoRastreadorSelecionado])

  useEffect(() => {
    if (!isTransferencia) return

    const clienteAtual = ultimaMovimentacaoTransferencia?.cliente ?? ''
    const veiculoAtual = ultimaMovimentacaoTransferencia?.veiculo ?? ''
    const placaAtual = ultimaMovimentacaoTransferencia?.placa
      ? normalizarPlaca(ultimaMovimentacaoTransferencia.placa)
      : ''

    setClienteOrigem(clienteAtual)
    setVeiculoOrigem(veiculoAtual)
    setPlacaOrigem(placaAtual)
    setVeiculoDestino(veiculoAtual)
    setPlacaDestino(placaAtual)
    setInstaladorId('')

    const origemNormalizada = clienteAtual.trim().toLocaleLowerCase('pt-BR')
    setClienteDestinoSelecionado((clienteAtualSelecionado) => {
      if (!clienteAtualSelecionado) return null
      return clienteAtualSelecionado.nome.trim().toLocaleLowerCase('pt-BR') === origemNormalizada
        ? null
        : clienteAtualSelecionado
    })
  }, [isTransferencia, ultimaMovimentacaoTransferencia])

  useEffect(() => {
    if (!isManutencao) return

    if (!rastreadorSelecionado) {
      setVeiculo('')
      setPlaca('')
      setPlacaTocada(false)
      return
    }

    const veiculoAtual = ultimaMovimentacaoRastreadorSelecionado?.veiculo ?? ''
    const placaAtual = ultimaMovimentacaoRastreadorSelecionado?.placa
      ? normalizarPlaca(ultimaMovimentacaoRastreadorSelecionado.placa)
      : ''

    setVeiculo(veiculoAtual)
    setPlaca(placaAtual)
    setPlacaTocada(false)
    setInstaladorId('')
  }, [isManutencao, rastreadorSelecionado, ultimaMovimentacaoRastreadorSelecionado])

  useEffect(() => {
    if (!isRetirada) return

    if (!rastreadorSelecionado) {
      setClienteSelecionado(null)
      setVeiculo('')
      setPlaca('')
      setPlacaTocada(false)
      return
    }

    const ultima = ultimaMovimentacaoRastreadorSelecionado
    const clienteNome = ultima?.cliente ?? ''
    if (clienteNome) {
      const clienteEncontrado = clientes.find(
        (c) => normalizarTextoComparacao(c.nome) === normalizarTextoComparacao(clienteNome),
      )
      setClienteSelecionado(clienteEncontrado ?? null)
    } else {
      setClienteSelecionado(null)
    }

    setVeiculo(ultima?.veiculo ?? '')
    setPlaca(ultima?.placa ? normalizarPlaca(ultima.placa) : '')
    setPlacaTocada(false)
    setInstaladorId('')
  }, [isRetirada, rastreadorSelecionado, ultimaMovimentacaoRastreadorSelecionado, clientes])

  const clientesDestinoTransferencia = useMemo(() => {
    const origemNormalizada = clienteOrigem.trim().toLocaleLowerCase('pt-BR')
    if (!origemNormalizada) return clientes

    return clientes.filter(
      (cliente) => cliente.nome.trim().toLocaleLowerCase('pt-BR') !== origemNormalizada,
    )
  }, [clientes, clienteOrigem])

  const carregandoDadosIniciais =
    rastreadoresCarregando || instaladoresCarregando || kitsCarregando || clientesCarregando
    || (modoEdicao && edicaoCarregando)

  // Sidebar
  const resumoCliente = isTransferencia
    ? clienteDestinoSelecionado?.nome ?? '—'
    : isManutencao
      ? clienteManutencao || '—'
      : clienteSelecionado?.nome ?? '—'
  const resumoVeiculo = (isTransferencia ? veiculoDestino : veiculo).trim() || '—'
  const resumoPlaca   = (isTransferencia ? placaDestino   : placa).trim()   || '—'
  const resumoRastreador = rastreadorSelecionado?.id ?? '—'
  const resumoTipoOperacaoNegocio = isTransferencia || isManutencao
    ? ultimaMovimentacaoRastreadorSelecionado?.tipoOperacao ?? tipoOperacaoNegocio
    : tipoOperacaoNegocio
  const resumoTipoContrato = isTransferencia || isManutencao
    ? ultimaMovimentacaoRastreadorSelecionado?.tipoContrato ?? tipoContrato
    : tipoContrato
  const resumoDuracaoMeses = isTransferencia || isManutencao
    ? String(ultimaMovimentacaoRastreadorSelecionado?.duracaoMeses ?? duracaoMeses)
    : duracaoMeses


  // ─── Handlers ─────────────────────────────────────────────────────

  function adicionarAcessorioAdicional() {
    setAcessoriosAdicionais((prev) => [
      ...prev,
      { uid: newUid(), tipo: null, opcoes: [], selecionado: null, carregando: false },
    ])
  }

  function removerAcessorioAdicional(uid: string) {
    setAcessoriosAdicionais((prev) => prev.filter((s) => s.uid !== uid))
  }

  function onTipoAdicionalChange(uid: string, tipo: TipoAcessorio | null) {
    setAcessoriosAdicionais((prev) =>
      prev.map((s) => (s.uid === uid ? { ...s, tipo, selecionado: null, opcoes: [], carregando: !!tipo } : s)),
    )
    if (!tipo) return
    listarAcessoriosPorTipo(tipo.id, { status: 'EM_ESTOQUE' })
      .then((opcoes) =>
        setAcessoriosAdicionais((prev) =>
          prev.map((s) => (s.uid === uid ? { ...s, opcoes, carregando: false } : s)),
        ),
      )
      .catch(() =>
        setAcessoriosAdicionais((prev) =>
          prev.map((s) => (s.uid === uid ? { ...s, opcoes: [], carregando: false } : s)),
        ),
      )
  }

  function onItemAdicionalChange(uid: string, item: AcessorioGenerico | null) {
    setAcessoriosAdicionais((prev) => prev.map((s) => (s.uid === uid ? { ...s, selecionado: item } : s)))
  }

  function onKitAcessorioChange(idx: number, item: AcessorioGenerico | null) {
    setKitAcessoriosSlots((prev) => {
      const next = [...prev]
      if (next[idx]) next[idx] = { ...next[idx], selecionado: item }
      return next
    })
  }

  function cancelar() { navigate('/movimentacoes') }

  async function salvar() {
    const rastreadorId = rastreadorSelecionado?.id.trim() ?? ''

    if (isManutencao && !clienteSelecionado) {
      showAlert({ type: 'warning', text: 'Selecione o cliente atual.' })
      return
    }

    if (!rastreadorId) {
      showAlert({ type: 'warning', text: 'Selecione o rastreador.' })
      return
    }

    if (isTransferencia) {
      if (!ultimaMovimentacaoTransferencia || !clienteOrigem.trim() || !veiculoOrigem.trim() || !placaOrigem.trim()) {
        showAlert({ type: 'warning', text: 'Selecione um rastreador com cliente, veículo e placa cadastrados.' })
        return
      }
      if (!clienteDestinoSelecionado) {
        showAlert({ type: 'warning', text: 'Selecione o cliente destino da transferência.' })
        return
      }
    } else if (tipoOperacao === 'RETIRADA') {
      if (!clienteSelecionado) {
        showAlert({ type: 'warning', text: 'Selecione o cliente.' })
        return
      }
    } else {
      if (isManutencao) {
        if (!ultimaMovimentacaoRastreadorSelecionado || !clienteManutencao.trim() || !veiculo.trim() || !placa.trim()) {
          showAlert({ type: 'warning', text: 'Selecione um rastreador com cliente, veículo e placa cadastrados.' })
          return
        }
      } else if (!clienteSelecionado) {
        showAlert({ type: 'warning', text: 'Selecione o cliente.' })
        return
      }
      if (!veiculo.trim()) {
        showAlert({ type: 'warning', text: 'Informe o veículo.' })
        return
      }
      if (!placa.trim()) {
        showAlert({ type: 'warning', text: 'Informe a placa.' })
        return
      }
      if (!MERCOSUL_RE.test(placa)) {
        showAlert({ type: 'warning', text: 'Placa inválida. Use o formato Mercosul (ex: ABC1D23) ou antigo (ex: ABC1234).' })
        return
      }
    }

    const exigeInstaladorSubmit = !isTransferencia && (
      isManutencao || (tipoOperacao === 'RETIRADA' ? equipamentoRecuperado : tipoOperacaoNegocio !== 'VENDIDO' || realizarInstalacao)
    )
    if (exigeInstaladorSubmit && !instaladorId) {
      showAlert({ type: 'warning', text: 'Selecione o instalador.' })
      return
    }

    if (tipoOperacao === 'RETIRADA' && equipamentoRecuperado && !isEstadoEquipamentoRetirada(estadoEquipamento)) {
      showAlert({ type: 'warning', text: 'Selecione o estado do equipamento recuperado.' })
      return
    }

    if (!isManutencao && tipoContrato === 'CUSTOMIZADO' && (!duracaoMeses || Number(duracaoMeses) <= 0)) {
      showAlert({ type: 'warning', text: 'Informe a duração do contrato em meses.' })
      return
    }

    const clientePayload = isTransferencia
      ? clienteDestinoSelecionado!.nome
      : isManutencao
        ? clienteManutencao.trim()
        : clienteSelecionado!.nome
    const veiculoPayload = isTransferencia
      ? veiculoDestino.trim()
      : tipoOperacao === 'RETIRADA'
        ? ''
        : veiculo.trim()
    const placaPayload = isTransferencia
      ? placaDestino.trim()
      : tipoOperacao === 'RETIRADA'
        ? ''
        : placa.trim()
    const tipoOperacaoPayload = isTransferencia || isManutencao
      ? ultimaMovimentacaoRastreadorSelecionado!.tipoOperacao
      : tipoOperacaoNegocio
    const kitIdPayload = isTransferencia || isManutencao
      ? ultimaMovimentacaoRastreadorSelecionado!.kitId ?? null
      : kitSelecionado?.id ?? null
    const tipoContratoPayload = isTransferencia || isManutencao
      ? ultimaMovimentacaoRastreadorSelecionado!.tipoContrato ?? tipoContrato
      : tipoContrato
    const duracaoMesesPayload = isTransferencia || isManutencao
      ? ultimaMovimentacaoRastreadorSelecionado!.duracaoMeses ?? 12
      : tipoContrato === 'CUSTOMIZADO' ? Number(duracaoMeses) : 12

    const detalhesTransferencia = isTransferencia
      ? `Transferência - Origem: ${clienteOrigem.trim()}, ${veiculoOrigem.trim()}, ${placaOrigem.trim()} | Destino: ${clienteDestinoSelecionado!.nome}, ${veiculoDestino.trim()}, ${placaDestino.trim()}.`
      : ''

    const acessoriosKitStr = tipoOperacao === 'INSTALACAO'
      ? kitAcessoriosSlots
          .filter((s) => s.selecionado)
          .map((s) => `${s.kitItem.nomeExibicao}: ${s.selecionado!.identificador || s.selecionado!.nome}`)
      : []
    const acessoriosAdicionaisStr = tipoOperacao === 'INSTALACAO'
      ? acessoriosAdicionais
          .filter((s) => s.selecionado && s.tipo)
          .map((s) => `${s.tipo!.nome}: ${s.selecionado!.identificador || s.selecionado!.nome}`)
      : []
    const todosAcessorios = [...acessoriosKitStr, ...acessoriosAdicionaisStr]
    const resumoAcessorios =
      todosAcessorios.length > 0 ? `Acessórios utilizados: ${todosAcessorios.join('; ')}.` : ''

    const observacoesPayload =
      [detalhesTransferencia, resumoAcessorios].filter(Boolean).join('\n') || null

    const acessoriosDevolvidosJson = tipoOperacao === 'RETIRADA' && equipamentoRecuperado && acessoriosRastreador.length > 0
      ? JSON.stringify(
          acessoriosRastreador
            .filter((a) => acessoriosDevolvidos.has(a.id))
            .map((a) => String(a.id))
        )
      : null

    const acessoriosIdsPayload =
      tipoOperacao === 'INSTALACAO'
        ? (() => {
            const selecionados = [
              ...kitAcessoriosSlots.filter((s) => s.selecionado).map((s) => s.selecionado!.id),
              ...acessoriosAdicionais.filter((s) => s.selecionado).map((s) => s.selecionado!.id),
            ]
            if (selecionados.length > 0) return selecionados
            if (modoEdicao) return acessoriosEdicaoIds
            return undefined
          })()
        : undefined

    setSalvando(true)
    try {
      const payload = {
        rastreadorId,
        tipoOperacao: tipoOperacaoPayload,
        evento: tipoOperacao,
        cliente: clientePayload,
        veiculo: veiculoPayload,
        placa: placaPayload,
        ...(exigeInstaladorSubmit && !isTransferencia ? { instaladorId } : {}),
        kitId: kitIdPayload,
        responsavel: displayName,
        observacoes: observacoesPayload,
        tipoContrato: tipoContratoPayload,
        duracaoMeses: duracaoMesesPayload,
        ...(acessoriosIdsPayload !== undefined ? { acessoriosIds: acessoriosIdsPayload } : {}),
        ...(tipoOperacao === 'RETIRADA' && {
          equipamentoRecuperado,
          estadoEquipamento: equipamentoRecuperado
            ? estadoEquipamento.trim()
            : (clienteResponsabilizado ? 'DANIFICADO' : null),
          acessoriosDevolvidos: acessoriosDevolvidosJson,
          agendamentoId: agendamentoRetiradaId,
        }),
      }

      if (modoEdicao && movimentacaoEdicaoId != null) {
        await atualizarMovimentacao(movimentacaoEdicaoId, payload)
        showAlert({ type: 'success', text: 'Movimentação atualizada com sucesso!', toast: true })
      } else {
        await criarMovimentacao(payload)
        showAlert({ type: 'success', text: 'Movimentação registrada com sucesso!', toast: true })
      }
      navigate('/movimentacoes')
    } catch (error) {
      const mensagemBackend = extrairMensagemErroApi(error)
      showAlert({
        type: 'error',
        text: mensagemBackend ?? 'Erro ao salvar movimentação. Verifique os dados e tente novamente.',
      })
    } finally {
      setSalvando(false)
    }
  }

  // ─── Render ───────────────────────────────────────────────────────

  return (
    <div className="mov-page nova-mov">
      <LoadingRipple
        active={carregandoDadosIniciais}
        message={modoEdicao ? 'Carregando movimentação...' : 'Carregando nova movimentação...'}
      />

      <header className="nova-mov__page-head">
        <button
          type="button"
          className="nova-mov__back"
          onClick={() => navigate(modoEdicao ? '/movimentacoes' : '/movimentacoes')}
        >
          <ArrowBack sx={{ fontSize: 14 }} aria-hidden />
          Voltar
        </button>
        <h1 className="mov-page__title">
          {modoEdicao ? `Editar Movimentação — ${movimentacao.titulo}` : `Nova Movimentação — ${movimentacao.titulo}`}
        </h1>
        <p className="mov-page__subtitle">
          {modoEdicao
            ? 'Altere os dados da movimentação. O status do rastreador e vínculos serão recalculados automaticamente.'
            : movimentacao.subtituloPagina}
        </p>
      </header>

      <div className="mov-page__panel-reveal nova-mov__layout">
        <div className="nova-mov__form-main">
        <div className="nova-mov__form-stack">

          {/* ── Tipo de operação ────────────────────────────────── */}
          <section className="nova-mov__section" aria-labelledby="nm-sec-tipo">
            <header className="nova-mov__section-head">
              <h2 id="nm-sec-tipo" className="nova-mov__section-title">Tipo de operação</h2>
              <p className="nova-mov__section-hint">
                Selecione a modalidade e o tipo de operação realizada
              </p>
            </header>
            <div className="nova-mov__section-body">

            {modoEdicao ? (
              <div className="nova-mov__info-box">
                <Info size={16} aria-hidden />
                <p>
                  <strong>Registro fixo:</strong> rastreador <strong>{rastreadorSelecionado?.id ?? '—'}</strong>,
                  evento <strong>{movimentacao.titulo}</strong> e modalidade{' '}
                  <strong>{tipoOperacaoNegocio === 'VENDIDO' ? 'Venda' : 'Comodato'}</strong> não podem ser alterados na edição.
                </p>
              </div>
            ) : (
              <>
            <div className="nova-mov__field nova-mov__field--block">
              <label className="nova-mov__label">
                Modalidade <span className="nova-mov__req">*</span>
              </label>
              <div className="nova-mov__segmented" role="group" aria-label="Modalidade">
                <button
                  type="button"
                  className={`nova-mov__seg-btn${tipoOperacaoNegocio === 'COMODATO' ? ' nova-mov__seg-btn--active' : ''}`}
                  onClick={() => setTipoOperacaoNegocio('COMODATO')}
                >
                  Comodato
                </button>
                <button
                  type="button"
                  className={`nova-mov__seg-btn${tipoOperacaoNegocio === 'VENDIDO' ? ' nova-mov__seg-btn--active' : ''}`}
                  onClick={() => { setTipoOperacaoNegocio('VENDIDO'); setTipoOperacao('INSTALACAO') }}
                >
                  Venda
                </button>
              </div>
            </div>

            {tipoOperacaoNegocio === 'VENDIDO' && (
              <div className="nova-mov__field nova-mov__field--block">
                <FormControl className="nova-mov__radio-block">
                  <FormLabel className="nova-mov__mui-label">
                    Será realizada a instalação?
                  </FormLabel>
                  <RadioGroup
                    value={realizarInstalacao ? 'sim' : 'nao'}
                    onChange={(e) => setRealizarInstalacao(e.target.value === 'sim')}
                    row
                  >
                    <FormControlLabel value="sim" control={<Radio size="small" className="nova-mov__radio" />} label={<span className="nova-mov__radio-label">Sim</span>} />
                    <FormControlLabel value="nao" control={<Radio size="small" className="nova-mov__radio" />} label={<span className="nova-mov__radio-label">Não</span>} />
                  </RadioGroup>
                </FormControl>
              </div>
            )}

            {(tipoOperacaoNegocio !== 'VENDIDO' || realizarInstalacao) && (
              <TipoOperacaoMovimentacaoCards
                value={tipoOperacao}
                onChange={setTipoOperacao}
                opcoes={
                  tipoOperacaoNegocio === 'VENDIDO'
                    ? OPCOES_TIPO_OPERACAO_MOVIMENTACAO.filter((o) => o.valor === 'INSTALACAO')
                    : undefined
                }
              />
            )}
            </>
            )}
            </div>
          </section>

          {/* ── Rastreador para retirada (antes dos dados) ─────── */}
          {isRetirada && (
            <section className="nova-mov__section" aria-labelledby="nm-sec-rastreador-retirada">
              <header className="nova-mov__section-head">
                <h2 id="nm-sec-rastreador-retirada" className="nova-mov__section-title">Rastreador a ser retirado</h2>
                <p className="nova-mov__section-hint">
                  Selecione o rastreador que será retirado. Apenas rastreadores com status <strong>Aguardando Retirada</strong> ou <strong>Retirada Agendada</strong> aparecem aqui.
                </p>
              </header>
              <div className="nova-mov__section-body">
                <div className="nova-mov__field">
                  <label htmlFor="nm-rastreador-retirada" className="nova-mov__label">
                    Rastreador aguardando retirada <span className="nova-mov__req">*</span>
                  </label>
                  <Autocomplete<RastreadorRequest>
                    id="nm-rastreador-retirada"
                    options={rastreadoresParaRetirada}
                    value={rastreadorSelecionado}
                    onChange={(_, v) => setRastreadorSelecionado(v)}
                    getOptionLabel={(r) => r.id}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    loading={rastreadoresCarregando}
                    loadingText="Carregando rastreadores..."
                    size="small"
                    fullWidth
                    autoHighlight
                    disabled={modoEdicao}
                    noOptionsText={
                      rastreadoresCarregando
                        ? 'Carregando...'
                        : rastreadoresParaRetirada.length === 0
                          ? 'Nenhum rastreador aguardando retirada'
                          : 'Nenhum resultado'
                    }
                    renderOption={(props, r) => {
                      const { key, ...rest } = props
                      const statusLabel = r.status === 'RETIRADA_AGENDADA' ? 'Retirada Agendada' : 'Aguardando Retirada'
                      return (
                        <li key={key} {...rest}>
                          <div>
                            <div className="nova-mov__search-item-title">{r.id}</div>
                            <div className="nova-mov__search-item-meta">{r.marca} {r.modelo}</div>
                            <div className={r.status === 'RETIRADA_AGENDADA' ? 'nova-mov__search-item-status--ok' : 'nova-mov__search-item-status--warn'}>{statusLabel}</div>
                          </div>
                        </li>
                      )
                    }}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Digite para buscar o rastreador..." sx={acSx} />
                    )}
                    slotProps={{ paper: paperSx }}
                  />
                </div>
              </div>
            </section>
          )}

          {/* ── Retirada: detalhes (antes dos dados) ─────────────── */}
          {tipoOperacao === 'RETIRADA' && (
            <section className="nova-mov__section" aria-labelledby="nm-sec-retirada">
              <header className="nova-mov__section-head">
                <h2 id="nm-sec-retirada" className="nova-mov__section-title">Detalhes da retirada</h2>
                <p className="nova-mov__section-hint">
                  Informe o resultado da retirada e o estado em que o equipamento foi encontrado
                </p>
              </header>
              <div className="nova-mov__section-body">
                {agendamentoRetiradaCarregado && (
                  <div className="nova-mov__retirada-aviso">
                    <Info size={15} aria-hidden />
                    Dados do agendamento de retirada carregados automaticamente.
                  </div>
                )}

                <div className="nova-mov__field nova-mov__field--block">
                  <FormControl className="nova-mov__radio-block">
                    <FormLabel className="nova-mov__mui-label">
                      Equipamento recuperado? <span className="nova-mov__req">*</span>
                    </FormLabel>
                    <RadioGroup
                      value={equipamentoRecuperado ? 'sim' : 'nao'}
                      onChange={(e) => {
                        const recuperado = e.target.value === 'sim'
                        setEquipamentoRecuperado(recuperado)
                        if (recuperado) {
                          setClienteResponsabilizado(false)
                          if (!isEstadoEquipamentoRetirada(estadoEquipamento)) {
                            setEstadoEquipamento('BOM_ESTADO')
                          }
                        } else {
                          setInstaladorId('')
                          setClienteResponsabilizado(false)
                        }
                      }}
                      row
                    >
                      <FormControlLabel
                        value="sim"
                        control={<Radio size="small" className="nova-mov__radio" />}
                        label={<span className="nova-mov__radio-label">Sim — recuperado</span>}
                      />
                      <FormControlLabel
                        value="nao"
                        control={<Radio size="small" className="nova-mov__radio" />}
                        label={<span className="nova-mov__radio-label">Não — não recuperado</span>}
                      />
                    </RadioGroup>
                  </FormControl>
                </div>

                {!equipamentoRecuperado && (
                  <div className="nova-mov__field nova-mov__field--block">
                    <FormControl className="nova-mov__radio-block">
                      <FormLabel className="nova-mov__mui-label">
                        Responsabilizar cliente pelo equipamento não recuperado?
                      </FormLabel>
                      <RadioGroup
                        value={clienteResponsabilizado ? 'sim' : 'nao'}
                        onChange={(e) => setClienteResponsabilizado(e.target.value === 'sim')}
                        row
                      >
                        <FormControlLabel
                          value="sim"
                          control={<Radio size="small" className="nova-mov__radio" />}
                          label={<span className="nova-mov__radio-label">Sim — cliente responsabilizado</span>}
                        />
                        <FormControlLabel
                          value="nao"
                          control={<Radio size="small" className="nova-mov__radio" />}
                          label={<span className="nova-mov__radio-label">Não — apenas registrar como não recuperado</span>}
                        />
                      </RadioGroup>
                    </FormControl>
                  </div>
                )}

                {equipamentoRecuperado && (
                  <div className="nova-mov__field">
                    <label htmlFor="nm-estado-eq" className="nova-mov__label">
                      Estado do equipamento <span className="nova-mov__req">*</span>
                    </label>
                    <AppSelect
                      id="nm-estado-eq"
                      value={estadoEquipamento}
                      onChange={(v) => {
                        if (isEstadoEquipamentoRetirada(v)) setEstadoEquipamento(v)
                      }}
                      options={ESTADOS_EQUIPAMENTO_RETIRADA}
                      placeholder="Selecione o estado"
                      sx={{ width: '100%', maxWidth: 480 }}
                    />
                  </div>
                )}

                {equipamentoRecuperado && acessoriosRastreador.length > 0 && (
                  <div className="nova-mov__field nova-mov__field--block nova-mov__field--acessorios-devolvidos">
                    <label className="nova-mov__label">Acessórios devolvidos</label>
                    <p className="nova-mov__field-hint">
                      Marque os acessórios que foram retornados fisicamente junto ao rastreador
                    </p>
                    <div className="nova-mov__acessorios-checklist">
                      {acessoriosRastreador.map((acessorio) => {
                        const marcado = acessoriosDevolvidos.has(acessorio.id)
                        const label = [acessorio.tipo, acessorio.nome, acessorio.identificador]
                          .filter(Boolean)
                          .join(' — ')
                        return (
                          <label
                            key={acessorio.id}
                            className={`nova-mov__acessorio-check-item${marcado ? ' nova-mov__acessorio-check-item--checked' : ''}`}
                          >
                            <input
                              type="checkbox"
                              className="nova-mov__acessorio-check-input"
                              checked={marcado}
                              onChange={() => {
                                setAcessoriosDevolvidos((prev) => {
                                  const next = new Set(prev)
                                  if (next.has(acessorio.id)) next.delete(acessorio.id)
                                  else next.add(acessorio.id)
                                  return next
                                })
                              }}
                            />
                            <span className="nova-mov__acessorio-check-text">
                              {label || `Acessório #${acessorio.id}`}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── Dados da movimentação ────────────────────────────── */}
          <section className="nova-mov__section" aria-labelledby="nm-sec-dados">
            <header className="nova-mov__section-head">
              <h2 id="nm-sec-dados" className="nova-mov__section-title">Dados da movimentação</h2>
              <p className="nova-mov__section-hint">
                {isTransferencia
                  ? 'Informe os dados de origem e destino da transferência'
                  : isRetirada
                    ? equipamentoRecuperado
                      ? 'Confirme os dados vinculados ao rastreador e selecione o instalador responsável'
                      : 'Confirme os dados vinculados ao rastreador'
                    : isManutencao
                      ? 'Selecione o cliente e o rastreador para carregar os dados do veículo'
                      : 'Selecione o cliente e informe os dados do veículo'}
              </p>
            </header>
            <div className="nova-mov__section-body">
            <div className="nova-mov__fields-grid nova-mov__fields-grid--dados">
              <div className="nova-mov__fields-col">

                {isTransferencia ? (
                  <>
                    {/* Rastreador fica aqui para transferência */}
                    <div className="nova-mov__field">
                      <label className="nova-mov__label">
                        Rastreador <span className="nova-mov__req">*</span>
                      </label>
                      <Autocomplete<RastreadorRequest>
                        options={rastreadoresOpcoesTransferencia}
                        value={rastreadorSelecionado}
                        onChange={(_, v) => setRastreadorSelecionado(v)}
                        getOptionLabel={(r) => r.id}
                        isOptionEqualToValue={(a, b) => a.id === b.id}
                        loading={rastreadoresCarregando}
                        loadingText="Carregando rastreadores..."
                        size="small"
                        fullWidth
                        autoHighlight
                        noOptionsText={
                          rastreadoresCarregando
                            ? 'Carregando...'
                            : rastreadoresOpcoesTransferencia.length === 0
                              ? 'Nenhum rastreador instalado em campo'
                              : 'Nenhum rastreador encontrado'
                        }
                        renderOption={(props, r) => {
                          const { key, ...rest } = props
                          return (
                            <li key={key} {...rest}>
                              <div>
                                <div className="nova-mov__search-item-title">{r.id}</div>
                                <div className="nova-mov__search-item-meta">{r.marca} {r.modelo}</div>
                              </div>
                            </li>
                          )
                        }}
                        renderInput={(params) => (
                          <TextField {...params} placeholder="Pesquise o rastreador..." sx={acSx} />
                        )}
                        slotProps={{ paper: paperSx }}
                      />
                    </div>

                    <div className="nova-mov__transfer-group">
                      <p className="nova-mov__transfer-group-title">Origem</p>
                      <div className="nova-mov__field">
                        <label htmlFor="nm-cli-origem" className="nova-mov__label">
                          Cliente atual <span className="nova-mov__req">*</span>
                        </label>
                        <input id="nm-cli-origem" type="text" className="nova-mov__input" placeholder="Selecione o rastreador..." value={clienteOrigem} disabled readOnly />
                      </div>
                      <div className="nova-mov__veiculo-placa-row">
                        <div className="nova-mov__field">
                          <label htmlFor="nm-vei-origem" className="nova-mov__label">Veículo <span className="nova-mov__req">*</span></label>
                          <input id="nm-vei-origem" type="text" className="nova-mov__input" placeholder="Selecione o rastreador..." value={veiculoOrigem} disabled readOnly />
                        </div>
                        <div className="nova-mov__field">
                          <label htmlFor="nm-pla-origem" className="nova-mov__label">Placa <span className="nova-mov__req">*</span></label>
                          <input id="nm-pla-origem" type="text" className="nova-mov__input nova-mov__input--placa" placeholder="ABC1D23" value={placaOrigem} disabled readOnly maxLength={7} />
                        </div>
                      </div>
                    </div>

                    <div className="nova-mov__transfer-group nova-mov__transfer-group--destino">
                      <p className="nova-mov__transfer-group-title">Destino</p>
                      <div className="nova-mov__field">
                        <label htmlFor="nm-cli-destino" className="nova-mov__label">Novo cliente <span className="nova-mov__req">*</span></label>
                        <Autocomplete<ICliente>
                          id="nm-cli-destino"
                          options={clientesDestinoTransferencia}
                          value={clienteDestinoSelecionado}
                          onChange={(_, v) => setClienteDestinoSelecionado(v)}
                          getOptionLabel={(c) => c.nome}
                          isOptionEqualToValue={(a, b) => a.id === b.id}
                          loading={clientesCarregando}
                          loadingText="Carregando clientes..."
                          size="small"
                          fullWidth
                          autoHighlight
                          disabled={!rastreadorSelecionado || clientesCarregando}
                          noOptionsText={
                            clientesCarregando
                              ? 'Carregando...'
                              : !clienteOrigem
                                ? 'Selecione o rastreador de origem'
                                : 'Nenhum cliente disponível'
                          }
                          renderOption={(props, c) => {
                            const { key, ...rest } = props
                            return (
                              <li key={key} {...rest}>
                                <div>
                                  <div className="nova-mov__search-item-title">{c.nome}</div>
                                  <div className="nova-mov__search-item-meta">{c.cpfCnpj}</div>
                                </div>
                              </li>
                            )
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder={!rastreadorSelecionado ? 'Selecione o rastreador primeiro...' : 'Digite para buscar cliente...'}
                              sx={acSx}
                            />
                          )}
                          slotProps={{ paper: paperSx }}
                        />
                      </div>
                      <div className="nova-mov__veiculo-placa-row">
                        <div className="nova-mov__field">
                          <label htmlFor="nm-vei-destino" className="nova-mov__label">Veículo <span className="nova-mov__req">*</span></label>
                          <input id="nm-vei-destino" type="text" className="nova-mov__input" placeholder="Selecione o rastreador..." value={veiculoDestino} disabled readOnly />
                        </div>
                        <div className="nova-mov__field">
                          <label htmlFor="nm-pla-destino" className="nova-mov__label">Placa <span className="nova-mov__req">*</span></label>
                          <input id="nm-pla-destino" type="text" className="nova-mov__input nova-mov__input--placa" placeholder="ABC1D23" value={placaDestino} disabled readOnly maxLength={7} />
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {isRetirada ? (
                      <>
                        <div className="nova-mov__field">
                          <label htmlFor="nm-cliente-retirada" className="nova-mov__label">
                            Cliente <span className="nova-mov__req">*</span>
                          </label>
                          <input
                            id="nm-cliente-retirada"
                            type="text"
                            className="nova-mov__input"
                            value={clienteSelecionado?.nome ?? ''}
                            placeholder="Selecione o rastreador..."
                            disabled
                            readOnly
                          />
                        </div>
                        <div className="nova-mov__veiculo-placa-row">
                          <div className="nova-mov__field">
                            <label htmlFor="nm-veiculo-retirada" className="nova-mov__label">
                              Veículo <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-veiculo-retirada"
                              type="text"
                              className="nova-mov__input"
                              value={veiculo}
                              placeholder="Selecione o rastreador..."
                              disabled
                              readOnly
                            />
                          </div>
                          <div className="nova-mov__field">
                            <label htmlFor="nm-placa-retirada" className="nova-mov__label">
                              Placa <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-placa-retirada"
                              type="text"
                              className="nova-mov__input nova-mov__input--placa"
                              value={placa}
                              placeholder="Selecione o rastreador..."
                              disabled
                              readOnly
                              maxLength={7}
                            />
                          </div>
                        </div>
                      </>
                    ) : isManutencao ? (
                      <>
                        <div className="nova-mov__field">
                          <label htmlFor="nm-cliente" className="nova-mov__label">
                            Cliente atual <span className="nova-mov__req">*</span>
                          </label>
                          <Autocomplete<ICliente>
                            id="nm-cliente"
                            options={clientes}
                            value={clienteSelecionado}
                            onChange={(_, v) => {
                              setClienteSelecionado(v)
                              setRastreadorSelecionado(null)
                            }}
                            getOptionLabel={(c) => c.nome}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            loading={clientesCarregando}
                            loadingText="Carregando clientes..."
                            size="small"
                            fullWidth
                            autoHighlight
                            noOptionsText={clientesCarregando ? 'Carregando...' : 'Nenhum cliente encontrado'}
                            renderOption={(props, c) => {
                              const { key, ...rest } = props
                              return (
                                <li key={key} {...rest}>
                                  <div>
                                    <div className="nova-mov__search-item-title">{c.nome}</div>
                                    <div className="nova-mov__search-item-meta">{c.cpfCnpj}</div>
                                  </div>
                                </li>
                              )
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                placeholder={clientesCarregando ? 'Carregando clientes...' : 'Digite para buscar cliente...'}
                                sx={acSx}
                              />
                            )}
                            slotProps={{ paper: paperSx }}
                          />
                        </div>

                        <div className="nova-mov__field">
                          <label htmlFor="nm-rastreador-manutencao" className="nova-mov__label">
                            Rastreador do cliente <span className="nova-mov__req">*</span>
                          </label>
                          <p className="nova-mov__field-hint">
                            {clienteSelecionado
                              ? `${rastreadoresFiltrados.length} rastreador(es) encontrado(s) para ${clienteSelecionado.nome}.`
                              : 'Selecione o cliente atual para listar os rastreadores vinculados.'}
                          </p>
                          <Autocomplete<RastreadorRequest>
                            id="nm-rastreador-manutencao"
                            options={rastreadoresFiltrados}
                            value={rastreadorSelecionado}
                            onChange={(_, v) => setRastreadorSelecionado(v)}
                            getOptionLabel={(r) => r.id}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            loading={rastreadoresCarregando}
                            loadingText="Carregando rastreadores..."
                            size="small"
                            fullWidth
                            autoHighlight
                            disabled={modoEdicao || !clienteSelecionado}
                            noOptionsText={
                              rastreadoresCarregando
                                ? 'Carregando...'
                                : !clienteSelecionado
                                  ? 'Selecione o cliente atual primeiro'
                                  : 'Nenhum rastreador encontrado para este cliente'
                            }
                            renderOption={(props, r) => {
                              const { key, ...rest } = props
                              return (
                                <li key={key} {...rest}>
                                  <div>
                                    <div className="nova-mov__search-item-title">{r.id}</div>
                                    <div className="nova-mov__search-item-meta">{r.marca} {r.modelo}</div>
                                  </div>
                                </li>
                              )
                            }}
                            renderInput={(params) => (
                              <TextField {...params} placeholder="Digite para buscar o rastreador..." sx={acSx} />
                            )}
                            slotProps={{ paper: paperSx }}
                          />
                        </div>

                        {rastreadorSelecionado && (
                          <div className="nova-mov__kit-composicao">
                            <div className="nova-mov__kit-composicao-header">
                              <span className="nova-mov__kit-name">Dados vinculados ao rastreador</span>
                            </div>
                            <div className="nova-mov__kit-composicao-itens">
                              <span className="nova-mov__kit-composicao-item">
                                Kit: {kitManutencao?.nome ?? '—'}
                              </span>
                              <span className="nova-mov__kit-composicao-item">
                                Equipamentos: {kitManutencao ? formatarComposicaoKit(kitManutencao.itens) : '—'}
                              </span>
                            </div>
                            <div className="nova-mov__adc-lista">
                              {acessoriosRastreador.length > 0 ? (
                                acessoriosRastreador.map((acessorio) => {
                                  const label = [
                                    acessorio.tipo,
                                    acessorio.nome,
                                    acessorio.identificador,
                                  ].filter(Boolean).join(' — ')
                                  return (
                                    <span key={acessorio.id} className="nova-mov__adc-chip">
                                      <Check size={11} strokeWidth={3} aria-hidden />
                                      {label || `Acessório #${acessorio.id}`}
                                    </span>
                                  )
                                })
                              ) : (
                                <span className="nova-mov__kit-hint">Nenhum acessório vinculado ao rastreador.</span>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="nova-mov__veiculo-placa-row">
                          <div className="nova-mov__field">
                            <label htmlFor="nm-veiculo" className="nova-mov__label">
                              Veículo <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-veiculo"
                              type="text"
                              className="nova-mov__input"
                              placeholder="Selecione o rastreador..."
                              value={veiculo}
                              disabled
                              readOnly
                            />
                          </div>
                          <div className="nova-mov__field">
                            <label htmlFor="nm-placa" className="nova-mov__label">
                              Placa <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-placa"
                              type="text"
                              className="nova-mov__input nova-mov__input--placa"
                              placeholder="Selecione o rastreador..."
                              value={placa}
                              disabled
                              readOnly
                              maxLength={7}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="nova-mov__field">
                          <label htmlFor="nm-cliente" className="nova-mov__label">
                            Cliente <span className="nova-mov__req">*</span>
                          </label>
                          <Autocomplete<ICliente>
                            id="nm-cliente"
                            options={clientes}
                            value={clienteSelecionado}
                            onChange={(_, v) => setClienteSelecionado(v)}
                            getOptionLabel={(c) => c.nome}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            loading={clientesCarregando}
                            loadingText="Carregando clientes..."
                            size="small"
                            fullWidth
                            autoHighlight
                            noOptionsText={clientesCarregando ? 'Carregando...' : 'Nenhum cliente encontrado'}
                            renderOption={(props, c) => {
                              const { key, ...rest } = props
                              return (
                                <li key={key} {...rest}>
                                  <div>
                                    <div className="nova-mov__search-item-title">{c.nome}</div>
                                    <div className="nova-mov__search-item-meta">{c.cpfCnpj}</div>
                                  </div>
                                </li>
                              )
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                placeholder={clientesCarregando ? 'Carregando clientes...' : 'Digite para buscar cliente...'}
                                sx={acSx}
                              />
                            )}
                            slotProps={{ paper: paperSx }}
                          />
                        </div>

                        <div className="nova-mov__veiculo-placa-row">
                          <div className="nova-mov__field">
                            <label htmlFor="nm-veiculo" className="nova-mov__label">
                              Veículo <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-veiculo"
                              type="text"
                              className="nova-mov__input"
                              placeholder="Ex: Hilux, Volvo FH 540..."
                              value={veiculo}
                              onChange={(e) => setVeiculo(e.target.value)}
                            />
                          </div>
                          <div className="nova-mov__field">
                            <label htmlFor="nm-placa" className="nova-mov__label">
                              Placa <span className="nova-mov__req">*</span>
                            </label>
                            <input
                              id="nm-placa"
                              type="text"
                              className="nova-mov__input nova-mov__input--placa"
                              placeholder="ABC1D23"
                              value={placa}
                              onChange={(e) => { setPlaca(normalizarPlaca(e.target.value)); setPlacaTocada(true) }}
                              onBlur={() => setPlacaTocada(true)}
                              maxLength={7}
                            />
                            {placaTocada && placa.length > 0 && !placaOk && (
                              <span className="nova-mov__placa-hint nova-mov__placa-hint--invalid">
                                Formato inválido — use Mercosul (ABC1D23) ou antigo (ABC1234)
                              </span>
                            )}
                            {placaTocada && placa.length > 0 && placaOk && (
                              <span className="nova-mov__placa-hint nova-mov__placa-hint--ok">
                                Placa válida ✓
                              </span>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="nova-mov__fields-col">
                {/* Responsável */}
                <div className="nova-mov__field">
                  <label htmlFor="nm-responsavel" className="nova-mov__label">Responsável pela operação</label>
                  <input id="nm-responsavel" type="text" className="nova-mov__input" value={responsavelLinha} disabled readOnly />
                </div>

                {/* Instalador */}
                {exigeInstalador && (
                  <div className="nova-mov__field">
                    <label htmlFor="nm-instalador" className="nova-mov__label">
                      Instalador <span className="nova-mov__req">*</span>
                    </label>
                    <Autocomplete<IInstalador>
                      id="nm-instalador"
                      options={instaladores}
                      value={instaladorSelecionado ?? null}
                      onChange={(_, v) => setInstaladorId(v?.id ?? '')}
                      getOptionLabel={(i) => i.nomeCompleto}
                      isOptionEqualToValue={(a, b) => a.id === b.id}
                      loading={instaladoresCarregando}
                      loadingText="Carregando instaladores..."
                      size="small"
                      fullWidth
                      autoHighlight
                      disabled={instaladoresCarregando}
                      noOptionsText={instaladoresCarregando ? 'Carregando...' : instaladores.length === 0 ? 'Nenhum instalador ativo' : 'Nenhum resultado'}
                      renderInput={(params) => (
                        <TextField {...params} placeholder={instaladoresCarregando ? 'Carregando...' : 'Pesquise o instalador...'} sx={acSx} />
                      )}
                      slotProps={{ paper: paperSx }}
                    />
                  </div>
                )}

                {/* Caixas de valor */}
                {mostrarCaixaValor && exigeInstalador && instaladorSelecionado != null && (
                  <div className="nova-mov__field">
                    <div className="nova-mov__valor-box">
                      <div className="nova-mov__valor-box-label">{labelValorPorTipo(tipoOperacao)}</div>
                      <div className="nova-mov__valor-box-value">{formatBRL(valorInstaladorPorTipo(tipoOperacao, instaladorSelecionado) ?? 0)}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            </div>
          </section>

          {/* ── Kit e equipamentos (instalação) ───────────────── */}
          {tipoOperacao === 'INSTALACAO' && (
            <section className="nova-mov__section" aria-labelledby="nm-sec-kit">
              <header className="nova-mov__section-head">
                <h2 id="nm-sec-kit" className="nova-mov__section-title">Kit e equipamentos</h2>
                <p className="nova-mov__section-hint">
                  Selecione o kit — o rastreador e os acessórios de estoque serão carregados automaticamente.
                </p>
              </header>
              <div className="nova-mov__section-body">

              <div className="nova-mov__field">
                  <label htmlFor="nm-kit" className="nova-mov__label">
                    Kit <span className="nova-mov__section-opt">(opcional)</span>
                  </label>
                  <Autocomplete<KitEquipamento>
                    id="nm-kit"
                    options={kits}
                    value={kitSelecionado}
                    onChange={(_, v) => setKitSelecionado(v)}
                    getOptionLabel={(k) => k.nome}
                    filterOptions={(options, { inputValue }) => {
                      const q = inputValue.trim().toLowerCase()
                      if (!q) return options
                      return options.filter(
                        (k) =>
                          k.nome.toLowerCase().includes(q) ||
                          (k.descricao?.toLowerCase().includes(q) ?? false) ||
                          k.itens.some((i) => i.nomeExibicao.toLowerCase().includes(q)),
                      )
                    }}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    loading={kitsCarregando}
                    loadingText="Carregando kits..."
                    size="small"
                    fullWidth
                    autoHighlight
                    clearOnEscape
                    disabled={kitsCarregando}
                    noOptionsText={kitsCarregando ? 'Carregando...' : 'Nenhum kit ativo cadastrado'}
                    renderOption={(props, k) => {
                      const { key, ...rest } = props
                      return (
                        <li key={key} {...rest}>
                          <div>
                            <div className="nova-mov__search-item-title">{k.nome}</div>
                            {k.descricao && <div className="nova-mov__kit-option-desc">{k.descricao}</div>}
                            <div className="nova-mov__kit-option-itens">{formatarComposicaoKit(k.itens)}</div>
                          </div>
                        </li>
                      )
                    }}
                    renderInput={(params) => (
                      <TextField {...params} placeholder={kitsCarregando ? 'Carregando kits...' : 'Selecione ou pesquise um kit...'} sx={acSx} />
                    )}
                    slotProps={{ paper: paperSx }}
                  />
                </div>

              {kitSelecionado && (
                <div className="nova-mov__kit-composicao">
                  <div className="nova-mov__kit-composicao-header">
                    <span className="nova-mov__kit-name">{kitSelecionado.nome}</span>
                  </div>
                  <div className="nova-mov__kit-composicao-itens">
                    {kitSelecionado.itens.map((item, i) => (
                      <span key={i} className="nova-mov__kit-composicao-item">
                        {item.nomeExibicao}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="nova-mov__field nova-mov__field--spaced-top">
                <label htmlFor="nm-rastreador" className="nova-mov__label">
                  Rastreador em estoque <span className="nova-mov__req">*</span>
                </label>
                <p className="nova-mov__rastreador-filtro-hint">
                  Apenas rastreadores disponíveis em estoque podem ser instalados.
                  {rastreadorKitItem && (
                    <>
                      {' '}Modelo do kit: <strong>{rastreadorKitItem.nomeExibicao}</strong>
                    </>
                  )}
                  {rastreadoresFiltrados.length > 0 &&
                    ` — ${rastreadoresFiltrados.length} unidade(s) disponível(is)`}
                </p>
                <Autocomplete<RastreadorRequest>
                  id="nm-rastreador"
                  options={rastreadoresFiltrados}
                  value={rastreadorSelecionado}
                  onChange={(_, v) => setRastreadorSelecionado(v)}
                  getOptionLabel={(r) => r.id}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  loading={rastreadoresCarregando}
                  loadingText="Carregando rastreadores..."
                  size="small"
                  fullWidth
                  autoHighlight
                  disabled={modoEdicao}
                  noOptionsText={
                    rastreadoresCarregando
                      ? 'Carregando...'
                      : itensRastreadorKit.length > 0
                        ? 'Nenhum rastreador em estoque compatível com o modelo do kit'
                        : 'Nenhum rastreador em estoque disponível'
                  }
                  renderOption={(props, r) => {
                    const { key, ...rest } = props
                    return (
                      <li key={key} {...rest}>
                        <div>
                          <div className="nova-mov__search-item-title">{r.id}</div>
                          <div className="nova-mov__search-item-meta">{r.marca} {r.modelo}</div>
                        </div>
                      </li>
                    )
                  }}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Digite para buscar o rastreador..." sx={acSx} />
                  )}
                  slotProps={{ paper: paperSx }}
                />
              </div>

              {kitAcessoriosSlots.length > 0 && (
                <div className="nova-mov__kit-slots">
                  <p className="nova-mov__kit-hint nova-mov__kit-hint--slots">
                    Selecione os itens de estoque para cada acessório incluso no kit:
                  </p>
                  {kitAcessoriosSlots.map((slot, idx) => (
                    <div key={`slot-${kitSelecionado?.id}-${idx}`} className="nova-mov__kit-slot">
                      <label className="nova-mov__label">
                        {slot.kitItem.nomeExibicao} <span className="nova-mov__req">*</span>
                      </label>
                      <Autocomplete<AcessorioGenerico>
                        options={slot.opcoes}
                        value={slot.selecionado}
                        onChange={(_, v) => onKitAcessorioChange(idx, v)}
                        getOptionLabel={(a) => a.identificador ? `${a.nome} — ${a.identificador}` : a.nome}
                        isOptionEqualToValue={(a, b) => a.id === b.id}
                        loading={slot.carregando}
                        loadingText="Carregando itens do estoque..."
                        size="small"
                        fullWidth
                        autoHighlight
                        noOptionsText={slot.carregando ? 'Carregando...' : 'Nenhum item disponível no estoque'}
                        renderOption={(props, a) => {
                          const { key, ...rest } = props
                          return (
                            <li key={key} {...rest}>
                              <div>
                                <div className="nova-mov__search-item-title">{a.nome}</div>
                                {a.identificador && <div className="nova-mov__search-item-meta">ID: {a.identificador}</div>}
                                {(a.marca || a.modelo) && <div className="nova-mov__search-item-meta nova-mov__search-item-meta--lighter">{[a.marca, a.modelo].filter(Boolean).join(' ')}</div>}
                              </div>
                            </li>
                          )
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            placeholder={slot.carregando ? 'Carregando...' : `Buscar ${slot.kitItem.nomeExibicao.toLowerCase()}...`}
                            sx={acSx}
                          />
                        )}
                        slotProps={{ paper: paperSx }}
                      />
                    </div>
                  ))}
                </div>
              )}
              </div>
            </section>
          )}

          {/* ── Acessórios adicionais ───────────────────────────── */}
          {!isTransferencia && tipoOperacao !== 'RETIRADA' && !isManutencao && (
            <section className="nova-mov__section" aria-labelledby="nm-sec-adicionais">
              <header className="nova-mov__section-head">
                <h2 id="nm-sec-adicionais" className="nova-mov__section-title">
                  Acessórios adicionais
                  <span className="nova-mov__section-opt"> (opcional)</span>
                </h2>
                <p className="nova-mov__section-hint">
                  Adicione acessórios extras que não fazem parte do kit mas serão utilizados nesta movimentação.
                </p>
              </header>
              <div className="nova-mov__section-body nova-mov__section-body--adc">

              <div className="nova-mov__adc-slots">
                {acessoriosAdicionais.map((slot) => (
                  <div key={slot.uid} className="nova-mov__adc-row">
                    <div className="nova-mov__adc-tipo">
                      <Autocomplete<TipoAcessorio>
                        options={tiposAcessorio}
                        value={slot.tipo}
                        onChange={(_, v) => onTipoAdicionalChange(slot.uid, v)}
                        getOptionLabel={(t) => t.nome}
                        isOptionEqualToValue={(a, b) => a.id === b.id}
                        size="small"
                        fullWidth
                        autoHighlight
                        noOptionsText="Nenhum tipo disponível"
                        renderInput={(params) => (
                          <TextField {...params} placeholder="Tipo de acessório..." sx={acSx} />
                        )}
                        slotProps={{ paper: paperSx }}
                      />
                    </div>
                    <div className="nova-mov__adc-item">
                      <Autocomplete<AcessorioGenerico>
                        options={slot.opcoes}
                        value={slot.selecionado}
                        onChange={(_, v) => onItemAdicionalChange(slot.uid, v)}
                        getOptionLabel={(a) => a.identificador ? `${a.nome} — ${a.identificador}` : a.nome}
                        isOptionEqualToValue={(a, b) => a.id === b.id}
                        loading={slot.carregando}
                        disabled={!slot.tipo || slot.carregando}
                        size="small"
                        fullWidth
                        autoHighlight
                        noOptionsText={slot.carregando ? 'Carregando...' : 'Nenhum item no estoque'}
                        renderOption={(props, a) => {
                          const { key, ...rest } = props
                          return (
                            <li key={key} {...rest}>
                              <div>
                                <div className="nova-mov__search-item-title">{a.nome}</div>
                                {a.identificador && <div className="nova-mov__search-item-meta">ID: {a.identificador}</div>}
                              </div>
                            </li>
                          )
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            placeholder={!slot.tipo ? 'Selecione o tipo primeiro...' : slot.carregando ? 'Carregando...' : 'Selecionar item...'}
                            sx={acSx}
                          />
                        )}
                        slotProps={{ paper: paperSx }}
                      />
                    </div>
                    <button
                      type="button"
                      className="nova-mov__adc-remove"
                      onClick={() => removerAcessorioAdicional(slot.uid)}
                      title="Remover"
                      aria-label="Remover acessório"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {acessoriosAdicionais.some((s) => s.selecionado) && (
                <div className="nova-mov__adc-lista">
                  {acessoriosAdicionais
                    .filter((s) => s.selecionado)
                    .map((s) => (
                      <span key={s.uid} className="nova-mov__adc-chip">
                        <Check size={11} strokeWidth={3} aria-hidden />
                        {s.tipo?.nome} — {s.selecionado!.identificador || s.selecionado!.nome}
                      </span>
                    ))}
                </div>
              )}

              <button type="button" className="nova-mov__adc-adicionar" onClick={adicionarAcessorioAdicional}>
                <Plus size={14} aria-hidden />
                Adicionar acessório extra
              </button>
              </div>
            </section>
          )}

          {/* ── Tipo de contrato (apenas instalação) ── */}
          {tipoOperacao === 'INSTALACAO' && (
          <section className="nova-mov__section nova-mov__section--last" aria-labelledby="nm-sec-contrato">
            <header className="nova-mov__section-head">
              <h2 id="nm-sec-contrato" className="nova-mov__section-title">Tipo de contrato</h2>
            </header>
            <div className="nova-mov__section-body">

            {tipoOperacaoNegocio === 'VENDIDO' ? (
              <div className="nova-mov__sem-contrato">
                <Info size={16} aria-hidden />
                <p>
                  Movimentações do tipo <strong>Venda não geram contrato</strong>. O equipamento é transferido ao cliente sem vínculo de serviço recorrente.
                </p>
              </div>
            ) : (
              <>
                <div className="nova-mov__field">
                  <FormControl className="nova-mov__radio-block">
                    <RadioGroup
                      value={tipoContrato}
                      onChange={(e) => setTipoContrato(e.target.value as TipoContratoMovimentacao)}
                      row
                      className="nova-mov__contrato-radios"
                    >
                      <FormControlLabel value="PADRAO" control={<Radio size="small" className="nova-mov__radio" />} label={<span className="nova-mov__radio-label">Padrão (12 meses)</span>} />
                      <FormControlLabel value="CUSTOMIZADO" control={<Radio size="small" className="nova-mov__radio" />} label={<span className="nova-mov__radio-label">Tempo específico</span>} />
                    </RadioGroup>
                  </FormControl>
                </div>
                {tipoContrato === 'CUSTOMIZADO' && (
                  <div className="nova-mov__field nova-mov__field--duracao">
                    <label htmlFor="nm-duracao" className="nova-mov__label">Duração (meses) <span className="nova-mov__req">*</span></label>
                    <input id="nm-duracao" type="number" min={1} max={120} className="nova-mov__input" placeholder="Ex: 24" value={duracaoMeses} onChange={(e) => setDuracaoMeses(e.target.value)} />
                  </div>
                )}
              </>
            )}
            </div>
          </section>
          )}

        </div>

          <footer className="nova-mov__footer">
            <button type="button" className="nova-mov__btn-cancel" onClick={cancelar} disabled={salvando}>
              Cancelar
            </button>
            <button type="button" className="nova-mov__btn-save" onClick={salvar} disabled={salvando}>
              <Calendar size={16} aria-hidden />
              {salvando
                ? 'Salvando...'
                : modoEdicao
                  ? 'Salvar alterações'
                  : 'Salvar movimentação'}
            </button>
          </footer>
        </div>

        {/* ── Sidebar resumo ────────────────────────────────────────── */}
        <aside className="nova-mov__sidebar" aria-label="Resumo da movimentação">
          <h2 className="nova-mov__sidebar-title">Resumo da movimentação</h2>
          <span className={`mov-page__badge nova-mov__sidebar-badge ${movimentacao.badgeClass}`}>
            {movimentacao.titulo}
          </span>

          <ul className="nova-mov__resumo-list">
            {[
              ...(isTransferencia
                ? [
                    { label: 'Rastreador',      value: resumoRastreador },
                    { label: 'Cliente origem',   value: clienteOrigem.trim() || '—' },
                    { label: 'Veículo origem',   value: veiculoOrigem.trim() || '—' },
                    { label: 'Placa origem',     value: placaOrigem.trim() || '—' },
                    { label: 'Cliente destino',  value: resumoCliente },
                    { label: 'Veículo',  value: resumoVeiculo },
                    { label: 'Placa',    value: resumoPlaca },
                  ]
                : [
                    { label: 'Cliente',      value: resumoCliente },
                    { label: 'Veículo',      value: resumoVeiculo },
                    { label: 'Placa',        value: resumoPlaca },
                    { label: 'Kit',          value: isManutencao ? kitManutencao?.nome ?? '—' : kitSelecionado?.nome ?? '—' },
                    { label: 'Rastreador',   value: resumoRastreador },
                  ]
              ),
              ...(!isTransferencia && exigeInstalador
                ? [{ label: 'Instalador', value: instaladorSelecionado?.nomeCompleto ?? '—' }]
                : []),
              ...(tipoOperacao !== 'RETIRADA'
                ? [
                    { label: 'Modalidade', value: resumoTipoOperacaoNegocio === 'COMODATO' ? 'Comodato' : 'Venda' },
                    {
                      label: 'Contrato',
                      value: formatarTipoContrato(resumoTipoContrato, resumoDuracaoMeses),
                    },
                  ]
                : []),
            ].map(({ label, value }) => (
              <li key={label} className="nova-mov__resumo-item">
                <span className="nova-mov__resumo-label">{label}</span>
                <span className={`nova-mov__resumo-value${value === '—' ? ' nova-mov__resumo-dash' : ''}`}>
                  {value}
                </span>
              </li>
            ))}
          </ul>

          {/* Acessórios do kit selecionados */}
          {kitAcessoriosSlots.some((s) => s.selecionado) && (
            <>
              <div className="nova-mov__sidebar-divider" />
              <div className="nova-mov__sidebar-valor-label">Acessórios do kit</div>
              <div className="nova-mov__adc-lista nova-mov__adc-lista--sidebar">
                {kitAcessoriosSlots
                  .filter((s) => s.selecionado)
                  .map((s, i) => (
                    <span key={i} className="nova-mov__adc-chip">
                      <Check size={11} strokeWidth={3} aria-hidden />
                      {s.selecionado!.nome || s.selecionado!.identificador}
                    </span>
                  ))}
              </div>
            </>
          )}

          {/* Acessórios adicionais selecionados */}
          {acessoriosAdicionais.some((s) => s.selecionado) && (
            <>
              <div className="nova-mov__sidebar-divider" />
              <div className="nova-mov__sidebar-valor-label">Acessórios adicionais</div>
              <div className="nova-mov__adc-lista nova-mov__adc-lista--sidebar">
                {acessoriosAdicionais
                  .filter((s) => s.selecionado)
                  .map((s) => (
                    <span key={s.uid} className="nova-mov__adc-chip">
                      <Check size={11} strokeWidth={3} aria-hidden />
                      {s.tipo?.nome} — {s.selecionado!.identificador || s.selecionado!.nome}
                    </span>
                  ))}
              </div>
            </>
          )}

          {/* Valor da operação */}
          {mostrarCaixaValor && exigeInstalador && (
            <>
              <div className="nova-mov__sidebar-divider" />
              <div className="nova-mov__sidebar-valor-label">{labelValorPorTipo(tipoOperacao)}</div>
              <div className="nova-mov__sidebar-valor">{formatBRL(valorInstaladorPorTipo(tipoOperacao, instaladorSelecionado) ?? 0)}</div>
            </>
          )}

          <div className="nova-mov__info-box">
            <Info size={16} aria-hidden />
            <p>
              <strong>Importante:</strong>{' '}
              {modoEdicao
                ? 'Ao salvar, o sistema recalcula o status do rastreador, acessórios vinculados e demais efeitos operacionais.'
                : tipoOperacao === 'INSTALACAO'
                  ? 'Após salvar, você poderá agendar esta instalação no calendário de movimentações.'
                  : 'Após salvar, você poderá agendar esta operação no calendário de movimentações.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
