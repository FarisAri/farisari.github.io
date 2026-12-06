import { createTheme } from '@mui/material/styles';

// Site-wide look. Change colors and fonts here.
const colors = {
  background: '#f7f5f1', // soft warm off-white page background
  paper: '#ffffff',      // cards and panels
  border: '#e4e0d8',
  text: '#2c2c2c',
  muted: '#6b6b6b',
  accent: '#40045c',     // links and highlights
};

const theme = createTheme({
  palette: {
    primary: { main: colors.accent },
    background: { default: colors.background, paper: colors.paper },
    text: { primary: colors.text, secondary: colors.muted },
    divider: colors.border,
  },
  typography: {
    fontFamily: '"Source Sans 3", "Source Sans Pro", "Helvetica Neue", Arial, sans-serif',
    fontSize: 15,
    button: { textTransform: 'none', fontWeight: 600, fontSize: '1rem' },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: colors.background, color: colors.text, lineHeight: 1.6 },
        a: { color: colors.accent, textDecoration: 'none' },
        'a:hover': { textDecoration: 'underline' },
      },
    },
    // Thin borders instead of drop shadows on cards and panels.
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        elevation1: { boxShadow: 'none', border: `1px solid ${colors.border}` },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          border: `1px solid ${colors.border}`,
          borderRadius: 8,
          '&:before': { display: 'none' },
        },
      },
    },
    MuiCard: {
      styleOverrides: { root: { boxShadow: 'none', border: `1px solid ${colors.border}` } },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: colors.background, borderRight: `1px solid ${colors.border}` },
      },
    },
  },
});

export default theme;
