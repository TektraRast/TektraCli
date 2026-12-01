import { createTheme } from '@mui/material/styles'

/** Paleta alinhada ao verde Tektra. */
export const muiTheme = createTheme({
  palette: {
    primary: {
      main: '#1a3c34',
    },
    secondary: {
      main: '#2d6a4f',
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiSelect: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiFormControl: {
      defaultProps: {
        size: 'small',
      },
    },
  },
})
