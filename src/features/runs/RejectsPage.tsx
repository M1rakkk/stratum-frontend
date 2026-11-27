import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { Box, Button, Card, Divider, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { designTokens as t } from '../../shared/theme/tokens';
import { shortId } from '../../shared/utils/formatters';

const PAGE_SIZE = 20;

export function RejectsPage() {
  const { jobId = '' } = useParams();
  const { authEpoch } = useAuth();
  const [params, setParams] = useSearchParams();
  const pageValue = Number(params.get('page') ?? '1');
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const rejectsQuery = useQuery({ queryKey: queryKeys.rejects(authEpoch, jobId, PAGE_SIZE, offset), queryFn: ({ signal }) => apiClient.rejects(jobId, { limit: PAGE_SIZE, offset }, signal), placeholderData: (previous) => previous });
  const setPage = (next: number) => setParams(next > 1 ? { page: String(next) } : {});
  const rejects = rejectsQuery.data ?? [];

  return (
    <Box>
      <Button component={Link} to={`/runs/${jobId}`} variant="text" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>К заданию</Button>
      <Typography variant="overline" color="text.secondary">Задание · {shortId(jobId)}</Typography><Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Карантин отклонённых строк</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Данные доступны только для анализа. Исправление выполняется во внешнем источнике.</Typography>
      <Card sx={{ mt: 4, overflow: 'hidden' }}>
        {rejectsQuery.isPending ? <LoadingState label="Загружаем карантин…" /> : rejectsQuery.isError ? <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(rejectsQuery.error)} onRetry={() => void rejectsQuery.refetch()} /></Box> : rejects.length === 0 ? <Box sx={{ minHeight: 280, display: 'grid', placeItems: 'center', textAlign: 'center', px: 3 }}><Box><Typography variant="h2">Отклонённых строк нет</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Для этого задания карантин пуст.</Typography></Box></Box> : <Stack divider={<Divider flexItem />}>{rejects.map((rejection) => <Box key={`${rejection.row_number}-${rejection.reason}`} sx={{ p: { xs: 2.5, sm: 3 } }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}><Typography variant="h3">Строка {rejection.row_number}</Typography><Typography variant="body2" sx={{ color: t.colors.error }}>{rejection.reason}</Typography></Stack><Box component="pre" sx={{ mt: 2, mb: 0, p: 2, overflowX: 'auto', bgcolor: t.colors.limestone, border: `1px solid ${t.colors.stone}`, borderRadius: 1, fontFamily: t.typography.mono, fontSize: 12, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(rejection.raw, null, 2)}</Box></Box>)}</Stack>}
        <Divider /><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }}><Button variant="text" disabled={page === 1 || rejectsQuery.isFetching} onClick={() => setPage(page - 1)}>Назад</Button><Typography variant="caption" color="text.secondary">Страница {page} · только просмотр</Typography><Button variant="text" disabled={rejects.length < PAGE_SIZE || rejectsQuery.isFetching} onClick={() => setPage(page + 1)}>Далее</Button></Stack>
      </Card>
    </Box>
  );
}
