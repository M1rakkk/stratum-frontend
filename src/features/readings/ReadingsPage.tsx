import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Card, Divider, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient, type Reading } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatDecimal, formatIsoTime, shortId } from '../../shared/utils/formatters';
import { localDateToIso, readingFilterSchema, type ReadingFilterValues } from './readingSchema';

const PAGE_SIZE = 20;

function ReadingCard({ reading, sourceName }: { reading: Reading; sourceName: string }) {
  return <Box component={Link} to={`/sources/${reading.source_id}/events/${encodeURIComponent(reading.event_id)}`} sx={{ display: 'block', p: 2.5, color: 'inherit', textDecoration: 'none', '&:not(:last-child)': { borderBottom: `1px solid ${t.colors.stone}` } }}><Stack direction="row" justifyContent="space-between" spacing={2}><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 650 }}>{reading.metric}</Typography><Typography variant="caption" color="text.secondary">{reading.station} · {sourceName}</Typography></Box><Typography sx={{ fontFamily: t.typography.mono, fontSize: '1.1rem', whiteSpace: 'nowrap' }}>{formatDecimal(reading.value)} {reading.unit}</Typography></Stack><Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Ревизия {reading.revision}</Typography><Typography variant="caption" color="text.secondary">{formatIsoTime(reading.observed_at)}</Typography></Stack></Box>;
}

export function ReadingsPage() {
  const { identity, authEpoch } = useAuth();
  const [params, setParams] = useSearchParams();
  const pageValue = Number(params.get('page') ?? '1');
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const values: ReadingFilterValues = { sourceId: params.get('source') ?? '', station: params.get('station') ?? '', metric: params.get('metric') ?? '', since: params.get('since') ?? '', until: params.get('until') ?? '' };
  const offset = (page - 1) * PAGE_SIZE;
  const since = localDateToIso(values.since);
  const until = localDateToIso(values.until);
  const apiFilters = {
    ...(values.sourceId ? { source_id: values.sourceId } : {}),
    ...(values.station ? { station: values.station } : {}),
    ...(values.metric ? { metric: values.metric } : {}),
    ...(since ? { since } : {}),
    ...(until ? { until } : {}),
    limit: PAGE_SIZE,
    offset,
  };
  const readingsQuery = useQuery({ queryKey: queryKeys.readings(authEpoch, apiFilters), queryFn: ({ signal }) => apiClient.readings(apiFilters, signal), placeholderData: (previous) => previous });
  const sourcesQuery = useQuery({ queryKey: queryKeys.sources(authEpoch), queryFn: ({ signal }) => apiClient.sources({ limit: 200, offset: 0 }, signal), staleTime: 30_000 });
  const sourceNames = new Map(sourcesQuery.data?.map((source) => [source.id, source.name]));
  const readings = readingsQuery.data ?? [];
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReadingFilterValues>({ resolver: zodResolver(readingFilterSchema), values });

  const applyFilters = (form: ReadingFilterValues) => {
    const next: Record<string, string> = {};
    if (form.sourceId) next.source = form.sourceId;
    if (form.station.trim()) next.station = form.station.trim();
    if (form.metric.trim()) next.metric = form.metric.trim();
    if (form.since) next.since = form.since;
    if (form.until) next.until = form.until;
    setParams(next);
  };
  const setPage = (nextPage: number) => {
    const next = new URLSearchParams(params);
    if (nextPage > 1) next.set('page', String(nextPage));
    else next.delete('page');
    setParams(next);
  };

  return (
    <Box>
      <Typography variant="overline" color="text.secondary">Рабочее пространство · {identity?.workspace}</Typography><Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Измерения</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Актуальные версии наблюдений, сохранённые из всех источников.</Typography>
      <Card sx={{ mt: 4, overflow: 'hidden' }}>
        <Box component="form" noValidate onSubmit={(event) => void handleSubmit(applyFilters)(event)} sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Typography variant="h2">Фильтры</Typography>
          <Box sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: '1.2fr 1fr 1fr 1fr 1fr' }, gap: 2 }}>
            <TextField select label="Источник" defaultValue={values.sourceId} disabled={sourcesQuery.isPending} {...register('sourceId')}><MenuItem value="">Все источники</MenuItem>{sourcesQuery.data?.map((source) => <MenuItem key={source.id} value={source.id}>{source.name}</MenuItem>)}</TextField>
            <TextField label="Пост" error={Boolean(errors.station)} helperText={errors.station?.message} {...register('station')} />
            <TextField label="Метрика" error={Boolean(errors.metric)} helperText={errors.metric?.message} {...register('metric')} />
            <TextField label="Начиная с" type="datetime-local" InputLabelProps={{ shrink: true }} {...register('since')} />
            <TextField label="До" type="datetime-local" InputLabelProps={{ shrink: true }} error={Boolean(errors.until)} helperText={errors.until?.message} {...register('until')} />
          </Box>
          <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ mt: 2.5 }}><Button type="button" variant="text" disabled={[values.sourceId, values.station, values.metric, values.since, values.until].every((value) => !value)} onClick={() => { reset({ sourceId: '', station: '', metric: '', since: '', until: '' }); setParams({}); }}>Сбросить</Button><Button type="submit" variant="contained" startIcon={<FilterAltOutlinedIcon />}>Применить</Button></Stack>
        </Box>
        <Divider />
        {readingsQuery.isPending ? <LoadingState label="Загружаем измерения…" /> : readingsQuery.isError ? <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(readingsQuery.error)} onRetry={() => void readingsQuery.refetch()} /></Box> : readings.length === 0 ? <Box sx={{ minHeight: 300, display: 'grid', placeItems: 'center', textAlign: 'center', px: 3 }}><Box><Typography variant="h2">Измерений не найдено</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Измените фильтры или дождитесь первой успешной загрузки.</Typography></Box></Box> : <><TableContainer sx={{ display: { xs: 'none', md: 'block' } }}><Table aria-label="Актуальные измерения"><TableHead><TableRow><TableCell>Время наблюдения</TableCell><TableCell>Пост</TableCell><TableCell>Метрика</TableCell><TableCell align="right">Значение</TableCell><TableCell>Источник</TableCell><TableCell align="right">Ревизия</TableCell><TableCell>Событие</TableCell></TableRow></TableHead><TableBody>{readings.map((reading) => <TableRow key={`${reading.source_id}-${reading.event_id}`} hover sx={{ '&:last-child td': { borderBottom: 0 } }}><TableCell sx={{ whiteSpace: 'nowrap' }}>{formatIsoTime(reading.observed_at)}</TableCell><TableCell>{reading.station}</TableCell><TableCell sx={{ fontWeight: 650 }}>{reading.metric}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono, whiteSpace: 'nowrap' }}>{formatDecimal(reading.value)} {reading.unit}</TableCell><TableCell>{sourceNames.get(reading.source_id) ?? shortId(reading.source_id)}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{reading.revision}</TableCell><TableCell><Typography component={Link} to={`/sources/${reading.source_id}/events/${encodeURIComponent(reading.event_id)}`} sx={{ color: 'primary.main', fontFamily: t.typography.mono }}>{shortId(reading.event_id)}</Typography></TableCell></TableRow>)}</TableBody></Table></TableContainer><Box sx={{ display: { xs: 'block', md: 'none' } }}>{readings.map((reading) => <ReadingCard key={`${reading.source_id}-${reading.event_id}`} reading={reading} sourceName={sourceNames.get(reading.source_id) ?? shortId(reading.source_id)} />)}</Box></>}
        <Divider /><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }}><Button variant="text" disabled={page === 1 || readingsQuery.isFetching} onClick={() => setPage(page - 1)}>Назад</Button><Typography variant="caption" color="text.secondary">Страница {page} · без общего счётчика</Typography><Button variant="text" disabled={readings.length < PAGE_SIZE || readingsQuery.isFetching} onClick={() => setPage(page + 1)}>Далее</Button></Stack>
      </Card>
    </Box>
  );
}
