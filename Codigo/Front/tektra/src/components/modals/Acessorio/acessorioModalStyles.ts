/** Força largura total; o visual é tratado pelo AppSelect.css. */
export const modalSelectSx = {
  width: '100%',
  minWidth: 0,
} as const

/** Autocomplete alinhado visualmente ao AppSelect dentro do modal. */
export const modalAutocompleteSx = {
  width: '100%',
  minWidth: 0,
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    backgroundColor: 'var(--input-fundo)',
    fontSize: '0.875rem',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: 'transparent',
  },
  '&:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: 'var(--cor-secundaria)',
  },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: 'var(--cor-secundaria)',
    borderWidth: 1,
  },
} as const
