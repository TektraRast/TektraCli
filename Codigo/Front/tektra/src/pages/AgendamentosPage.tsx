import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import Zoom from '@mui/material/Zoom'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import dayjs, { type Dayjs } from 'dayjs'
import {
  Bell,
  CalendarPlus,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  PackageSearch,
  UserRound,
  Wrench,
} from 'lucide-react'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import showAlert from '../components/ShowAlert/showAlert'
import {
  atualizarAgendamento,
  atualizarStatusAgendamento,
  buscarAgendamento,
  criarAgendamento,
  listarAgendamentos,
  type AgendamentoRequest,
  type AgendamentoResponse,
} from '../services/agendamentosApi'
import {
  listarKitsEquipamento,
  listarOpcoesRastreadoresEquipamento,
  type EquipamentoOpcao,
} from '../services/equipamentosApi'
import { listarAcessoriosPorTipo, listarTiposAcessorio } from '../services/acessoriosApi'
import {
  listarAcessoriosRastreador,
  listarRastreadores,
  type AcessorioDetalhe,
  type RastreadorRequest,
} from '../services/rastreadoresApi'
import { listarMovimentacoes } from '../services/movimentacoesApi'
import { formatarErroRequisicao } from '../services/api'
import {
  montarMapaUltimaMovimentacaoPorRastreador,
  montarPendenciasAgendamentoInstalacao,
  rastreadorDisponivelParaInstalacao,
  rastreadorEmCampo,
} from '../utils/rastreadorOperacao'
import { rastreadorAtendeKit } from '../utils/kitRastreador'
import { listarClientesAtivos } from '../services/clientesApi'
import { listarInstaladoresAtivos } from '../services/instaladoresApi'
import type { AcessorioGenerico, TipoAcessorio } from '../types/acessorios'
import type { ICliente } from '../types/clientes'
import type { KitEquipamento, KitItem } from '../types/equipamentos'
import type { IInstalador } from '../types/instaladores'
import './styles/AgendamentosPage.css'

type TipoAgendamento = 'instalacao' | 'retirada' | 'manutencao'

type StatusAgendamento = 'AGENDADO' | 'CONCLUIDO' | 'CANCELADO'

type VisualizacaoAgenda = 'semana' | 'dia' | 'mes'

type Agendamento = {
  id: number
  data: string
  inicio: string
  fim: string
  tipo: TipoAgendamento
  status: StatusAgendamento
  cliente: string
  equipamentoId: string
  equipamento: string
  rastreadorId: string | null
  acessorioId: number | null
  acessorioIds: number[]
  kitId: number | null
  instaladorId: string
  instalador: string
  cidadeInstalador: string
  observacoes: string
}

type FormSnapshot = {
  instaladorId: string
  equipamentoId: string
  cliente: string
  tipoSelecionado: TipoAgendamento
  dataAgendamento: string
  horarioAgendamento: string
  observacoes: string
  kitSelecao: KitSelecaoAgendamento
}

type KitSelecaoAgendamento = {
  kitId: number | null
  rastreadorId: string
  acessoriosPorTipo: Record<string, number[]>
}

type DiaCalendario = {
  key: string
  label: string
  numero: string
  date: Dayjs
}

type CelulaMes = {
  key: string
  date: Dayjs
  inMonth: boolean
}

const labelsDiaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const AGENDA_START_HOUR = 7
const AGENDA_END_HOUR = 20
const AGENDA_VISIBLE_HOURS = AGENDA_END_HOUR - AGENDA_START_HOUR + 1
const horarios = Array.from({ length: AGENDA_VISIBLE_HOURS }, (_, index) => {
  const hora = AGENDA_START_HOUR + index
  return `${String(hora).padStart(2, '0')}:00`
})

const tipoMeta: Record<TipoAgendamento, { label: string; icon: typeof PackageSearch }> = {
  instalacao: { label: 'Instalação', icon: PackageSearch },
  retirada: { label: 'Retirada', icon: UserRound },
  manutencao: { label: 'Manutenção', icon: Wrench },
}

const CALENDAR_MINUTE_HEIGHT = 1.4
const CALENDAR_START_HOUR = AGENDA_START_HOUR
const CALENDAR_TOTAL_MINUTES = AGENDA_VISIBLE_HOURS * 60

function inicioDaSemana(data: Dayjs) {
  return data.startOf('day').subtract(data.day(), 'day')
}

function formatarMesCurto(data: Dayjs) {
  const mes = data.format('MMM').replace('.', '')
  return mes.charAt(0).toUpperCase() + mes.slice(1)
}

function montarDiasTempo(dataReferencia: Dayjs, visualizacao: VisualizacaoAgenda): DiaCalendario[] {
  if (visualizacao === 'dia') {
    return [{
      key: dataReferencia.format('YYYY-MM-DD'),
      label: labelsDiaSemana[dataReferencia.day()],
      numero: dataReferencia.format('DD'),
      date: dataReferencia,
    }]
  }

  const inicio = inicioDaSemana(dataReferencia)
  return Array.from({ length: 7 }, (_, index) => {
    const date = inicio.add(index, 'day')
    return {
      key: date.format('YYYY-MM-DD'),
      label: labelsDiaSemana[date.day()],
      numero: date.format('DD'),
      date,
    }
  })
}

function montarGradeMes(dataReferencia: Dayjs): CelulaMes[] {
  const inicioMes = dataReferencia.startOf('month')
  const fimMes = dataReferencia.endOf('month')
  const inicioGrade = inicioDaSemana(inicioMes)
  const fimGrade = inicioDaSemana(fimMes).add(6, 'day')
  const celulas: CelulaMes[] = []
  let cursor = inicioGrade

  while (cursor.isBefore(fimGrade) || cursor.isSame(fimGrade, 'day')) {
    celulas.push({
      key: cursor.format('YYYY-MM-DD'),
      date: cursor,
      inMonth: cursor.month() === dataReferencia.month(),
    })
    cursor = cursor.add(1, 'day')
  }

  return celulas
}

function filtrarAgendamentos(
  lista: Agendamento[],
  dataReferencia: Dayjs,
  visualizacao: VisualizacaoAgenda,
) {
  if (visualizacao === 'dia') {
    const data = dataReferencia.format('YYYY-MM-DD')
    return lista.filter((item) => item.data === data)
  }

  if (visualizacao === 'semana') {
    const inicio = inicioDaSemana(dataReferencia)
    const fim = inicio.add(6, 'day')
    return lista.filter((item) => {
      const dataItem = dayjs(item.data)
      return !dataItem.isBefore(inicio, 'day') && !dataItem.isAfter(fim, 'day')
    })
  }

  const inicio = dataReferencia.startOf('month')
  const fim = dataReferencia.endOf('month')
  return lista.filter((item) => {
    const dataItem = dayjs(item.data)
    return !dataItem.isBefore(inicio, 'day') && !dataItem.isAfter(fim, 'day')
  })
}

function formatarPeriodo(data: Dayjs, visualizacao: VisualizacaoAgenda) {
  if (visualizacao === 'dia') {
    return data.format('DD [de] MMM [de] YYYY')
  }

  if (visualizacao === 'mes') {
    return data.format('MMMM [de] YYYY')
  }

  const inicio = inicioDaSemana(data)
  const fim = inicio.add(6, 'day')
  return `${inicio.format('DD')} - ${fim.format('DD')} de ${formatarMesCurto(fim)} de ${fim.format('YYYY')}`
}

function unidadePeriodo(visualizacao: VisualizacaoAgenda): 'day' | 'week' | 'month' {
  if (visualizacao === 'dia') return 'day'
  if (visualizacao === 'semana') return 'week'
  return 'month'
}

function calcularPosicao(inicio: string, fim: string) {
  const { inicioTotal, fimTotal } = normalizarIntervalo(inicio, fim)
  const inicioVisivel = Math.max(0, inicioTotal - CALENDAR_START_HOUR * 60)
  const duracao = fimTotal - inicioTotal
  const fimVisivel = Math.min(CALENDAR_TOTAL_MINUTES, inicioVisivel + duracao)
  const duracaoVisivel = Math.max(30, fimVisivel - inicioVisivel)

  return {
    top: `calc(${inicioVisivel * CALENDAR_MINUTE_HEIGHT}px + 0.3rem)`,
    height: `calc(${duracaoVisivel * CALENDAR_MINUTE_HEIGHT}px - 0.55rem)`,
  }
}

function minutosDoHorario(horario: string) {
  const [hora, minuto] = horario.split(':').map(Number)
  return hora * 60 + minuto
}

function faixaHorarioDoAgendamento(item: Agendamento) {
  const horaInicio = Math.floor(minutosDoHorario(item.inicio) / 60)
  const horaFim = horaInicio + 1
  const inicio = `${String(horaInicio).padStart(2, '0')}:00`
  const fim = `${String(horaFim).padStart(2, '0')}:00`

  return {
    key: `${item.data}-${inicio}`,
    inicio,
    fim,
    label: `${inicio} - ${fim}`,
  }
}

function normalizarIntervalo(inicio: string, fim: string) {
  const inicioTotal = minutosDoHorario(inicio)
  const fimBase = minutosDoHorario(fim)
  const fimTotal = fimBase > inicioTotal ? fimBase : fimBase + 24 * 60

  return { inicioTotal, fimTotal }
}

function calcularEstiloEvento(item: Agendamento): CSSProperties {
  return calcularPosicao(item.inicio, item.fim)
}

function calcularEstiloGrupoEventos(item: Agendamento): CSSProperties {
  const faixa = faixaHorarioDoAgendamento(item)
  const inicioVisivel = Math.max(0, minutosDoHorario(faixa.inicio) - CALENDAR_START_HOUR * 60)
  const meioDaFaixa = inicioVisivel + 30

  return {
    top: `calc(${meioDaFaixa * CALENDAR_MINUTE_HEIGHT}px + 0.3rem)`,
    height: '2.5rem',
    transform: 'translateY(-50%) scale(var(--agenda-event-scale, 1))',
  }
}

function agruparAgendamentosPorHorario(items: Agendamento[]) {
  const gruposPorFaixa = new Map<string, Agendamento[]>()

  items.forEach((item) => {
    const grupo = gruposPorFaixa.get(faixaHorarioDoAgendamento(item).key) ?? []
    grupo.push(item)
    gruposPorFaixa.set(faixaHorarioDoAgendamento(item).key, grupo)
  })

  return Array.from(gruposPorFaixa.values())
    .map((grupo) => [...grupo].sort((a, b) => minutosDoHorario(a.inicio) - minutosDoHorario(b.inicio) || a.id - b.id))
    .sort((a, b) => minutosDoHorario(faixaHorarioDoAgendamento(a[0]).inicio) - minutosDoHorario(faixaHorarioDoAgendamento(b[0]).inicio))
}

function normalizarTipoAgendamento(tipo?: string | null): TipoAgendamento {
  const normalizado = (tipo ?? '').trim().toLowerCase()
  if (normalizado === 'retirada' || normalizado === 'manutencao') return normalizado
  return 'instalacao'
}

function horarioFimPadrao(data: string, inicio: string) {
  return dayjs(`${data}T${inicio}`).add(1, 'hour').format('HH:mm')
}

function formatarDataHoraCalendarioUrl(data: string, horario: string) {
  return dayjs(`${data}T${horario}`).format('YYYYMMDDTHHmmss')
}

function formatarCidadeInstalador(cidade?: string | null, estado?: string | null) {
  const cidadeNormalizada = cidade?.trim()
  const estadoNormalizado = estado?.trim()
  if (cidadeNormalizada && estadoNormalizado) return `${cidadeNormalizada} - ${estadoNormalizado}`
  return cidadeNormalizada || estadoNormalizado || ''
}

function resolverCidadeAgendamento(item: Agendamento, instaladores: IInstalador[]) {
  const instalador = instaladores.find((opcao) => opcao.id === item.instaladorId)
  const cidadeCompleta = formatarCidadeInstalador(instalador?.cidade, instalador?.estado)
  return cidadeCompleta || item.cidadeInstalador
}

function tituloEventoCalendario(item: Agendamento, cidadeAgendamento: string, cancelado = false) {
  return [
    `${item.inicio} - ${item.fim}`,
    item.equipamento,
    item.instalador,
    cidadeAgendamento,
    cancelado ? 'Cancelado' : '',
  ].filter(Boolean).join(' · ')
}

function criarDescricaoCalendario(item: Agendamento) {
  return [
    `Cliente: ${item.cliente}`,
    `Equipamento: ${item.equipamento}`,
    `Instalador: ${item.instalador}`,
    item.cidadeInstalador ? `Cidade: ${item.cidadeInstalador}` : '',
    item.observacoes ? `Observações: ${item.observacoes}` : '',
  ].filter(Boolean).join('\n')
}

function criarUrlGoogleCalendario(item: Agendamento) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${tipoMeta[item.tipo].label} - ${item.cliente}`,
    dates: `${formatarDataHoraCalendarioUrl(item.data, item.inicio)}/${formatarDataHoraCalendarioUrl(item.data, item.fim)}`,
    details: criarDescricaoCalendario(item),
    ctz: 'America/Sao_Paulo',
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

function abrirAgendamentoNoCalendario(item: Agendamento) {
  window.open(criarUrlGoogleCalendario(item), '_blank', 'noopener,noreferrer')
}

function criarEquipamentoKey(tipo: string | null | undefined, value: string | number | null | undefined) {
  return value != null ? `${tipo ?? 'Outros'}:${value}` : ''
}

function normalizarTipoEquipamento(tipo: string | null | undefined) {
  const normalizado = normalizarBusca(tipo)
  if (normalizado.includes('kit')) return 'Kits'
  if (normalizado.includes('rastreador')) return 'Rastreadores'
  if (normalizado.includes('acessorio')) return 'Acessórios'
  return tipo?.trim() || 'Outros'
}

function criarEquipamentoOpcaoEdicao(
  item: Agendamento | null,
  equipamentoKey: string,
  kits: KitEquipamento[],
): EquipamentoOpcao | null {
  const separatorIndex = equipamentoKey.indexOf(':')
  if (separatorIndex < 0) return null

  const tipo = normalizarTipoEquipamento(equipamentoKey.slice(0, separatorIndex))
  const value = equipamentoKey.slice(separatorIndex + 1)
  if (!value) return null

  const kit = tipo === 'Kits'
    ? kits.find((opcao) => String(opcao.id) === value) ?? null
    : null

  return {
    tipo,
    value,
    label: kit?.nome || item?.equipamento || (tipo === 'Kits' ? `Kit ${value}` : `Equipamento ${value}`),
  }
}

function normalizarBusca(value: string | null | undefined) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function labelRastreador(rastreador: RastreadorRequest) {
  const marca = rastreador.marca?.trim() || 'Sem marca'
  const modelo = rastreador.modelo?.trim() || 'Sem modelo'
  return `${marca} ${modelo} - ${rastreador.id}`
}

function labelAcessorioDetalhe(acessorio: AcessorioDetalhe) {
  const categoria = acessorio.categoria?.trim().toUpperCase()
  if (categoria === 'CHIP') {
    const partes = [acessorio.operadora, acessorio.iccid, acessorio.numeroTelefone].filter(Boolean)
    return partes.join(' — ') || 'Chip'
  }

  const partes = [acessorio.tipo, acessorio.nome, acessorio.identificador].filter(Boolean)
  return partes.join(' — ') || `Acessório ${acessorio.id}`
}

function rastreadorAtendePattern(rastreador: RastreadorRequest, itens: KitItem[]) {
  return rastreadorAtendeKit(rastreador, itens)
}

function labelAcessorio(acessorio: AcessorioGenerico) {
  const nome = acessorio.nome.trim()
  const identificador = acessorio.identificador.trim()
  const tipo = acessorio.tipo.trim()
  const nomeNaoSeAplica = normalizarBusca(nome) === 'nao se aplica'

  if (nomeNaoSeAplica && tipo && identificador) return `${tipo} - ${identificador}`
  if (nomeNaoSeAplica) return tipo || identificador || `Acessório ${acessorio.id}`
  if (nome && identificador) return `${nome} - ${identificador}`
  return nome || identificador || `Acessório ${acessorio.id}`
}

function criarKitSelecaoInicial(kitId: number | null): KitSelecaoAgendamento {
  return {
    kitId,
    rastreadorId: '',
    acessoriosPorTipo: {},
  }
}

function criarSnapshotFormulario(snapshot: FormSnapshot): FormSnapshot {
  return {
    ...snapshot,
    kitSelecao: {
      kitId: snapshot.kitSelecao.kitId,
      rastreadorId: snapshot.kitSelecao.rastreadorId,
      acessoriosPorTipo: { ...snapshot.kitSelecao.acessoriosPorTipo },
    },
  }
}

function normalizarStatusAgendamento(status: string | null | undefined): StatusAgendamento {
  const valor = status?.trim().toUpperCase()
  if (valor === 'CONCLUIDO' || valor === 'CANCELADO') return valor
  return 'AGENDADO'
}

function tipoAcessorioEstaAtivo(tipos: TipoAcessorio[], referenciaId: string) {
  const tipoId = Number(referenciaId)
  if (!Number.isFinite(tipoId)) return false
  if (tipos.length === 0) return true
  return tipos.some((tipo) => tipo.id === tipoId && tipo.ativo)
}

function agendamentoTemMultiplosEquipamentos(response: AgendamentoResponse) {
  const acessoriosKit = response.acessorioIds ?? []
  const totalEquipamentos =
    (response.rastreadorId ? 1 : 0)
    + (response.acessorioId != null ? 1 : 0)
    + acessoriosKit.length

  return totalEquipamentos > 1
}

function mapearAgendamentoResponse(response: AgendamentoResponse): Agendamento {
  const inicio = response.horarioInicio
  const fim = horarioFimPadrao(response.dataAgendamento, inicio)
  const equipamentoTipo = response.kitId != null || agendamentoTemMultiplosEquipamentos(response)
    ? 'Kits'
    : normalizarTipoEquipamento(response.equipamentoTipo ?? (response.rastreadorId ? 'Rastreadores' : 'Acessórios'))
  const equipamentoValue = equipamentoTipo === 'Kits'
    ? response.kitId
    : equipamentoTipo === 'Rastreadores'
      ? response.rastreadorId
      : response.acessorioId

  return {
    id: response.id,
    data: response.dataAgendamento,
    inicio,
    fim,
    tipo: normalizarTipoAgendamento(response.tipoAgendamento),
    status: normalizarStatusAgendamento(response.status),
    cliente: response.cliente,
    equipamentoId: criarEquipamentoKey(equipamentoTipo, equipamentoValue),
    equipamento: response.equipamentoNome ?? String(equipamentoValue ?? ''),
    rastreadorId: response.rastreadorId,
    acessorioId: response.acessorioId,
    acessorioIds: response.acessorioIds ?? [],
    kitId: response.kitId,
    instaladorId: response.instaladorId,
    instalador: response.instaladorNome ?? 'Instalador não informado',
    cidadeInstalador: response.instaladorCidade?.trim() ?? '',
    observacoes: response.observacoes ?? '',
  }
}

export function AgendamentosPage() {
  const [visualizacao, setVisualizacao] = useState<'semana' | 'dia' | 'mes'>('semana')
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoAgendamento>('instalacao')
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([])
  const [agendamentosCarregando, setAgendamentosCarregando] = useState(true)
  const [instaladorId, setInstaladorId] = useState('')
  const [instaladores, setInstaladores] = useState<IInstalador[]>([])
  const [instaladoresCarregando, setInstaladoresCarregando] = useState(true)
  const [equipamentoId, setEquipamentoId] = useState('')
  const [equipamentos, setEquipamentos] = useState<EquipamentoOpcao[]>([])
  const [equipamentosCarregando, setEquipamentosCarregando] = useState(true)
  const [kits, setKits] = useState<KitEquipamento[]>([])
  const [tiposAcessorio, setTiposAcessorio] = useState<TipoAcessorio[]>([])
  const [rastreadores, setRastreadores] = useState<RastreadorRequest[]>([])
  const [itensVinculadosPorRastreador, setItensVinculadosPorRastreador] = useState<Record<string, AcessorioDetalhe[]>>({})
  const [itensVinculadosCarregando, setItensVinculadosCarregando] = useState(false)
  const [rastreadorInstalacaoEmFoco, setRastreadorInstalacaoEmFoco] = useState<string | null>(null)
  const [ultimaMovPorRastreador, setUltimaMovPorRastreador] = useState<
    ReturnType<typeof montarMapaUltimaMovimentacaoPorRastreador>
  >({})
  const [kitSelecao, setKitSelecao] = useState<KitSelecaoAgendamento>(() => criarKitSelecaoInicial(null))
  const [kitModalAberto, setKitModalAberto] = useState(false)
  const [acessoriosKitPorTipo, setAcessoriosKitPorTipo] = useState<Record<string, AcessorioGenerico[]>>({})
  const [acessoriosKitCarregando, setAcessoriosKitCarregando] = useState(false)
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState<Agendamento | null>(null)
  const [cliente, setCliente] = useState('')
  const [clientes, setClientes] = useState<ICliente[]>([])
  const [clientesCarregando, setClientesCarregando] = useState(true)
  const [observacoes, setObservacoes] = useState('')
  const [horarioAtual, setHorarioAtual] = useState(() => new Date())
  const [dataReferencia, setDataReferencia] = useState(() => dayjs())
  const [dataAgendamento, setDataAgendamento] = useState<Dayjs | null>(() => dayjs())
  const [horarioAgendamento, setHorarioAgendamento] = useState<Dayjs | null>(null)
  const [eventosAgrupadosModal, setEventosAgrupadosModal] = useState<Agendamento[]>([])
  const [periodoAnchorEl, setPeriodoAnchorEl] = useState<HTMLButtonElement | null>(null)
  const [salvandoAgendamento, setSalvandoAgendamento] = useState(false)
  const [ultimoAgendamentoSalvo, setUltimoAgendamentoSalvo] = useState<Agendamento | null>(null)
  const [modoEdicao, setModoEdicao] = useState(false)
  const [snapshotOriginal, setSnapshotOriginal] = useState<FormSnapshot | null>(null)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setHorarioAtual(new Date())
    }, 60_000)

    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    let cancelled = false

    listarAgendamentos()
      .then((lista) => {
        if (cancelled) return
        setAgendamentos(lista.map(mapearAgendamentoResponse))
      })
      .catch(() => {
        if (cancelled) return
        setAgendamentos([])
        showAlert({
          type: 'error',
          text: 'Não foi possível carregar os agendamentos.',
          toast: true,
        })
      })
      .finally(() => {
        if (!cancelled) setAgendamentosCarregando(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    listarClientesAtivos()
      .then((lista) => {
        if (cancelled) return

        const ordenados = [...lista].sort((a, b) =>
          a.nome.localeCompare(b.nome, 'pt-BR'),
        )
        setClientes(ordenados)
      })
      .catch(() => {
        if (cancelled) return
        setClientes([])
        showAlert({
          type: 'error',
          text: 'Não foi possível carregar os clientes.',
          toast: true,
        })
      })
      .finally(() => {
        if (!cancelled) setClientesCarregando(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    listarInstaladoresAtivos()
      .then((lista) => {
        if (cancelled) return

        const ordenados = [...lista].sort((a, b) =>
          a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR'),
        )
        setInstaladores(ordenados)
      })
      .catch(() => {
        if (cancelled) return
        setInstaladores([])
        showAlert({
          type: 'error',
          text: 'Não foi possível carregar os instaladores.',
          toast: true,
        })
      })
      .finally(() => {
        if (!cancelled) setInstaladoresCarregando(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function carregarEquipamentos() {
      try {
        const [opcoesResult, kitsResult, rastreadoresResult, tiposResult] = await Promise.allSettled([
          listarOpcoesRastreadoresEquipamento(),
          listarKitsEquipamento(),
          listarRastreadores(),
          listarTiposAcessorio(),
        ])

        if (cancelled) return

        const erros: string[] = []

        if (opcoesResult.status === 'fulfilled') {
          setEquipamentos(opcoesResult.value)
        } else {
          setEquipamentos([])
          erros.push(formatarErroRequisicao(opcoesResult.reason, 'opções de equipamento'))
        }

        if (kitsResult.status === 'fulfilled') {
          setKits(kitsResult.value)
        } else {
          setKits([])
          erros.push(formatarErroRequisicao(kitsResult.reason, 'kits'))
        }

        if (rastreadoresResult.status === 'fulfilled') {
          setRastreadores(rastreadoresResult.value)
        } else {
          setRastreadores([])
          erros.push(formatarErroRequisicao(rastreadoresResult.reason, 'rastreadores'))
        }

        if (tiposResult.status === 'fulfilled') {
          setTiposAcessorio(tiposResult.value)
        } else {
          setTiposAcessorio([])
          erros.push(formatarErroRequisicao(tiposResult.reason, 'tipos de acessório'))
        }

        try {
          const movimentacoes = await listarMovimentacoes()
          if (cancelled) return
          setUltimaMovPorRastreador(montarMapaUltimaMovimentacaoPorRastreador(movimentacoes))
        } catch (error) {
          if (cancelled) return
          setUltimaMovPorRastreador({})
          erros.push(formatarErroRequisicao(error, 'movimentações'))
        }

        if (cancelled) return

        const rastreadoresOk = rastreadoresResult.status === 'fulfilled'
        if (!rastreadoresOk) {
          showAlert({
            type: 'error',
            text: `Não foi possível carregar os equipamentos: ${[...new Set(erros)].join('; ')}`,
            toast: true,
          })
        } else if (erros.length > 0) {
          showAlert({
            type: 'warning',
            text: `Formulário carregado parcialmente: ${[...new Set(erros)].join('; ')}`,
            toast: true,
          })
        }
      } finally {
        if (!cancelled) setEquipamentosCarregando(false)
      }
    }

    void carregarEquipamentos()

    return () => {
      cancelled = true
    }
  }, [])

  const minutosHorarioAtual =
    (horarioAtual.getHours() - CALENDAR_START_HOUR) * 60 + horarioAtual.getMinutes()
  const mostrarHorarioAtual =
    minutosHorarioAtual >= 0 && minutosHorarioAtual <= CALENDAR_TOTAL_MINUTES
  const horarioAtualLabel = horarioAtual.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const hoje = dayjs()
  const dataMinimaAgendamento = hoje.subtract(7, 'day').startOf('day')
  const diasTempo = useMemo(
    () => montarDiasTempo(dataReferencia, visualizacao),
    [dataReferencia, visualizacao],
  )
  const gradeMes = useMemo(
    () => montarGradeMes(dataReferencia),
    [dataReferencia],
  )
  const agendamentosVisiveis = useMemo(
    () => filtrarAgendamentos(agendamentos, dataReferencia, visualizacao),
    [agendamentos, dataReferencia, visualizacao],
  )
  const periodoLabel = useMemo(
    () => formatarPeriodo(dataReferencia, visualizacao),
    [dataReferencia, visualizacao],
  )
  const periodoAberto = Boolean(periodoAnchorEl)
  const indiceColunaHoje = diasTempo.findIndex((dia) => dia.date.isSame(hoje, 'day'))
  const usaCampoRastreadorDetalhado =
    tipoSelecionado === 'instalacao' || tipoSelecionado === 'manutencao'
  const telaCarregando =
    agendamentosCarregando ||
    instaladoresCarregando ||
    equipamentosCarregando ||
    (usaCampoRastreadorDetalhado && itensVinculadosCarregando) ||
    clientesCarregando ||
    salvandoAgendamento
  const navegacaoAnteriorLabel =
    visualizacao === 'dia' ? 'Dia anterior' : visualizacao === 'semana' ? 'Semana anterior' : 'Mês anterior'
  const navegacaoProximaLabel =
    visualizacao === 'dia' ? 'Próximo dia' : visualizacao === 'semana' ? 'Próxima semana' : 'Próximo mês'
  const equipamentoIdEfetivo = kitSelecao.kitId != null
    ? criarEquipamentoKey('Kits', kitSelecao.kitId)
    : equipamentoId
  const equipamentoSelecionado = useMemo(() => {
    return equipamentos.find((equipamento) => criarEquipamentoKey(equipamento.tipo, equipamento.value) === equipamentoIdEfetivo)
      ?? criarEquipamentoOpcaoEdicao(agendamentoSelecionado, equipamentoIdEfetivo, kits)
  }, [agendamentoSelecionado, equipamentoIdEfetivo, equipamentos, kits])
  const agendamentosInstalacao = useMemo(
    () => agendamentos.filter((item) => item.tipo === 'instalacao'),
    [agendamentos],
  )

  const agendamentosRetirada = useMemo(
    () => agendamentos.filter((item) => item.tipo === 'retirada'),
    [agendamentos],
  )

  const rastreadoresJaAgendadosRetirada = useMemo(
    () =>
      new Set(
        agendamentosRetirada
          .filter((item) => item.id !== agendamentoSelecionado?.id)
          .map((item) => item.rastreadorId)
          .filter((id): id is string => Boolean(id)),
      ),
    [agendamentosRetirada, agendamentoSelecionado?.id],
  )

  const rastreadorElegivelRetirada = useCallback(
    (rastreadorId: string, status: RastreadorRequest['status']) => {
      if (
        agendamentoSelecionado?.tipo === 'retirada' &&
        agendamentoSelecionado.rastreadorId === rastreadorId &&
        (status === 'AGUARDANDO_RETIRADA' || status === 'RETIRADA_AGENDADA')
      ) {
        return true
      }

      return (
        status === 'AGUARDANDO_RETIRADA' && !rastreadoresJaAgendadosRetirada.has(rastreadorId)
      )
    },
    [agendamentoSelecionado, rastreadoresJaAgendadosRetirada],
  )

  const idsRastreadoresAguardandoRetirada = useMemo(() => {
    return new Set(
      rastreadores
        .filter((r) => rastreadorElegivelRetirada(r.id, r.status))
        .map((r) => r.id),
    )
  }, [rastreadores, rastreadorElegivelRetirada])

  const pendenciasAgendamentoInstalacao = useMemo(
    () =>
      montarPendenciasAgendamentoInstalacao(
        ultimaMovPorRastreador,
        agendamentosInstalacao,
        agendamentoSelecionado?.id,
      ),
    [agendamentosInstalacao, agendamentoSelecionado?.id, ultimaMovPorRastreador],
  )

  const idsRastreadoresEmCampo = useMemo(() => {
    return new Set(
      rastreadores
        .filter((r) => rastreadorEmCampo(r.status, ultimaMovPorRastreador[r.id]))
        .map((r) => r.id),
    )
  }, [rastreadores, ultimaMovPorRastreador])

  const idsRastreadoresEmEstoque = useMemo(() => {
    return new Set(
      rastreadores
        .filter((r) => rastreadorDisponivelParaInstalacao(r.status, ultimaMovPorRastreador[r.id]))
        .map((r) => r.id),
    )
  }, [rastreadores, ultimaMovPorRastreador])

  const idsRastreadoresManutencao = useMemo(() => {
    const ids = new Set<string>()
    rastreadores.forEach((r) => {
      if (idsRastreadoresEmCampo.has(r.id) || idsRastreadoresEmEstoque.has(r.id)) {
        ids.add(r.id)
      }
    })
    return ids
  }, [idsRastreadoresEmCampo, idsRastreadoresEmEstoque, rastreadores])

  useEffect(() => {
    if (!usaCampoRastreadorDetalhado) {
      setItensVinculadosPorRastreador({})
      setItensVinculadosCarregando(false)
      return
    }

    const idsPendentes = Array.from(
      tipoSelecionado === 'instalacao'
        ? pendenciasAgendamentoInstalacao.rastreadorIds
        : idsRastreadoresManutencao,
    )
    if (idsPendentes.length === 0) {
      setItensVinculadosPorRastreador({})
      setItensVinculadosCarregando(false)
      return
    }

    let cancelled = false
    setItensVinculadosCarregando(true)

    Promise.all(
      idsPendentes.map(async (rastreadorId) => {
        const acessorios = await listarAcessoriosRastreador(rastreadorId).catch(() => [] as AcessorioDetalhe[])
        return [rastreadorId, acessorios] as const
      }),
    )
      .then((grupos) => {
        if (cancelled) return
        setItensVinculadosPorRastreador(Object.fromEntries(grupos))
      })
      .finally(() => {
        if (!cancelled) setItensVinculadosCarregando(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    idsRastreadoresManutencao,
    pendenciasAgendamentoInstalacao.rastreadorIds,
    tipoSelecionado,
    usaCampoRastreadorDetalhado,
  ])

  useEffect(() => {
    setRastreadorInstalacaoEmFoco(null)
  }, [tipoSelecionado])

  const equipamentosBaseRetirada = useMemo(() => {
    if (tipoSelecionado !== 'retirada') return equipamentos
    return equipamentos.filter(
      (equipamento) =>
        equipamento.tipo === 'Rastreadores' &&
        idsRastreadoresAguardandoRetirada.has(equipamento.value),
    )
  }, [equipamentos, tipoSelecionado, idsRastreadoresAguardandoRetirada])

  const equipamentosBaseInstalacao = useMemo(() => {
    if (tipoSelecionado !== 'instalacao') return equipamentos

    return equipamentos
      .filter(
        (equipamento) =>
          equipamento.tipo === 'Rastreadores' &&
          pendenciasAgendamentoInstalacao.rastreadorIds.has(equipamento.value),
      )
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  }, [equipamentos, pendenciasAgendamentoInstalacao.rastreadorIds, tipoSelecionado])

  const equipamentosBaseManutencao = useMemo(() => {
    if (tipoSelecionado !== 'manutencao') return equipamentos
    return equipamentos
      .filter(
        (equipamento) =>
          equipamento.tipo === 'Rastreadores' &&
          idsRastreadoresManutencao.has(equipamento.value),
      )
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  }, [equipamentos, idsRastreadoresManutencao, tipoSelecionado])

  const equipamentoOpcoesFormulario = useMemo(() => {
    const base =
      tipoSelecionado === 'retirada'
        ? equipamentosBaseRetirada
        : tipoSelecionado === 'instalacao'
          ? equipamentosBaseInstalacao
          : tipoSelecionado === 'manutencao'
            ? equipamentosBaseManutencao
            : equipamentos
    if (!equipamentoSelecionado) return base

    const selecionadoJaExiste = base.some((equipamento) =>
      criarEquipamentoKey(equipamento.tipo, equipamento.value) === criarEquipamentoKey(equipamentoSelecionado.tipo, equipamentoSelecionado.value),
    )
    return selecionadoJaExiste ? base : [equipamentoSelecionado, ...base]
  }, [
    equipamentoSelecionado,
    equipamentos,
    equipamentosBaseRetirada,
    equipamentosBaseInstalacao,
    equipamentosBaseManutencao,
    tipoSelecionado,
  ])

  const rastreadorInstalacaoPreviewId = useMemo(() => {
    if (!usaCampoRastreadorDetalhado) {
      return null
    }
    if (rastreadorInstalacaoEmFoco) {
      return rastreadorInstalacaoEmFoco
    }
    if (equipamentoSelecionado?.tipo === 'Rastreadores') {
      return equipamentoSelecionado.value
    }
    return null
  }, [equipamentoSelecionado, rastreadorInstalacaoEmFoco, usaCampoRastreadorDetalhado])

  const rastreadorInstalacaoPreviewLabel = useMemo(() => {
    if (!rastreadorInstalacaoPreviewId) {
      return null
    }
    return (
      equipamentoOpcoesFormulario.find(
        (equipamento) =>
          equipamento.tipo === 'Rastreadores' && equipamento.value === rastreadorInstalacaoPreviewId,
      )?.label ?? null
    )
  }, [equipamentoOpcoesFormulario, rastreadorInstalacaoPreviewId])

  const itensRastreadorInstalacaoPreview = useMemo(() => {
    if (!rastreadorInstalacaoPreviewId) {
      return []
    }
    return itensVinculadosPorRastreador[rastreadorInstalacaoPreviewId] ?? []
  }, [itensVinculadosPorRastreador, rastreadorInstalacaoPreviewId])

  const kitSelecionado = useMemo(() => {
    if (kitSelecao.kitId != null) {
      return kits.find((kit) => kit.id === kitSelecao.kitId) ?? null
    }

    return equipamentoSelecionado?.tipo === 'Kits'
      ? kits.find((kit) => String(kit.id) === equipamentoSelecionado.value) ?? null
      : null
  }, [equipamentoSelecionado, kitSelecao.kitId, kits])
  const itensRastreadorKit = useMemo(
    () => kitSelecionado?.itens.filter((item) => item.tipoItem === 'RASTREADOR') ?? [],
    [kitSelecionado],
  )
  const itensAcessorioKit = useMemo(
    () => (kitSelecionado?.itens.filter((item) => item.tipoItem === 'ACESSORIO') ?? [])
      .filter((item) => tipoAcessorioEstaAtivo(tiposAcessorio, item.referenciaId)),
    [kitSelecionado, tiposAcessorio],
  )
  const itensAcessorioUnicosKit = useMemo(() => {
    const map = new Map<string, KitItem>()
    itensAcessorioKit.forEach((item) => map.set(item.referenciaId, item))
    return Array.from(map.values())
  }, [itensAcessorioKit])
  const rastreadoresJaEscolhidos = useMemo(() => {
    return new Set(
      agendamentos
        .filter((item) => item.id !== agendamentoSelecionado?.id)
        .map((item) => item.rastreadorId)
        .filter((id): id is string => Boolean(id)),
    )
  }, [agendamentos, agendamentoSelecionado])
  const acessoriosJaEscolhidos = useMemo(() => {
    return new Set(
      agendamentos
        .filter((item) => item.id !== agendamentoSelecionado?.id)
        .flatMap((item) => [
          ...(item.acessorioId != null ? [item.acessorioId] : []),
          ...item.acessorioIds,
        ]),
    )
  }, [agendamentos, agendamentoSelecionado])
  const rastreadoresElegiveisPorTipo = useMemo(() => {
    if (tipoSelecionado === 'retirada') {
      return rastreadores.filter((r) => rastreadorElegivelRetirada(r.id, r.status))
    }
    if (tipoSelecionado === 'instalacao') {
      return rastreadores.filter((r) =>
        pendenciasAgendamentoInstalacao.rastreadorIds.has(r.id),
      )
    }
    if (tipoSelecionado === 'manutencao') {
      return rastreadores.filter((r) => idsRastreadoresManutencao.has(r.id))
    }
    return rastreadores
  }, [
    idsRastreadoresManutencao,
    pendenciasAgendamentoInstalacao.rastreadorIds,
    rastreadorElegivelRetirada,
    rastreadores,
    tipoSelecionado,
  ])

  const rastreadoresCompativeisKit = useMemo(
    () => itensRastreadorKit.length > 0
      ? rastreadoresElegiveisPorTipo.filter((rastreador) =>
          rastreadorAtendePattern(rastreador, itensRastreadorKit)
          && (
            !rastreadoresJaEscolhidos.has(rastreador.id)
            || rastreador.id === kitSelecao.rastreadorId
          ),
        )
      : [],
    [itensRastreadorKit, kitSelecao.rastreadorId, rastreadoresElegiveisPorTipo, rastreadoresJaEscolhidos],
  )
  const rastreadoresOpcoesKit = useMemo(() => {
    const selecionado = rastreadores.find((rastreador) => rastreador.id === kitSelecao.rastreadorId)
    if (!selecionado || rastreadoresCompativeisKit.some((rastreador) => rastreador.id === selecionado.id)) {
      return rastreadoresCompativeisKit
    }
    return [selecionado, ...rastreadoresCompativeisKit]
  }, [kitSelecao.rastreadorId, rastreadores, rastreadoresCompativeisKit])
  const instaladorSelecionado = useMemo(
    () => instaladores.find((instalador) => instalador.id === instaladorId) ?? null,
    [instaladorId, instaladores],
  )
  const cidadeInstaladorExibicao = useMemo(() => {
    const cidadeDoInstalador = formatarCidadeInstalador(
      instaladorSelecionado?.cidade,
      instaladorSelecionado?.estado,
    )
    if (cidadeDoInstalador) return cidadeDoInstalador
    return agendamentoSelecionado?.cidadeInstalador ?? ''
  }, [agendamentoSelecionado?.cidadeInstalador, instaladorSelecionado])
  const agendamentoCancelado = agendamentoSelecionado?.status === 'CANCELADO'
  const camposSomenteLeitura = Boolean(
    agendamentoSelecionado && (agendamentoCancelado || !modoEdicao),
  )
  const visualizandoAgendamento = Boolean(agendamentoSelecionado && !modoEdicao)
  const clienteSelecionado = useMemo(
    () => clientes.find((clienteOpcao) => clienteOpcao.nome === cliente) ?? null,
    [cliente, clientes],
  )

  const rastreadorIdSelecionado = useMemo(() => {
    if (equipamentoSelecionado?.tipo === 'Rastreadores') return equipamentoSelecionado.value
    if (kitSelecao.rastreadorId) return kitSelecao.rastreadorId
    return null
  }, [equipamentoSelecionado, kitSelecao.rastreadorId])

  const manutencaoRastreadorEmEstoque = useMemo(() => {
    if (tipoSelecionado !== 'manutencao' || !rastreadorIdSelecionado) return false
    return (
      idsRastreadoresEmEstoque.has(rastreadorIdSelecionado) &&
      !idsRastreadoresEmCampo.has(rastreadorIdSelecionado)
    )
  }, [idsRastreadoresEmCampo, idsRastreadoresEmEstoque, rastreadorIdSelecionado, tipoSelecionado])

  const exibirCamposDependentesEquipamento = Boolean(equipamentoIdEfetivo)
  const exibirCampoCliente = exibirCamposDependentesEquipamento && !manutencaoRastreadorEmEstoque
  const exibirCampoInstalador = exibirCamposDependentesEquipamento

  const agendamentoPreviewGoogleCalendario = useMemo((): Agendamento | null => {
    if (agendamentoSelecionado || ultimoAgendamentoSalvo) return null

    const precisaCliente = !manutencaoRastreadorEmEstoque
    if (
      !instaladorId ||
      !equipamentoIdEfetivo ||
      !equipamentoSelecionado ||
      !dataAgendamento ||
      !horarioAgendamento ||
      (precisaCliente && !cliente.trim())
    ) {
      return null
    }

    const inicio = horarioAgendamento.format('HH:mm')
    const data = dataAgendamento.format('YYYY-MM-DD')
    const isKit = equipamentoSelecionado.tipo === 'Kits'
    const kitId = isKit ? Number(equipamentoSelecionado.value) : null

    return {
      id: 0,
      data,
      inicio,
      fim: horarioFimPadrao(data, inicio),
      tipo: tipoSelecionado,
      status: 'AGENDADO',
      cliente: cliente.trim(),
      equipamentoId: equipamentoIdEfetivo,
      equipamento: equipamentoSelecionado.label,
      rastreadorId:
        isKit
          ? kitSelecao.rastreadorId || null
          : equipamentoSelecionado.tipo === 'Rastreadores'
            ? equipamentoSelecionado.value
            : null,
      acessorioId:
        !isKit && equipamentoSelecionado.tipo !== 'Rastreadores'
          ? Number(equipamentoSelecionado.value)
          : null,
      acessorioIds: isKit ? Object.values(kitSelecao.acessoriosPorTipo).flat() : [],
      kitId: Number.isFinite(kitId) ? kitId : null,
      instaladorId,
      instalador: instaladorSelecionado?.nomeCompleto ?? 'Instalador',
      cidadeInstalador: cidadeInstaladorExibicao,
      observacoes: observacoes.trim(),
    }
  }, [
    agendamentoSelecionado,
    ultimoAgendamentoSalvo,
    manutencaoRastreadorEmEstoque,
    instaladorId,
    equipamentoIdEfetivo,
    equipamentoSelecionado,
    dataAgendamento,
    horarioAgendamento,
    cliente,
    tipoSelecionado,
    kitSelecao,
    instaladorSelecionado,
    cidadeInstaladorExibicao,
    observacoes,
  ])

  const agendamentoParaCalendario =
    agendamentoSelecionado ?? ultimoAgendamentoSalvo ?? agendamentoPreviewGoogleCalendario
  const calendarioEhPreview =
    !agendamentoSelecionado && !ultimoAgendamentoSalvo && agendamentoPreviewGoogleCalendario != null
  const camposFaltantesGoogleCalendario = useMemo(() => {
    if (agendamentoSelecionado || ultimoAgendamentoSalvo) return []

    const faltantes: string[] = []
    if (!manutencaoRastreadorEmEstoque && !cliente.trim()) faltantes.push('cliente')
    if (!instaladorId) faltantes.push('instalador')
    if (!dataAgendamento) faltantes.push('data')
    if (!horarioAgendamento) faltantes.push('horário')
    return faltantes
  }, [
    agendamentoSelecionado,
    ultimoAgendamentoSalvo,
    manutencaoRastreadorEmEstoque,
    cliente,
    instaladorId,
    dataAgendamento,
    horarioAgendamento,
  ])
  const exibirSecaoGoogleCalendario =
    Boolean(agendamentoParaCalendario) ||
    (exibirCamposDependentesEquipamento && !agendamentoCancelado)

  function aplicarDadosMovimentacaoNoFormulario(rastreadorId: string) {
    const emEstoqueManutencao =
      tipoSelecionado === 'manutencao' &&
      idsRastreadoresEmEstoque.has(rastreadorId) &&
      !idsRastreadoresEmCampo.has(rastreadorId)

    if (emEstoqueManutencao) {
      setCliente('')
      setInstaladorId('')
      return
    }

    const ultima = ultimaMovPorRastreador[rastreadorId]
    setCliente(ultima?.cliente?.trim() ?? '')
    setInstaladorId(ultima?.instaladorId ?? '')
  }

  function limparCamposDependentesEquipamento() {
    setCliente('')
    setInstaladorId('')
  }

  useEffect(() => {
    let cancelled = false
    const itens = itensAcessorioUnicosKit

    if (!kitSelecionado || itens.length === 0) {
      setAcessoriosKitPorTipo({})
      setAcessoriosKitCarregando(false)
      return
    }

    setAcessoriosKitCarregando(true)
    Promise.all(
      itens.map((item) =>
        listarAcessoriosPorTipo(Number(item.referenciaId), {})
          .then((lista) => [item.referenciaId, lista] as const)
          .catch(() => [item.referenciaId, []] as const),
      ),
    )
      .then((resultados) => {
        if (cancelled) return
        setAcessoriosKitPorTipo(Object.fromEntries(resultados))
      })
      .finally(() => {
        if (!cancelled) setAcessoriosKitCarregando(false)
      })

    return () => {
      cancelled = true
    }
  }, [kitSelecionado, itensAcessorioUnicosKit])

  useEffect(() => {
    const idsEditados = kitSelecao.acessoriosPorTipo.editados
    if (!idsEditados || itensAcessorioUnicosKit.length === 0) return
    if (acessoriosKitCarregando) return

    const todosTiposCarregados = itensAcessorioUnicosKit.every((item) =>
      Object.prototype.hasOwnProperty.call(acessoriosKitPorTipo, item.referenciaId),
    )
    if (!todosTiposCarregados) return

    const distribuidos: Record<string, number[]> = {}
    itensAcessorioUnicosKit.forEach((item) => {
      const opcoes = acessoriosKitPorTipo[item.referenciaId] ?? []
      distribuidos[item.referenciaId] = opcoes
        .filter((opcao) => idsEditados.includes(opcao.id))
        .map((opcao) => opcao.id)
    })

    setKitSelecao((current) => ({
      ...current,
      acessoriosPorTipo: distribuidos,
    }))
  }, [
    acessoriosKitCarregando,
    acessoriosKitPorTipo,
    itensAcessorioUnicosKit,
    kitSelecao.acessoriosPorTipo.editados,
  ])

  async function recarregarAgendamentos() {
    const lista = await listarAgendamentos()
    setAgendamentos(lista.map(mapearAgendamentoResponse))
  }

  function selecionarEquipamento(option: EquipamentoOpcao | null) {
    setEquipamentoId(option ? criarEquipamentoKey(option.tipo, option.value) : '')

    if (!option) {
      limparCamposDependentesEquipamento()
      setKitSelecao(criarKitSelecaoInicial(null))
      setKitModalAberto(false)
      return
    }

    if (option.tipo === 'Kits') {
      limparCamposDependentesEquipamento()
      const kitId = Number(option.value)
      setKitSelecao(criarKitSelecaoInicial(Number.isFinite(kitId) ? kitId : null))
      setKitModalAberto(true)
      return
    }

    setKitSelecao(criarKitSelecaoInicial(null))
    setKitModalAberto(false)

    if (option.tipo === 'Rastreadores') {
      aplicarDadosMovimentacaoNoFormulario(option.value)
    } else {
      limparCamposDependentesEquipamento()
    }
  }

  function confirmarSelecaoKit(fecharModal = true) {
    if (!kitSelecionado) {
      showAlert({ type: 'warning', text: 'Selecione um kit válido.' })
      return false
    }

    if (itensRastreadorKit.length > 0 && !kitSelecao.rastreadorId) {
      showAlert({ type: 'warning', text: 'Selecione o rastreador para este kit.' })
      return false
    }

    const tipoSemAcessorio = itensAcessorioUnicosKit.find((item) => {
      const selecionados = kitSelecao.acessoriosPorTipo[item.referenciaId] ?? []
      return selecionados.length === 0
    })

    if (tipoSemAcessorio) {
      showAlert({
        type: 'warning',
        text: `Selecione ao menos um acessório para ${tipoSemAcessorio.nomeExibicao}.`,
      })
      return false
    }

    if (fecharModal) setKitModalAberto(false)
    return true
  }

  function selecionarAcessoriosKit(tipoId: string, acessorios: AcessorioGenerico[]) {
    entrarModoEdicao()
    setKitSelecao((current) => ({
      ...current,
      acessoriosPorTipo: {
        ...current.acessoriosPorTipo,
        [tipoId]: acessorios.map((acessorio) => acessorio.id),
      },
    }))
  }

  async function handleSalvarAgendamento() {
    if (salvandoAgendamento) return
    if (agendamentoSelecionado && !modoEdicao) return

    const precisaCliente = !manutencaoRastreadorEmEstoque
    if (
      !instaladorId ||
      !equipamentoIdEfetivo ||
      (precisaCliente && !cliente.trim()) ||
      !dataAgendamento ||
      !horarioAgendamento
    ) {
      showAlert({
        type: 'warning',
        text: precisaCliente
          ? 'Preencha instalador, cliente, equipamento, data e horário.'
          : 'Preencha instalador, equipamento, data e horário.',
      })
      return
    }

    if (dataAgendamento.isBefore(dataMinimaAgendamento, 'day')) {
      showAlert({
        type: 'warning',
        text: 'Só é possível agendar com até uma semana de retroatividade.',
      })
      return
    }

    const equipamentoSelecionadoAtual = equipamentoOpcoesFormulario.find(
      (equipamento) => criarEquipamentoKey(equipamento.tipo, equipamento.value) === equipamentoIdEfetivo,
    )
    if (!equipamentoSelecionadoAtual) {
      showAlert({
        type: 'warning',
        text: 'Selecione um equipamento válido.',
      })
      return
    }

    const isRastreador = equipamentoSelecionadoAtual.tipo === 'Rastreadores'
    const isKit = equipamentoSelecionadoAtual.tipo === 'Kits'
    if (isKit && !confirmarSelecaoKit(false)) {
      setKitModalAberto(true)
      return
    }

    const acessorioIdsKit = Object.values(kitSelecao.acessoriosPorTipo).flat()
    const payload: AgendamentoRequest = {
      rastreadorId: isRastreador
        ? equipamentoSelecionadoAtual.value
        : isKit && kitSelecao.rastreadorId
          ? kitSelecao.rastreadorId
          : null,
      acessorioId: !isRastreador && !isKit ? Number(equipamentoSelecionadoAtual.value) : null,
      acessorioIds: isKit ? acessorioIdsKit : [],
      kitId: isKit ? Number(equipamentoSelecionadoAtual.value) : null,
      instaladorId,
      cliente: cliente.trim(),
      tipoAgendamento: tipoSelecionado.toUpperCase(),
      dataAgendamento: dataAgendamento.format('YYYY-MM-DD'),
      horarioInicio: horarioAgendamento.format('HH:mm'),
      status: agendamentoSelecionado?.status ?? 'AGENDADO',
      observacoes: observacoes.trim() || null,
    }

    setSalvandoAgendamento(true)

    try {
      let agendamentoSalvo: AgendamentoResponse
      if (agendamentoSelecionado) {
        agendamentoSalvo = await atualizarAgendamento(agendamentoSelecionado.id, payload)
      } else {
        agendamentoSalvo = await criarAgendamento(payload)
      }

      const agendamentoCalendario = mapearAgendamentoResponse(agendamentoSalvo)
      await recarregarAgendamentos()

      if (agendamentoSelecionado) {
        carregarAgendamentoNoFormulario(agendamentoCalendario)
      } else {
        limparFormulario()
        setUltimoAgendamentoSalvo(agendamentoCalendario)
      }

      showAlert({
        type: 'success',
        text: agendamentoSelecionado
          ? 'Agendamento atualizado com sucesso!'
          : 'Agendamento registrado com sucesso!',
        toast: true,
      })
    } catch {
      showAlert({
        type: 'error',
        text: agendamentoSelecionado
          ? 'Não foi possível atualizar o agendamento.'
          : 'Não foi possível criar o agendamento.',
      })
    } finally {
      setSalvandoAgendamento(false)
    }
  }

  function confirmarCancelamentoAgendamento() {
    if (!agendamentoSelecionado || agendamentoCancelado) return

    const agendamento = agendamentoSelecionado
    showAlert({
      type: 'warning',
      title: 'Cancelar agendamento?',
      text: `Confirma o cancelamento do agendamento de ${agendamento.cliente} em ${dayjs(agendamento.data).format('DD/MM/YYYY')} às ${agendamento.inicio}? O evento permanecerá visível no calendário como cancelado.`,
      showCancelButton: true,
      confirmButtonText: 'Cancelar agendamento',
      cancelButtonText: 'Voltar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          try {
            const atualizado = await atualizarStatusAgendamento(agendamento.id, 'CANCELADO')
            await recarregarAgendamentos()
            carregarAgendamentoNoFormulario(mapearAgendamentoResponse(atualizado))
            showAlert({
              type: 'success',
              text: 'Agendamento cancelado com sucesso.',
              toast: true,
            })
          } catch {
            showAlert({
              type: 'error',
              text: 'Não foi possível cancelar o agendamento.',
              toast: true,
            })
          }
        })()
      },
    })
  }

  function limparFormulario() {
    setAgendamentoSelecionado(null)
    setModoEdicao(false)
    setSnapshotOriginal(null)
    setInstaladorId('')
    setEquipamentoId('')
    setCliente('')
    setDataAgendamento(dayjs())
    setHorarioAgendamento(null)
    setKitSelecao(criarKitSelecaoInicial(null))
    setKitModalAberto(false)
    setObservacoes('')
    setUltimoAgendamentoSalvo(null)
  }

  function snapshotAtualFormulario(): FormSnapshot {
    return criarSnapshotFormulario({
      instaladorId,
      equipamentoId,
      cliente,
      tipoSelecionado,
      dataAgendamento: dataAgendamento?.format('YYYY-MM-DD') ?? '',
      horarioAgendamento: horarioAgendamento?.format('HH:mm') ?? '',
      observacoes,
      kitSelecao,
    })
  }

  function formularioFoiAlterado() {
    if (!snapshotOriginal) return false
    return JSON.stringify(snapshotAtualFormulario()) !== JSON.stringify(snapshotOriginal)
  }

  function formularioTemDadosNovoAgendamento() {
    return Boolean(
      instaladorId ||
      equipamentoId ||
      cliente.trim() ||
      horarioAgendamento ||
      observacoes.trim() ||
      tipoSelecionado !== 'instalacao' ||
      !dataAgendamento?.isSame(dayjs(), 'day'),
    )
  }

  function formularioTemAlteracoesNaoSalvas() {
    if (agendamentoSelecionado) {
      return modoEdicao && formularioFoiAlterado()
    }
    return formularioTemDadosNovoAgendamento()
  }

  function entrarModoEdicao() {
    if (
      agendamentoSelecionado
      && !modoEdicao
      && agendamentoSelecionado.status !== 'CANCELADO'
    ) {
      setModoEdicao(true)
    }
  }

  function cancelarEdicaoFormulario() {
    if (!snapshotOriginal) {
      limparFormulario()
      return
    }

    setInstaladorId(snapshotOriginal.instaladorId)
    setEquipamentoId(snapshotOriginal.equipamentoId)
    setCliente(snapshotOriginal.cliente)
    setTipoSelecionado(snapshotOriginal.tipoSelecionado)
    setDataAgendamento(dayjs(snapshotOriginal.dataAgendamento))
    setHorarioAgendamento(
      snapshotOriginal.horarioAgendamento
        ? dayjs(`${snapshotOriginal.dataAgendamento}T${snapshotOriginal.horarioAgendamento}`)
        : null,
    )
    setKitSelecao(criarSnapshotFormulario(snapshotOriginal).kitSelecao)
    setObservacoes(snapshotOriginal.observacoes)
    setKitModalAberto(false)
    setModoEdicao(false)
  }

  function inferirKitIdDoAgendamento(item: Agendamento) {
    if (item.kitId != null) return item.kitId

    const totalAcessorios = item.acessorioIds.length + (item.acessorioId != null ? 1 : 0)
    const totalEquipamentos = (item.rastreadorId ? 1 : 0) + totalAcessorios
    if (totalEquipamentos <= 1) return null

    const rastreador = item.rastreadorId
      ? rastreadores.find((opcao) => opcao.id === item.rastreadorId) ?? null
      : null

    const candidatos = kits.filter((kit) => {
      const itensRastreador = kit.itens.filter((kitItem) => kitItem.tipoItem === 'RASTREADOR')
      const tiposAcessorio = new Set(
        kit.itens
          .filter((kitItem) => kitItem.tipoItem === 'ACESSORIO')
          .map((kitItem) => kitItem.referenciaId),
      )

      if (itensRastreador.length > 0 && !item.rastreadorId) return false
      if (itensRastreador.length === 0 && item.rastreadorId) return false
      if (rastreador && itensRastreador.length > 0 && !rastreadorAtendePattern(rastreador, itensRastreador)) {
        return false
      }
      if (tiposAcessorio.size === 0 && totalAcessorios > 0) return false
      if (tiposAcessorio.size > totalAcessorios) return false

      return true
    })

    const nomeEquipamento = normalizarBusca(item.equipamento)
    const candidatoPorNome = candidatos.find((kit) => normalizarBusca(kit.nome) === nomeEquipamento)
    return candidatoPorNome?.id ?? candidatos[0]?.id ?? null
  }

  function carregarAgendamentoNoFormulario(item: Agendamento) {
    const kitIdEdicao = inferirKitIdDoAgendamento(item)
    const equipamentoIdEdicao = kitIdEdicao != null
      ? criarEquipamentoKey('Kits', kitIdEdicao)
      : item.equipamentoId
    const acessorioIdsEdicao = Array.from(new Set([
      ...(item.acessorioId != null ? [item.acessorioId] : []),
      ...item.acessorioIds,
    ]))
    const kitSelecaoEdicao: KitSelecaoAgendamento = {
      kitId: kitIdEdicao,
      rastreadorId: item.rastreadorId ?? '',
      acessoriosPorTipo: kitIdEdicao != null ? { editados: acessorioIdsEdicao } : {},
    }

    setUltimoAgendamentoSalvo(null)
    setAgendamentoSelecionado(item)
    setInstaladorId(item.instaladorId)
    setEquipamentoId(equipamentoIdEdicao)
    setCliente(item.cliente)
    setTipoSelecionado(item.tipo)
    setDataAgendamento(dayjs(item.data))
    setHorarioAgendamento(dayjs(`${item.data}T${item.inicio}`))
    setKitSelecao(kitSelecaoEdicao)
    setObservacoes(item.observacoes)
    setKitModalAberto(false)
    setModoEdicao(false)
    setSnapshotOriginal(criarSnapshotFormulario({
      instaladorId: item.instaladorId,
      equipamentoId: equipamentoIdEdicao,
      cliente: item.cliente,
      tipoSelecionado: item.tipo,
      dataAgendamento: item.data,
      horarioAgendamento: item.inicio,
      observacoes: item.observacoes,
      kitSelecao: kitSelecaoEdicao,
    }))
  }

  function selecionarAgendamentoParaEdicao(item: Agendamento) {
    if (agendamentoSelecionado?.id === item.id) return

    const carregarDetalhe = () => {
      void (async () => {
        try {
          const detalhe = await buscarAgendamento(item.id)
          carregarAgendamentoNoFormulario(mapearAgendamentoResponse(detalhe))
        } catch {
          carregarAgendamentoNoFormulario(item)
          showAlert({
            type: 'warning',
            text: 'Não foi possível carregar o detalhe atualizado do agendamento. Abrimos os dados do card.',
            toast: true,
          })
        }
      })()
    }

    if (formularioTemAlteracoesNaoSalvas()) {
      showAlert({
        type: 'warning',
        title: 'Descartar alterações?',
        text: 'As alterações não salvas serão perdidas ao abrir outro agendamento.',
        showCancelButton: true,
        confirmButtonText: 'Continuar',
        cancelButtonText: 'Cancelar',
        onConfirm: carregarDetalhe,
      })
      return
    }

    carregarDetalhe()
  }

  function selecionarPeriodo(data: Dayjs | null) {
    if (!data) return
    setDataReferencia(data)
    setPeriodoAnchorEl(null)
  }

  function irPeriodoAnterior() {
    setDataReferencia((atual) => atual.subtract(1, unidadePeriodo(visualizacao)))
  }

  function irPeriodoProximo() {
    setDataReferencia((atual) => atual.add(1, unidadePeriodo(visualizacao)))
  }

  function irParaHoje() {
    setDataReferencia(dayjs())
  }

  function agendamentosDoDia(data: string) {
    return agendamentosVisiveis.filter((item) => item.data === data)
  }

  function selecionarAgendamentoDoModal(item: Agendamento) {
    setEventosAgrupadosModal([])
    selecionarAgendamentoParaEdicao(item)
  }

  function renderEvento(item: Agendamento, compacto = false, estilo?: CSSProperties) {
    const cancelado = item.status === 'CANCELADO'
    const cidadeAgendamento = resolverCidadeAgendamento(item, instaladores)
    const classesExtras = [
      agendamentoSelecionado?.id === item.id ? ' is-selected' : '',
      cancelado ? ' is-cancelado' : '',
    ].join('')

    if (compacto) {
      return (
        <button
          type="button"
          key={item.id}
          className={`agenda-page__month-event agenda-page__month-event--${item.tipo}${classesExtras}`}
          title={tituloEventoCalendario(item, cidadeAgendamento, cancelado)}
          onClick={() => selecionarAgendamentoParaEdicao(item)}
        >
          <span className="agenda-page__event-time">{item.inicio}</span>
          <span className="agenda-page__event-equipamento">{item.equipamento}</span>
          <span className="agenda-page__event-instalador">{item.instalador}</span>
          {cidadeAgendamento ? (
            <span className="agenda-page__event-cidade">{cidadeAgendamento}</span>
          ) : null}
        </button>
      )
    }

    return (
      <button
        type="button"
        key={item.id}
        className={`agenda-page__event agenda-page__event--${item.tipo}${classesExtras}`}
        style={estilo ?? calcularEstiloEvento(item)}
        title={tituloEventoCalendario(item, cidadeAgendamento, cancelado)}
        onClick={() => selecionarAgendamentoParaEdicao(item)}
      >
        <strong className="agenda-page__event-time">{item.inicio} - {item.fim}</strong>
        <span className="agenda-page__event-equipamento">{item.equipamento}</span>
        <span className="agenda-page__event-instalador">{item.instalador}</span>
        {cidadeAgendamento ? (
          <span className="agenda-page__event-cidade">{cidadeAgendamento}</span>
        ) : null}
      </button>
    )
  }

  function renderGrupoEventos(items: Agendamento[]) {
    const primeiroEvento = items[0]
    const faixa = faixaHorarioDoAgendamento(primeiroEvento)

    if (items.length === 1) {
      return renderEvento(primeiroEvento, false, calcularEstiloEvento(primeiroEvento))
    }

    return (
      <button
        type="button"
        key={faixa.key}
        className="agenda-page__event-group"
        style={calcularEstiloGrupoEventos(primeiroEvento)}
        onClick={() => setEventosAgrupadosModal(items)}
        title={`${items.length} eventos entre ${faixa.label}`}
      >
        <strong>{items.length} eventos</strong>
      </button>
    )
  }

  return (
    <div className="agenda-page">
      <LoadingRipple
        active={telaCarregando}
        message={salvandoAgendamento ? 'Salvando alterações...' : 'Carregando agenda...'}
      />

      <section className="agenda-page__calendar-panel" aria-label="Agenda de equipamentos">
        <header className="agenda-page__header">
          <div>
            <h1 className="agenda-page__title">Agenda de Equipamentos</h1>
            <p className="agenda-page__subtitle">Visualize todos os agendamentos no calendário</p>
          </div>
          <button type="button" className="agenda-page__filter-btn">
            <Filter size={15} aria-hidden />
            Filtros
          </button>
        </header>

        <div className="agenda-page__toolbar" aria-label="Controles do calendário">
          <div className="agenda-page__tabs">
            {(['semana', 'dia', 'mes'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`agenda-page__tab${visualizacao === item ? ' agenda-page__tab--active' : ''}`}
                onClick={() => setVisualizacao(item)}
              >
                {item === 'semana' ? 'Semana' : item === 'dia' ? 'Dia' : 'Mês'}
              </button>
            ))}
          </div>

          <div className="agenda-page__period">
            <button type="button" className="agenda-page__nav-btn" aria-label={navegacaoAnteriorLabel} onClick={irPeriodoAnterior}>
              <ChevronLeft size={16} aria-hidden />
            </button>
            <button type="button" className="agenda-page__today-btn" onClick={irParaHoje}>Hoje</button>
            <button type="button" className="agenda-page__nav-btn" aria-label={navegacaoProximaLabel} onClick={irPeriodoProximo}>
              <ChevronRight size={16} aria-hidden />
            </button>
            <button
              type="button"
              className="agenda-page__week-btn"
              aria-haspopup="dialog"
              aria-expanded={periodoAberto}
              onClick={(event) => setPeriodoAnchorEl(event.currentTarget)}
            >
              <CalendarDays size={14} aria-hidden />
              {periodoLabel}
            </button>
            <Popover
              open={periodoAberto}
              anchorEl={periodoAnchorEl}
              onClose={() => setPeriodoAnchorEl(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <DateCalendar
                key={visualizacao}
                value={dataReferencia}
                onChange={selecionarPeriodo}
                views={visualizacao === 'mes' ? ['month', 'year'] : ['day']}
                openTo={visualizacao === 'mes' ? 'month' : 'day'}
                dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              />
            </Popover>
          </div>
        </div>

        {agendamentosCarregando ? (
          <p className="agenda-page__loading">Carregando agendamentos...</p>
        ) : null}

        {visualizacao === 'mes' ? (
          <div className="agenda-page__month-calendar" aria-label="Calendário mensal de agendamentos">
            <div className="agenda-page__month-weekdays">
              {labelsDiaSemana.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className="agenda-page__month-grid">
              {gradeMes.map((celula) => {
                const eventosDia = agendamentosDoDia(celula.key)
                const excedente = Math.max(0, eventosDia.length - 3)
                return (
                  <div
                    key={celula.key}
                    className={`agenda-page__month-cell${celula.inMonth ? '' : ' is-outside'}${celula.date.isSame(hoje, 'day') ? ' is-today' : ''}`}
                  >
                    <span className="agenda-page__month-day-num">{celula.date.format('D')}</span>
                    <div className="agenda-page__month-events">
                      {eventosDia.slice(0, 3).map((item) => renderEvento(item, true))}
                      {excedente > 0 ? (
                        <span className="agenda-page__month-more">+{excedente} agendamento(s)</span>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div
            className={`agenda-page__calendar agenda-page__calendar--${visualizacao}`}
            style={{ gridTemplateColumns: `4.35rem repeat(${diasTempo.length}, minmax(${visualizacao === 'dia' ? '10rem' : '5.8rem'}, 1fr))` }}
            role="grid"
            aria-label={visualizacao === 'dia' ? 'Calendário diário de agendamentos' : 'Calendário semanal de agendamentos'}
          >
            <div className="agenda-page__corner" />
            {diasTempo.map((dia) => (
              <div
                key={dia.key}
                className={`agenda-page__day-head${visualizacao === 'semana' && dia.date.isSame(hoje, 'day') ? ' is-today' : ''}`}
                role="columnheader"
              >
                <strong>{dia.numero}</strong>
                <span>{dia.label}</span>
              </div>
            ))}

            <div className="agenda-page__time-column">
              {horarios.map((hora) => (
                <div key={hora} className="agenda-page__time-label">{hora}</div>
              ))}
            </div>

            {diasTempo.map((dia, index) => (
              <div
                key={`col-${dia.key}`}
                className={`agenda-page__day-column${visualizacao === 'semana' && dia.date.isSame(hoje, 'day') ? ' is-today' : ''}`}
              >
                {mostrarHorarioAtual && indiceColunaHoje >= 0 && index === 0 ? (
                  <div
                    className="agenda-page__now-marker"
                    style={{
                      top: `${minutosHorarioAtual * CALENDAR_MINUTE_HEIGHT}px`,
                      width: `${diasTempo.length * 100}%`,
                    }}
                  >
                    <span>{horarioAtualLabel}</span>
                  </div>
                ) : null}
                {agruparAgendamentosPorHorario(agendamentosDoDia(dia.key)).map(renderGrupoEventos)}
              </div>
            ))}
          </div>
        )}

        <footer className="agenda-page__legend" aria-label="Legenda">
          {(['instalacao', 'retirada', 'manutencao'] as const).map((tipo) => (
            <span key={tipo} className="agenda-page__legend-item">
              <span className={`agenda-page__legend-dot agenda-page__legend-dot--${tipo}`} />
              {tipoMeta[tipo].label}
            </span>
          ))}
        </footer>
      </section>

      <div className="agenda-page__booking-sidebar">
      <aside className="agenda-page__booking-card" aria-label="Agendar equipamento">
        <header className="agenda-page__booking-header">
          <h2>
            {agendamentoSelecionado
              ? visualizandoAgendamento
                ? 'Visualizar Agendamento'
                : 'Editar Agendamento'
              : 'Agendar Equipamento'}
          </h2>
          <p>
            {agendamentoSelecionado
              ? visualizandoAgendamento
                ? agendamentoCancelado
                  ? 'Este agendamento foi cancelado'
                  : 'Visualize os detalhes. Edite um campo para alterar o agendamento.'
                : 'Atualize as informações deste agendamento'
              : 'Preencha as informações para agendar uma movimentação'}
          </p>
        </header>

        <form
          className={`agenda-page__form${camposSomenteLeitura ? ' is-readonly' : ''}`}
          onSubmit={(event) => { event.preventDefault(); void handleSalvarAgendamento() }}
        >
          <fieldset>
            <legend>Dados do Agendamento</legend>

            <div className="agenda-page__field-group">
              <span className="agenda-page__field-label">Tipo de Movimentação</span>
              <div className="agenda-page__type-grid" role="radiogroup" aria-label="Tipo de movimentação">
                {(['instalacao', 'retirada', 'manutencao'] as const).map((tipo) => {
                  const Icon = tipoMeta[tipo].icon
                  return (
                    <button
                      key={tipo}
                      type="button"
                      role="radio"
                      aria-checked={tipoSelecionado === tipo}
                      disabled={agendamentoCancelado}
                      className={`agenda-page__type-btn agenda-page__type-btn--${tipo}${tipoSelecionado === tipo ? ' is-selected' : ''}`}
                      onClick={() => {
                        if (tipo !== tipoSelecionado) {
                          setEquipamentoId('')
                          limparCamposDependentesEquipamento()
                          setKitSelecao(criarKitSelecaoInicial(null))
                          setKitModalAberto(false)
                          setRastreadorInstalacaoEmFoco(null)
                        }
                        entrarModoEdicao()
                        setTipoSelecionado(tipo)
                      }}
                    >
                      <span />
                      <Icon size={15} aria-hidden />
                      {tipoMeta[tipo].label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className={`agenda-page__field-group${usaCampoRastreadorDetalhado ? ' agenda-page__rastreador-field' : ''}`}>
            <label htmlFor="agenda-equipamento">
              {tipoSelecionado === 'retirada'
                ? 'Rastreador aguardando retirada'
                : tipoSelecionado === 'instalacao'
                  ? 'Rastreador pendente de instalação'
                  : tipoSelecionado === 'manutencao'
                    ? 'Rastreador'
                    : 'Equipamento'}{' '}
              <span>*</span>
            </label>
            <Autocomplete
              id="agenda-equipamento"
              options={equipamentoOpcoesFormulario}
              value={equipamentoSelecionado}
              loading={equipamentosCarregando || (usaCampoRastreadorDetalhado && itensVinculadosCarregando)}
              readOnly={visualizandoAgendamento}
              disabled={agendamentoCancelado || equipamentosCarregando || (usaCampoRastreadorDetalhado && itensVinculadosCarregando)}
              onOpen={() => entrarModoEdicao()}
              groupBy={usaCampoRastreadorDetalhado ? undefined : (option) => option.tipo || 'Outros'}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(option, value) =>
                criarEquipamentoKey(option.tipo, option.value) === criarEquipamentoKey(value.tipo, value.value)
              }
              onHighlightChange={(_, option) => {
                if (!usaCampoRastreadorDetalhado) return
                setRastreadorInstalacaoEmFoco(
                  option?.tipo === 'Rastreadores' ? option.value : null,
                )
              }}
              onClose={() => setRastreadorInstalacaoEmFoco(null)}
              onChange={(_, option) => {
                entrarModoEdicao()
                selecionarEquipamento(option)
                setRastreadorInstalacaoEmFoco(null)
              }}
              noOptionsText={
                tipoSelecionado === 'retirada'
                  ? 'Nenhum rastreador aguardando retirada'
                  : tipoSelecionado === 'instalacao'
                    ? 'Nenhum rastreador pendente de agendamento'
                    : tipoSelecionado === 'manutencao'
                      ? 'Nenhum rastreador em campo ou estoque'
                      : 'Nenhum equipamento encontrado'
              }
              loadingText="Carregando equipamentos..."
              size="small"
              fullWidth
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder={
                    equipamentosCarregando
                      ? 'Carregando equipamentos...'
                      : tipoSelecionado === 'retirada'
                        ? 'Buscar rastreador aguardando retirada'
                        : usaCampoRastreadorDetalhado
                          ? 'Buscar e selecionar rastreador'
                          : 'Buscar e selecionar equipamento'
                  }
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      minHeight: '2.7rem',
                      borderRadius: '8px',
                      backgroundColor: '#fff',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    },
                    '& .MuiInputBase-input': {
                      padding: '0.62rem 0.72rem',
                    },
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#dfe5e1',
                    },
                    '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#123929',
                    },
                  }}
                />
              )}
              slotProps={{
                paper: {
                  sx: {
                    '& .MuiAutocomplete-groupLabel': {
                      color: '#123929',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      lineHeight: '2rem',
                      backgroundColor: '#f3faf6',
                    },
                    '& .MuiAutocomplete-option': {
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    },
                    '& .MuiAutocomplete-option:hover, & .MuiAutocomplete-option.Mui-focused': {
                      backgroundColor: '#e9f6ef',
                    },
                  },
                },
              }}
            />
            {usaCampoRastreadorDetalhado && rastreadorInstalacaoPreviewId ? (
              <aside className="agenda-page__rastreador-composicao" aria-live="polite">
                <p className="agenda-page__rastreador-composicao-titulo">
                  {rastreadorInstalacaoPreviewLabel ?? 'Rastreador selecionado'}
                </p>
                {itensRastreadorInstalacaoPreview.length > 0 ? (
                  <ul className="agenda-page__rastreador-composicao-lista">
                    {itensRastreadorInstalacaoPreview.map((item) => (
                      <li key={item.id}>{labelAcessorioDetalhe(item)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="agenda-page__rastreador-composicao-vazio">Nenhum item vinculado.</p>
                )}
              </aside>
            ) : null}
            </div>
            {kitSelecionado ? (
              <div className="agenda-page__kit-selection">
                <span>
                  Kit selecionado: {modoEdicao || !agendamentoSelecionado ? 'edite' : 'visualize'} os equipamentos reais antes de salvar.
                </span>
                <button type="button" onClick={() => setKitModalAberto(true)}>
                  {modoEdicao || !agendamentoSelecionado ? 'Editar kit' : 'Ver kit'}
                </button>
              </div>
            ) : null}

            {exibirCampoCliente ? (
              <div className="agenda-page__field-group agenda-page__field-group--section">
                <label htmlFor="agenda-cliente">
                  Cliente <span>*</span>
                </label>
                <Autocomplete
                  id="agenda-cliente"
                  options={clientes}
                  value={clienteSelecionado}
                  loading={clientesCarregando}
                  readOnly={visualizandoAgendamento}
                  disabled={agendamentoCancelado || clientesCarregando}
                  onOpen={() => entrarModoEdicao()}
                  getOptionLabel={(option) => option.nome}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onChange={(_, option) => {
                    entrarModoEdicao()
                    setCliente(option?.nome ?? '')
                  }}
                  noOptionsText="Nenhum cliente encontrado"
                  loadingText="Carregando clientes..."
                  size="small"
                  fullWidth
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder={
                        clientesCarregando
                          ? 'Carregando clientes...'
                          : 'Buscar e selecionar cliente'
                      }
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          minHeight: '2.7rem',
                          borderRadius: '8px',
                          backgroundColor: '#fff',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        },
                        '& .MuiInputBase-input': {
                          padding: '0.62rem 0.72rem',
                        },
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#dfe5e1',
                        },
                        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#123929',
                        },
                      }}
                    />
                  )}
                  slotProps={{
                    paper: {
                      sx: {
                        '& .MuiAutocomplete-option': {
                          fontSize: '0.875rem',
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : null}

            {exibirCampoInstalador ? (
              <div className={`agenda-page__field-group${exibirCampoCliente ? '' : ' agenda-page__field-group--section'}`}>
                <label htmlFor="agenda-instalador">
                  Instalador <span>*</span>
                </label>
                <Autocomplete
                  id="agenda-instalador"
                  options={instaladores}
                  value={instaladorSelecionado}
                  loading={instaladoresCarregando}
                  readOnly={visualizandoAgendamento}
                  disabled={agendamentoCancelado || instaladoresCarregando}
                  onOpen={() => entrarModoEdicao()}
                  getOptionLabel={(option) => option.nomeCompleto}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onChange={(_, option) => {
                    entrarModoEdicao()
                    setInstaladorId(option?.id ?? '')
                  }}
                  noOptionsText="Nenhum instalador ativo encontrado"
                  loadingText="Carregando instaladores..."
                  size="small"
                  fullWidth
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder={
                        instaladoresCarregando
                          ? 'Carregando instaladores...'
                          : 'Pesquisar e selecionar instalador'
                      }
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          minHeight: '2.7rem',
                          borderRadius: '8px',
                          backgroundColor: '#fff',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        },
                        '& .MuiInputBase-input': {
                          padding: '0.62rem 0.72rem',
                        },
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#dfe5e1',
                        },
                        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#123929',
                        },
                      }}
                    />
                  )}
                  slotProps={{
                    paper: {
                      sx: {
                        '& .MuiAutocomplete-option': {
                          fontSize: '0.875rem',
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : null}

            {exibirCampoInstalador ? (
              <div className="agenda-page__field-group">
                <label htmlFor="agenda-cidade-instalador">Cidade do instalador</label>
                <TextField
                  id="agenda-cidade-instalador"
                  value={cidadeInstaladorExibicao}
                  placeholder="Selecione um instalador para preencher a cidade"
                  size="small"
                  fullWidth
                  slotProps={{
                    input: {
                      readOnly: true,
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      minHeight: '2.7rem',
                      borderRadius: '8px',
                      backgroundColor: '#f7faf8',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    },
                    '& .MuiInputBase-input': {
                      padding: '0.62rem 0.72rem',
                      cursor: 'default',
                    },
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#dfe5e1',
                    },
                  }}
                />
              </div>
            ) : null}

            <div className="agenda-page__inline-fields agenda-page__field-group--section">
              <div>
                <label htmlFor="agenda-data">
                  Data <span>*</span>
                </label>
                <DatePicker
                  value={dataAgendamento}
                  readOnly={visualizandoAgendamento}
                  disabled={agendamentoCancelado}
                  onOpen={() => entrarModoEdicao()}
                  onChange={(value) => {
                    entrarModoEdicao()
                    setDataAgendamento(value)
                  }}
                  format="DD/MM/YYYY"
                  minDate={dataMinimaAgendamento}
                  dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
                  slotProps={{
                    textField: {
                      id: 'agenda-data',
                      fullWidth: true,
                      size: 'small',
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          minHeight: '2.7rem',
                          borderRadius: '8px',
                          backgroundColor: '#fff',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        },
                        '& .MuiInputBase-input': {
                          padding: '0.62rem 0.72rem',
                        },
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#dfe5e1',
                        },
                        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#123929',
                        },
                        '& .MuiInputAdornment-root svg': {
                          width: 18,
                          height: 18,
                          color: '#59635d',
                        },
                      },
                    },
                  }}
                />
              </div>
              <div>
                <label htmlFor="agenda-hora">
                  Horário <span>*</span>
                </label>
                <TimePicker
                  value={horarioAgendamento}
                  readOnly={visualizandoAgendamento}
                  disabled={agendamentoCancelado}
                  onOpen={() => entrarModoEdicao()}
                  onChange={(value) => {
                    entrarModoEdicao()
                    setHorarioAgendamento(value)
                  }}
                  ampm={false}
                  format="HH:mm"
                  minutesStep={15}
                  slotProps={{
                    textField: {
                      id: 'agenda-hora',
                      fullWidth: true,
                      size: 'small',
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          minHeight: '2.7rem',
                          borderRadius: '8px',
                          backgroundColor: '#fff',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        },
                        '& .MuiInputBase-input': {
                          padding: '0.62rem 0.72rem',
                        },
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#dfe5e1',
                        },
                        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#123929',
                        },
                        '& .MuiInputAdornment-root svg': {
                          width: 18,
                          height: 18,
                          color: '#59635d',
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>

            <div className="agenda-page__field-group">
              <label htmlFor="agenda-observacoes">Observações</label>
              <div className="agenda-page__textarea-wrap">
                <textarea
                  id="agenda-observacoes"
                  maxLength={300}
                  readOnly={visualizandoAgendamento || agendamentoCancelado}
                  placeholder="Adicione observações sobre o agendamento (opcional)"
                  value={observacoes}
                  onFocus={() => entrarModoEdicao()}
                  onChange={(event) => {
                    entrarModoEdicao()
                    setObservacoes(event.target.value)
                  }}
                />
                <span>{observacoes.length}/300</span>
              </div>
            </div>
          </fieldset>

          {exibirSecaoGoogleCalendario ? (
            <div
              className={`agenda-page__calendar-card${agendamentoParaCalendario ? '' : ' is-pending'}`}
            >
              <CalendarPlus size={17} aria-hidden />
              <div>
                <strong>
                  {ultimoAgendamentoSalvo
                    ? 'Agendamento criado'
                    : calendarioEhPreview
                      ? 'Adicionar ao Google Calendar'
                      : agendamentoParaCalendario
                        ? 'Agendamento selecionado'
                        : 'Google Calendar'}
                </strong>
                <p>
                  {agendamentoParaCalendario
                    ? calendarioEhPreview
                      ? 'Os dados do formulário estão prontos. Você pode adicionar ao Google Calendar antes ou depois de clicar em Agendar.'
                      : `Clique para adicionar ${agendamentoParaCalendario.cliente} ao seu Google Calendar.`
                    : camposFaltantesGoogleCalendario.length > 0
                      ? `Preencha ${camposFaltantesGoogleCalendario.join(', ')} para habilitar o botão.`
                      : 'Complete o formulário para adicionar ao Google Calendar.'}
                </p>
              </div>
              <button
                type="button"
                className="agenda-page__calendar-add-btn"
                disabled={!agendamentoParaCalendario}
                onClick={() => {
                  if (agendamentoParaCalendario) {
                    abrirAgendamentoNoCalendario(agendamentoParaCalendario)
                  }
                }}
              >
                Adicionar ao calendário
              </button>
            </div>
          ) : null}

          <footer className="agenda-page__form-actions">
            {agendamentoSelecionado && !agendamentoCancelado ? (
              <button
                type="button"
                className="agenda-page__cancel-btn"
                onClick={confirmarCancelamentoAgendamento}
              >
                Cancelar agendamento
              </button>
            ) : null}
            <button
              type="button"
              className="agenda-page__clear-btn"
              onClick={modoEdicao ? cancelarEdicaoFormulario : limparFormulario}
            >
              {agendamentoSelecionado
                ? modoEdicao
                  ? 'Cancelar edição'
                  : 'Fechar'
                : 'Limpar'}
            </button>
            {(!agendamentoSelecionado || (modoEdicao && formularioFoiAlterado())) ? (
              <button type="submit" className="agenda-page__submit-btn" disabled={salvandoAgendamento}>
                {salvandoAgendamento
                  ? 'Salvando...'
                  : agendamentoSelecionado
                    ? 'Salvar alterações'
                    : 'Agendar'}
              </button>
            ) : null}
          </footer>
        </form>

        <div className="agenda-page__notification-hint">
          <Bell size={15} aria-hidden />
          <Clock size={15} aria-hidden />
        </div>
      </aside>
      </div>

      <Dialog
        open={kitModalAberto && Boolean(kitSelecionado)}
        onClose={() => setKitModalAberto(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {camposSomenteLeitura ? 'Visualizar' : agendamentoSelecionado ? 'Editar' : 'Configurar'} {kitSelecionado?.nome}
        </DialogTitle>
        <DialogContent>
          <div className="agenda-page__kit-modal">
            <p>
              Selecione os equipamentos específicos que seguem o padrão definido para este kit.
            </p>

            {itensRastreadorKit.length > 0 ? (
              <div className="agenda-page__kit-modal-field">
                <label>Rastreador</label>
                <Autocomplete
                  options={rastreadoresOpcoesKit}
                  value={rastreadoresOpcoesKit.find((rastreador) => rastreador.id === kitSelecao.rastreadorId) ?? null}
                  loading={equipamentosCarregando}
                  readOnly={visualizandoAgendamento}
                  disabled={agendamentoCancelado}
                  onOpen={() => entrarModoEdicao()}
                  getOptionLabel={labelRastreador}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onChange={(_, option) => {
                    entrarModoEdicao()
                    setKitSelecao((current) => ({
                      ...current,
                      rastreadorId: option?.id ?? '',
                    }))
                  }}
                  noOptionsText="Nenhum rastreador compatível com o padrão"
                  size="small"
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Selecione o rastreador" />
                  )}
                />
              </div>
            ) : null}

            {itensAcessorioUnicosKit.map((item) => {
              const opcoes = (acessoriosKitPorTipo[item.referenciaId] ?? [])
                .filter((opcao) =>
                  !acessoriosJaEscolhidos.has(opcao.id)
                  || (kitSelecao.acessoriosPorTipo[item.referenciaId] ?? []).includes(opcao.id),
                )
              const selecionados = kitSelecao.acessoriosPorTipo[item.referenciaId] ?? []
              return (
                <div className="agenda-page__kit-modal-field" key={item.referenciaId}>
                  <label>{item.nomeExibicao}</label>
                  <Autocomplete
                    multiple
                    options={opcoes}
                    value={opcoes.filter((opcao) => selecionados.includes(opcao.id))}
                    loading={acessoriosKitCarregando}
                    readOnly={visualizandoAgendamento}
                    disabled={agendamentoCancelado}
                    onOpen={() => entrarModoEdicao()}
                    getOptionLabel={labelAcessorio}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    onChange={(_, options) => selecionarAcessoriosKit(item.referenciaId, options)}
                    noOptionsText="Nenhum acessório compatível encontrado"
                    size="small"
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Selecione os acessórios" />
                    )}
                  />
                </div>
              )
            })}
          </div>
        </DialogContent>
        <DialogActions>
          <button
            type="button"
            className="agenda-page__dialog-secondary"
            onClick={() => setKitModalAberto(false)}
          >
            {camposSomenteLeitura ? 'Fechar' : 'Cancelar'}
          </button>
          {!camposSomenteLeitura ? (
            <button
              type="button"
              className="agenda-page__dialog-close"
              onClick={() => confirmarSelecaoKit(true)}
            >
              Confirmar
            </button>
          ) : null}
        </DialogActions>
      </Dialog>

      <Dialog
        open={eventosAgrupadosModal.length > 0}
        onClose={() => setEventosAgrupadosModal([])}
        fullWidth
        maxWidth="sm"
        TransitionComponent={Zoom}
        transitionDuration={{ enter: 180, exit: 260 }}
      >
        <DialogTitle>
          {eventosAgrupadosModal.length} eventos entre{' '}
          {eventosAgrupadosModal[0] ? faixaHorarioDoAgendamento(eventosAgrupadosModal[0]).label : ''}
        </DialogTitle>
        <DialogContent>
          <div className="agenda-page__grouped-events-list">
            {eventosAgrupadosModal.map((item) => {
              const cidadeAgendamento = resolverCidadeAgendamento(item, instaladores)
              return (
              <button
                type="button"
                key={item.id}
                className={`agenda-page__grouped-event agenda-page__grouped-event--${item.tipo}${item.status === 'CANCELADO' ? ' is-cancelado' : ''}`}
                onClick={() => selecionarAgendamentoDoModal(item)}
              >
                <span className="agenda-page__grouped-event-time">{item.inicio} - {item.fim}</span>
                <strong>{item.equipamento}</strong>
                <span>Instalador: {item.instalador}</span>
                {cidadeAgendamento ? <span>Cidade: {cidadeAgendamento}</span> : null}
                <span>{item.cliente}</span>
                {item.observacoes ? <small>{item.observacoes}</small> : null}
              </button>
            )})}
          </div>
        </DialogContent>
        <DialogActions>
          <button
            type="button"
            className="agenda-page__dialog-close"
            onClick={() => setEventosAgrupadosModal([])}
          >
            Fechar
          </button>
        </DialogActions>
      </Dialog>
    </div>
  )
}
