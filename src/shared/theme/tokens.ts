export const designTokens = {
  colors: {
    darkOlive: '#363829',
    fieldOlive: '#797B54',
    fieldOliveDark: '#5C5F3F',
    dryMoss: '#B4B59B',
    limestone: '#F4F2EB',
    ivory: '#FCFBF7',
    stone: '#DDDAD0',
    carbon: '#292B24',
    success: '#38734B',
    successBackground: '#E5EDE1',
    warningBase: '#8C641F',
    warning: '#785318',
    warningBackground: '#F5E8D0',
    error: '#A34235',
    errorDark: '#87352B',
    errorBackground: '#F5E1DA',
    processing: '#49677C',
    processingBackground: '#E1E8EC',
    neutral: '#66685F',
    neutralBackground: '#E6E5DF',
    white: '#FFFFFF',
  },
  spacing: {
    unit: 4,
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radius: {
    small: 4,
    medium: 6,
    large: 8,
  },
  sidebar: {
    width: 248,
  },
  typography: {
    body: 'Golos Text, Arial, sans-serif',
    mono: 'IBM Plex Mono, Consolas, monospace',
  },
} as const;

export type StatusTone = 'success' | 'warning' | 'error' | 'processing' | 'neutral';
