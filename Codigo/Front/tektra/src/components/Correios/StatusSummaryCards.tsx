import { Box, Card, CardContent, Typography } from '@mui/material'
import {
  Inventory,
  CheckCircle,
  LocalShipping,
  HourglassEmpty,
  Warning,
} from '@mui/icons-material'

type StatusCount = {
  total: number
  entregue: number
  em_transito: number
  pendente: number
  problema: number
}

interface StatusSummaryCardsProps {
  counts: StatusCount
}

export function StatusSummaryCards({ counts }: StatusSummaryCardsProps) {
  const cards = [
    {
      label: 'Total de Pacotes',
      count: counts.total,
      icon: <Inventory sx={{ fontSize: 16 }} />,
      color: '#1d4ed8',
      bgColor: '#eff6ff',
      borderColor: '#1d4ed833',
    },
    {
      label: 'Pacotes Entregues',
      count: counts.entregue,
      icon: <CheckCircle sx={{ fontSize: 16 }} />,
      color: '#16a34a',
      bgColor: '#f0fdf4',
      borderColor: '#16a34a33',
    },
    {
      label: 'Pacotes em Trânsito',
      count: counts.em_transito,
      icon: <LocalShipping sx={{ fontSize: 16 }} />,
      color: '#d97706',
      bgColor: '#fffbeb',
      borderColor: '#d9770633',
    },
    {
      label: 'Pacotes Pendentes',
      count: counts.pendente,
      icon: <HourglassEmpty sx={{ fontSize: 16 }} />,
      color: '#ca8a04',
      bgColor: '#fefce8',
      borderColor: '#ca8a0433',
    },
    {
      label: 'Problema',
      count: counts.problema,
      icon: <Warning sx={{ fontSize: 16 }} />,
      color: '#dc2626',
      bgColor: '#fef2f2',
      borderColor: '#dc262633',
    },
  ]

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
        gap: 0.75,
        mb: 0,
        justifyItems: 'center',
      }}
    >
      {cards.map((card) => (
        <Card
          key={card.label}
          sx={{
            borderRadius: 1,
            border: `1px solid ${card.borderColor}`,
            backgroundColor: card.bgColor,
            boxShadow: 'none',
            width: '100%',
            maxWidth: 185,
          }}
        >
          <CardContent
            sx={{
              p: 0.9,
              '&:last-child': { pb: 0.9 },
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 0.4,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75 }}>
              <Box
                sx={{
                  width: 13,
                  height: 12,
                  borderRadius: 1.25,
                  bgcolor: '#ffffff',
                  border: `1px solid ${card.borderColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: card.color,
                }}
              >
                {card.icon}
              </Box>
              <Typography
                sx={{
                  fontWeight: 700,
                  color: `${card.color} !important`,
                  fontSize: '12px !important',
                  lineHeight: 1.1,
                  whiteSpace: 'nowrap',
                }}
              >
                {card.label}
              </Typography>
            </Box>
            <Typography
              sx={{
                fontWeight: 800,
                color: `${card.color} !important`,
                fontSize: '0.92rem',
                lineHeight: 1.05,
              }}
            >
              {card.count}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  )
}
