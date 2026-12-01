import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, AlertTriangle, Eye } from 'lucide-react'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs, { type Dayjs } from 'dayjs'
import { listarOcorrencias } from '../../../services/ocorrenciaService'
import { listarTiposOcorrencia } from '../../../services/tipoOcorrenciaApi'
import { AppSelect } from '../../AppSelect/AppSelect'
import { TablePaginationFooter } from '../../TablePaginationFooter/TablePaginationFooter'
import showAlert from '../../ShowAlert/showAlert'
import type { Ocorrencia, StatusOcorrencia } from '../../../types/ocorrencia'
import {
  formatarLabelTipoOcorrencia,
  montarOpcoesFiltroTipoOcorrencia,
  type TipoOcorrenciaItem,
} from '../../../utils/ocorrenciaTipo'
import './OcorrenciasInstaladorModal.css'

interface OcorrenciasInstaladorModalProps {
  open: boolean
  instaladorNome: string
  onClose: () => void
  backTo?: string
  backLabel?: string
}

const ITENS_POR_PAGINA = 8

const STATUS_LABEL: Record<StatusOcorrencia, string> = {
  URGENTE: 'Urgente',
  EM_ANDAMENTO: 'Em andamento',
  RESOLVIDO: 'Resolvido',
}

function statusBadgeClass(status: StatusOcorrencia): string {
  if (status === 'RESOLVIDO') return 'oc-inst-modal__badge--success'
  if (status === 'EM_ANDAMENTO') return 'oc-inst-modal__badge--warning'
  return 'oc-inst-modal__badge--danger'
}

function parseDataOcorrencia(valor: string): Dayjs | null {
  if (!valor) return null
  const dataParte = valor.trim().split(' ')[0]
  let iso = dataParte
  if (dataParte.includes('/')) {
    const partes = dataParte.split('/')
    if (partes.length === 3) {
      const [dia, mes, ano] = partes
      iso = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`
    }
  }
  const d = dayjs(iso)
  return d.isValid() ? d : null
}

export function OcorrenciasInstaladorModal({
  open,
  instaladorNome,
  onClose,
  backTo,
  backLabel,
}: OcorrenciasInstaladorModalProps) {
  const navigate = useNavigate()
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([])
  const [tiposOcorrencia, setTiposOcorrencia] = useState<TipoOcorrenciaItem[]>([])
  const [loading, setLoading] = useState(true)

  const [statusFiltro, setStatusFiltro] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState('')
  const [dataInicio, setDataInicio] = useState<Dayjs | null>(null)
  const [dataFim, setDataFim] = useState<Dayjs | null>(null)

  const [paginaAtual, setPaginaAtual] = useState(1)

  function abrirOcorrenciaNaTela(ocorrencia: Ocorrencia) {
    onClose()
    navigate('/ocorrencias', {
      state: {
        backTo,
        backLabel,
        busca: ocorrencia.veiculoPlaca,
        ocorrenciaId: ocorrencia.id,
      },
    })
  }

  useEffect(() => {
    if (!open) return
    let ativo = true
    setLoading(true)
    setPaginaAtual(1)
    void (async () => {
      try {
        const [data, tipos] = await Promise.all([
          listarOcorrencias(),
          listarTiposOcorrencia(),
        ])
        if (!ativo) return
        const alvo = instaladorNome.trim().toLowerCase()
        setTiposOcorrencia(tipos)
        setOcorrencias(
          data.filter((o) => (o.instalador ?? '').trim().toLowerCase() === alvo),
        )
      } catch {
        if (ativo) {
          showAlert({ type: 'error', text: 'Erro ao carregar ocorrências do instalador', toast: true })
          setOcorrencias([])
        }
      } finally {
        if (ativo) setLoading(false)
      }
    })()
    return () => {
      ativo = false
    }
  }, [open, instaladorNome])

  useEffect(() => {
    setPaginaAtual(1)
  }, [statusFiltro, tipoFiltro, dataInicio, dataFim])

  const opcoesFiltroTipo = useMemo(
    () => [
      { value: '', label: 'Todos os tipos' },
      ...montarOpcoesFiltroTipoOcorrencia(tiposOcorrencia).slice(1),
    ],
    [tiposOcorrencia],
  )

  const ocorrenciasFiltradas = useMemo(() => {
    return ocorrencias.filter((o) => {
      if (statusFiltro && o.status !== statusFiltro) return false
      if (tipoFiltro && o.tipo !== tipoFiltro) return false
      if (dataInicio || dataFim) {
        const data = parseDataOcorrencia(o.data)
        if (!data) return false
        if (dataInicio && data.isBefore(dataInicio, 'day')) return false
        if (dataFim && data.isAfter(dataFim, 'day')) return false
      }
      return true
    })
  }, [ocorrencias, statusFiltro, tipoFiltro, dataInicio, dataFim])

  const totalPaginas = Math.max(1, Math.ceil(ocorrenciasFiltradas.length / ITENS_POR_PAGINA))
  const ocorrenciasPaginadas = useMemo(() => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
    return ocorrenciasFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA)
  }, [ocorrenciasFiltradas, paginaAtual])

  function limparFiltros() {
    setStatusFiltro('')
    setTipoFiltro('')
    setDataInicio(null)
    setDataFim(null)
  }

  if (!open) return null

  return (
    <div className="oc-inst-modal__overlay" role="presentation" onClick={onClose}>
      <div
        className="oc-inst-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oc-inst-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="oc-inst-modal__header">
          <div className="oc-inst-modal__header-text">
            <span className="oc-inst-modal__header-icon">
              <AlertTriangle size={20} />
            </span>
            <div>
              <h2 id="oc-inst-modal-title" className="oc-inst-modal__title">
                Ocorrências do Instalador: {instaladorNome}
              </h2>
              <p className="oc-inst-modal__subtitle">
                Total de {ocorrencias.length} {ocorrencias.length === 1 ? 'ocorrência' : 'ocorrências'}
              </p>
            </div>
          </div>
          <button type="button" className="oc-inst-modal__close" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        <div className="oc-inst-modal__filters">
          <div className="oc-inst-modal__filter-group">
            <label className="oc-inst-modal__filter-label">Status</label>
            <AppSelect
              value={statusFiltro}
              onChange={setStatusFiltro}
              options={[
                { value: '', label: 'Todas' },
                { value: 'URGENTE', label: 'Urgente' },
                { value: 'EM_ANDAMENTO', label: 'Em andamento' },
                { value: 'RESOLVIDO', label: 'Resolvido' },
              ]}
              sx={{ width: '100%' }}
            />
          </div>
          <div className="oc-inst-modal__filter-group">
            <label className="oc-inst-modal__filter-label">Tipo</label>
            <AppSelect
              value={tipoFiltro}
              onChange={setTipoFiltro}
              options={opcoesFiltroTipo}
              sx={{ width: '100%' }}
            />
          </div>
          <div className="oc-inst-modal__filter-group">
            <label className="oc-inst-modal__filter-label">Data inicial</label>
            <DatePicker
              value={dataInicio}
              onChange={setDataInicio}
              maxDate={dataFim ?? dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: {
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>
          <div className="oc-inst-modal__filter-group">
            <label className="oc-inst-modal__filter-label">Data final</label>
            <DatePicker
              value={dataFim}
              onChange={setDataFim}
              minDate={dataInicio ?? undefined}
              maxDate={dayjs()}
              format="DD/MM/YYYY"
              dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
              slotProps={{
                textField: {
                  size: 'small',
                  sx: {
                    '& .MuiOutlinedInput-root': { borderRadius: '8px', fontSize: '0.9rem' },
                    '& input': { padding: '0.6rem 0.85rem', fontSize: '0.9rem' },
                  },
                },
              }}
            />
          </div>
          <button type="button" className="oc-inst-modal__clear-btn" onClick={limparFiltros}>
            Limpar
          </button>
        </div>

        <div className="oc-inst-modal__body">
          <div className="oc-inst-modal__table-wrap">
            <table className="oc-inst-modal__table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Data</th>
                  <th>Veículo / Placa</th>
                  <th>Responsável</th>
                  <th>Status</th>
                  <th>Tipo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="oc-inst-modal__empty-row">
                      Carregando ocorrências...
                    </td>
                  </tr>
                ) : ocorrenciasPaginadas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="oc-inst-modal__empty-row">
                      Nenhuma ocorrência encontrada para este instalador.
                    </td>
                  </tr>
                ) : (
                  ocorrenciasPaginadas.map((o) => (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 600 }}>#{o.id}</td>
                      <td>{o.data}</td>
                      <td>{o.veiculoPlaca}</td>
                      <td>{o.responsavel}</td>
                      <td>
                        <span className={`oc-inst-modal__badge ${statusBadgeClass(o.status)}`}>
                          {STATUS_LABEL[o.status] ?? o.status}
                        </span>
                      </td>
                      <td>{formatarLabelTipoOcorrencia(o.tipo)}</td>
                      <td>
                        <button
                          type="button"
                          className="oc-inst-modal__action-btn"
                          title="Ver detalhes"
                          aria-label={`Ver detalhes da ocorrência ${o.id}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            abrirOcorrenciaNaTela(o)
                          }}
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="oc-inst-modal__footer">
          <TablePaginationFooter
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={ocorrenciasFiltradas.length}
            itensPorPagina={ITENS_POR_PAGINA}
            onPaginaChange={setPaginaAtual}
          />
          <button type="button" className="oc-inst-modal__footer-close" onClick={onClose}>
            Fechar
          </button>
        </footer>
      </div>
    </div>
  )
}
