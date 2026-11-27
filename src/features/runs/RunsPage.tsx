import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Button, Card, CircularProgress, Divider, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient, type Job, type JobStatus } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatUnixTime, jobCauseLabels, jobStatusLabels, shortId } from '../../shared/utils/formatters';

const PAGE_SIZE = 20;
const statuses: JobStatus[] = ['queued', 'running', 'succeeded', 'partial', 'failed'];

function RunCard({ job, sourceName }: { job: Job; sourceName: string }) {
  return (
    <Box component={Link} to={`/runs/${job.id}`} sx={{ display: 'block', p: 2.5, color: 'inherit', textDecoration: 'none', '&:not(:last-child)': { borderBottom: `1px solid ${t.colors.stone}` }, '&:hover': { bgcolor: 'rgba(180,181,155,.08)' } }}>
      <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="flex-start">
        <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 650 }} noWrap>{sourceName}</Typography><Typography variant="caption" color="text.secondary" sx={{ fontFamily: t.typography.mono }}>{shortId(job.id)}</Typography></Box>
        <StatusChip status={job.status} />
      </Stack>
      <Typography variant="body2" sx={{ mt: 1.5 }}>{jobCauseLabels[job.cause]} · попытка {job.attempt}</Typography>
      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
        <Box><Typography variant="caption" color="text.secondary">Получено</Typography><Typography sx={{ mt: 0.5, fontFamily: t.typography.mono }}>{job.received}</Typography></Box>
        <Box><Typography variant="caption" color="text.secondary">Отклонено</Typography><Typography sx={{ mt: 0.5, fontFamily: t.typography.mono, color: job.rejected ? t.colors.error : 'inherit' }}>{job.rejected}</Typography></Box>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>{formatUnixTime(job.created)}</Typography>
    </Box>
  );
}

export function RunsPage() {
  const { identity, authEpoch } = useAuth();
  const [params, setParams] = useSearchParams();
  const pageValue = Number(params.get('page') ?? '1');
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const sourceId = params.get('source') ?? '';
  const statusParam = params.get('status') ?? '';
  const status = statuses.includes(statusParam as JobStatus) ? statusParam as JobStatus : undefined;
  const offset = (page - 1) * PAGE_SIZE;
  const filters = { ...(sourceId ? { sourceId } : {}), ...(status ? { status } : {}), limit: PAGE_SIZE, offset };
  const runsQuery = useQuery({
    queryKey: queryKeys.runsList(authEpoch, filters),
    queryFn: ({ signal }) => apiClient.runs({ ...(sourceId ? { source_id: sourceId } : {}), ...(status ? { status } : {}), limit: PAGE_SIZE, offset }, signal),
    placeholderData: (previous) => previous,
    refetchInterval: page === 1 ? 5_000 : false,
  });
  const sourcesQuery = useQuery({ queryKey: queryKeys.sources(authEpoch), queryFn: ({ signal }) => apiClient.sources({ limit: 200, offset: 0 }, signal), staleTime: 30_000 });
  const sourceNames = new Map(sourcesQuery.data?.map((source) => [source.id, source.name]));
  const jobs = runsQuery.data ?? [];

  const updateParams = (next: { source?: string; status?: string; page?: number }) => {
    const result = new URLSearchParams(params);
    if ('source' in next) {
      if (next.source) result.set('source', next.source);
      else result.delete('source');
    }
    if ('status' in next) {
      if (next.status) result.set('status', next.status);
      else result.delete('status');
    }
    if ('page' in next) {
      if (next.page && next.page > 1) result.set('page', String(next.page));
      else result.delete('page');
    }
    if ('source' in next || 'status' in next) result.delete('page');
    setParams(result);
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'flex-end' }} spacing={2}>
        <Box><Typography variant="overline" color="text.secondary">Рабочее пространство · {identity?.workspace}</Typography><Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Журнал загрузок</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>История обработки данных, продолжений и повторных запусков.</Typography></Box>
        <Button variant="outlined" startIcon={runsQuery.isFetching ? <CircularProgress size={16} /> : <RefreshRoundedIcon />} onClick={() => void runsQuery.refetch()} disabled={runsQuery.isFetching} sx={{ bgcolor: 'background.paper' }}>Обновить</Button>
      </Stack>

      <Card sx={{ mt: 4, overflow: 'hidden' }}>
        <Box sx={{ p: { xs: 2.5, sm: 3 }, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(220px, 1fr) 220px auto' }, gap: 2, alignItems: 'end' }}>
          <TextField select label="Источник" value={sourceId} onChange={(event) => updateParams({ source: event.target.value })} disabled={sourcesQuery.isPending}>
            <MenuItem value="">Все источники</MenuItem>
            {sourcesQuery.data?.map((source) => <MenuItem key={source.id} value={source.id}>{source.name}</MenuItem>)}
          </TextField>
          <TextField select label="Статус" value={status ?? ''} onChange={(event) => updateParams({ status: event.target.value })}>
            <MenuItem value="">Все статусы</MenuItem>
            {statuses.map((value) => <MenuItem key={value} value={value}>{jobStatusLabels[value]}</MenuItem>)}
          </TextField>
          <Button variant="text" onClick={() => setParams({})} disabled={!sourceId && !status}>Сбросить</Button>
        </Box>
        <Divider />

        {runsQuery.isPending ? <LoadingState label="Загружаем журнал…" /> : runsQuery.isError ? <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(runsQuery.error)} onRetry={() => void runsQuery.refetch()} /></Box> : jobs.length === 0 ? (
          <Box sx={{ minHeight: 300, display: 'grid', placeItems: 'center', textAlign: 'center', px: 3 }}><Box><Typography variant="h2">Заданий не найдено</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Измените фильтры или запустите активный источник.</Typography></Box></Box>
        ) : (
          <>
            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}><Table aria-label="Журнал загрузок"><TableHead><TableRow><TableCell>Источник</TableCell><TableCell>Причина</TableCell><TableCell>Статус</TableCell><TableCell align="right">Попытка</TableCell><TableCell align="right">Получено</TableCell><TableCell align="right">Сохранено</TableCell><TableCell align="right">Повторы</TableCell><TableCell align="right">Отклонено</TableCell><TableCell>Создано</TableCell></TableRow></TableHead><TableBody>{jobs.map((job) => <TableRow key={job.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}><TableCell><Typography component={Link} to={`/runs/${job.id}`} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650, textDecoration: 'none', '&:hover': { color: 'primary.main' } }}>{sourceNames.get(job.source_id) ?? `Источник ${shortId(job.source_id)}`}</Typography><Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontFamily: t.typography.mono }}>{shortId(job.id)}</Typography></TableCell><TableCell>{jobCauseLabels[job.cause]}</TableCell><TableCell><StatusChip status={job.status} /></TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.attempt}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.received}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.applied}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.skipped}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono, color: job.rejected ? t.colors.error : 'inherit' }}>{job.rejected}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{formatUnixTime(job.created)}</TableCell></TableRow>)}</TableBody></Table></TableContainer>
            <Box sx={{ display: { xs: 'block', md: 'none' } }}>{jobs.map((job) => <RunCard key={job.id} job={job} sourceName={sourceNames.get(job.source_id) ?? `Источник ${shortId(job.source_id)}`} />)}</Box>
          </>
        )}
        <Divider />
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }}><Button variant="text" disabled={page === 1 || runsQuery.isFetching} onClick={() => updateParams({ page: page - 1 })}>Назад</Button><Typography variant="caption" color="text.secondary">Страница {page} · без общего счётчика</Typography><Button variant="text" disabled={jobs.length < PAGE_SIZE || runsQuery.isFetching} onClick={() => updateParams({ page: page + 1 })}>Далее</Button></Stack>
      </Card>
    </Box>
  );
}
