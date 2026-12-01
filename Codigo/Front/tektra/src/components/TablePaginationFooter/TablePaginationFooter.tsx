import './TablePaginationFooter.css'

type PaginaItem = number | 'ellipsis'

function getHybridPaginationItems(paginaAtual: number, totalPaginas: number): PaginaItem[] {
  const t = Math.max(0, Math.floor(totalPaginas))
  if (t <= 0) return []
  if (t === 1) return [1]
  if (t <= 7) return Array.from({ length: t }, (_, i) => i + 1)

  const c = Math.min(Math.max(1, paginaAtual), t)

  if (c <= 3) return [1, 2, 3, 'ellipsis', t]
  if (c >= t - 2) return [1, 'ellipsis', t - 2, t - 1, t]
  return [1, 'ellipsis', c - 1, c, c + 1, 'ellipsis', t]
}

export interface TablePaginationFooterProps {
  paginaAtual: number
  totalPaginas: number
  totalItens: number
  itensPorPagina: number
  onPaginaChange: (pagina: number) => void
  className?: string
}

export function TablePaginationFooter({
  paginaAtual,
  totalPaginas,
  totalItens,
  itensPorPagina,
  onPaginaChange,
  className,
}: TablePaginationFooterProps) {
  const inicio = totalItens === 0 ? 0 : (paginaAtual - 1) * itensPorPagina + 1
  const fim = Math.min(paginaAtual * itensPorPagina, totalItens)
  const mostrarControles = totalPaginas > 1
  const itens = mostrarControles ? getHybridPaginationItems(paginaAtual, totalPaginas) : []

  return (
    <div
      className={[
        'tpf',
        !mostrarControles ? 'tpf--summary-only' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Paginação da tabela"
    >
      <span className="tpf__summary">
        {totalItens === 0
          ? 'Nenhum resultado'
          : `Mostrando ${inicio} a ${fim} de ${totalItens.toLocaleString('pt-BR')} resultados`}
      </span>

      {mostrarControles && (
        <div className="tpf__controls">
          <button
            type="button"
            className="tpf__icon-btn"
            aria-label="Primeira página"
            disabled={paginaAtual <= 1}
            onClick={() => onPaginaChange(1)}
          >
            «
          </button>
          <button
            type="button"
            className="tpf__icon-btn"
            aria-label="Página anterior"
            disabled={paginaAtual <= 1}
            onClick={() => onPaginaChange(Math.max(1, paginaAtual - 1))}
          >
            ‹
          </button>

          <div className="tpf__pages">
            {itens.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} className="tpf__ellipsis">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`tpf__page-btn${item === paginaAtual ? ' tpf__page-btn--active' : ''}`}
                  aria-label={`Página ${item}`}
                  aria-current={item === paginaAtual ? 'page' : undefined}
                  onClick={() => item !== paginaAtual && onPaginaChange(item)}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="tpf__icon-btn"
            aria-label="Próxima página"
            disabled={paginaAtual >= totalPaginas}
            onClick={() => onPaginaChange(Math.min(totalPaginas, paginaAtual + 1))}
          >
            ›
          </button>
          <button
            type="button"
            className="tpf__icon-btn"
            aria-label="Última página"
            disabled={paginaAtual >= totalPaginas}
            onClick={() => onPaginaChange(totalPaginas)}
          >
            »
          </button>
        </div>
      )}
    </div>
  )
}
