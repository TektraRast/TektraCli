import { Pencil, Trash2, ExternalLink } from 'lucide-react'
import type { Pacote } from './RastreamentoCorreios'
import showAlert from '../ShowAlert/showAlert'
import { TablePaginationFooter } from '../TablePaginationFooter/TablePaginationFooter'
import './PackageTable.css'

interface PackageTableProps {
  packages: Pacote[]
  onEdit?: (pkg: Pacote) => void
  onDelete?: (codigo: string) => void
  emptyFiltered?: boolean
  paginaAtual: number
  totalPaginas: number
  totalItens: number
  itensPorPagina: number
  onPaginaChange: (pagina: number) => void
}

function getStatusConfig(status: Pacote['status']) {
  switch (status) {
    case 'Entregue':
      return { label: 'Entregue', className: 'pkg-table__status--entregue' }
    case 'Em trânsito':
      return { label: 'Em Trânsito', className: 'pkg-table__status--transito' }
    case 'Pendente':
      return { label: 'Pendente', className: 'pkg-table__status--pendente' }
    case 'Problema':
      return { label: 'Problema', className: 'pkg-table__status--problema' }
    case 'Devolvido':
      return { label: 'Devolvido', className: 'pkg-table__status--devolvido' }
    default:
      return { label: status, className: 'pkg-table__status--default' }
  }
}

function formatarDataEnvio(dataEnvio?: string) {
  if (!dataEnvio) return '—'
  const [y, m, d] = dataEnvio.split('-')
  if (!y || !m || !d) return dataEnvio
  return `${d}/${m}/${y}`
}

function formatarDataEntrega(dataEntrega?: string) {
  if (!dataEntrega) return '—'
  const d = new Date(dataEntrega)
  if (Number.isNaN(d.getTime())) return dataEntrega
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

export function PackageTable({
  packages,
  onEdit,
  onDelete,
  emptyFiltered,
  paginaAtual,
  totalPaginas,
  totalItens,
  itensPorPagina,
  onPaginaChange,
}: PackageTableProps) {
  if (packages.length === 0) {
    return (
      <div className="pkg-table__wrap">
        <div className="pkg-table__empty-wrap">
          {emptyFiltered ? (
            <>
              <p className="pkg-table__empty-title">Nenhum pacote encontrado com os filtros atuais.</p>
              <p className="pkg-table__empty-sub">Tente outro termo ou clique em Limpar para ver todos os pacotes.</p>
            </>
          ) : (
            <>
              <p className="pkg-table__empty-title">Nenhum pacote cadastrado ainda.</p>
              <p className="pkg-table__empty-sub">Clique em "Novo Pacote" para começar a rastrear.</p>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="pkg-table__wrap tpf-table-card">
      <div className="pkg-table__scroll tpf-table-card__scroll">
        <table className="pkg-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Equipamento</th>
              <th>Destinatário</th>
              <th>Data de Envio</th>
              <th>Data de Entrega</th>
              <th>Local</th>
              <th>Status</th>
              <th>Última Atualização</th>
              <th>Detalhes</th>
              <th>Rastreio</th>
              {(onEdit || onDelete) && <th style={{ textAlign: 'center' }}>Ações</th>}
            </tr>
          </thead>
          <tbody>
            {packages.map((pkg, idx) => {
              const statusConfig = getStatusConfig(pkg.status)
              return (
                <tr key={pkg.codigo} className={idx % 2 !== 0 ? 'is-alt' : undefined}>
                  <td className="pkg-table__codigo">{pkg.codigo}</td>
                  <td>{pkg.equipamento || '—'}</td>
                  <td>{pkg.destinatario || '—'}</td>
                  <td>{formatarDataEnvio(pkg.dataEnvio)}</td>
                  <td>{formatarDataEntrega(pkg.dataEntrega)}</td>
                  <td>{pkg.local || 'Aguardando postagem'}</td>
                  <td>
                    <span className={`pkg-table__status ${statusConfig.className}`}>
                      {statusConfig.label}
                    </span>
                  </td>
                  <td>{pkg.ultimaAtualizacao || '—'}</td>
                  <td className="pkg-table__detalhes" title={(pkg.detalhes ?? '').trim() || undefined}>
                    {(pkg.detalhes ?? '').trim() || '—'}
                  </td>
                  <td>
                    {pkg.linkDetalhes ? (
                      <button
                        type="button"
                        className="pkg-table__link-btn"
                        onClick={() => window.open(pkg.linkDetalhes, '_blank', 'noopener,noreferrer')}
                        title="Ver histórico completo"
                      >
                        Ver <ExternalLink size={13} strokeWidth={2} />
                      </button>
                    ) : '—'}
                  </td>
                  {(onEdit || onDelete) && (
                    <td>
                      <div className="pkg-table__actions">
                        {onEdit && (
                          <button
                            type="button"
                            className="pkg-table__icon-btn"
                            title="Editar pacote"
                            onClick={() => onEdit(pkg)}
                          >
                            <Pencil size={17} strokeWidth={2} className="pkg-table__icon-edit" />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="pkg-table__icon-btn"
                            title="Excluir pacote"
                            onClick={() => {
                              showAlert({
                                type: 'warning',
                                title: 'Excluir pacote?',
                                text: `Confirma a exclusão do pacote ${pkg.codigo}? Esta ação não pode ser desfeita.`,
                                showCancelButton: true,
                                confirmButtonText: 'Excluir',
                                cancelButtonText: 'Cancelar',
                                confirmButtonColor: '#1a3d37',
                                cancelButtonColor: '#e31818',
                                onConfirm: () => { onDelete(pkg.codigo) },
                              })
                            }}
                          >
                            <Trash2 size={17} strokeWidth={2} className="pkg-table__icon-del" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <TablePaginationFooter
        paginaAtual={paginaAtual}
        totalPaginas={totalPaginas}
        totalItens={totalItens}
        itensPorPagina={itensPorPagina}
        onPaginaChange={onPaginaChange}
      />
    </div>
  )
}
