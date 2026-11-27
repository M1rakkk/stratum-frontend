import { Box, Typography } from '@mui/material';
import type { Source } from '../../api/client';
import { designTokens as t } from '../../shared/theme/tokens';
import { sourceKindLabels, sourceStateLabel } from './sourceMeta';

export function SourceKindBadge({ kind }: { kind: Source['kind'] }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', px: 1.25, py: 0.5, border: `1px solid ${t.colors.stone}`, bgcolor: 'rgba(180,181,155,.12)', borderRadius: 1 }}>
      <Typography component="span" variant="caption" sx={{ fontFamily: t.typography.mono, fontWeight: 600 }}>
        {sourceKindLabels[kind]}
      </Typography>
    </Box>
  );
}

export function SourceStateBadge({ source }: { source: Source }) {
  const activeColor = source.kind === 'webhook' ? t.colors.processing : t.colors.success;
  const activeBackground = source.kind === 'webhook' ? t.colors.processingBackground : t.colors.successBackground;
  const color = source.enabled ? activeColor : t.colors.neutral;
  const background = source.enabled ? activeBackground : t.colors.neutralBackground;
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 1.25, py: 0.5, color, bgcolor: background, borderRadius: 1, whiteSpace: 'nowrap' }}>
      <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor' }} />
      <Typography component="span" variant="caption" sx={{ color: 'inherit', fontWeight: 650 }}>
        {sourceStateLabel(source)}
      </Typography>
    </Box>
  );
}
