import { CheckCircle2, Trash2 } from 'lucide-react'
import type { Ocorrencia } from '../../types/ocorrencia'
import { formatarLabelTipoOcorrencia } from '../../utils/ocorrenciaTipo'

type Props = {
  ocorrencias: Ocorrencia[]
  podeExcluir: boolean
  onExcluir: (ocorrencia: Ocorrencia) => void | Promise<void>
  onResolver: (ocorrencia: Ocorrencia) => void
  onMarcarEquipamentoRecuperado: (ocorrencia: Ocorrencia) => void
}

function DataFormatada(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function FraseFormatada(texto: string) {
  if (texto === 'RESOLVIDO') return 'Resolvida'
  return texto
    .split('_')
    .map(palavra => {
      const lower = palavra.toLowerCase()
      if (lower === 'nao') return 'Não'
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join(' ')
}

const statusClassMap: Record<string, string> = {
  URGENTE: 'ocorrencias-table__status--urgente',
  EM_ANDAMENTO: 'ocorrencias-table__status--andamento',
  RESOLVIDO: 'ocorrencias-table__status--resolvido',
}

function ocorrenciaEstaAberta(ocorrencia: Ocorrencia): boolean {
  return ocorrencia.status === 'EM_ANDAMENTO' || ocorrencia.status === 'URGENTE'
}

function podeMarcarEquipamentoRecuperado(ocorrencia: Ocorrencia): boolean {
  return (
    ocorrencia.status === 'RESOLVIDO' &&
    ocorrencia.tipo === 'EQUIPAMENTO_NAO_DEVOLVIDO' &&
    ocorrencia.equipamentoRecuperado === false
  )
}

function montarClasseLinha(ocorrencia: Ocorrencia, idx: number): string {
  const classes: string[] = []
  if (idx % 2 === 0) classes.push('is-alt')
  if (ocorrenciaEstaAberta(ocorrencia)) {
    classes.push('ocorrencias-table__row--nao-lida')
    if (ocorrencia.status === 'URGENTE') classes.push('ocorrencias-table__row--urgente')
  } else if (ocorrencia.status === 'RESOLVIDO') {
    classes.push('ocorrencias-table__row--resolvida')
  }
  return classes.join(' ')
}

export default function TabelaOcorrencias({
  ocorrencias,
  podeExcluir,
  onExcluir,
  onResolver,
  onMarcarEquipamentoRecuperado,
}: Props) {
  return (
    <div className="ocorrencias-table__wrap">
      <table className="ocorrencias-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Veículo / Placa</th>
            <th>Data</th>
            <th>Tipo</th>
            <th>Responsável</th>
            <th>Instalador</th>
            <th>Status</th>
            <th className="ocorrencias-table__th-actions">Ações</th>
          </tr>
        </thead>
        <tbody>
          {ocorrencias.length === 0 ? (
            <tr>
              <td colSpan={8} className="ocorrencias-table__empty">
                Nenhuma ocorrência encontrada.
              </td>
            </tr>
          ) : (
            ocorrencias.map((ocorrencia, idx) => {
              const aberta = ocorrenciaEstaAberta(ocorrencia)
              const resolvida = ocorrencia.status === 'RESOLVIDO'

              return (
                <tr key={ocorrencia.id} className={montarClasseLinha(ocorrencia, idx)}>
                  <td>
                    <span className="ocorrencias-table__id-cell">
                      {aberta ? <span className="ocorrencias-table__unread-dot" aria-hidden /> : null}
                      {ocorrencia.id}
                    </span>
                  </td>
                  <td className={aberta ? 'ocorrencias-table__cell--destaque' : undefined}>
                    {ocorrencia.veiculoPlaca ?? '—'}
                  </td>
                  <td>{DataFormatada(ocorrencia.data)}</td>
                  <td className={aberta ? 'ocorrencias-table__cell--destaque' : undefined}>
                    {formatarLabelTipoOcorrencia(ocorrencia.tipo)}
                  </td>
                  <td>{ocorrencia.responsavel}</td>
                  <td>{ocorrencia.instalador ?? '—'}</td>
                  <td>
                    <span className={`ocorrencias-table__status ${statusClassMap[ocorrencia.status] ?? ''}`}>
                      {resolvida ? (
                        <CheckCircle2 size={13} className="ocorrencias-table__status-icon" aria-hidden />
                      ) : null}
                      {FraseFormatada(ocorrencia.status)}
                    </span>
                  </td>
                  <td className="ocorrencias-table__col-actions">
                    {aberta ? (
                      <button
                        type="button"
                        className="ocorrencias-table__resolve-btn"
                        onClick={() => onResolver(ocorrencia)}
                      >
                        Ocorrência resolvida
                      </button>
                    ) : null}
                    {resolvida ? (
                      <span className="ocorrencias-table__resolved-label">
                        <CheckCircle2 size={15} aria-hidden />
                        Ocorrência resolvida
                      </span>
                    ) : null}
                    {podeMarcarEquipamentoRecuperado(ocorrencia) ? (
                      <button
                        type="button"
                        className="ocorrencias-table__recover-btn"
                        onClick={() => onMarcarEquipamentoRecuperado(ocorrencia)}
                      >
                        <CheckCircle2 size={15} aria-hidden />
                        Equipamento recuperado
                      </button>
                    ) : null}
                    {podeExcluir ? (
                      <button
                        type="button"
                        className="ocorrencias-table__icon-btn"
                        title="Excluir"
                        onClick={() => onExcluir(ocorrencia)}
                      >
                        <Trash2 size={17} strokeWidth={2} className="ocorrencias-table__icon-del" />
                      </button>
                    ) : null}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
