import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CloudQueueOutlinedIcon from '@mui/icons-material/CloudQueueOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import {
  Box,
  Button,
  Card,
  CircularProgress,
  Divider,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient, type Source } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatUnixTime, shortId } from '../../shared/utils/formatters';
import { SourceKindBadge, SourceStateBadge } from './SourceBadges';
import { formatSchedule } from './sourceMeta';

const PAGE_SIZE = 10;

function SourceMobileCard({ source }: { source: Source }) {
  return (
    <Box component={Link} to={`/sources/${source.id}`} sx={{ display: 'block', p: 2.5, color: 'inherit', textDecoration: 'none', '&:not(:last-child)': { borderBottom: `1px solid ${t.colors.stone}` }, '&:hover': { bgcolor: 'rgba(180,181,155,.08)' } }}>
      <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="flex-start">
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 650 }} noWrap>{source.name}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: t.typography.mono }}>{shortId(source.id)}</Typography>
        </Box>
        <SourceKindBadge kind={source.kind} />
      </Stack>
      <Box sx={{ mt: 2 }}><SourceStateBadge source={source} /></Box>
      <Box sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
        <Box>
          <Typography variant="caption" color="text.secondary">Привязка</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>{source.binding ?? 'Не требуется'}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Расписание</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>{formatSchedule(source)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Следующий запуск</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>{source.enabled ? formatUnixTime(source.next_at) : '—'}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Курсор</Typography>
          <Typography variant="body2" sx={{ mt: 0.5, fontFamily: t.typography.mono }}>{source.cursor}</Typography>
        </Box>
      </Box>
    </Box>
  );
}

export function SourcesPage() {
  const { identity, authEpoch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const sourcesQuery = useQuery({
    queryKey: queryKeys.sources(authEpoch, PAGE_SIZE, offset),
    queryFn: ({ signal }) => apiClient.sources({ limit: PAGE_SIZE, offset }, signal),
    placeholderData: (previous) => previous,
  });
  const sources = sourcesQuery.data ?? [];
  const hasNext = sources.length === PAGE_SIZE;
  const setPage = (nextPage: number) => setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'flex-end' }} spacing={2}>
        <Box>
          <Typography variant="overline" color="text.secondary">Рабочее пространство · {identity?.workspace}</Typography>
          <Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Источники данных</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>Подключения, расписания и состояние входящих потоков.</Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            aria-label="Обновить источники"
            startIcon={sourcesQuery.isFetching ? <CircularProgress size={16} /> : <RefreshRoundedIcon />}
            onClick={() => void sourcesQuery.refetch()}
            disabled={sourcesQuery.isFetching}
            sx={{ bgcolor: 'background.paper' }}
          >
            Обновить
          </Button>
          {identity?.role === 'editor' && (
            <Button component={Link} to="/sources/new" variant="contained" startIcon={<AddRoundedIcon />}>
              Создать источник
            </Button>
          )}
        </Stack>
      </Stack>

      <Card sx={{ mt: 4, overflow: 'hidden' }}>
        <Box sx={{ px: { xs: 2.5, sm: 3 }, py: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Box>
            <Typography variant="h2">Рабочий контур</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Страница {page} · по {PAGE_SIZE} источников без общего счётчика
            </Typography>
          </Box>
          {identity?.role === 'viewer' && <Typography variant="caption" color="text.secondary">Режим просмотра</Typography>}
        </Box>
        <Divider />

        {sourcesQuery.isPending ? (
          <LoadingState label="Загружаем источники…" />
        ) : sourcesQuery.isError ? (
          <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(sourcesQuery.error)} onRetry={() => void sourcesQuery.refetch()} /></Box>
        ) : sources.length === 0 ? (
          <Box sx={{ minHeight: 340, display: 'grid', placeItems: 'center', textAlign: 'center', px: 3, py: 8 }}>
            <Box sx={{ maxWidth: 440 }}>
              <Box sx={{ width: 56, height: 56, mx: 'auto', display: 'grid', placeItems: 'center', border: `1px solid ${t.colors.stone}`, bgcolor: 'rgba(180,181,155,.12)', borderRadius: 1 }}>
                <CloudQueueOutlinedIcon sx={{ color: t.colors.fieldOliveDark }} />
              </Box>
              <Typography variant="h2" sx={{ mt: 3 }}>{page > 1 ? 'На этой странице нет источников' : 'Источников пока нет'}</Typography>
              <Typography color="text.secondary" sx={{ mt: 1.25 }}>
                {page > 1 ? 'Вернитесь на предыдущую страницу.' : identity?.role === 'editor' ? 'Создайте первый источник и подключите доступную привязку данных.' : 'Редактор рабочего пространства ещё не создал источники.'}
              </Typography>
              {page === 1 && identity?.role === 'editor' && <Button component={Link} to="/sources/new" variant="contained" startIcon={<AddRoundedIcon />} sx={{ mt: 3 }}>Создать источник</Button>}
            </Box>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
              <Table aria-label="Источники данных">
                <TableHead>
                  <TableRow>
                    <TableCell>Источник</TableCell>
                    <TableCell>Тип</TableCell>
                    <TableCell>Состояние</TableCell>
                    <TableCell>Привязка</TableCell>
                    <TableCell>Расписание</TableCell>
                    <TableCell>Следующий запуск</TableCell>
                    <TableCell align="right">Курсор</TableCell>
                    <TableCell aria-label="Действия" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sources.map((source) => (
                    <TableRow key={source.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                      <TableCell>
                        <Typography component={Link} to={`/sources/${source.id}`} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650, textDecoration: 'none', '&:hover': { color: 'primary.main' } }}>{source.name}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontFamily: t.typography.mono }}>{shortId(source.id)}</Typography>
                      </TableCell>
                      <TableCell><SourceKindBadge kind={source.kind} /></TableCell>
                      <TableCell><SourceStateBadge source={source} /></TableCell>
                      <TableCell>{source.binding ?? 'Не требуется'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatSchedule(source)}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{source.enabled ? formatUnixTime(source.next_at) : '—'}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{source.cursor}</TableCell>
                      <TableCell align="right">
                        <Tooltip title="Открыть источник"><IconButton component={Link} to={`/sources/${source.id}`} aria-label={`Открыть ${source.name}`}><ArrowForwardRoundedIcon /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: { xs: 'block', md: 'none' } }}>{sources.map((source) => <SourceMobileCard key={source.id} source={source} />)}</Box>
          </>
        )}

        <Divider />
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }}>
          <Button variant="text" disabled={page === 1 || sourcesQuery.isFetching} onClick={() => setPage(page - 1)}>Назад</Button>
          <Typography variant="caption" color="text.secondary">Страница {page}</Typography>
          <Button variant="text" disabled={!hasNext || sourcesQuery.isFetching} onClick={() => setPage(page + 1)}>Далее</Button>
        </Stack>
      </Card>
    </Box>
  );
}
