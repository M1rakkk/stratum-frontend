import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material';
import { describe, expect, it } from 'vitest';
import { theme } from '../../shared/theme/theme';
import { StatusChip } from './StatusChip';

describe('StatusChip', () => {
  it('показывает понятную русскую подпись статуса', () => {
    render(<ThemeProvider theme={theme}><StatusChip status="partial" /></ThemeProvider>);
    expect(screen.getByText('Есть отклонения')).toBeInTheDocument();
  });
});
