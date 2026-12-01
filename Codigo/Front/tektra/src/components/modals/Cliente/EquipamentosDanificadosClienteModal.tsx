import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Eye, X } from 'lucide-react'
import { TablePaginationFooter } from '../../TablePaginationFooter/TablePaginationFooter'
import type { RastreadorRequest } from '../../../services/rastreadoresApi'
import { ESTADO_EQUIPAMENTO_RETIRADA_LABEL } from '../../../utils/estadoEquipamentoRetirada'
import '../Instalador/OcorrenciasInstaladorModal.css'

export type EquipamentoDanificadoCliente = {
  rastreadorId: string
  dataOperacao: string
  veiculo: string | null
  placa: string | null
  rastreador?: RastreadorRequest
}

interface EquipamentosDanificadosClienteModalProps {
  open: boolean
  clienteNome: string
  itens: EquipamentoDanificadoCliente[]
  onClose: () => void
  backTo?: string
  backLabel?: string
}

const ITENS_POR_PAGINA = 8

function formatarCarro(veiculo: string | null, placa: string | null) {
  if (veiculo && placa) return `${veiculo} · ${placa}`
  return veiculo ?? placa ?? '—'
}

function labelRastreador(item: EquipamentoDanificadoCliente) {
  if (item.rastreador) {
    const marcaModelo = `${item.rastreador.marca} ${item.rastreador.modelo}`.trim()
    if (marcaModelo) return `${item.rastreadorId} — ${marcaModelo}`
  }
  return item.rastreadorId
}

export function EquipamentosDanificadosClienteModal({
  open,
  clienteNome,
  itens,
  onClose,
  backTo,
  backLabel,
}: EquipamentosDanificadosClienteModalProps) {
  const navigate = useNavigate()
  const [paginaAtual, setPaginaAtual] = useState(1)

  const totalPaginas = Math.max(1, Math.ceil(itens.length / ITENS_POR_PAGINA))
  const itensPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
    return itens.slice(inicio, inicio + ITENS_POR_PAGINA)
  }, [itens, paginaAtual])

  function abrirRastreador(rastreadorId: string) {
    onClose()
    navigate(`/rastreadores/${encodeURIComponent(rastreadorId)}`, {
      state: { backTo, backLabel },
    })
  }

  if (!open) return null

  return (
    <div className="oc-inst-modal__overlay" role="presentation" onClick={onClose}>
      <div
        className="oc-inst-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="eq-danif-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="oc-inst-modal__header">
          <div className="oc-inst-modal__header-text">
            <span className="oc-inst-modal__header-icon">
              <AlertTriangle size={20} />
            </span>
            <div>
              <h2 id="eq-danif-modal-title" className="oc-inst-modal__title">
                Equipamentos danificados — {clienteNome}
              </h2>
              <p className="oc-inst-modal__subtitle">
                Cliente responsabilizado por {itens.length}{' '}
                {itens.length === 1 ? 'rastreador danificado' : 'rastreadores danificados'}
              </p>
            </div>
          </div>
          <button type="button" className="oc-inst-modal__close" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        <div className="oc-inst-modal__table-wrap">
          {itens.length === 0 ? (
            <p className="oc-inst-modal__empty-row">Nenhum equipamento danificado registrado para este cliente.</p>
          ) : (
            <table className="oc-inst-modal__table">
              <thead>
                <tr>
                  <th>Rastreador</th>
                  <th>Veículo</th>
                  <th>Data da retirada</th>
                  <th>Estado</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {itensPaginados.map((item) => (
                  <tr key={`${item.rastreadorId}-${item.dataOperacao}`}>
                    <td>{labelRastreador(item)}</td>
                    <td>{formatarCarro(item.veiculo, item.placa)}</td>
                    <td>{item.dataOperacao || '—'}</td>
                    <td>
                      <span className="oc-inst-modal__badge oc-inst-modal__badge--danger">
                        {ESTADO_EQUIPAMENTO_RETIRADA_LABEL.DANIFICADO}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="oc-inst-modal__action-btn"
                        title="Ver rastreador"
                        aria-label={`Ver rastreador ${item.rastreadorId}`}
                        onClick={() => abrirRastreador(item.rastreadorId)}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {itens.length > ITENS_POR_PAGINA ? (
          <TablePaginationFooter
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={itens.length}
            itensPorPagina={ITENS_POR_PAGINA}
            onPaginaChange={setPaginaAtual}
          />
        ) : null}
      </div>
    </div>
  )
}
