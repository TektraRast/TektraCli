import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock,
  LineChart,
  LogIn,
  LogOut,
  KeyRound,
  Menu,
  MessageCircle,
  Package,
  Phone,
  Settings,
  User,
  Users,
  Wrench,
} from 'lucide-react'
import './AppLayout.css'
import { userRoleLabel } from '../types/users'
import { useAuth } from '../contexts/AuthContext'
import { listarAlertas } from '../services/alertasApi'
import type { Alerta } from '../types/alertas'
import { useSessionExpiry } from '../hooks/useSessionExpiry'
import { ChangeOwnPasswordModal } from '../components/modals/User/ChangeOwnPasswordModal'

type JwtPayload = {
  sub?: string
  name?: string
  [key: string]: unknown
}

function parseJwt(token: string): JwtPayload | null {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    )
    return JSON.parse(json) as JwtPayload
  } catch {
    return null
  }
}

function getInitials(name?: string): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function alertaPriorityClass(prioridade: string): string {
  const normalized = prioridade.toLowerCase()
  if (normalized.includes('crít') || normalized.includes('critic')) return 'app-layout-alerts-item__pill--critical'
  if (normalized.includes('aten')) return 'app-layout-alerts-item__pill--warning'
  return 'app-layout-alerts-item__pill--info'
}

export function AppLayout() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const navState = state as { backTo?: string; backLabel?: string } | null
  const backTo = navState?.backTo ?? null
  const backLabel = navState?.backLabel ?? 'Voltar'
  const outletFlush = pathname === '/chat' || pathname === '/correios'

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [equipOpen, setEquipOpen] = useState(() => pathname.startsWith('/equipamentos'))
  const [estoqueOpen, setEstoqueOpen] = useState(() => pathname.startsWith('/equipamentos/estoque'))
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [alerts, setAlerts] = useState<Alerta[]>([])
  const [alertsLoading, setAlertsLoading] = useState(false)
  const [senhaAberta, setSenhaAberta] = useState(false)
  const bellRef = useRef<HTMLDivElement | null>(null)

  const token = localStorage.getItem('token')
  const jwtPayload = token ? parseJwt(token) : null
  const fallbackName = jwtPayload?.name || jwtPayload?.sub || 'Usuário'

  const { user: sessionUser, loading: sessionLoading, hasPermission, isAdmin } = useAuth()

  const closeSidebar = () => setSidebarOpen(false)

  // Monitora expiração do JWT e dispara avisos/logout automático
  const { minutosRestantes } = useSessionExpiry()
  const mostrarBannerSessao = minutosRestantes !== null && minutosRestantes <= 30
  const bannerSessaoCritico = minutosRestantes !== null && minutosRestantes <= 5

  const permissionsReady = !sessionLoading && sessionUser != null

  const showPrincipal = permissionsReady && (hasPermission('dashboard') || hasPermission('chat'))
  const showEstoque =
    permissionsReady && (hasPermission('rastreadores') || hasPermission('acessorios'))
  const showEquipamentos =
    permissionsReady &&
    (showEstoque || hasPermission('equipamentos_gerenciar'))
  const showOperacional =
    permissionsReady && (showEquipamentos || hasPermission('movimentacoes'))
  const showGestao =
    permissionsReady &&
    (hasPermission('agendamentos') ||
      hasPermission('correios') ||
      hasPermission('instaladores') ||
      hasPermission('clientes'))
  const showSistema =
    permissionsReady &&
    (hasPermission('alertas') || hasPermission('ocorrencias') || isAdmin)
  const canSeeAlerts = permissionsReady && hasPermission('alertas')
  const latestAlerts = useMemo(() => {
    return [...alerts].sort((a, b) => b.id - a.id).slice(0, 5)
  }, [alerts])

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/login', { replace: true })
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `app-layout-side-link${isActive ? ' is-active' : ''}`

  const equipBranchActive = pathname.startsWith('/equipamentos')
  const estoqueBranchActive = pathname.startsWith('/equipamentos/estoque')

  useEffect(() => {
    const isEquipamentos = pathname.startsWith('/equipamentos')
    const isEstoque = pathname.startsWith('/equipamentos/estoque')

    setEquipOpen(isEquipamentos)
    setEstoqueOpen(isEstoque)
  }, [pathname])

  useEffect(() => {
    if (!token) {
      navigate('/', { replace: true })
      return
    }
  }, [token, navigate])

  const carregarAlertasPainel = useCallback(async () => {
    if (!canSeeAlerts) {
      setAlerts([])
      return
    }
    setAlertsLoading(true)
    try {
      const data = await listarAlertas()
      setAlerts(data)
    } catch {
      setAlerts([])
    } finally {
      setAlertsLoading(false)
    }
  }, [canSeeAlerts])

  useEffect(() => {
    void carregarAlertasPainel()
  }, [carregarAlertasPainel])

  useEffect(() => {
    const aoVoltarParaAba = () => {
      if (document.visibilityState === 'visible') {
        void carregarAlertasPainel()
      }
    }
    document.addEventListener('visibilitychange', aoVoltarParaAba)
    return () => document.removeEventListener('visibilitychange', aoVoltarParaAba)
  }, [carregarAlertasPainel])

  useEffect(() => {
    if (!alertsOpen) return

    function onClickOutside(event: MouseEvent) {
      if (!bellRef.current?.contains(event.target as Node)) {
        setAlertsOpen(false)
      }
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setAlertsOpen(false)
    }

    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [alertsOpen])

  const sessionFetched = !sessionLoading

  const displayName = sessionUser?.name ?? fallbackName
  const displayRoleLine =
    sessionUser != null
      ? userRoleLabel(sessionUser.role)
      : sessionFetched && token
        ? '—'
        : ''

  const userInitials = getInitials(displayName)

  return (
    <div className="app-layout">
      <header className="app-layout-header">
        <div className="app-layout-header-left">
          <button
            type="button"
            className="app-layout-icon-btn"
            aria-label="Abrir menu"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={26} strokeWidth={2} aria-hidden />
          </button>
          <div className="app-layout-header-divider" aria-hidden />
          <NavLink to="/dashboard" className="app-layout-header-wordmark" aria-label="Ir para o Dashboard">
            <img
              className="app-layout-header-logo"
              src="/tektra-logo-fundo-claro.png"
              alt="Tektra"
              decoding="async"
            />
          </NavLink>
        </div>
        <div className="app-layout-alerts" ref={bellRef}>
          <button
            type="button"
            className="app-layout-icon-btn app-layout-bell-btn"
            aria-label="Notificações"
            aria-expanded={alertsOpen}
            onClick={() => {
              setAlertsOpen((aberto) => {
                const proximo = !aberto
                if (proximo) {
                  void carregarAlertasPainel()
                }
                return proximo
              })
            }}
          >
            <Bell size={22} strokeWidth={1.75} aria-hidden />
            {alerts.length > 0 ? <span className="app-layout-bell-dot" aria-hidden /> : null}
          </button>

          {alertsOpen ? (
            <div className="app-layout-alerts-popover" role="dialog" aria-label="Últimos alertas do sistema">
              <header className="app-layout-alerts-popover__head">
                <div>
                  <p className="app-layout-alerts-popover__title">Últimos alertas</p>
                  <p className="app-layout-alerts-popover__subtitle">
                    {alerts.length} {alerts.length === 1 ? 'alerta recebido' : 'alertas recebidos'}
                  </p>
                </div>
                <button
                  type="button"
                  className="app-layout-alerts-popover__see-all"
                  onClick={() => {
                    setAlertsOpen(false)
                    navigate('/alertas')
                  }}
                >
                  Ver todos
                </button>
              </header>

              <div className="app-layout-alerts-popover__list">
                {alertsLoading ? (
                  <p className="app-layout-alerts-popover__empty">Carregando alertas...</p>
                ) : latestAlerts.length === 0 ? (
                  <p className="app-layout-alerts-popover__empty">Nenhum alerta novo no momento.</p>
                ) : (
                  latestAlerts.map((alerta) => (
                    <button
                      key={alerta.id}
                      type="button"
                      className="app-layout-alerts-item"
                      onClick={() => {
                        setAlertsOpen(false)
                        navigate('/alertas')
                      }}
                    >
                      <span className={`app-layout-alerts-item__pill ${alertaPriorityClass(alerta.prioridade)}`}>
                        {alerta.prioridade}
                      </span>
                      <div className="app-layout-alerts-item__body">
                        <p className="app-layout-alerts-item__title">{alerta.titulo}</p>
                        <p className="app-layout-alerts-item__meta">
                          {alerta.tipo} • {alerta.data}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      </header>

      {sidebarOpen ? (
        <button
          type="button"
          className="app-layout-backdrop"
          aria-label="Fechar menu"
          onClick={closeSidebar}
        />
      ) : null}

      <aside
        className={`app-layout-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-hidden={!sidebarOpen}
      >
        <div className="app-layout-sidebar-inner">
          <header className="app-layout-sidebar-header">
            <button
              type="button"
              className="app-layout-sidebar-close"
              aria-label="Fechar menu"
              onClick={closeSidebar}
            >
              <Menu size={22} strokeWidth={2} aria-hidden />
            </button>
          </header>

          <nav className="app-layout-side-nav" aria-label="Navegação">
            {showPrincipal ? (
            <div className="app-layout-nav-section">
              <p className="app-layout-nav-section-label" id="sidebar-sec-principal">
                Principal
              </p>
              <div
                className="app-layout-nav-section-body"
                role="group"
                aria-labelledby="sidebar-sec-principal"
              >
                {hasPermission('dashboard') ? (
                <NavLink to="/dashboard" className={navClass} end onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <LineChart size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Dashboard</span>
                </NavLink>
                ) : null}

                {hasPermission('chat') ? (
                <NavLink to="/chat" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <MessageCircle size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Chat de Dúvidas</span>
                </NavLink>
                ) : null}
              </div>
            </div>
            ) : null}

            {showOperacional ? (
            <div className="app-layout-nav-section">
              <p className="app-layout-nav-section-label" id="sidebar-sec-operacional">
                Operacional
              </p>
              <div
                className="app-layout-nav-section-body"
                role="group"
                aria-labelledby="sidebar-sec-operacional"
              >
                {showEquipamentos ? (
                <div className="app-layout-side-group">
                  <button
                    type="button"
                    className={`app-layout-side-toggle${equipOpen ? ' is-open' : ''}${equipBranchActive ? ' is-branch-active' : ''}`}
                    aria-expanded={equipOpen}
                    onClick={() => setEquipOpen((v) => !v)}
                  >
                    <span className="app-layout-side-icon" aria-hidden>
                      <Wrench size={20} strokeWidth={1.75} />
                    </span>
                    <span className="app-layout-side-text app-layout-side-toggle-label">Equipamentos</span>
                    {equipOpen ? (
                      <ChevronDown size={18} strokeWidth={2} className="app-layout-side-chevron" aria-hidden />
                    ) : (
                      <ChevronRight size={18} strokeWidth={2} className="app-layout-side-chevron" aria-hidden />
                    )}
                  </button>

                  {equipOpen ? (
                    <div className="app-layout-side-nested">
                      {showEstoque ? (
                      <button
                        type="button"
                        className={`app-layout-side-toggle app-layout-side-toggle--sub${estoqueOpen ? ' is-open' : ''}${estoqueBranchActive ? ' is-branch-active' : ''}`}
                        aria-expanded={estoqueOpen}
                        onClick={() => setEstoqueOpen((v) => !v)}
                      >
                        <span className="app-layout-side-icon" aria-hidden>
                          <Package size={20} strokeWidth={1.75} />
                        </span>
                        <span className="app-layout-side-text app-layout-side-toggle-label">Estoque</span>
                        {estoqueOpen ? (
                          <ChevronDown size={18} strokeWidth={2} className="app-layout-side-chevron" aria-hidden />
                        ) : (
                          <ChevronRight size={18} strokeWidth={2} className="app-layout-side-chevron" aria-hidden />
                        )}
                      </button>
                      ) : null}

                      {showEstoque && estoqueOpen ? (
                        <div className="app-layout-side-nested app-layout-side-nested--deep">
                          {hasPermission('rastreadores') ? (
                          <NavLink
                            to="/equipamentos/estoque/rastreadores"
                            className={(s) => `${navClass(s)} app-layout-side-link--nested`}
                            onClick={closeSidebar}
                          >
                            Rastreadores
                          </NavLink>
                          ) : null}
                          {hasPermission('acessorios') ? (
                          <NavLink
                            to="/equipamentos/estoque/acessorios"
                            className={(s) => `${navClass(s)} app-layout-side-link--nested`}
                            onClick={closeSidebar}
                          >
                            Acessórios
                          </NavLink>
                          ) : null}
                        </div>
                      ) : null}

                      {hasPermission('equipamentos_gerenciar') ? (
                      <NavLink
                        to="/equipamentos/gerenciar"
                        className={(state) =>
                          `${navClass(state)} app-layout-side-link--in-tree`
                        }
                        onClick={closeSidebar}
                      >
                        <span className="app-layout-side-icon" aria-hidden>
                          <Settings size={20} strokeWidth={1.75} />
                        </span>
                        <span className="app-layout-side-text">Gerenciar Equipamentos</span>
                      </NavLink>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                ) : null}

                {hasPermission('movimentacoes') ? (
                <NavLink to="/movimentacoes" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <ArrowLeftRight size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Movimentações</span>
                </NavLink>
                ) : null}
              </div>
            </div>
            ) : null}

            {showGestao ? (
            <div className="app-layout-nav-section">
              <p className="app-layout-nav-section-label" id="sidebar-sec-gestao">
                Gestão
              </p>
              <div
                className="app-layout-nav-section-body"
                role="group"
                aria-labelledby="sidebar-sec-gestao"
              >
                {hasPermission('agendamentos') ? (
                <NavLink to="/agendamentos" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <CalendarDays size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Agendamentos</span>
                </NavLink>
                ) : null}

                {hasPermission('correios') ? (
                <NavLink to="/correios/pacotes" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <Package size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Rastreio de Pacotes</span>
                </NavLink>
                ) : null}

                {hasPermission('instaladores') ? (
                <NavLink to="/instaladores" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <Users size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Instaladores</span>
                </NavLink>
                ) : null}

                {hasPermission('clientes') ? (
                <NavLink to="/clientes" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <Users size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Clientes</span>
                </NavLink>
                ) : null}
              </div>
            </div>
            ) : null}

            {showSistema ? (
            <div className="app-layout-nav-section">
              <p className="app-layout-nav-section-label" id="sidebar-sec-sistema">
                Sistema
              </p>
              <div
                className="app-layout-nav-section-body"
                role="group"
                aria-labelledby="sidebar-sec-sistema"
              >
                {hasPermission('alertas') ? (
                <NavLink to="/alertas" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <Bell size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Alertas</span>
                  <span className="app-layout-side-badge" aria-label={`${alerts.length} alertas`}>
                    {alerts.length}
                  </span>
                </NavLink>
                ) : null}

                {hasPermission('ocorrencias') ? (
                <NavLink to="/ocorrencias" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <Phone size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Ocorrências</span>
                </NavLink>
                ) : null}

                {isAdmin ? (
                <NavLink to="/usuarios" className={navClass} onClick={closeSidebar}>
                  <span className="app-layout-side-icon" aria-hidden>
                    <User size={20} strokeWidth={1.75} />
                  </span>
                  <span className="app-layout-side-text">Usuários</span>
                </NavLink>
                ) : null}
              </div>
            </div>
            ) : null}
          </nav>

          <footer className="app-layout-user-card">
            <div className="app-layout-user-card-info">
              <div className="app-layout-user-avatar" aria-hidden>
                {userInitials}
              </div>
              <div className="app-layout-user-text">
                <span className="app-layout-user-name">{displayName}</span>
                {sessionFetched ? (
                  <span className="app-layout-user-role">{displayRoleLine}</span>
                ) : (
                  <span className="app-layout-user-role app-layout-user-role--muted">…</span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="app-layout-logout-btn"
              onClick={() => {
                closeSidebar()
                setSenhaAberta(true)
              }}
              aria-label="Alterar a própria senha"
            >
              <KeyRound size={18} strokeWidth={2} aria-hidden />
              <span>Alterar senha</span>
            </button>
            <button
              type="button"
              className="app-layout-logout-btn"
              onClick={handleLogout}
              aria-label="Sair da conta"
            >
              <LogOut size={18} strokeWidth={2} aria-hidden />
              <span>Sair</span>
            </button>
          </footer>
        </div>
      </aside>

      <main className="app-layout-main">
        {backTo && !outletFlush ? (
          <div className="app-layout-back-bar">
            <button
              type="button"
              className="app-layout-back-btn"
              onClick={() => navigate(backTo)}
              aria-label={backLabel}
            >
              <ArrowLeft size={16} strokeWidth={2.5} aria-hidden />
              <span>{backLabel}</span>
            </button>
          </div>
        ) : null}
        <div
          className={
            outletFlush
              ? 'app-layout-outlet app-layout-outlet--flush'
              : 'app-layout-outlet'
          }
        >
          {mostrarBannerSessao ? (
            <div
              className={`session-banner${bannerSessaoCritico ? ' session-banner--critical' : ' session-banner--warning'}`}
              role="alert"
              aria-live="polite"
            >
              <span className="session-banner__icon" aria-hidden>
                <Clock size={18} strokeWidth={2.5} />
              </span>
              <span className="session-banner__text">
                {bannerSessaoCritico
                  ? `Sua sessão expira em menos de ${minutosRestantes} ${minutosRestantes === 1 ? 'minuto' : 'minutos'}! Faça login novamente para não perder seu trabalho.`
                  : `Sua sessão expira em ${minutosRestantes} ${minutosRestantes === 1 ? 'minuto' : 'minutos'}. Salve seu trabalho ou faça login novamente.`}
              </span>
              <button
                type="button"
                className="session-banner__btn"
                onClick={() => {
                  localStorage.removeItem('token')
                  window.location.href = '/login'
                }}
              >
                <LogIn size={14} strokeWidth={2.5} />
                Fazer login novamente
              </button>
            </div>
          ) : null}
          <Outlet />
        </div>
      </main>
      <ChangeOwnPasswordModal open={senhaAberta} onClose={() => setSenhaAberta(false)} />
    </div>
  )
}
