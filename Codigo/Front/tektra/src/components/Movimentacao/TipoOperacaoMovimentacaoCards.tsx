import { Fragment, type ReactNode } from 'react'
import { Check, Circle } from 'lucide-react'
import type { TipoOperacaoRastreador } from '../../types/movimentacao'
import {
  OPCOES_TIPO_OPERACAO_MOVIMENTACAO,
  type OpcaoTipoOperacaoMovimentacao,
} from './tipoOperacaoMovimentacaoOpcoes'

export type TipoOperacaoMovimentacaoCardsProps = {
  value: TipoOperacaoRastreador
  onChange: (next: TipoOperacaoRastreador) => void
  /** Padrão: `OPCOES_TIPO_OPERACAO_MOVIMENTACAO` */
  opcoes?: OpcaoTipoOperacaoMovimentacao[]
}

function renderOpcoesRecursivo(
  opcoes: OpcaoTipoOperacaoMovimentacao[],
  value: TipoOperacaoRastreador,
  onChange: (next: TipoOperacaoRastreador) => void,
  depth: number,
): ReactNode {
  return opcoes.map((op) => {
    const selected = value === op.valor
    const Icon = op.Icon
    const temFilhos = Boolean(op.subopcoes?.length)

    return (
      <Fragment key={op.valor}>
        <button
          type="button"
          role="radio"
          aria-checked={selected}
          className={`nova-mov__tipo-card${selected ? ' nova-mov__tipo-card--selected' : ''}`}
          onClick={() => onChange(op.valor)}
        >
          <div className="nova-mov__tipo-card-header">
            <div className="nova-mov__tipo-card-leading">
              <div className="nova-mov__tipo-icon-wrap" style={{ background: op.iconBg }}>
                <Icon size={20} color={op.iconColor} aria-hidden />
              </div>
              <p className="nova-mov__tipo-card-title">{op.titulo}</p>
            </div>
            <span className="nova-mov__radio-mark" aria-hidden>
              {selected ? <Check size={14} strokeWidth={3} /> : <Circle size={12} color="#ccc" />}
            </span>
          </div>
          <p className="nova-mov__tipo-card-desc">{op.descricaoCard}</p>
        </button>
        {temFilhos ? (
          <div
            className="nova-mov__tipo-nested"
            style={{ gridColumn: '1 / -1' }}
            data-depth={depth + 1}
          >
            {renderOpcoesRecursivo(op.subopcoes!, value, onChange, depth + 1)}
          </div>
        ) : null}
      </Fragment>
    )
  })
}

export function TipoOperacaoMovimentacaoCards({
  value,
  onChange,
  opcoes = OPCOES_TIPO_OPERACAO_MOVIMENTACAO,
}: TipoOperacaoMovimentacaoCardsProps) {
  return (
    <div className="nova-mov__tipo-grid" role="radiogroup" aria-label="Tipo de operação">
      {renderOpcoesRecursivo(opcoes, value, onChange, 0)}
    </div>
  )
}
