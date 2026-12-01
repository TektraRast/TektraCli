import { useLocation } from 'react-router-dom'

const titles: Record<string, string> = {
  '/equipamentos/estoque/rastreadores': 'Rastreadores',
  '/equipamentos/estoque/acessorios': 'Acessórios',
  '/equipamentos/gerenciar': 'Gerenciar Equipamentos',
  '/monitoramento': 'Monitoramento',
  '/ocorrencias': 'Ocorrências',
  '/instaladores': 'Instaladores',
  '/usuarios': 'Usuários',
}

export function EmBreve() {
  const { pathname } = useLocation()
  const title = titles[pathname] ?? 'Página'

  return (
    <div className="app-page-em-breve">
      <h1>{title}</h1>
      <p>Conteúdo em construção.</p>
    </div>
  )
}
