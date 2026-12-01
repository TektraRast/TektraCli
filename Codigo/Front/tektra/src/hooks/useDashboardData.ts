import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { listarAgendamentos } from '../services/agendamentosApi'
import { listarAlertas } from '../services/alertasApi'
import { listarClientesAtivos } from '../services/clientesApi'
import { listarMovimentacoes } from '../services/movimentacoesApi'
import { listarOcorrencias } from '../services/ocorrenciaService'
import { listarRastreadores } from '../services/rastreadoresApi'
import type { Alerta } from '../types/alertas'
import type { Ocorrencia } from '../types/ocorrencia'
import {
  buildAtividadesRecentes,
  buildDonutItems,
  buildInstalacoesAgendadas,
  buildMovementChart,
  buildSparklineData,
  countContratosAtivos,
  countEntradasEstoque,
  countExtraviadosNaoDevolvidos,
  countInstalacoesHoje,
  countInstalacoesPeriodo,
  countManutencoesPendentes,
  countRastreadoresEstoque,
  countRastreadoresInstalados,
  countSaidasEstoque,
  filterMovimentacoesByRange,
  formatDelta,
  formatNumber,
  pickAlertasImportantes,
  previousDateRange,
  resolveDateRange,
  type PeriodSelection,
  type RastreadorDashboard,
} from '../utils/dashboardMetrics'

export function useDashboardData(period: PeriodSelection, customFrom: Dayjs, customTo: Dayjs) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Dayjs | null>(null)
  const [rastreadores, setRastreadores] = useState<RastreadorDashboard[]>([])
  const [movimentacoes, setMovimentacoes] = useState<Awaited<ReturnType<typeof listarMovimentacoes>>>([])
  const [agendamentos, setAgendamentos] = useState<Awaited<ReturnType<typeof listarAgendamentos>>>([])
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [clientesAtivos, setClientesAtivos] = useState(0)
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([])

  const carregar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const range = resolveDateRange(period, customFrom, customTo)
      const prev = previousDateRange(range)
      const fetchFrom = prev.from.format('YYYY-MM-DD')
      const fetchTo = range.to.format('YYYY-MM-DD')

      const [movs, rasts, agends, alts, clientes, ocors] = await Promise.all([
        listarMovimentacoes({ dataInicio: fetchFrom, dataFim: fetchTo }),
        listarRastreadores(),
        listarAgendamentos(),
        listarAlertas(),
        listarClientesAtivos(),
        listarOcorrencias(),
      ])

      setMovimentacoes(movs)
      setRastreadores(rasts as RastreadorDashboard[])
      setAgendamentos(agends)
      setAlertas(alts)
      setClientesAtivos(clientes.length)
      setOcorrencias(ocors)
      setLastUpdated(dayjs())
    } catch {
      setError('Não foi possível carregar os dados do dashboard.')
    } finally {
      setLoading(false)
    }
  }, [period, customFrom, customTo])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const metrics = useMemo(() => {
    const range = resolveDateRange(period, customFrom, customTo)
    const prev = previousDateRange(range)

    const movAtual = filterMovimentacoesByRange(movimentacoes, range)
    const movAnterior = filterMovimentacoesByRange(movimentacoes, prev)

    const instalacoesAtual = countInstalacoesPeriodo(movAtual)
    const instalacoesAnterior = countInstalacoesPeriodo(movAnterior)

    const estoqueAtual = countRastreadoresEstoque(rastreadores)
    const estoqueAnterior = estoqueAtual - countEntradasEstoque(movAtual) + countSaidasEstoque(movAtual)

    const instaladosAtual = countRastreadoresInstalados(rastreadores)
    const instaladosAnterior = instaladosAtual - countInstalacoesPeriodo(movAtual) + countEntradasEstoque(movAtual)

    const extraviadosAtual = countExtraviadosNaoDevolvidos(rastreadores, ocorrencias)
    const extraviadosAnterior = movAnterior.filter(
      (m) => m.evento === 'RETIRADA' && m.equipamentoRecuperado === false,
    ).length

    const entradas = countEntradasEstoque(movAtual)
    const saidas = countSaidasEstoque(movAtual)
    const entradasAnterior = countEntradasEstoque(movAnterior)
    const saidasAnterior = countSaidasEstoque(movAnterior)
    const totalMov = movAtual.length
    const totalMovAnterior = movAnterior.length

    const movementChart = buildMovementChart(movimentacoes, range)
    const chartMax = Math.max(1, ...movementChart.flatMap((p) => [p.entradas, p.saidas]))

    const desempenhoAtual = movAtual.length
    const desempenhoAnterior = movAnterior.length

    return {
      kpis: {
        vendidosComodatos: {
          value: instalacoesAtual,
          delta: formatDelta(instalacoesAtual, instalacoesAnterior),
        },
        estoque: {
          value: estoqueAtual,
          delta: formatDelta(estoqueAtual, Math.max(0, estoqueAnterior)),
        },
        instalados: {
          value: instaladosAtual,
          delta: formatDelta(instaladosAtual, Math.max(0, instaladosAnterior)),
        },
        extraviados: {
          value: extraviadosAtual,
          delta: formatDelta(extraviadosAtual, extraviadosAnterior),
        },
      },
      movement: {
        chart: movementChart,
        chartMax,
        footer: {
          entradas: formatNumber(entradas),
          eDelta: formatDelta(entradas, entradasAnterior).text.replace(' em relação ao período anterior', ''),
          saidas: formatNumber(saidas),
          sDelta: formatDelta(saidas, saidasAnterior).text.replace(' em relação ao período anterior', ''),
          total: formatNumber(totalMov),
          tDelta: formatDelta(totalMov, totalMovAnterior).text.replace(' em relação ao período anterior', ''),
        },
      },
      donut: buildDonutItems(rastreadores),
      alertas: pickAlertasImportantes(alertas),
      atividades: buildAtividadesRecentes(movAtual),
      instalacoes: buildInstalacoesAgendadas(agendamentos),
      resumo: {
        clientesAtivos: formatNumber(clientesAtivos),
        contratosAtivos: formatNumber(countContratosAtivos(rastreadores)),
        emManutencao: formatNumber(rastreadores.filter((r) => r.status === 'EM_MANUTENCAO').length),
        desempenhoDelta: formatDelta(desempenhoAtual, desempenhoAnterior),
        sparkline: buildSparklineData(movimentacoes, range),
      },
      extras: {
        naoDevolvidos: rastreadores.filter((r) => r.status === 'AGUARDANDO_RETIRADA').length,
        manutencoesPendentes: countManutencoesPendentes(agendamentos),
        instalacoesHoje: countInstalacoesHoje(agendamentos),
      },
    }
  }, [period, customFrom, customTo, movimentacoes, rastreadores, agendamentos, alertas, clientesAtivos, ocorrencias])

  return {
    loading,
    error,
    lastUpdated,
    refresh: carregar,
    metrics,
  }
}
