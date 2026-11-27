import { alpha, createTheme } from '@mui/material/styles';
import { designTokens as t } from './tokens';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: t.colors.fieldOliveDark,
      light: t.colors.fieldOlive,
      dark: t.colors.darkOlive,
      contrastText: t.colors.white,
    },
    secondary: {
      main: t.colors.processing,
      contrastText: t.colors.white,
    },
    background: {
      default: t.colors.limestone,
      paper: t.colors.ivory,
    },
    text: {
      primary: t.colors.carbon,
      secondary: t.colors.neutral,
    },
    divider: t.colors.stone,
    success: { main: t.colors.success },
    warning: { main: t.colors.warning },
    error: { main: t.colors.errorDark },
    info: { main: t.colors.processing },
  },
  spacing: t.spacing.unit,
  shape: { borderRadius: t.radius.medium },
  typography: {
    fontFamily: t.typography.body,
    fontSize: 14,
    h1: { fontSize: '2rem', lineHeight: 1.18, fontWeight: 650, letterSpacing: '-0.035em' },
    h2: { fontSize: '1.25rem', lineHeight: 1.35, fontWeight: 650, letterSpacing: '-0.015em' },
    h3: { fontSize: '1.125rem', lineHeight: 1.4, fontWeight: 650 },
    body1: { fontSize: '0.875rem', lineHeight: 1.6 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.55 },
    caption: { fontSize: '0.75rem', lineHeight: 1.45, letterSpacing: '0.015em' },
    button: { fontSize: '0.875rem', fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    overline: { fontSize: '0.75rem', lineHeight: 1.5, fontWeight: 650, letterSpacing: '0.09em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { minHeight: '100%', background: t.colors.limestone },
        body: { minHeight: '100%', margin: 0, background: t.colors.limestone },
        '#root': { minHeight: '100vh' },
        '*': { boxSizing: 'border-box' },
        '::selection': { background: t.colors.dryMoss, color: t.colors.carbon },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 42,
          paddingInline: 18,
          borderRadius: t.radius.small,
          transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
        },
        containedPrimary: {
          '&:hover': { backgroundColor: t.colors.darkOlive },
          '&:focus-visible': { outline: `3px solid ${alpha(t.colors.fieldOlive, 0.35)}`, outlineOffset: 2 },
        },
        outlined: {
          borderColor: t.colors.stone,
          '&:hover': { borderColor: t.colors.fieldOlive, backgroundColor: alpha(t.colors.fieldOlive, 0.06) },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none', borderColor: t.colors.stone } },
    },
    MuiCard: {
      styleOverrides: { root: { border: `1px solid ${t.colors.stone}`, boxShadow: 'none' } },
    },
    MuiTextField: {
      defaultProps: { size: 'small' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: 46,
          backgroundColor: t.colors.ivory,
          borderRadius: t.radius.small,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: t.colors.stone },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: t.colors.fieldOlive },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: t.colors.fieldOliveDark, borderWidth: 2 },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { fontSize: '0.875rem' } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { height: 50, padding: '10px 16px', borderColor: t.colors.stone },
        head: {
          height: 44,
          color: t.colors.neutral,
          backgroundColor: alpha(t.colors.dryMoss, 0.17),
          fontSize: '0.75rem',
          fontWeight: 650,
          letterSpacing: '0.035em',
          textTransform: 'uppercase',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: t.colors.darkOlive, fontSize: '0.75rem' } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: t.radius.small, alignItems: 'center' } },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: t.radius.small,
          '&:focus-visible': { outline: `3px solid ${alpha(t.colors.fieldOlive, 0.35)}`, outlineOffset: 2 },
        },
      },
    },
  },
});
