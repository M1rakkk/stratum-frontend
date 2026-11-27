import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Button, Card, CardContent, CircularProgress, Divider, IconButton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiClient, type Job, type JobStatus } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatNumber, formatUnixTime, jobCauseLabels, jobStatusLabels, shortId } from '../../shared/utils/formatters';
import { jobResultSegments, statusDistribution } from './overviewMetrics';

const resultColors = { applied: t.colors.fieldOlive, skipped: t.colors.dryMoss, rejected: t.colors.error } as const;
const resultLabels = { applied: 'Сохранено', skipped: 'Повторы', rejected: 'Отклонено' } as const;
const statusColors: Record<JobStatus, string> = { succeeded: t.colors.fieldOlive, partial: t.colors.warningBase, failed: t.colors.error, running: t.colors.processing, queued: t.colors.neutral };
const statusOrder: JobStatus[] = ['succeeded', 'partial', 'failed', 'running', 'queued'];

function Metric({ label, value, dark = false }: { label: string; value: number; dark?: boolean }) {
  return (
    <Card sx={{ bgcolor: dark ? t.colors.darkOlive : t.colors.ivory, color: dark ? t.colors.ivory : t.colors.carbon, borderColor: dark ? t.colors.darkOlive : t.colors.stone, minHeight: 138 }}>
      <CardContent sx={{ p: 3, '&:last-child': { pb: 3 }, display: 'flex', height: '100%', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Typography sx={{ color: dark ? 'rgba(252,251,247,.65)' : t.colors.neutral }}>{label}</Typography>
        <Typography sx={{ mt: 2, fontFamily: t.typography.mono, fontSize: { xs: '2rem', sm: '2.5rem' }, lineHeight: 1, fontWeight: 500, letterSpacing: '-0.045em' }}>{formatNumber(value)}</Typography>
      </CardContent>
    </Card>
  );
}

function ChartEmpty() {
  return <Box sx={{ minHeight: 210, display: 'grid', placeItems: 'center', textAlign: 'center', px: 2 }}><Box><Typography variant="h3">Данных для диаграммы пока нет</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Она появится после первого задания загрузки.</Typography></Box></Box>;
}

function ResultBars({ jobs, sourceNames }: { jobs: Job[]; sourceNames: Map<string, string> }) {
  if (jobs.length === 0) return <ChartEmpty />;
  return (
    <Box sx={{ mt: 3 }}>
      <Stack spacing={2.25}>
        {jobs.map((job) => (
          <Box key={job.id}>
            <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mb: 0.75 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 550, maxWidth: '72%' }}>{sourceNames.get(job.source_id) ?? `Источник ${shortId(job.source_id)}`}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: t.typography.mono }}>{formatNumber(job.received)} строк</Typography>
            </Stack>
            <Box aria-label={`Результат задания ${shortId(job.id)}`} sx={{ height: 16, display: 'flex', overflow: 'hidden', borderRadius: 0.75, bgcolor: t.colors.neutralBackground }}>
              {job.received > 0 && jobResultSegments(job).map((segment) => segment.value > 0 ? <Tooltip key={segment.key} title={`${resultLabels[segment.key]}: ${segment.value}`}><Box sx={{ width: `${segment.percent}%`, minWidth: 2, bgcolor: resultColors[segment.key] }} /></Tooltip> : null)}
            </Box>
          </Box>
        ))}
      </Stack>
      <Stack direction="row" flexWrap="wrap" useFlexGap gap={2.5} sx={{ mt: 3 }}>
        {(Object.keys(resultLabels) as Array<keyof typeof resultLabels>).map((key) => <Stack key={key} direction="row" spacing={1} alignItems="center"><Box sx={{ width: 10, height: 10, bgcolor: resultColors[key], borderRadius: 0.5 }} /><Typography variant="caption" color="text.secondary">{resultLabels[key]}</Typography></Stack>)}
      </Stack>
    </Box>
  );
}

function StatusDonut({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) return <ChartEmpty />;
  const distribution = statusDistribution(jobs);
  const stops = statusOrder.reduce<{ parts: string[]; cursor: number }>((result, status) => {
    const end = result.cursor + (distribution[status] / jobs.length) * 100;
    return {
      cursor: end,
      parts: distribution[status] ? [...result.parts, `${statusColors[status]} ${result.cursor}% ${end}%`] : result.parts,
    };
  }, { parts: [], cursor: 0 }).parts;
  return (
    <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '132px minmax(0, 1fr)', sm: '156px minmax(0, 1fr)' }, gap: 3, alignItems: 'center' }}>
      <Box sx={{ width: { xs: 132, sm: 156 }, aspectRatio: '1', borderRadius: '50%', background: `conic-gradient(${stops.join(',')})`, display: 'grid', placeItems: 'center', position: 'relative', '&::after': { content: '""', position: 'absolute', inset: '23%', bgcolor: t.colors.ivory, borderRadius: '50%' } }}><Box sx={{ position: 'relative', zIndex: 1, textAlign: 'center' }}><Typography sx={{ fontFamily: t.typography.mono, fontSize: '1.9rem', lineHeight: 1 }}>{jobs.length}</Typography><Typography variant="caption" color="text.secondary">заданий</Typography></Box></Box>
      <Stack spacing={1.25}>{statusOrder.filter((status) => distribution[status] > 0).map((status) => <Stack key={status} direction="row" justifyContent="space-between" spacing={2} alignItems="center"><Stack direction="row" spacing={1} alignItems="center" minWidth={0}><Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: statusColors[status], flex: '0 0 auto' }} /><Typography variant="body2" noWrap>{jobStatusLabels[status]}</Typography></Stack><Typography variant="body2" sx={{ fontFamily: t.typography.mono }}>{distribution[status]}</Typography></Stack>)}</Stack>
    </Box>
  );
}

function MobileRunCard({ job, sourceName }: { job: Job; sourceName: string }) {
  return (
    <Box component={Link} to={`/runs/${job.id}`} sx={{ display: 'block', color: 'inherit', textDecoration: 'none', p: 2.5, '&:not(:last-child)': { borderBottom: `1px solid ${t.colors.stone}` }, '&:hover': { bgcolor: 'rgba(180,181,155,.08)' } }}>
      <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="flex-start"><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 600 }} noWrap>{sourceName}</Typography><Typography variant="caption" color="text.secondary">{jobCauseLabels[job.cause]} · {formatUnixTime(job.created)}</Typography></Box><StatusChip status={job.status} /></Stack>
      <Stack direction="row" spacing={2.5} sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Получено <Box component="span" sx={{ color: 'text.primary', fontFamily: t.typography.mono }}>{job.received}</Box></Typography><Typography variant="caption" color="text.secondary">Отклонено <Box component="span" sx={{ color: job.rejected ? t.colors.error : 'text.primary', fontFamily: t.typography.mono }}>{job.rejected}</Box></Typography></Stack>
    </Box>
  );
}

export function OverviewPage() {
  const { identity, authEpoch } = useAuth();
  const overviewQuery = useQuery({ queryKey: queryKeys.overview(authEpoch), queryFn: ({ signal }) => apiClient.overview(signal), refetchInterval: 10_000 });
  const runsQuery = useQuery({ queryKey: queryKeys.runs(authEpoch), queryFn: ({ signal }) => apiClient.runs({ limit: 6, offset: 0 }, signal), refetchInterval: 10_000 });
  const sourcesQuery = useQuery({ queryKey: queryKeys.sources(authEpoch), queryFn: ({ signal }) => apiClient.sources({ limit: 200, offset: 0 }, signal), staleTime: 30_000 });

  if (overviewQuery.isPending) return <LoadingState label="Собираем состояние рабочего пространства…" />;
  if (overviewQuery.isError) return <ErrorState message={getErrorMessage(overviewQuery.error)} onRetry={() => void overviewQuery.refetch()} />;

  const overview = overviewQuery.data;
  const jobs = runsQuery.data ?? [];
  const sourceNames = new Map(sourcesQuery.data?.map((source) => [source.id, source.name]));
  const emptyWorkspace = overview.sources === 0 && jobs.length === 0;
  const refreshAll = () => void Promise.all([overviewQuery.refetch(), runsQuery.refetch(), sourcesQuery.refetch()]);

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={2}>
        <Box><Typography variant="overline" color="text.secondary">Рабочее пространство · {identity?.workspace}</Typography><Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Обзор</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Мониторинг потоков данных и результатов обработки.</Typography></Box>
        <Button variant="outlined" startIcon={overviewQuery.isFetching || runsQuery.isFetching ? <CircularProgress size={16} /> : <RefreshRoundedIcon />} onClick={refreshAll} disabled={overviewQuery.isFetching || runsQuery.isFetching} sx={{ bgcolor: 'background.paper' }}>Обновить</Button>
      </Stack>

      {emptyWorkspace && <Card sx={{ mt: 4, bgcolor: 'rgba(180,181,155,.12)' }}><CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}><Typography variant="h2">Рабочее пространство пока пусто</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>После создания источника и первого задания здесь появятся реальные показатели и диаграммы.</Typography>{identity?.role === 'editor' && <Button component={Link} to="/sources/new" variant="contained" sx={{ mt: 2.5 }}>Создать источник</Button>}</CardContent></Card>}

      <Box sx={{ mt: 4, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}><Metric label="Источники" value={overview.sources} dark /><Metric label="Актуальные измерения" value={overview.current_readings} /><Metric label="В очереди" value={overview.queued} /><Metric label="В обработке" value={overview.running} /></Box>

      {runsQuery.isError ? <Box sx={{ mt: 2.5 }}><ErrorState message={getErrorMessage(runsQuery.error)} onRetry={() => void runsQuery.refetch()} /></Box> : (
        <Box sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.55fr) minmax(340px, .75fr)' }, gap: 2.5 }}>
          <Card><CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}><Typography variant="h2">Результаты последних загрузок</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Фактические received, applied, skipped и rejected · выборка {jobs.length} из максимум 6 заданий.</Typography>{runsQuery.isPending ? <LoadingState label="Загружаем результаты…" /> : <ResultBars jobs={jobs} sourceNames={sourceNames} />}</CardContent></Card>
          <Card><CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}><Typography variant="h2">Статусы выборки</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Распределение тех же {jobs.length} последних заданий.</Typography>{runsQuery.isPending ? <LoadingState label="Загружаем статусы…" /> : <StatusDonut jobs={jobs} />}<Divider sx={{ my: 3 }} /><Stack direction="row" spacing={3}><Box sx={{ flex: 1 }}><Typography variant="caption" color="text.secondary">Неудачные за всё время</Typography><Typography sx={{ mt: 0.75, fontFamily: t.typography.mono, fontSize: '1.55rem', color: overview.failed ? t.colors.error : 'text.primary' }}>{formatNumber(overview.failed)}</Typography></Box><Box sx={{ flex: 1 }}><Typography variant="caption" color="text.secondary">Отклонённые строки за всё время</Typography><Typography sx={{ mt: 0.75, fontFamily: t.typography.mono, fontSize: '1.55rem', color: overview.rejected_rows ? t.colors.warning : 'text.primary' }}>{formatNumber(overview.rejected_rows)}</Typography></Box></Stack></CardContent></Card>
        </Box>
      )}

      <Card sx={{ mt: 2.5, overflow: 'hidden' }}>
        <Box sx={{ p: { xs: 2.5, sm: 3 }, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}><Box><Typography variant="h2">Журнал загрузок</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Последние {jobs.length} записей, максимум 6.</Typography></Box><Tooltip title="Открыть журнал"><IconButton component={Link} to="/runs" aria-label="Открыть журнал загрузок"><ChevronRightRoundedIcon /></IconButton></Tooltip></Box>
        <Divider />
        {runsQuery.isPending ? <LoadingState label="Загружаем журнал…" /> : jobs.length === 0 ? <Box sx={{ py: 8, px: 3, textAlign: 'center' }}><Typography variant="h3">Загрузок пока нет</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>После запуска источника здесь появится первая запись.</Typography></Box> : <><TableContainer sx={{ display: { xs: 'none', sm: 'block' } }}><Table aria-label="Последние загрузки"><TableHead><TableRow><TableCell>Источник</TableCell><TableCell>Причина</TableCell><TableCell>Статус</TableCell><TableCell align="right">Получено</TableCell><TableCell align="right">Отклонено</TableCell><TableCell>Создано</TableCell></TableRow></TableHead><TableBody>{jobs.map((job) => <TableRow key={job.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}><TableCell><Typography sx={{ fontSize: 14, fontWeight: 600 }}>{sourceNames.get(job.source_id) ?? `Источник ${shortId(job.source_id)}`}</Typography><Typography variant="caption" color="text.secondary" sx={{ fontFamily: t.typography.mono }}>{shortId(job.id)}</Typography></TableCell><TableCell>{jobCauseLabels[job.cause]}</TableCell><TableCell><StatusChip status={job.status} /></TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.received}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono, color: job.rejected ? t.colors.error : 'inherit' }}>{job.rejected}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{formatUnixTime(job.created)}</TableCell></TableRow>)}</TableBody></Table></TableContainer><Box sx={{ display: { xs: 'block', sm: 'none' } }}>{jobs.map((job) => <MobileRunCard key={job.id} job={job} sourceName={sourceNames.get(job.source_id) ?? `Источник ${shortId(job.source_id)}`} />)}</Box></>}
      </Card>
    </Box>
  );
}
