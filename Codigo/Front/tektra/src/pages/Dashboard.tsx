import { useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronRight,
  FileText,
  LineChart,
  MoreVertical,
  Package,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import { PickerDay } from '@mui/x-date-pickers/PickerDay'
import type { PickerDayProps } from '@mui/x-date-pickers/PickerDay'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart as RechartsLineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import showAlert from '../components/ShowAlert/showAlert'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { useDashboardData } from '../hooks/useDashboardData'
import { alertCssClass, formatNumber, type PeriodSelection } from '../utils/dashboardMetrics'
import './styles/Dashboard.css'

function DashboardRangeDay(
  props: PickerDayProps & { rangeStart: Dayjs | null; rangeEnd: Dayjs | null },
) {
  const { rangeStart, rangeEnd, day, sx, ...pickerProps } = props

  const isStart = Boolean(rangeStart && day.isSame(rangeStart, 'day'))
  const isEnd = Boolean(rangeEnd && day.isSame(rangeEnd, 'day'))
  const hasSpan = Boolean(rangeStart && rangeEnd)
  const inSpan =
    hasSpan &&
    !day.isBefore(rangeStart!.startOf('day'), 'day') &&
    !day.isAfter(rangeEnd!.startOf('day'), 'day')
  const isMiddle = inSpan && !isStart && !isEnd
  const onlyStart = Boolean(rangeStart && !rangeEnd && day.isSame(rangeStart, 'day'))
  const selected = isStart || isEnd || onlyStart

  const extraSx = [
    isMiddle
      ? {
          borderRadius: 0,
          my: 0.25,
          bgcolor: 'rgba(18, 57, 41, 0.14)',
          '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(18, 57, 41, 0.22)' },
        }
      : undefined,
    isStart && hasSpan
      ? { borderTopLeftRadius: '50%', borderBottomLeftRadius: '50%', borderTopRightRadius: 0, borderBottomRightRadius: 0 }
      : undefined,
    isEnd && hasSpan
      ? { borderTopRightRadius: '50%', borderBottomRightRadius: '50%', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }
      : undefined,
    ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
  ].filter(Boolean)

  return (
    <PickerDay
      {...pickerProps}
      day={day}
      selected={selected}
      sx={extraSx.length > 0 ? extraSx : undefined}
    />
  )
}

function deltaClass(direction: 'up' | 'down' | 'neutral', invert = false) {
  if (direction === 'neutral') return 'kpi-delta'
  const positive = direction === 'up'
  const up = invert ? !positive : positive
  return `kpi-delta ${up ? 'kpi-delta--up' : 'kpi-delta--down'}`
}

function movementDeltaClass(delta: string) {
  if (delta.startsWith('-')) return 'movement-stat-delta movement-stat-delta--down'
  if (delta.startsWith('+')) return 'movement-stat-delta movement-stat-delta--up'
  return 'movement-stat-delta'
}

export function Dashboard() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<PeriodSelection>('30d')
  const [customFrom, setCustomFrom] = useState<Dayjs>(() => dayjs().subtract(29, 'day').startOf('day'))
  const [customTo, setCustomTo] = useState<Dayjs>(() => dayjs().startOf('day'))
  const [customAnchor, setCustomAnchor] = useState<HTMLElement | null>(null)
  const [pickerDraft, setPickerDraft] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  })

  const { loading, error, lastUpdated, refresh, metrics } = useDashboardData(period, customFrom, customTo)

  const openCustomPopover = (event: MouseEvent<HTMLElement>) => {
    setCustomAnchor(event.currentTarget)
    const from = period === 'custom' ? customFrom : dayjs().subtract(29, 'day').startOf('day')
    const to = period === 'custom' ? customTo : dayjs().startOf('day')
    setPickerDraft({ from, to })
  }

  const closeCustomPopover = () => {
    setCustomAnchor(null)
    setPickerDraft({ from: null, to: null })
  }

  const handleRangeCalendarChange = (newValue: Dayjs | null) => {
    if (!newValue) return
    const d = newValue.startOf('day')
    setPickerDraft(({ from, to }) => {
      if (!from || (from && to)) return { from: d, to: null }
      if (d.isBefore(from)) return { from: d, to: from }
      return { from, to: d }
    })
  }

  const applyCustomRange = () => {
    const { from, to } = pickerDraft
    if (!from || !to) {
      showAlert({ type: 'info', text: 'Clique em um dia para o início e em outro para o fim do período.', toast: true })
      return
    }
    let start = from.startOf('day')
    let end = to.startOf('day')
    if (start.isAfter(end)) {
      const tmp = start
      start = end
      end = tmp
    }
    setCustomFrom(start)
    setCustomTo(end)
    setPeriod('custom')
    closeCustomPopover()
  }

  const donutTotal = metrics.donut.reduce((acc, it) => acc + it.value, 0)
  const chartTicks = [0, Math.ceil(metrics.movement.chartMax / 4), Math.ceil(metrics.movement.chartMax / 2), Math.ceil(metrics.movement.chartMax * 3 / 4), metrics.movement.chartMax]

  const alertasExibidos =
    metrics.alertas.length > 0
      ? metrics.alertas.map((a) => ({
          id: String(a.id),
          className: alertCssClass(a.prioridade),
          icon: a.prioridade === 'Crítico' ? AlertTriangle : Activity,
          title: a.titulo,
          subtitle: a.subtitulo || a.tipo,
        }))
      : [
          ...(metrics.extras.naoDevolvidos > 0
            ? [{
                id: 'nao-devolvidos',
                className: 'alert--red' as const,
                icon: AlertTriangle,
                title: `${formatNumber(metrics.extras.naoDevolvidos)} equipamento${metrics.extras.naoDevolvidos > 1 ? 's' : ''} não devolvido${metrics.extras.naoDevolvidos > 1 ? 's' : ''}`,
                subtitle: 'Aguardando retirada em campo',
              }]
            : []),
          ...(metrics.extras.manutencoesPendentes > 0
            ? [{
                id: 'manutencoes',
                className: 'alert--amber' as const,
                icon: Activity,
                title: `${formatNumber(metrics.extras.manutencoesPendentes)} manutenção${metrics.extras.manutencoesPendentes > 1 ? 'ões' : ''} agendada${metrics.extras.manutencoesPendentes > 1 ? 's' : ''}`,
                subtitle: 'Nos próximos 15 dias',
              }]
            : []),
          ...(metrics.extras.instalacoesHoje > 0
            ? [{
                id: 'instalacoes-hoje',
                className: 'alert--purple' as const,
                icon: Package,
                title: `${formatNumber(metrics.extras.instalacoesHoje)} instalação${metrics.extras.instalacoesHoje > 1 ? 'ões' : ''} agendada${metrics.extras.instalacoesHoje > 1 ? 's' : ''} para hoje`,
                subtitle: 'Verifique com os instaladores',
              }]
            : []),
        ]

  return (
    <div className="dashboard-page">
      <LoadingRipple active={loading} message="Carregando dashboard..." />

      {error && !loading && (
        <div className="dashboard-header" style={{ marginBottom: 12 }}>
          <p className="dashboard-subtitle" style={{ color: '#b12a27' }}>{error}</p>
          <Button variant="outlined" size="small" onClick={() => void refresh()}>Tentar novamente</Button>
        </div>
      )}

      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-subtitle">Visão geral da operação</p>
        </div>

        <div className="dashboard-period">
          <div className="dashboard-period-pills" role="tablist" aria-label="Período">
            {(['hoje', '7d', '30d', '1y'] as const).map((p) => (
              <button
                key={p}
                type="button"
                className={`dashboard-pill${period === p ? ' is-active' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p === 'hoje' ? 'Hoje' : p === '7d' ? '7 dias' : p === '30d' ? '30 dias' : '1 ano'}
              </button>
            ))}
            <button
              type="button"
              className={`dashboard-pill dashboard-pill--text${period === 'custom' ? ' is-active' : ''}`}
              onClick={openCustomPopover}
            >
              Personalizado
            </button>
          </div>

          <Popover
            open={Boolean(customAnchor)}
            anchorEl={customAnchor}
            onClose={closeCustomPopover}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            slotProps={{ paper: { className: 'dashboard-custom-range-popover' } }}
          >
            <div className="dashboard-custom-range-inner">
              <span className="dashboard-custom-range-title">Intervalo de datas</span>
              <p className="dashboard-custom-range-hint">
                Selecione o primeiro e o último dia no calendário.
              </p>
              {pickerDraft.from && pickerDraft.to && (
                <p className="dashboard-custom-range-summary">
                  {pickerDraft.from.format('DD/MM/YYYY')} — {pickerDraft.to.format('DD/MM/YYYY')}
                </p>
              )}
              <DateCalendar
                value={pickerDraft.to ?? pickerDraft.from}
                onChange={handleRangeCalendarChange}
                referenceDate={pickerDraft.from ?? pickerDraft.to ?? undefined}
                dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
                sx={{ width: '100%', maxWidth: 360, mx: 'auto' }}
                slots={{
                  day: (dayProps) => (
                    <DashboardRangeDay
                      {...dayProps}
                      rangeStart={pickerDraft.from}
                      rangeEnd={pickerDraft.to}
                    />
                  ),
                }}
              />
              <div className="dashboard-custom-range-actions">
                <Button variant="outlined" color="inherit" size="small" onClick={closeCustomPopover}>
                  Cancelar
                </Button>
                <Button variant="contained" size="small" onClick={applyCustomRange} sx={{ bgcolor: '#123929' }}>
                  Aplicar
                </Button>
              </div>
            </div>
          </Popover>
        </div>
      </div>

      <section className="dashboard-kpis" aria-label="Resumo">
        <article
          className="kpi-card kpi-card--green kpi-card--clickable"
          onClick={() => navigate('/movimentacoes', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/movimentacoes', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          aria-label="Ver movimentações"
        >
          <div className="kpi-top">
            <div className="kpi-text">
              <div className="kpi-title">Total de Equipamentos</div>
              <div className="kpi-title">Vendidos / Comodatos</div>
            </div>
            <div className="kpi-icon kpi-icon--green" aria-hidden>
              <LineChart size={18} strokeWidth={2} />
            </div>
          </div>
          <div className="kpi-value">{formatNumber(metrics.kpis.vendidosComodatos.value)}</div>
          <div className={deltaClass(metrics.kpis.vendidosComodatos.delta.direction)}>
            {metrics.kpis.vendidosComodatos.delta.text}
          </div>
        </article>

        <article
          className="kpi-card kpi-card--purple kpi-card--clickable"
          onClick={() => navigate('/equipamentos/estoque/rastreadores', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/equipamentos/estoque/rastreadores', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          aria-label="Ver rastreadores em estoque"
        >
          <div className="kpi-top">
            <div className="kpi-text">
              <div className="kpi-title">Rastreadores em Estoque</div>
            </div>
            <div className="kpi-icon kpi-icon--purple" aria-hidden>
              <Package size={18} strokeWidth={2} />
            </div>
          </div>
          <div className="kpi-value">{formatNumber(metrics.kpis.estoque.value)}</div>
          <div className={deltaClass(metrics.kpis.estoque.delta.direction)}>
            {metrics.kpis.estoque.delta.text}
          </div>
        </article>

        <article
          className="kpi-card kpi-card--teal kpi-card--clickable"
          onClick={() => navigate('/movimentacoes', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/movimentacoes', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          aria-label="Ver instalados e ativos"
        >
          <div className="kpi-top">
            <div className="kpi-text">
              <div className="kpi-title">Instalados / Ativos</div>
            </div>
            <div className="kpi-icon kpi-icon--teal" aria-hidden>
              <Activity size={18} strokeWidth={2} />
            </div>
          </div>
          <div className="kpi-value">{formatNumber(metrics.kpis.instalados.value)}</div>
          <div className={deltaClass(metrics.kpis.instalados.delta.direction)}>
            {metrics.kpis.instalados.delta.text}
          </div>
        </article>

        <article
          className="kpi-card kpi-card--red kpi-card--clickable"
          onClick={() => navigate('/ocorrencias', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/ocorrencias', { state: { backTo: '/dashboard', backLabel: 'Voltar ao Dashboard' } })}
          aria-label="Ver extraviados e não devolvidos"
        >
          <div className="kpi-top">
            <div className="kpi-text">
              <div className="kpi-title">Extraviados / Não</div>
              <div className="kpi-title">Devolvidos</div>
            </div>
            <div className="kpi-icon kpi-icon--red" aria-hidden>
              <AlertTriangle size={18} strokeWidth={2} />
            </div>
          </div>
          <div className="kpi-value">{formatNumber(metrics.kpis.extraviados.value)}</div>
          <div className={deltaClass(metrics.kpis.extraviados.delta.direction, true)}>
            {metrics.kpis.extraviados.delta.text}
          </div>
        </article>
      </section>

      <section className="dashboard-panels" aria-label="Painéis do dashboard">
        <article className="panel panel--movement">
          <header className="panel-header">
            <h2 className="panel-title">Movimentações por período</h2>
          </header>
          <div className="panel-body">
            <div className="area-chart">
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={metrics.movement.chart} margin={{ top: 8, right: 8, left: 0, bottom: 6 }}>
                  <defs>
                    <linearGradient id="aFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#2f2f7a" stopOpacity={0.65} />
                      <stop offset="1" stopColor="#2f2f7a" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="bFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#0f8aa5" stopOpacity={0.7} />
                      <stop offset="1" stopColor="#0f8aa5" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#edf2f6" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={{ stroke: '#cfd8e0' }}
                    axisLine={{ stroke: '#d7dfe6' }}
                    tick={{ fill: '#93a0aa', fontSize: 10, fontWeight: 700 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, metrics.movement.chartMax]}
                    ticks={chartTicks}
                    tickLine={{ stroke: '#cfd8e0' }}
                    axisLine={{ stroke: '#d7dfe6' }}
                    tick={{ fill: '#93a0aa', fontSize: 10, fontWeight: 700 }}
                    width={26}
                    allowDecimals={false}
                  />
                  <Area type="monotone" dataKey="entradas" stroke="rgba(47,47,122,0.95)" strokeWidth={2.2} fill="url(#aFill)" dot={false} activeDot={false} />
                  <Area type="monotone" dataKey="saidas" stroke="rgba(15,138,165,0.95)" strokeWidth={2.2} fill="url(#bFill)" dot={false} activeDot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="movement-footer">
              <div className="movement-stat">
                <span className="movement-stat-icon movement-stat-icon--down" aria-hidden>
                  <ArrowDown size={14} strokeWidth={2.5} />
                </span>
                <div>
                  <div className="movement-stat-label">Entradas</div>
                  <div className="movement-stat-value">
                    {metrics.movement.footer.entradas}{' '}
                    <span className={movementDeltaClass(metrics.movement.footer.eDelta)}>{metrics.movement.footer.eDelta}</span>
                  </div>
                </div>
              </div>

              <div className="movement-stat">
                <span className="movement-stat-icon movement-stat-icon--up" aria-hidden>
                  <ArrowUp size={14} strokeWidth={2.5} />
                </span>
                <div>
                  <div className="movement-stat-label">Saídas</div>
                  <div className="movement-stat-value">
                    {metrics.movement.footer.saidas}{' '}
                    <span className={movementDeltaClass(metrics.movement.footer.sDelta)}>{metrics.movement.footer.sDelta}</span>
                  </div>
                </div>
              </div>

              <div className="movement-stat">
                <span className="movement-stat-icon movement-stat-icon--both" aria-hidden>
                  <ArrowLeftRight size={14} strokeWidth={2.5} />
                </span>
                <div>
                  <div className="movement-stat-label">Total de Movimentações</div>
                  <div className="movement-stat-value">
                    {metrics.movement.footer.total}{' '}
                    <span className={movementDeltaClass(metrics.movement.footer.tDelta)}>{metrics.movement.footer.tDelta}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>

        <article className="panel panel--donut">
          <header className="panel-header">
            <h2 className="panel-title">Equipamentos por status</h2>
          </header>
          <div className="panel-body panel-body--donut">
            <div className="donut-wrap" aria-label="Gráfico de rosca">
              <div className="donut">
                {/* height explícito evita height="100%" falhar em containers flex */}
                <ResponsiveContainer width="100%" height={175}>
                  <PieChart>
                    <Pie
                      data={donutTotal === 0 ? [{ label: 'vazio', value: 1, color: '#e4e9ee' }] : metrics.donut}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={40}
                      outerRadius={78}
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={donutTotal === 0 ? 0 : 2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {(donutTotal === 0 ? [{ label: 'vazio', value: 1, color: '#e4e9ee' }] : metrics.donut).map((it) => (
                        <Cell key={it.label} fill={it.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <ul className="donut-legend" aria-label="Legenda">
              {metrics.donut.map((it) => (
                <li key={it.label} className="donut-legend-item">
                  <span className="dot" style={{ background: it.color }} aria-hidden />
                  <span className="donut-legend-text">
                    <span className="donut-legend-label">{it.label}</span>
                    <span className="donut-legend-meta">
                      {it.value} ({donutTotal > 0 ? `${Math.round((it.value / donutTotal) * 100)}%` : '0%'})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        <article className="panel panel--alerts">
          <header className="panel-header panel-header--flex">
            <h2 className="panel-title">Alertas importantes</h2>
            <button type="button" className="panel-link" onClick={() => navigate('/alertas')}>Ver todos</button>
          </header>
          <div className="panel-body">
            <div className="alerts">
              {alertasExibidos.length === 0 ? (
                <p className="dashboard-empty-hint">Nenhum alerta no momento.</p>
              ) : (
                alertasExibidos.map((alerta) => {
                  const Icon = alerta.icon
                  return (
                    <div key={alerta.id} className={`alert ${alerta.className}`}>
                      <div className="alert-icon" aria-hidden><Icon size={18} strokeWidth={2} /></div>
                      <div className="alert-text">
                        <div className="alert-title">{alerta.title}</div>
                        <div className="alert-subtitle">{alerta.subtitle}</div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </article>
        <article className="panel panel--activities">
          <header className="panel-header panel-header--flex">
            <h2 className="panel-title">Atividades recentes</h2>
            <button type="button" className="panel-link" onClick={() => navigate('/movimentacoes')}>Ver todas</button>
          </header>
          <div className="panel-body panel-body--list">
            {metrics.atividades.length === 0 ? (
              <p className="dashboard-empty-hint">Nenhuma movimentação no período selecionado.</p>
            ) : (
              metrics.atividades.map((a) => (
                <div key={a.id} className="activity-item">
                  <span className={`activity-dot activity-dot--${a.kind}`} aria-hidden />
                  <div className="activity-content">
                    <div className="activity-title">{a.title}</div>
                    <div className="activity-desc">{a.desc}</div>
                  </div>
                  <span className={`activity-time${a.timeRed ? ' activity-time--red' : ' activity-time--muted'}`}>
                    {a.time}
                  </span>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel panel--scheduled">
          <header className="panel-header panel-header--flex">
            <h2 className="panel-title">Instalações agendadas</h2>
            <button type="button" className="panel-link" onClick={() => navigate('/agendamentos')}>Ver todas</button>
          </header>
          <div className="panel-body panel-body--list">
            {metrics.instalacoes.length === 0 ? (
              <p className="dashboard-empty-hint">Nenhuma instalação agendada.</p>
            ) : (
              metrics.instalacoes.map((inst) => (
                <div key={inst.id} className="sched-item">
                  <div className="sched-date">
                    <span className="sched-day">{inst.dia}</span>
                    <span className="sched-month">{inst.mes}</span>
                  </div>
                  <div className="sched-content">
                    <div className="sched-time">{inst.hora}</div>
                    <div className="sched-client">{inst.cliente}</div>
                    <div className="sched-vehicle">{inst.veiculo}</div>
                  </div>
                  <div className="sched-installer">
                    <span
                      className="sched-avatar"
                      style={{ background: inst.avatarColor }}
                      aria-hidden
                    >
                      {inst.iniciais}
                    </span>
                    <span className="sched-installer-name">{inst.instalador}</span>
                  </div>
                  <button type="button" className="sched-menu-btn" aria-label="Opções">
                    <MoreVertical size={16} strokeWidth={2} />
                  </button>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel panel--summary">
          <header className="panel-header">
            <h2 className="panel-title">Resumo rápido</h2>
          </header>
          <div className="panel-body panel-body--summary">
            <div className="summary-row" role="button" tabIndex={0} onClick={() => navigate('/clientes')} onKeyDown={(e) => e.key === 'Enter' && navigate('/clientes')}>
              <span className="summary-icon" style={{ background: '#e8e7f6', color: '#4e44c8' }} aria-hidden>
                <Users size={14} strokeWidth={2} />
              </span>
              <span className="summary-label">Total de clientes ativos</span>
              <span className="summary-value">{metrics.resumo.clientesAtivos}</span>
              <ChevronRight size={14} className="summary-chevron" aria-hidden />
            </div>
            <div className="summary-row" role="button" tabIndex={0} onClick={() => navigate('/movimentacoes')} onKeyDown={(e) => e.key === 'Enter' && navigate('/movimentacoes')}>
              <span className="summary-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }} aria-hidden>
                <FileText size={14} strokeWidth={2} />
              </span>
              <span className="summary-label">Contratos ativos</span>
              <span className="summary-value">{metrics.resumo.contratosAtivos}</span>
              <ChevronRight size={14} className="summary-chevron" aria-hidden />
            </div>
            <div className="summary-row" role="button" tabIndex={0} onClick={() => navigate('/equipamentos/estoque/rastreadores')} onKeyDown={(e) => e.key === 'Enter' && navigate('/equipamentos/estoque/rastreadores')}>
              <span className="summary-icon" style={{ background: '#fef9c3', color: '#ca8a04' }} aria-hidden>
                <ShieldCheck size={14} strokeWidth={2} />
              </span>
              <span className="summary-label">Equipamentos em manutenção</span>
              <span className="summary-value">{metrics.resumo.emManutencao}</span>
              <ChevronRight size={14} className="summary-chevron" aria-hidden />
            </div>
            <div className="summary-perf">
              <div className="summary-perf-top">
                <span className="summary-perf-title">Desempenho geral</span>
                <span className="summary-perf-delta">{metrics.resumo.desempenhoDelta.text}</span>
              </div>
              <div className="summary-perf-chart">
                <ResponsiveContainer width="100%" height={50}>
                  <RechartsLineChart data={metrics.resumo.sparkline}>
                    <Line type="monotone" dataKey="v" stroke="#2bd67b" strokeWidth={2} dot={false} />
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </article>
      </section>

      <footer className="dashboard-footer">
        <button type="button" className="panel-link" onClick={() => void refresh()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          <RefreshCw size={13} className="dashboard-footer-icon" aria-hidden />
          <span>Atualizar</span>
        </button>
        <span>
          Última atualização: {lastUpdated ? lastUpdated.format('DD/MM/YYYY HH:mm') : '—'}
        </span>
      </footer>
    </div>
  )
}
