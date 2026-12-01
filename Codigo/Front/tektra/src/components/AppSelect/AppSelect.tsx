import {
  FormControl,
  MenuItem,
  Select,
  type SelectChangeEvent,
  type SxProps,
  type Theme,
} from '@mui/material'
import './AppSelect.css'

export type AppSelectOption = {
  value: string
  label: string
}

export type AppSelectProps = {
  value: string
  onChange: (next: string) => void
  options: AppSelectOption[]
  id?: string
  'aria-label'?: string
  /** px; padrão 176 — sobrescrito via CSS min-width se necessário. */
  minWidth?: number
  disabled?: boolean
  /** Com value vazio, texto do placeholder. */
  placeholder?: string
  /** Estilos adicionais via sx (ex: width: '100%', estado de erro). */
  sx?: SxProps<Theme>
}

const MENU_MAX_HEIGHT = 224

const defaultMenuProps = {
  disableScrollLock: true,
  anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
  transformOrigin: { vertical: 'top', horizontal: 'left' },
  slotProps: {
    paper: {
      className: 'app-select-paper',
      sx: {
        maxHeight: MENU_MAX_HEIGHT,
        overflowY: 'auto',
      },
    },
    root: {
      sx: {
        zIndex: 1400,
      },
    },
  },
} as const

/** Select MUI padrão Tektra. */
export function AppSelect({
  value,
  onChange,
  options,
  id,
  'aria-label': ariaLabel,
  minWidth = 176,
  disabled,
  placeholder,
  sx,
}: AppSelectProps) {
  const handleChange = (e: SelectChangeEvent<string>) => {
    onChange(e.target.value)
  }

  return (
    <FormControl
      className="app-select"
      size="small"
      disabled={disabled}
      sx={[{ minWidth }, ...(sx ? (Array.isArray(sx) ? sx : [sx]) : [])]}
    >
      <Select
        id={id}
        value={value}
        onChange={handleChange}
        displayEmpty
        MenuProps={defaultMenuProps}
        inputProps={{ 'aria-label': ariaLabel }}
        renderValue={(selected) => {
          if (selected === '' && placeholder) {
            return <span style={{ color: 'rgba(0,0,0,0.38)' }}>{placeholder}</span>
          }
          const opt = options.find((o) => o.value === selected)
          return opt?.label ?? selected
        }}
      >
        {options.map((opt) => (
          <MenuItem
            key={opt.value === '' ? '__empty' : opt.value}
            value={opt.value}
          >
            {opt.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
