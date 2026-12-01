import type { StatusAcessorio } from '../types/acessorios'
import '../pages/RastreadoresPage.css'

type Props = {
  status?: StatusAcessorio | null
}

/** Mesmo visual dos badges da tabela de rastreadores (Em Estoque / em uso). */
export function StatusAcessorioBadge({ status }: Props) {
  const emUso = status === 'EM_USO'
  const variant = emUso ? 'instalado' : 'em-estoque'
  const label = emUso ? 'Em Uso' : 'Em Estoque'

  return (
    <span className={`rastreadores-table__status-badge rastreadores-table__status-badge--${variant}`}>
      {label}
    </span>
  )
}
