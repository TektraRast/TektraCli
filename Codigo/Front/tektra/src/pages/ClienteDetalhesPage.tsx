import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { BarChart3, Eye, FileText, Search, ShieldCheck, TriangleAlert, AlertTriangle } from 'lucide-react'
import dayjs from 'dayjs'
import { LoadingRipple } from '../components/LoadingRipple/LoadingRipple'
import { TablePaginationFooter } from '../components/TablePaginationFooter/TablePaginationFooter'
import { EquipamentosDanificadosClienteModal } from '../components/modals/Cliente/EquipamentosDanificadosClienteModal'
import showAlert from '../components/ShowAlert/showAlert'
import { listarMovimentacoes, type MovimentacaoResponse } from '../services/movimentacoesApi'
import {
  listarAcessoriosRastreador,
  listarRastreadores,
  type AcessorioDetalhe,
  type RastreadorRequest,
} from '../services/rastreadoresApi'
import './styles/ClienteDetalhesPage.css'

const ITENS_POR_PAGINA = 7

type StatusContrato = 'ativo' | 'a-vencer' | 'vencido' | 'encerrado' | 'desativado' | 'nao-recuperado'

interface ContratoRow {
  rastreadorId: string
  veiculo: string | null
  placa: string | null
  kitNome: string | null
  dataInicio: string | null
  dataFim: string | null
  status: StatusContrato
  movimentacaoId: number
}

function formatarCarro(veiculo: string | null, placa: string | null) {
  if (veiculo && placa) return `${veiculo} · ${placa}`
  return veiculo ?? placa ?? '—'
}

function labelAcessorioDetalhe(acessorio: AcessorioDetalhe) {
  const categoria = acessorio.categoria?.trim().toUpperCase()
  if (categoria === 'CHIP') {
    const partes = [acessorio.operadora, acessorio.iccid, acessorio.numeroTelefone].filter(Boolean)
    return partes.join(' — ') || 'Chip'
  }

  const partes = [acessorio.tipo, acessorio.nome, acessorio.identificador].filter(Boolean)
  return partes.join(' — ') || `Acessório ${acessorio.id}`
}

function formatarEquipamentos(
  rastreador: RastreadorRequest | undefined,
  kitNome: string | null,
  acessorios: AcessorioDetalhe[],
) {
  const partes: string[] = []

  if (rastreador) {
    const rastreadorLabel = `${rastreador.marca} ${rastreador.modelo}`.trim()
    if (rastreadorLabel) partes.push(rastreadorLabel)
  }

  if (kitNome?.trim()) partes.push(kitNome.trim())

  acessorios.forEach((acessorio) => {
    partes.push(labelAcessorioDetalhe(acessorio))
  })

  return partes.length > 0 ? partes.join(' · ') : '—'
}

function parseDataOperacao(valor: string): number {
  const [dataParte, horaParte] = valor.split(' ')
  if (!dataParte) return 0
  const [d, mo, y] = dataParte.split('/')
  return new Date(`${y}-${(mo ?? '01').padStart(2, '0')}-${(d ?? '01').padStart(2, '0')}T${horaParte ?? '00:00'}:00`).getTime()
}

function calcularStatus(
  ultimaMov: MovimentacaoResponse,
  dataFimContrato: string | null,
): StatusContrato {
  if (ultimaMov.evento === 'RETIRADA') {
    if (
      ultimaMov.equipamentoRecuperado === false &&
      ultimaMov.estadoEquipamento !== 'DANIFICADO'
    ) {
      return 'nao-recuperado'
    }
    return 'encerrado'
  }

  if (!dataFimContrato) return 'ativo'

  const partes = dataFimContrato.split('/')
  let dataFim: dayjs.Dayjs
  if (partes.length === 3) {
    dataFim = dayjs(`${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`)
  } else {
    dataFim = dayjs(dataFimContrato)
  }

  if (!dataFim.isValid()) return 'ativo'

  const hoje = dayjs()
  if (dataFim.isBefore(hoje, 'day')) return 'vencido'
  if (dataFim.diff(hoje, 'day') <= 30) return 'a-vencer'
  return 'ativo'
}

function resolverStatusContratoCliente(
  clienteNome: string,
  ultimaMovCliente: MovimentacaoResponse,
  ultimaMovGlobal: MovimentacaoResponse | undefined,
  dataFimContrato: string | null,
): StatusContrato {
  if (
    ultimaMovGlobal?.evento === 'TRANSFERENCIA' &&
    ultimaMovGlobal.cliente !== clienteNome
  ) {
    return 'desativado'
  }

  return calcularStatus(ultimaMovCliente, dataFimContrato)
}

function BadgeStatus({ status }: { status: StatusContrato }) {
  const labels: Record<StatusContrato, string> = {
    ativo: 'Ativo',
    'a-vencer': 'A vencer',
    vencido: 'Vencido',
    encerrado: 'Encerrado',
    desativado: 'Desativado',
    'nao-recuperado': 'Não recuperado',
  }
  return (
    <span className={`cliente-detalhes__badge cliente-detalhes__badge--${status}`}>
      {labels[status]}
    </span>
  )
}

export function ClienteDetalhesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { clienteId } = useParams<{ clienteId: string }>()
  const clienteNome = clienteId ? decodeURIComponent(clienteId) : ''

  useEffect(() => {
    const navState = location.state as { backTo?: string; backLabel?: string } | null
    if (!navState?.backTo) {
      navigate(location.pathname, {
        replace: true,
        state: { backTo: '/clientes', backLabel: 'Voltar aos Clientes' },
      })
    }
  }, [location.pathname, location.state, navigate])

  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoResponse[]>([])
  const [todasMovimentacoes, setTodasMovimentacoes] = useState<MovimentacaoResponse[]>([])
  const [rastreadoresPorId, setRastreadoresPorId] = useState<Record<string, RastreadorRequest>>({})
  const [acessoriosPorRastreador, setAcessoriosPorRastreador] = useState<Record<string, AcessorioDetalhe[]>>({})
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [modalDanificadosOpen, setModalDanificadosOpen] = useState(false)

  const carregarDados = useCallback(async () => {
    if (!clienteNome) return
    setLoading(true)
    try {
      const [lista, rastreadores] = await Promise.all([
        listarMovimentacoes(),
        listarRastreadores(),
      ])
      setTodasMovimentacoes(lista)
      setMovimentacoes(lista.filter((m) => m.cliente === clienteNome))
      setRastreadoresPorId(Object.fromEntries(rastreadores.map((rastreador) => [rastreador.id, rastreador])))
    } catch {
      showAlert({ type: 'error', text: 'Não foi possível carregar os dados do cliente.', toast: true })
    } finally {
      setLoading(false)
    }
  }, [clienteNome])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  useEffect(() => {
    const ids = Array.from(
      new Set(
        movimentacoes
          .filter((movimentacao) => movimentacao.tipoOperacao === 'COMODATO')
          .map((movimentacao) => movimentacao.rastreadorId),
      ),
    )

    if (ids.length === 0) {
      setAcessoriosPorRastreador({})
      return
    }

    let cancelled = false

    Promise.all(
      ids.map(async (rastreadorId) => {
        const acessorios = await listarAcessoriosRastreador(rastreadorId).catch(() => [] as AcessorioDetalhe[])
        return [rastreadorId, acessorios] as const
      }),
    )
      .then((grupos) => {
        if (cancelled) return
        setAcessoriosPorRastreador(Object.fromEntries(grupos))
      })
      .catch(() => {
        if (!cancelled) setAcessoriosPorRastreador({})
      })

    return () => {
      cancelled = true
    }
  }, [movimentacoes])

  const ultimaMovPorRastreador = useMemo(() => {
    const mapa = new Map<string, MovimentacaoResponse>()
    const comodatos = todasMovimentacoes
      .filter((m) => m.tipoOperacao === 'COMODATO')
      .sort((a, b) => parseDataOperacao(b.dataOperacao) - parseDataOperacao(a.dataOperacao))

    for (const mov of comodatos) {
      if (!mapa.has(mov.rastreadorId)) {
        mapa.set(mov.rastreadorId, mov)
      }
    }

    return mapa
  }, [todasMovimentacoes])

  const contratos = useMemo<ContratoRow[]>(() => {
    const comodatos = movimentacoes.filter((m) => m.tipoOperacao === 'COMODATO')

    const porRastreador = new Map<string, MovimentacaoResponse[]>()
    for (const m of comodatos) {
      const lista = porRastreador.get(m.rastreadorId) ?? []
      lista.push(m)
      porRastreador.set(m.rastreadorId, lista)
    }

    const linhas: ContratoRow[] = []
    porRastreador.forEach((movs, rastreadorId) => {
      const ordenados = [...movs].sort(
        (a, b) => parseDataOperacao(b.dataOperacao) - parseDataOperacao(a.dataOperacao),
      )

      const ultimaMov = ordenados[0]
      if (!ultimaMov) return

      const instalacao = ordenados.find(
        (m) => m.evento === 'INSTALACAO' || m.evento === 'TRANSFERENCIA',
      )

      const referenciaContrato = ordenados.find((m) => m.evento === 'INSTALACAO') ?? instalacao
      const ultimaMovGlobal = ultimaMovPorRastreador.get(rastreadorId)
      const exibirDadosDestino =
        ultimaMovGlobal?.evento === 'TRANSFERENCIA' && ultimaMovGlobal.cliente === clienteNome

      linhas.push({
        rastreadorId,
        veiculo: exibirDadosDestino
          ? (ultimaMovGlobal?.veiculo ?? ultimaMov.veiculo)
          : (referenciaContrato?.veiculo ?? ultimaMov.veiculo),
        placa: exibirDadosDestino
          ? (ultimaMovGlobal?.placa ?? ultimaMov.placa)
          : (referenciaContrato?.placa ?? ultimaMov.placa),
        kitNome: referenciaContrato?.kitNome ?? ultimaMov.kitNome,
        dataInicio: exibirDadosDestino
          ? (ultimaMovGlobal?.dataInicioContrato ?? ultimaMovGlobal?.dataOperacao ?? null)
          : (referenciaContrato?.dataInicioContrato ?? referenciaContrato?.dataOperacao ?? null),
        dataFim: exibirDadosDestino
          ? (ultimaMovGlobal?.dataFimContrato ?? null)
          : (referenciaContrato?.dataFimContrato ?? null),
        status: resolverStatusContratoCliente(
          clienteNome,
          ultimaMov,
          ultimaMovGlobal,
          exibirDadosDestino
            ? (ultimaMovGlobal?.dataFimContrato ?? null)
            : (referenciaContrato?.dataFimContrato ?? null),
        ),
        movimentacaoId: exibirDadosDestino ? (ultimaMovGlobal?.id ?? ultimaMov.id) : ultimaMov.id,
      })
    })

    return linhas.sort(
      (a, b) => parseDataOperacao(b.dataInicio ?? '') - parseDataOperacao(a.dataInicio ?? ''),
    )
  }, [clienteNome, movimentacoes, ultimaMovPorRastreador])

  const contratosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return contratos
    return contratos.filter((contrato) => {
      const equipamentos = formatarEquipamentos(
        rastreadoresPorId[contrato.rastreadorId],
        contrato.kitNome,
        acessoriosPorRastreador[contrato.rastreadorId] ?? [],
      ).toLowerCase()

      return (
        contrato.rastreadorId.toLowerCase().includes(q) ||
        (contrato.veiculo ?? '').toLowerCase().includes(q) ||
        (contrato.placa ?? '').toLowerCase().includes(q) ||
        equipamentos.includes(q)
      )
    })
  }, [acessoriosPorRastreador, contratos, busca, rastreadoresPorId])

  const totalPaginas = Math.max(1, Math.ceil(contratosFiltrados.length / ITENS_POR_PAGINA))
  const contratosPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
    return contratosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA)
  }, [contratosFiltrados, paginaAtual])

  const equipamentosDanificados = useMemo(() => {
    return movimentacoes
      .filter((m) => m.evento === 'RETIRADA' && m.estadoEquipamento === 'DANIFICADO')
      .map((m) => ({
        rastreadorId: m.rastreadorId,
        dataOperacao: m.dataOperacao,
        veiculo: m.veiculo,
        placa: m.placa,
        rastreador: rastreadoresPorId[m.rastreadorId],
      }))
      .sort((a, b) => parseDataOperacao(b.dataOperacao) - parseDataOperacao(a.dataOperacao))
  }, [movimentacoes, rastreadoresPorId])

  const metricas = useMemo(() => {
    const total = contratos.length
    const equipamentosAtivos = contratos.filter(
      (c) => c.status === 'ativo' || c.status === 'a-vencer',
    ).length
    const ativos = contratos.filter((c) => c.status === 'ativo').length
    const aVencer = contratos.filter((c) => c.status === 'a-vencer').length
    return { total, equipamentosAtivos, ativos, aVencer }
  }, [contratos])

  if (!clienteNome) {
    return (
      <div className="cliente-detalhes">
        <p style={{ padding: '2rem', color: '#9ca3af' }}>Cliente não informado.</p>
      </div>
    )
  }

  return (
    <div className="cliente-detalhes">
      <LoadingRipple active={loading} message="Carregando contratos..." />

      <header className="cliente-detalhes__top">
        <h1 className="cliente-detalhes__title">{clienteNome}</h1>
        <p className="cliente-detalhes__subtitle">Detalhes e comodatos do cliente</p>
      </header>

      <div className="cliente-detalhes__cards">
        <div className="cliente-detalhes__card">
          <span
            className="cliente-detalhes__card-icon"
            style={{ background: '#ede9fe' }}
          >
            <BarChart3 size={22} color="#7c3aed" />
          </span>
          <div>
            <div className="cliente-detalhes__card-label">Total de Comodatos</div>
            <div className="cliente-detalhes__card-number">{metricas.total}</div>
          </div>
        </div>

        <div className="cliente-detalhes__card">
          <span
            className="cliente-detalhes__card-icon"
            style={{ background: '#dbeafe' }}
          >
            <FileText size={22} color="#1d4ed8" />
          </span>
          <div>
            <div className="cliente-detalhes__card-label">Equipamentos em Comodato</div>
            <div className="cliente-detalhes__card-number">{metricas.equipamentosAtivos}</div>
          </div>
        </div>

        <div className="cliente-detalhes__card">
          <span
            className="cliente-detalhes__card-icon"
            style={{ background: '#d1fae5' }}
          >
            <ShieldCheck size={22} color="#065f46" />
          </span>
          <div>
            <div className="cliente-detalhes__card-label">Contratos Ativos</div>
            <div className="cliente-detalhes__card-number">{metricas.ativos}</div>
          </div>
        </div>

        <div className="cliente-detalhes__card">
          <span
            className="cliente-detalhes__card-icon"
            style={{ background: '#fef3c7' }}
          >
            <TriangleAlert size={22} color="#92400e" />
          </span>
          <div>
            <div className="cliente-detalhes__card-label">A Vencer (30 dias)</div>
            <div className="cliente-detalhes__card-number">{metricas.aVencer}</div>
          </div>
        </div>
        <div
          className="cliente-detalhes__card cliente-detalhes__card--clickable"
          role="button"
          tabIndex={0}
          onClick={() => setModalDanificadosOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setModalDanificadosOpen(true)
            }
          }}
        >
          <span
            className="cliente-detalhes__card-icon"
            style={{ background: '#fee2e2' }}
          >
            <AlertTriangle size={22} color="#b91c1c" />
          </span>
          <div>
            <div className="cliente-detalhes__card-label">Equipamentos danificados</div>
            <div className="cliente-detalhes__card-number">{equipamentosDanificados.length}</div>
          </div>
        </div>
      </div>

      <EquipamentosDanificadosClienteModal
        open={modalDanificadosOpen}
        clienteNome={clienteNome}
        itens={equipamentosDanificados}
        onClose={() => setModalDanificadosOpen(false)}
        backTo={location.pathname}
        backLabel="Voltar ao cliente"
      />

      <div className="cliente-detalhes__panel">
        <div className="cliente-detalhes__toolbar">
          <div className="cliente-detalhes__toolbar-left">
            <div className="cliente-detalhes__search-wrap">
              <Search size={15} className="cliente-detalhes__search-icon" aria-hidden />
              <input
                type="text"
                className="cliente-detalhes__search-input"
                placeholder="Buscar por rastreador, carro ou equipamento..."
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value)
                  setPaginaAtual(1)
                }}
                aria-label="Buscar contratos"
              />
            </div>
          </div>
        </div>

        <div className="cliente-detalhes__table-wrap tpf-table-card">
          <div className="cliente-detalhes__table-scroll tpf-table-card__scroll">
          <table className="cliente-detalhes__table">
            <thead>
              <tr>
                <th>ID do Rastreador</th>
                <th>Carro</th>
                <th>Equipamentos</th>
                <th>Data de Início</th>
                <th>Data de Vencimento</th>
                <th>Status</th>
                <th className="cliente-detalhes__th-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="cliente-detalhes__muted">
                    Carregando contratos...
                  </td>
                </tr>
              ) : contratosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="cliente-detalhes__muted">
                    Nenhum contrato encontrado.
                  </td>
                </tr>
              ) : (
                contratosPaginados.map((c, idx) => (
                  <tr key={c.rastreadorId} className={idx % 2 === 1 ? 'is-alt' : undefined}>
                    <td>
                      <button
                        type="button"
                        className="cliente-detalhes__id-link"
                        onClick={() =>
                          navigate(
                            `/equipamentos/estoque/rastreadores/${c.rastreadorId}`,
                            { state: { backTo: `/clientes/${clienteId}`, backLabel: `Voltar a ${clienteNome}` } },
                          )
                        }
                        title="Ver detalhes do rastreador"
                      >
                        {c.rastreadorId}
                      </button>
                    </td>
                    <td>{formatarCarro(c.veiculo, c.placa)}</td>
                    <td>
                      {formatarEquipamentos(
                        rastreadoresPorId[c.rastreadorId],
                        c.kitNome,
                        acessoriosPorRastreador[c.rastreadorId] ?? [],
                      )}
                    </td>
                    <td>{c.dataInicio ?? '—'}</td>
                    <td>{c.dataFim ?? '—'}</td>
                    <td>
                      <BadgeStatus status={c.status} />
                    </td>
                    <td className="cliente-detalhes__actions">
                      <button
                        type="button"
                        className="cliente-detalhes__icon-btn"
                        title="Ver detalhes do rastreador"
                        onClick={() =>
                          navigate(
                            `/equipamentos/estoque/rastreadores/${c.rastreadorId}`,
                            { state: { backTo: `/clientes/${clienteId}`, backLabel: `Voltar a ${clienteNome}` } },
                          )
                        }
                      >
                        <Eye size={17} strokeWidth={2} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

          <TablePaginationFooter
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={contratosFiltrados.length}
            itensPorPagina={ITENS_POR_PAGINA}
            onPaginaChange={setPaginaAtual}
          />
        </div>
      </div>
    </div>
  )
}
