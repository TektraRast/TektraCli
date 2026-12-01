import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import type { AgendamentoResponse } from '../services/agendamentosApi'
import type { MovimentacaoResponse } from '../services/movimentacoesApi'
import type { StatusRastreador } from '../services/rastreadoresApi'
import type { Alerta } from '../types/alertas'
import type { Ocorrencia } from '../types/ocorrencia'

export type PeriodKey = 'hoje' | '7d' | '30d' | '1y'
export type PeriodSelection = PeriodKey | 'custom'

export type RastreadorDashboard = {
  id: string
  marca?: string | null
  modelo?: string | null
  configurado?: string | null
  status?: StatusRastreador | null
}

export type DateRange = { from: Dayjs; to: Dayjs }

export type DeltaInfo = {
  text: string
  direction: 'up' | 'down' | 'neutral'
}

export type MovementChartPoint = {
  x: number
  label: string
  entradas: number
  saidas: number
}

export type DonutItem = { label: string; value: number; color: string }

export type AtividadeItem = {
  id: string
  kind: 'instalacao' | 'devolucao' | 'manutencao' | 'extravio'
  title: string
  desc: string
  time: string
  timeRed: boolean
}

export type InstalacaoAgendadaItem = {
  id: string
  dia: string
  mes: string
  hora: string
  cliente: string
  veiculo: string
  iniciais: string
  instalador: string
  avatarColor: string
}

const AVATAR_COLORS = ['#6366f1', '#0f8aa5', '#e08c28', '#c13d38', '#123929', '#7c3aed']

export function resolveDateRange(
  period: PeriodSelection,
  customFrom: Dayjs,
  customTo: Dayjs,
): DateRange {
  const today = dayjs().startOf('day')
  switch (period) {
    case 'hoje':
      return { from: today, to: today }
    case '7d':
      return { from: today.subtract(6, 'day'), to: today }
    case '30d':
      return { from: today.subtract(29, 'day'), to: today }
    case '1y':
      return { from: today.subtract(364, 'day'), to: today }
    case 'custom':
      return { from: customFrom.startOf('day'), to: customTo.startOf('day') }
  }
}

export function previousDateRange(range: DateRange): DateRange {
  const days = range.to.diff(range.from, 'day') + 1
  return {
    from: range.from.subtract(days, 'day'),
    to: range.from.subtract(1, 'day'),
  }
}

export function parseMovimentacaoDate(dataBR: string): Dayjs | null {
  const [dataParte, horaParte] = dataBR.split(' ')
  if (!dataParte) return null
  const parts = dataParte.split('/')
  if (parts.length !== 3) return null
  const [dia, mes, ano] = parts
  const horaNormalizada = horaParte?.trim() ? `${horaParte}:00` : '00:00:00'
  const parsed = dayjs(`${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')} ${horaNormalizada}`)
  return parsed.isValid() ? parsed : null
}

export function isWithinRange(date: Dayjs, range: DateRange): boolean {
  return !date.isBefore(range.from, 'day') && !date.isAfter(range.to, 'day')
}

export function filterMovimentacoesByRange(
  movimentacoes: MovimentacaoResponse[],
  range: DateRange,
): MovimentacaoResponse[] {
  return movimentacoes.filter((m) => {
    const data = parseMovimentacaoDate(m.dataOperacao)
    return data ? isWithinRange(data, range) : false
  })
}

export function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR')
}

export function formatDelta(current: number, previous: number): DeltaInfo {
  if (previous === 0) {
    if (current === 0) return { text: 'sem variação no período anterior', direction: 'neutral' }
    return { text: '+100% em relação ao período anterior', direction: 'up' }
  }
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return { text: 'sem variação em relação ao período anterior', direction: 'neutral' }
  const sign = pct > 0 ? '+' : ''
  return {
    text: `${sign}${pct}% em relação ao período anterior`,
    direction: pct > 0 ? 'up' : 'down',
  }
}

export function countInstalacoesPeriodo(movimentacoes: MovimentacaoResponse[]): number {
  return movimentacoes.filter((m) => m.evento === 'INSTALACAO').length
}

export function countEntradasEstoque(movimentacoes: MovimentacaoResponse[]): number {
  return movimentacoes.filter(
    (m) => m.evento === 'RETIRADA' && m.equipamentoRecuperado !== false,
  ).length
}

export function countSaidasEstoque(movimentacoes: MovimentacaoResponse[]): number {
  return movimentacoes.filter((m) => m.evento === 'INSTALACAO').length
}

export function countRastreadoresEstoque(rastreadores: RastreadorDashboard[]): number {
  return rastreadores.filter((r) => r.status === 'DISPONIVEL' || !r.status).length
}

export function countRastreadoresInstalados(rastreadores: RastreadorDashboard[]): number {
  return rastreadores.filter((r) =>
    r.status === 'EM_USO' ||
    r.status === 'EM_MANUTENCAO' ||
    r.status === 'RETIRADA_AGENDADA',
  ).length
}

export function countExtraviadosNaoDevolvidos(
  rastreadores: RastreadorDashboard[],
  ocorrencias: Ocorrencia[],
): number {
  const aguardando = rastreadores.filter((r) => r.status === 'AGUARDANDO_RETIRADA').length
  const ocorrenciasAbertas = ocorrencias.filter(
    (o) => o.tipo === 'EQUIPAMENTO_NAO_DEVOLVIDO' && o.status !== 'RESOLVIDO',
  ).length
  return aguardando + ocorrenciasAbertas
}

export function buildDonutItems(rastreadores: RastreadorDashboard[]): DonutItem[] {
  const emEstoque = rastreadores.filter((r) => r.status === 'DISPONIVEL' || !r.status).length
  const instalados = rastreadores.filter((r) =>
    r.status === 'EM_USO' || r.status === 'EM_MANUTENCAO' || r.status === 'RETIRADA_AGENDADA',
  ).length
  const extraviados = rastreadores.filter((r) => r.status === 'AGUARDANDO_RETIRADA').length

  return [
    { label: 'Em estoque', value: emEstoque, color: '#2f2f7a' },
    { label: 'Instalados', value: instalados, color: '#0f8aa5' },
    { label: 'Extraviados', value: extraviados, color: '#b12a27' },
  ]
}

export function buildMovementChart(
  movimentacoes: MovimentacaoResponse[],
  range: DateRange,
): MovementChartPoint[] {
  const days = range.to.diff(range.from, 'day') + 1
  const bucketCount = days <= 14 ? days : days <= 60 ? Math.ceil(days / 7) : Math.min(12, Math.ceil(days / 30))
  const useWeekly = days > 14 && days <= 60
  const useMonthly = days > 60

  const buckets: MovementChartPoint[] = Array.from({ length: bucketCount }, (_, i) => ({
    x: i,
    label: '',
    entradas: 0,
    saidas: 0,
  }))

  for (const mov of movimentacoes) {
    const data = parseMovimentacaoDate(mov.dataOperacao)
    if (!data || !isWithinRange(data, range)) continue

    let index: number
    if (useMonthly) {
      index = Math.min(bucketCount - 1, Math.floor(data.diff(range.from, 'month')))
    } else if (useWeekly) {
      index = Math.min(bucketCount - 1, Math.floor(data.diff(range.from, 'day') / 7))
    } else {
      index = data.diff(range.from, 'day')
    }

    if (index < 0 || index >= bucketCount) continue

    if (mov.evento === 'INSTALACAO') buckets[index].saidas += 1
    if (mov.evento === 'RETIRADA' && mov.equipamentoRecuperado !== false) buckets[index].entradas += 1
  }

  buckets.forEach((bucket, i) => {
    if (useMonthly) {
      const start = range.from.add(i, 'month')
      bucket.label = start.format('MMM')
    } else if (useWeekly) {
      const start = range.from.add(i * 7, 'day')
      bucket.label = start.format('DD/MM')
    } else {
      bucket.label = range.from.add(i, 'day').format('DD/MM')
    }
  })

  return buckets
}

export function buildSparklineData(movimentacoes: MovimentacaoResponse[], range: DateRange): Array<{ v: number }> {
  const days = Math.min(7, range.to.diff(range.from, 'day') + 1)
  const start = range.to.subtract(days - 1, 'day')
  return Array.from({ length: days }, (_, i) => {
    const day = start.add(i, 'day')
    const count = movimentacoes.filter((m) => {
      const data = parseMovimentacaoDate(m.dataOperacao)
      return data?.isSame(day, 'day')
    }).length
    return { v: count }
  })
}

function formatRelativeTime(date: Dayjs): string {
  const diffMin = dayjs().diff(date, 'minute')
  if (diffMin < 1) return 'Agora'
  if (diffMin < 60) return `Há ${diffMin} min`
  const diffH = dayjs().diff(date, 'hour')
  if (diffH < 24) return `Há ${diffH} hora${diffH > 1 ? 's' : ''}`
  const diffD = dayjs().diff(date, 'day')
  if (diffD < 7) return `Há ${diffD} dia${diffD > 1 ? 's' : ''}`
  return date.format('DD/MM/YYYY')
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '??'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function avatarColorFromName(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash + name.charCodeAt(i) * (i + 1)) % AVATAR_COLORS.length
  return AVATAR_COLORS[hash] ?? AVATAR_COLORS[0]
}

export function buildAtividadesRecentes(movimentacoes: MovimentacaoResponse[]): AtividadeItem[] {
  const sorted = [...movimentacoes].sort((a, b) => {
    const da = parseMovimentacaoDate(a.dataOperacao)?.valueOf() ?? 0
    const db = parseMovimentacaoDate(b.dataOperacao)?.valueOf() ?? 0
    return db - da
  })

  return sorted.slice(0, 4).map((m) => {
    const data = parseMovimentacaoDate(m.dataOperacao)
    const veiculoTxt = [m.veiculo, m.placa].filter(Boolean).join(' – ')
    const baseDesc = `Rastreador ${m.rastreadorId}${veiculoTxt ? ` — ${veiculoTxt}` : ''}${m.cliente ? ` (${m.cliente})` : ''}`

    if (m.evento === 'INSTALACAO') {
      return {
        id: String(m.id),
        kind: 'instalacao',
        title: 'Instalação realizada',
        desc: baseDesc,
        time: data ? formatRelativeTime(data) : m.dataOperacao,
        timeRed: false,
      }
    }
    if (m.evento === 'RETIRADA') {
      const naoRecuperado = m.equipamentoRecuperado === false
      return {
        id: String(m.id),
        kind: naoRecuperado ? 'extravio' : 'devolucao',
        title: naoRecuperado ? 'Equipamento não devolvido' : 'Rastreador devolvido',
        desc: baseDesc,
        time: data ? formatRelativeTime(data) : m.dataOperacao,
        timeRed: naoRecuperado,
      }
    }
    if (m.evento === 'MANUTENCAO') {
      return {
        id: String(m.id),
        kind: 'manutencao',
        title: 'Manutenção registrada',
        desc: baseDesc,
        time: data ? formatRelativeTime(data) : m.dataOperacao,
        timeRed: false,
      }
    }
    return {
      id: String(m.id),
      kind: 'instalacao',
      title: 'Transferência registrada',
      desc: baseDesc,
      time: data ? formatRelativeTime(data) : m.dataOperacao,
      timeRed: false,
    }
  })
}

export function buildInstalacoesAgendadas(agendamentos: AgendamentoResponse[]): InstalacaoAgendadaItem[] {
  const hoje = dayjs().startOf('day')

  return agendamentos
    .filter((a) => {
      const tipo = a.tipoAgendamento?.trim().toUpperCase()
      const status = a.status?.trim().toUpperCase()
      if (tipo !== 'INSTALACAO' || status !== 'AGENDADO') return false
      const data = dayjs(a.dataAgendamento)
      return data.isValid() && !data.isBefore(hoje, 'day')
    })
    .sort((a, b) => {
      const da = dayjs(`${a.dataAgendamento} ${a.horarioInicio}`)
      const db = dayjs(`${b.dataAgendamento} ${b.horarioInicio}`)
      return da.valueOf() - db.valueOf()
    })
    .slice(0, 4)
    .map((a) => {
      const data = dayjs(a.dataAgendamento)
      const instalador = a.instaladorNome?.trim() || 'Instalador'
      return {
        id: String(a.id),
        dia: data.format('DD'),
        mes: data.format('MMM').toUpperCase(),
        hora: a.horarioInicio?.slice(0, 5) ?? '—',
        cliente: a.cliente,
        veiculo: a.equipamentoNome?.trim() || a.rastreadorId || 'Equipamento a definir',
        iniciais: initialsFromName(instalador),
        instalador,
        avatarColor: avatarColorFromName(instalador),
      }
    })
}

export function pickAlertasImportantes(alertas: Alerta[]): Alerta[] {
  const prioridadePeso: Record<string, number> = {
    Crítico: 0,
    Atenção: 1,
    Informativo: 2,
  }

  return [...alertas]
    .filter((a) => !a.status?.toLowerCase().includes('resolvido'))
    .sort((a, b) => {
      const pa = prioridadePeso[a.prioridade] ?? 3
      const pb = prioridadePeso[b.prioridade] ?? 3
      return pa - pb
    })
    .slice(0, 3)
}

export function alertCssClass(prioridade: string): 'alert--red' | 'alert--amber' | 'alert--purple' {
  if (prioridade === 'Crítico') return 'alert--red'
  if (prioridade === 'Atenção') return 'alert--amber'
  return 'alert--purple'
}

export function countContratosAtivos(rastreadores: RastreadorDashboard[]): number {
  return rastreadores.filter((r) =>
    r.status === 'EM_USO' ||
    r.status === 'EM_MANUTENCAO' ||
    r.status === 'AGUARDANDO_RETIRADA' ||
    r.status === 'RETIRADA_AGENDADA',
  ).length
}

export function countManutencoesPendentes(agendamentos: AgendamentoResponse[]): number {
  const limite = dayjs().add(15, 'day')
  return agendamentos.filter((a) => {
    const tipo = a.tipoAgendamento?.trim().toUpperCase()
    const status = a.status?.trim().toUpperCase()
    if (tipo !== 'MANUTENCAO' || status !== 'AGENDADO') return false
    const data = dayjs(a.dataAgendamento)
    return data.isValid() && !data.isAfter(limite, 'day') && !data.isBefore(dayjs(), 'day')
  }).length
}

export function countInstalacoesHoje(agendamentos: AgendamentoResponse[]): number {
  return agendamentos.filter((a) => {
    const tipo = a.tipoAgendamento?.trim().toUpperCase()
    const status = a.status?.trim().toUpperCase()
    if (tipo !== 'INSTALACAO' || status !== 'AGENDADO') return false
    return dayjs(a.dataAgendamento).isSame(dayjs(), 'day')
  }).length
}
