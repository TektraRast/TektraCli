/** Chaves alinhadas ao enum ScreenPermission do backend. */
export type ScreenPermissionKey =
  | 'dashboard'
  | 'chat'
  | 'rastreadores'
  | 'acessorios'
  | 'equipamentos_gerenciar'
  | 'movimentacoes'
  | 'agendamentos'
  | 'correios'
  | 'instaladores'
  | 'clientes'
  | 'alertas'
  | 'ocorrencias'

export type ScreenPermissionDefinition = {
  key: ScreenPermissionKey
  label: string
  section: string
}

export const SCREEN_PERMISSIONS: ScreenPermissionDefinition[] = [
  { key: 'dashboard', label: 'Dashboard', section: 'Principal' },
  { key: 'chat', label: 'Chat de Dúvidas', section: 'Principal' },
  { key: 'rastreadores', label: 'Rastreadores', section: 'Operacional' },
  { key: 'acessorios', label: 'Acessórios', section: 'Operacional' },
  { key: 'equipamentos_gerenciar', label: 'Gerenciar Equipamentos', section: 'Operacional' },
  { key: 'movimentacoes', label: 'Movimentações', section: 'Operacional' },
  { key: 'agendamentos', label: 'Agendamentos', section: 'Gestão' },
  { key: 'correios', label: 'Rastreio de Pacotes', section: 'Gestão' },
  { key: 'instaladores', label: 'Instaladores', section: 'Gestão' },
  { key: 'clientes', label: 'Clientes', section: 'Gestão' },
  { key: 'alertas', label: 'Alertas', section: 'Sistema' },
  { key: 'ocorrencias', label: 'Ocorrências', section: 'Sistema' },
]

export const SCREEN_ACCESS_OPTIONS = [
  { value: 'yes', label: 'Com acesso' },
  { value: 'no', label: 'Sem acesso' },
] as const

export type ScreenAccessValue = (typeof SCREEN_ACCESS_OPTIONS)[number]['value']

export function createEmptyScreenAccessMap(): Record<ScreenPermissionKey, ScreenAccessValue> {
  return SCREEN_PERMISSIONS.reduce(
    (acc, screen) => {
      acc[screen.key] = 'no'
      return acc
    },
    {} as Record<ScreenPermissionKey, ScreenAccessValue>,
  )
}

export function screenAccessMapFromPermissions(permissoes: string[] | undefined): Record<ScreenPermissionKey, ScreenAccessValue> {
  const map = createEmptyScreenAccessMap()
  const allowed = new Set(permissoes ?? [])
  for (const screen of SCREEN_PERMISSIONS) {
    map[screen.key] = allowed.has(screen.key) ? 'yes' : 'no'
  }
  return map
}

export function permissionsFromScreenAccessMap(
  map: Record<ScreenPermissionKey, ScreenAccessValue>,
): ScreenPermissionKey[] {
  return SCREEN_PERMISSIONS.filter((s) => map[s.key] === 'yes').map((s) => s.key)
}

const PATH_RULES: { prefix: string; permission: ScreenPermissionKey }[] = [
  { prefix: '/dashboard', permission: 'dashboard' },
  { prefix: '/home', permission: 'dashboard' },
  { prefix: '/chat', permission: 'chat' },
  { prefix: '/equipamentos/estoque/rastreadores', permission: 'rastreadores' },
  { prefix: '/equipamentos/estoque/acessorios', permission: 'acessorios' },
  { prefix: '/equipamentos/gerenciar', permission: 'equipamentos_gerenciar' },
  { prefix: '/equipamentos/estoque/tipos-acessorio', permission: 'equipamentos_gerenciar' },
  { prefix: '/movimentacoes', permission: 'movimentacoes' },
  { prefix: '/agendamentos', permission: 'agendamentos' },
  { prefix: '/correios', permission: 'correios' },
  { prefix: '/instaladores', permission: 'instaladores' },
  { prefix: '/clientes', permission: 'clientes' },
  { prefix: '/alertas', permission: 'alertas' },
  { prefix: '/ocorrencias', permission: 'ocorrencias' },
]

export function getPermissionForPath(pathname: string): ScreenPermissionKey | null {
  const sorted = [...PATH_RULES].sort((a, b) => b.prefix.length - a.prefix.length)
  const match = sorted.find((rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`))
  return match?.permission ?? null
}

export function getFirstAllowedPath(permissoes: string[] | undefined, isAdmin: boolean): string {
  if (isAdmin) return '/dashboard'
  const allowed = new Set(permissoes ?? [])
  const navOrder: ScreenPermissionKey[] = [
    'dashboard',
    'chat',
    'rastreadores',
    'acessorios',
    'equipamentos_gerenciar',
    'movimentacoes',
    'agendamentos',
    'correios',
    'instaladores',
    'clientes',
    'alertas',
    'ocorrencias',
  ]
  const pathByKey: Record<ScreenPermissionKey, string> = {
    dashboard: '/dashboard',
    chat: '/chat',
    rastreadores: '/equipamentos/estoque/rastreadores',
    acessorios: '/equipamentos/estoque/acessorios',
    equipamentos_gerenciar: '/equipamentos/gerenciar',
    movimentacoes: '/movimentacoes',
    agendamentos: '/agendamentos',
    correios: '/correios/pacotes',
    instaladores: '/instaladores',
    clientes: '/clientes',
    alertas: '/alertas',
    ocorrencias: '/ocorrencias',
  }
  for (const key of navOrder) {
    if (allowed.has(key)) return pathByKey[key]
  }
  return '/acesso-negado'
}

export function userHasScreenPermission(
  permissoes: string[] | undefined,
  role: 'ADMIN' | 'USER',
  permission: ScreenPermissionKey,
): boolean {
  if (role === 'ADMIN') return true
  return (permissoes ?? []).includes(permission)
}

export function userCanAccessPath(
  pathname: string,
  permissoes: string[] | undefined,
  role: 'ADMIN' | 'USER',
): boolean {
  if (pathname === '/usuarios' || pathname.startsWith('/usuarios/')) {
    return role === 'ADMIN'
  }
  if (role === 'ADMIN') return true
  const required = getPermissionForPath(pathname)
  if (!required) return false
  return userHasScreenPermission(permissoes, role, required)
}
