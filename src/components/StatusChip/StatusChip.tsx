import { Box, Typography } from '@mui/material';
import type { JobStatus } from '../../api/client';
import { jobStatusLabels } from '../../shared/utils/formatters';
import { designTokens as t } from '../../shared/theme/tokens';

const styleByStatus: Record<JobStatus, { color: string; background: string }> = {
  queued: { color: t.colors.neutral, background: t.colors.neutralBackground },
  running: { color: t.colors.processing, background: t.colors.processingBackground },
  succeeded: { color: t.colors.success, background: t.colors.successBackground },
  partial: { color: t.colors.warning, background: t.colors.warningBackground },
  failed: { color: t.colors.errorDark, background: t.colors.errorBackground },
};

export function StatusChip({ status }: { status: JobStatus }) {
  const style = styleByStatus[status];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: 0.5,
        borderRadius: 1,
        color: style.color,
        bgcolor: style.background,
        whiteSpace: 'nowrap',
      }}
    >
      <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor' }} />
      <Typography component="span" variant="caption" sx={{ color: 'inherit', fontWeight: 650 }}>
        {jobStatusLabels[status]}
      </Typography>
    </Box>
  );
}
