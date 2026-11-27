import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { Box, Button, Card, Divider, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatDecimal, formatIsoTime, shortId } from '../../shared/utils/formatters';
import { findSourceById } from '../sources/sourceQueries';

const PAGE_SIZE = 20;

export function VersionsPage() {
  const { sourceId = '', eventId = '' } = useParams();
  const { authEpoch } = useAuth();
  const [params, setParams] = useSearchParams();
  const pageValue = Number(params.get('page') ?? '1');
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const versionsQuery = useQuery({ queryKey: queryKeys.versions(authEpoch, sourceId, eventId, PAGE_SIZE, offset), queryFn: ({ signal }) => apiClient.versions(sourceId, eventId, { limit: PAGE_SIZE, offset }, signal), placeholderData: (previous) => previous });
  const sourceQuery = useQuery({ queryKey: queryKeys.source(authEpoch, sourceId), queryFn: ({ signal }) => findSourceById(sourceId, signal) });
  const versions = versionsQuery.data ?? [];
  const latest = versions[0];
  const setPage = (next: number) => setParams(next > 1 ? { page: String(next) } : {});

  return (
    <Box>
      <Button component={Link} to="/readings" variant="text" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>К измерениям</Button>
      <Typography variant="overline" color="text.secondary">{sourceQuery.data?.name ?? `Источник ${shortId(sourceId)}`}</Typography><Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>История измерения</Typography><Typography color="text.secondary" sx={{ mt: 1, fontFamily: t.typography.mono, overflowWrap: 'anywhere' }}>{eventId}</Typography>
      {latest && <Card sx={{ mt: 4, bgcolor: t.colors.darkOlive, borderColor: t.colors.darkOlive, color: t.colors.ivory }}><Box sx={{ p: { xs: 2.5, sm: 3.5 }, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}><Box><Typography variant="caption" sx={{ color: 'rgba(252,251,247,.58)' }}>Метрика</Typography><Typography variant="h2" sx={{ mt: 0.75, color: 'inherit' }}>{latest.metric}</Typography></Box><Box><Typography variant="caption" sx={{ color: 'rgba(252,251,247,.58)' }}>Актуальное значение</Typography><Typography sx={{ mt: 0.75, fontFamily: t.typography.mono, fontSize: '1.5rem' }}>{formatDecimal(latest.value)} {latest.unit}</Typography></Box><Box><Typography variant="caption" sx={{ color: 'rgba(252,251,247,.58)' }}>Пост</Typography><Typography sx={{ mt: 0.75 }}>{latest.station}</Typography></Box><Box><Typography variant="caption" sx={{ color: 'rgba(252,251,247,.58)' }}>Наблюдение</Typography><Typography sx={{ mt: 0.75 }}>{formatIsoTime(latest.observed_at)}</Typography></Box></Box></Card>}
      <Card sx={{ mt: 2.5, overflow: 'hidden' }}>
        <Box sx={{ px: { xs: 2.5, sm: 3 }, py: 2.5 }}><Typography variant="h2">Ревизии</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Сначала показана самая новая версия. Каждая строка связана с породившим её заданием.</Typography></Box><Divider />
        {versionsQuery.isPending ? <LoadingState label="Загружаем историю…" /> : versionsQuery.isError ? <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(versionsQuery.error)} onRetry={() => void versionsQuery.refetch()} /></Box> : versions.length === 0 ? <Box sx={{ minHeight: 260, display: 'grid', placeItems: 'center', textAlign: 'center' }}><Typography variant="h2">История не найдена</Typography></Box> : <TableContainer><Table aria-label="История ревизий"><TableHead><TableRow><TableCell>Ревизия</TableCell><TableCell>Время наблюдения</TableCell><TableCell>Пост</TableCell><TableCell>Метрика</TableCell><TableCell align="right">Значение</TableCell><TableCell>Задание</TableCell></TableRow></TableHead><TableBody>{versions.map((version) => <TableRow key={`${version.revision}-${version.job_id}`} sx={{ '&:last-child td': { borderBottom: 0 } }}><TableCell sx={{ fontFamily: t.typography.mono, fontWeight: 650 }}>{version.revision}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{formatIsoTime(version.observed_at)}</TableCell><TableCell>{version.station}</TableCell><TableCell>{version.metric}</TableCell><TableCell align="right" sx={{ fontFamily: t.typography.mono, whiteSpace: 'nowrap' }}>{formatDecimal(version.value)} {version.unit}</TableCell><TableCell><Typography component={Link} to={`/runs/${version.job_id}`} sx={{ color: 'primary.main', fontFamily: t.typography.mono }}>{shortId(version.job_id)}</Typography></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
        <Divider /><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }}><Button variant="text" disabled={page === 1 || versionsQuery.isFetching} onClick={() => setPage(page - 1)}>Назад</Button><Typography variant="caption" color="text.secondary">Страница {page}</Typography><Button variant="text" disabled={versions.length < PAGE_SIZE || versionsQuery.isFetching} onClick={() => setPage(page + 1)}>Далее</Button></Stack>
      </Card>
    </Box>
  );
}
