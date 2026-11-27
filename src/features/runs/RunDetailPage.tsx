import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatUnixTime, jobCauseLabels, shortId } from '../../shared/utils/formatters';

function Counter({ label, value, tone }: { label: string; value: number; tone?: 'error' | 'warning' }) {
  const color = tone === 'error' ? t.colors.error : tone === 'warning' ? t.colors.warning : t.colors.carbon;
  return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography sx={{ mt: 1, fontFamily: t.typography.mono, fontSize: '2rem', lineHeight: 1, color }}>{value}</Typography></Box>;
}

export function RunDetailPage() {
  const { jobId = '' } = useParams();
  const { identity, authEpoch } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const runQuery = useQuery({
    queryKey: queryKeys.run(authEpoch, jobId),
    queryFn: ({ signal }) => apiClient.run(jobId, signal),
    enabled: Boolean(jobId),
    refetchInterval: (query) => query.state.data && ['queued', 'running'].includes(query.state.data.status) ? 1_000 : false,
  });
  const sourcesQuery = useQuery({ queryKey: queryKeys.sources(authEpoch), queryFn: ({ signal }) => apiClient.sources({ limit: 200, offset: 0 }, signal), staleTime: 30_000 });
  const retryMutation = useMutation({
    mutationFn: () => apiClient.retryRun(jobId),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['runs', authEpoch] });
      void queryClient.invalidateQueries({ queryKey: ['runs-list', authEpoch] });
      void navigate(`/runs/${result.job_id}`, { replace: true });
    },
  });

  if (runQuery.isPending) return <LoadingState label="Загружаем задание…" />;
  if (runQuery.isError) return <ErrorState message={getErrorMessage(runQuery.error)} onRetry={() => void runQuery.refetch()} />;
  const job = runQuery.data;
  const source = sourcesQuery.data?.find((item) => item.id === job.source_id);
  const canRetry = identity?.role === 'editor' && job.status === 'failed' && source?.enabled !== false;

  return (
    <Box>
      <Button component={Link} to="/runs" variant="text" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>К журналу</Button>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'flex-end' }} spacing={2}>
        <Box><Stack direction="row" spacing={1.5} alignItems="center"><StatusChip status={job.status} /><Typography variant="caption" color="text.secondary">Попытка {job.attempt}</Typography></Stack><Typography component="h1" variant="h1" sx={{ mt: 2 }}>Задание {shortId(job.id)}</Typography><Typography color="text.secondary" sx={{ mt: 1, fontFamily: t.typography.mono, overflowWrap: 'anywhere' }}>{job.id}</Typography></Box>
        {canRetry && <Button variant="contained" startIcon={retryMutation.isPending ? <CircularProgress size={17} color="inherit" /> : <ReplayRoundedIcon />} onClick={() => retryMutation.mutate()} disabled={retryMutation.isPending}>Повторить загрузку</Button>}
      </Stack>

      {retryMutation.isError && <Alert severity="error" variant="outlined" sx={{ mt: 3 }}>{getErrorMessage(retryMutation.error)}</Alert>}
      {job.error && <Alert severity="error" variant="outlined" sx={{ mt: 3 }}>{job.error}</Alert>}

      <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.35fr) minmax(300px, .65fr)' }, gap: 2.5 }}>
        <Card><CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}><Typography variant="h2">Результат обработки</Typography><Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 3 }}><Counter label="Получено" value={job.received} /><Counter label="Сохранено" value={job.applied} /><Counter label="Повторы" value={job.skipped} tone="warning" /><Counter label="Отклонено" value={job.rejected} tone="error" /></Box>{job.rejected > 0 && <Button component={Link} to={`/runs/${job.id}/rejects`} variant="outlined" color="error" sx={{ mt: 4 }}>Открыть карантин · {job.rejected}</Button>}</CardContent></Card>

        <Card><CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}><Typography variant="h2">Параметры задания</Typography><Stack spacing={2.5} divider={<Divider flexItem />} sx={{ mt: 3 }}><Box><Typography variant="caption" color="text.secondary">Источник</Typography>{source ? <Typography component={Link} to={`/sources/${source.id}`} sx={{ display: 'block', mt: 0.5, color: 'primary.main', fontWeight: 600 }}>{source.name}</Typography> : <Typography sx={{ mt: 0.5, fontFamily: t.typography.mono }}>{shortId(job.source_id)}</Typography>}</Box><Box><Typography variant="caption" color="text.secondary">Причина запуска</Typography><Typography sx={{ mt: 0.5 }}>{jobCauseLabels[job.cause]}</Typography></Box><Box><Typography variant="caption" color="text.secondary">Создано</Typography><Typography sx={{ mt: 0.5 }}>{formatUnixTime(job.created)}</Typography></Box><Box><Typography variant="caption" color="text.secondary">Завершено</Typography><Typography sx={{ mt: 0.5 }}>{formatUnixTime(job.finished)}</Typography></Box></Stack></CardContent></Card>
      </Box>

      {identity?.role === 'viewer' && job.status === 'failed' && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>Повтор загрузки доступен только пользователю с ролью editor.</Typography>}
    </Box>
  );
}
