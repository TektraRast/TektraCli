import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Container,
  InputAdornment,
  MenuItem,
  TextField,
  Typography,
  Button,
} from '@mui/material'
import { Search, CalendarMonth } from '@mui/icons-material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs, { type Dayjs } from 'dayjs'
import { StatusSummaryCards } from './StatusSummaryCards'
import { PackageTable } from './PackageTable'
import { useAuth } from '../../contexts/AuthContext'
import { NewPackageButton, NewPackageDialog } from './NewPackageDialog'
import '../../App.css'
import '../../pages/styles/Correios.css'
import {
  atualizarPacoteCadastro,
  criarPacoteCadastro,
  excluirPacoteCadastro,
  listarPacotesCadastro,
} from '../../services/correiosApi'
import { rastrearPacote } from '../../services/correiosPacotesApi'

const PACOTES_POR_PAGINA = 10

type StatusPacote =
  | 'Pendente'
  | 'Em trânsito'
  | 'Saiu para entrega'
  | 'Entregue'
  | 'Problema'
  | 'Devolvido'

type EventoRastreio = {
  dataHora: string
  descricao: string
  local: string
}

export type Pacote = {
  codigo: string
  equipamento?: string
  destinatario?: string
  /** Observações do cadastro (livre) */
  detalhes?: string
  /** yyyy-MM-dd — filtro / cadastro */
  dataEnvio?: string
  dataEntrega?: string
  linkDetalhes?: string
  status: StatusPacote
  local: string
  ultimaAtualizacao: string
  eventos: EventoRastreio[]
}

/** yyyy-MM-dd → timestamp; vazio → null (fica no fim da ordenação). */
function timestampDataEnvio(dataEnvio?: string): number | null {
  const s = (dataEnvio ?? '').trim()
  if (!s) return null
  const t = Date.parse(`${s}T12:00:00`)
  return Number.isNaN(t) ? null : t
}

/** Mais recente primeiro; sem dataEnvio ao final; desempate por código. */
function ordenarPacotesPorDataEnvioDesc(lista: Pacote[]): Pacote[] {
  return [...lista].sort((a, b) => {
    const ta = timestampDataEnvio(a.dataEnvio)
    const tb = timestampDataEnvio(b.dataEnvio)
    if (ta === null && tb === null) return a.codigo.localeCompare(b.codigo)
    if (ta === null) return 1
    if (tb === null) return -1
    if (tb !== ta) return tb - ta
    return a.codigo.localeCompare(b.codigo)
  })
}

async function rastrearPacoteSeuRastreio(codigo: string): Promise<Partial<Pacote>> {
  const dados = await rastrearPacote(codigo)
  return {
    status: dados.status,
    local: dados.local || (dados.status === 'Pendente' ? 'Aguardando postagem' : ''),
    dataEntrega: dados.dataEntrega || undefined,
    linkDetalhes: dados.linkDetalhes,
    ultimaAtualizacao: dados.ultimaAtualizacao,
    eventos: (dados.eventos ?? []).map((e) => ({
      dataHora: e.dataHora,
      descricao: e.descricao,
      local: e.local,
    })),
  }
}

export function RastreamentoCorreios() {
  const { isAdmin } = useAuth()
  const [pacotes, setPacotes] = useState<Pacote[]>([])
  const [filtroCodigo, setFiltroCodigo] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<'Todos' | StatusPacote>('Todos')
  const [filtroData, setFiltroData] = useState('')
  const [aplicado, setAplicado] = useState({ codigo: '', status: 'Todos' as 'Todos' | StatusPacote, data: '' })
  const [modalAberto, setModalAberto] = useState(false)
  const [pacoteEditando, setPacoteEditando] = useState<Pacote | null>(null)
  const [idPorCodigo, setIdPorCodigo] = useState<Record<string, number>>({})
  const [pagina, setPagina] = useState(1)

  // Lista vinda do backend; status/local completados via API de rastreio.
  useEffect(() => {
    let alive = true
    listarPacotesCadastro()
      .then(async (lista) => {
        if (!alive) return
        const map: Record<string, number> = {}
        const base: Pacote[] = lista.map((r) => {
          map[String(r.codigo)] = Number(r.id)
          return {
            codigo: String(r.codigo).toUpperCase(),
            equipamento: r.equipamento ?? '',
            destinatario: r.destinatario ?? '',
            detalhes: r.detalhes ?? '',
            dataEnvio: r.dataEnvio ?? '',
            status: 'Pendente',
            local: 'Aguardando postagem',
            ultimaAtualizacao: '',
            eventos: [],
          }
        })

        // Enriquecimento paralelo (não bloqueia a primeira pintura).
        const atualizados = await Promise.all(
          base.map(async (p) => {
            const dadosBackend = await rastrearPacoteSeuRastreio(p.codigo)
            return {
              ...p,
              ...dadosBackend,
              detalhes: p.detalhes,
              ultimaAtualizacao: dadosBackend.ultimaAtualizacao ?? p.ultimaAtualizacao,
            }
          }),
        )

        setIdPorCodigo(map)
        setPacotes(atualizados)
      })
      .catch(() => {
        if (!alive) return
        setIdPorCodigo({})
        setPacotes([])
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return
      listarPacotesCadastro()
        .then((lista) => {
          const map: Record<string, number> = {}
          lista.forEach((r) => {
            map[String(r.codigo).toUpperCase()] = Number(r.id)
          })
          setIdPorCodigo(map)
          setPacotes((anteriores) => {
            const porCodigo = new Map(anteriores.map((p) => [p.codigo, p]))
            return lista.map((r) => {
              const codigo = String(r.codigo).toUpperCase()
              const anterior = porCodigo.get(codigo)
              if (anterior) {
                return {
                  ...anterior,
                  equipamento: r.equipamento ?? anterior.equipamento,
                  destinatario: r.destinatario ?? anterior.destinatario,
                  detalhes: r.detalhes ?? anterior.detalhes,
                  dataEnvio: r.dataEnvio ?? anterior.dataEnvio,
                }
              }
              return {
                codigo,
                equipamento: r.equipamento ?? '',
                destinatario: r.destinatario ?? '',
                detalhes: r.detalhes ?? '',
                dataEnvio: r.dataEnvio ?? '',
                status: 'Pendente' as StatusPacote,
                local: 'Aguardando postagem',
                ultimaAtualizacao: '',
                eventos: [],
              }
            })
          })
        })
        .catch(() => {})
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [])

  const listaFiltrada = useMemo(() => {
    const filtrados = pacotes.filter((p) => {
      const needle = aplicado.codigo.trim().toLowerCase()
      const codigoOk = !needle || p.codigo.toLowerCase().includes(needle)
      const equipamentoOk = !needle || (p.equipamento ?? '').toLowerCase().includes(needle)
      const destinatarioOk = !needle || (p.destinatario ?? '').toLowerCase().includes(needle)
      const detalhesOk = !needle || (p.detalhes ?? '').toLowerCase().includes(needle)
      const localOk = !needle || (p.local ?? '').toLowerCase().includes(needle)

      const statusOk = aplicado.status === 'Todos' ? true : p.status === aplicado.status
      const dataOk = !aplicado.data ? true : (p.dataEnvio ?? '') === aplicado.data

      return (codigoOk || equipamentoOk || destinatarioOk || detalhesOk || localOk) && statusOk && dataOk
    })
    return ordenarPacotesPorDataEnvioDesc(filtrados)
  }, [pacotes, aplicado])

  /** Filtros aplicados / limpos: sempre recomeçar na primeira página. */
  useEffect(() => {
    setPagina(1)
  }, [aplicado])

  const totalFiltrado = listaFiltrada.length
  const totalPaginas = Math.ceil(totalFiltrado / PACOTES_POR_PAGINA) || 1

  /** Ex.: último item da página excluído — evita página vazia. */
  useEffect(() => {
    const maxP = Math.ceil(totalFiltrado / PACOTES_POR_PAGINA) || 1
    setPagina((p) => (p > maxP ? maxP : p))
  }, [totalFiltrado])

  const listaPagina = useMemo(() => {
    if (listaFiltrada.length <= PACOTES_POR_PAGINA) {
      return listaFiltrada
    }
    const inicio = (pagina - 1) * PACOTES_POR_PAGINA
    return listaFiltrada.slice(inicio, inicio + PACOTES_POR_PAGINA)
  }, [listaFiltrada, pagina])

  const counts = useMemo(() => {
    return {
      total: pacotes.length,
      entregue: pacotes.filter((p) => p.status === 'Entregue').length,
      em_transito: pacotes.filter((p) => p.status === 'Em trânsito').length,
      pendente: pacotes.filter((p) => p.status === 'Pendente').length,
      problema: pacotes.filter((p) => p.status === 'Problema').length,
    }
  }, [pacotes])

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        bgcolor: '#fff',
      }}
    >
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', bgcolor: '#fff', display: 'flex', flexDirection: 'column' }}>
      <Container maxWidth={false} disableGutters sx={{ py: 2.25, px: 6, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <Box sx={{ mb: 2 }}>
          <h1 className="correios-page__title">Rastreio de Pacotes</h1>
          <Typography color="text.secondary" sx={{ mt: 0.25, fontSize: '0.9rem' }}>
            Acompanhe suas entregas em tempo real
          </Typography>
        </Box>

        {/* Filtros */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 1.5,
            alignItems: { xs: 'stretch', md: 'center' },
            mb: 2,
          }}
        >
          <TextField
            placeholder="Código"
            value={filtroCodigo}
            onChange={(e) => setFiltroCodigo(e.target.value)}
            size="small"
            sx={{
              width: { xs: '100%', md: 210 },
              '& .MuiInputBase-input': { fontSize: '0.875rem' },
              '& .MuiOutlinedInput-root': {
                borderRadius: 1,
                bgcolor: '#f3f4f6',
                height: 38,
              },
            }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <Search sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as any)}
            size="small"
            sx={{
              width: { xs: '100%', md: 170 },
              '& .MuiInputBase-input': { fontSize: '0.875rem' },
              '& .MuiOutlinedInput-root': {
                borderRadius: 1,
                bgcolor: '#f3f4f6',
                height: 38,
              },
            }}
            SelectProps={{
              displayEmpty: true,
              renderValue: (value) => (value === 'Todos' ? 'Status' : (value as string)),
            }}
          >
            <MenuItem value="Todos">Todos</MenuItem>
            <MenuItem value="Entregue">Entregue</MenuItem>
            <MenuItem value="Em trânsito">Em Trânsito</MenuItem>
            <MenuItem value="Pendente">Pendente</MenuItem>
            <MenuItem value="Problema">Problema</MenuItem>
            <MenuItem value="Saiu para entrega">Saiu para entrega</MenuItem>
            <MenuItem value="Devolvido">Devolvido</MenuItem>
          </TextField>

          <Box sx={{ width: { xs: '100%', md: 170 } }}>
              <DatePicker
                value={filtroData ? (dayjs(filtroData, 'YYYY-MM-DD') as Dayjs) : null}
                onChange={(value) => setFiltroData(value ? value.format('YYYY-MM-DD') : '')}
                format="DD/MM/YYYY"
                dayOfWeekFormatter={(date) => ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][date.day()]}
                slots={{
                  openPickerIcon: CalendarMonth,
                }}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true,
                    sx: {
                      '& .MuiInputBase-input': { fontSize: '0.875rem', cursor: 'pointer' },
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 1,
                        bgcolor: '#f3f4f6',
                        height: 38,
                      },
                      '& .MuiInputAdornment-root svg': { fontSize: 18, color: 'text.secondary' },
                    },
                  },
                }}
              />
          </Box>

          <Button
            variant="contained"
            onClick={() => setAplicado({ codigo: filtroCodigo, status: filtroStatus, data: filtroData })}
            sx={{
              width: { xs: '100%', md: 92 },
              borderRadius: 1,
              height: 34,
              fontWeight: 700,
              fontSize: '0.7rem',
              bgcolor: '#0f3d2e',
              '&:hover': { bgcolor: '#0b2d22' },
            }}
          >
            Filtrar
          </Button>

          <Button
            variant="outlined"
            color="inherit"
            onClick={() => {
              setFiltroCodigo('')
              setFiltroStatus('Todos')
              setFiltroData('')
              setAplicado({ codigo: '', status: 'Todos' as 'Todos' | StatusPacote, data: '' })
            }}
            sx={{
              width: { xs: '100%', md: 110 },
              borderRadius: 1,
              height: 34,
              fontWeight: 700,
              fontSize: '0.7rem',
              bgcolor: '#ffffff',
              borderColor: '#e5e7eb',
              '&:hover': { bgcolor: '#f3f4f6', borderColor: '#e5e7eb' },
            }}
          >
            Limpar
          </Button>

          <Box sx={{ flex: 1, display: 'flex', justifyContent: { xs: 'stretch', md: 'flex-end' } }}>
            <NewPackageButton
              onClick={() => {
                setPacoteEditando(null)
                setModalAberto(true)
              }}
            />
          </Box>
        </Box>

        <Box sx={{ pt: 1.5, pb: 1.5 }}>
          {/* Resumo por status */}
          <StatusSummaryCards counts={counts} />
        </Box>

        <Box sx={{ borderTop: '1px solid', borderColor: '#e5e7eb', mt: 0, mb: 1.5 }} />

        {/* Painel tabela + rodapé: flex:1 faz o painel preencher o espaço restante */}
        <div className="correios-page__packages-panel" style={{ flex: 1, minHeight: 0 }}>
          {/* Tabela: só a página atual; ordenação completa já em listaFiltrada antes do slice */}
          <PackageTable
            packages={listaPagina}
            emptyFiltered={pacotes.length > 0 && listaFiltrada.length === 0}
            onEdit={(pkg) => {
              setPacoteEditando(pkg)
              setModalAberto(true)
            }}
            onDelete={isAdmin ? async (codigo) => {
              const id = idPorCodigo[codigo]
              if (!id) return
              await excluirPacoteCadastro(id)
              setPacotes((prev) => prev.filter((p) => p.codigo !== codigo))
              setIdPorCodigo((prev) => {
                const next = { ...prev }
                delete next[codigo]
                return next
              })
            } : undefined}
            paginaAtual={pagina}
            totalPaginas={totalPaginas}
            totalItens={totalFiltrado}
            itensPorPagina={PACOTES_POR_PAGINA}
            onPaginaChange={setPagina}
          />
        </div>
      </Container>
      </Box>

      {/* Cadastro / edição */}
      <NewPackageDialog
        open={modalAberto}
        onClose={() => {
          setModalAberto(false)
          setPacoteEditando(null)
        }}
        pacoteEditando={pacoteEditando}
        onAdd={async (pkg) => {
          if (pacotes.some((p) => p.codigo === pkg.codigo)) {
            throw new Error('Este código já está cadastrado.')
          }
          const created = await criarPacoteCadastro({
            codigo: pkg.codigo,
            equipamento: pkg.equipamento,
            destinatario: pkg.destinatario,
            dataEnvio: pkg.dataEnvio,
            detalhes: pkg.detalhes,
          })
          setIdPorCodigo((prev) => ({ ...prev, [created.codigo]: created.id }))

          // Já busca rastreio para a linha nova.
          const dadosBackend = await rastrearPacoteSeuRastreio(pkg.codigo)
          const novo: Pacote = {
            ...pkg,
            ...dadosBackend,
            detalhes: pkg.detalhes,
            ultimaAtualizacao: dadosBackend.ultimaAtualizacao ?? pkg.ultimaAtualizacao,
          }
          setPacotes((prev) => [novo, ...prev])
        }}
        onEdit={async (pkgAtualizado) => {
          const id = idPorCodigo[pkgAtualizado.codigo]
          if (!id) throw new Error('Não foi possível identificar o pacote no backend. Recarregue a página.')

          await atualizarPacoteCadastro(id, {
            equipamento: pkgAtualizado.equipamento,
            destinatario: pkgAtualizado.destinatario,
            dataEnvio: pkgAtualizado.dataEnvio,
            detalhes: pkgAtualizado.detalhes,
          })
          setPacotes((prev) => prev.map((p) => (p.codigo === pkgAtualizado.codigo ? pkgAtualizado : p)))
          setPacoteEditando(null)
        }}
      />
    </Box>
  )
}
