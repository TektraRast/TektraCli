import { Box, Typography } from '@mui/material'

export interface StatusToggleProps {
  value: boolean
  onChange?: (value: boolean) => void
  disabled?: boolean
  size?: 'small' | 'medium'
  label?: string
  activeLabel?: string
  inactiveLabel?: string
  /** Sem margin-top (ex.: célula de tabela). */
  dense?: boolean
}

export function StatusToggle({
  value,
  onChange,
  disabled = false,
  size = 'medium',
  label,
  activeLabel = 'Ativo',
  inactiveLabel = 'Inativo',
  dense = false,
}: StatusToggleProps) {
  const isActive = value
  const trackHeight = size === 'small' ? 24 : 28
  const trackWidth = size === 'small' ? 46 : 52
  const knobSize = size === 'small' ? 18 : 22

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginTop: dense ? 0 : 1,
      }}
    >
      {label ? (
        <Typography
          component="span"
          sx={{
            fontSize: '0.85rem',
            fontWeight: 500,
            color: '#555',
            marginBottom: '0.35rem',
          }}
        >
          {label}
        </Typography>
      ) : null}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.55rem',
        }}
      >
        <Box
          role="switch"
          aria-checked={isActive}
          aria-disabled={disabled || undefined}
          aria-label={
            label
              ? `${label}: ${isActive ? activeLabel : inactiveLabel}`
              : isActive
                ? activeLabel
                : inactiveLabel
          }
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && onChange?.(!isActive)}
          onKeyDown={(e) => {
            if (disabled) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onChange?.(!isActive)
            }
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isActive ? 'flex-end' : 'flex-start',
            width: trackWidth,
            height: trackHeight,
            borderRadius: 999,
            backgroundColor: disabled
              ? '#d1d5db'
              : isActive
                ? 'var(--cor-primaria, #123929)'
                : '#b8c4be',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.65 : 1,
            transition: 'background-color 0.2s ease',
            padding: '3px',
            flexShrink: 0,
            boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.12)',
          }}
        >
          <Box
            sx={{
              width: knobSize,
              height: knobSize,
              borderRadius: '50%',
              backgroundColor: '#fff',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
              transition: 'transform 0.2s ease',
            }}
          />
        </Box>

        <Typography
          component="span"
          sx={{
            fontSize: size === 'small' ? '0.75rem' : '0.8125rem',
            fontWeight: 500,
            color: disabled ? '#9ca3af' : isActive ? 'var(--cor-primaria, #123929)' : '#6b7280',
            userSelect: 'none',
          }}
        >
          {isActive ? activeLabel : inactiveLabel}
        </Typography>
      </Box>
    </Box>
  )
}
