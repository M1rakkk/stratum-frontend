import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link, useLocation, useParams } from 'react-router-dom';
import { apiClient, type Source, type SourceUpdate } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState, LoadingState } from '../../components/AsyncState/AsyncState';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { designTokens as t } from '../../shared/theme/tokens';
import { formatUnixTime, jobCauseLabels, shortId } from '../../shared/utils/formatters';
import { SourceKindBadge, SourceStateBadge } from './SourceBadges';
import { canStartManually, formatSchedule, sourceKindLabels } from './sourceMeta';
import { findSourceById } from './sourceQueries';
import { editSourceSchema, type EditSourceFormValues } from './sourceSchema';

type LocationState = { created?: boolean };

function Fact({ label, value, mono = false }: { label: string; value: string | number; mono?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography sx={{ mt: 0.75, fontFamily: mono ? t.typography.mono : undefined, overflowWrap: 'anywhere' }}>{value}</Typography>
    </Box>
  );
}

export function SourceDetailPage() {
  const { sourceId = '' } = useParams();
  const location = useLocation();
  const { identity, authEpoch } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>((location.state as LocationState | null)?.created ? 'Источник создан. Проверьте настройки перед первым запуском.' : null);
  const [rotateDialogOpen, setRotateDialogOpen] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isEditor = identity?.role === 'editor';

  const sourceQuery = useQuery({
    queryKey: queryKeys.source(authEpoch, sourceId),
    queryFn: ({ signal }) => findSourceById(sourceId, signal),
    enabled: Boolean(sourceId),
  });
  const runsQuery = useQuery({
    queryKey: queryKeys.sourceRuns(authEpoch, sourceId),
    queryFn: ({ signal }) => apiClient.runs({ source_id: sourceId, limit: 5, offset: 0 }, signal),
    enabled: Boolean(sourceId),
    refetchInterval: 10_000,
  });
  const source = sourceQuery.data;

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<EditSourceFormValues>({
    resolver: zodResolver(editSourceSchema),
    defaultValues: { name: '', scheduleEnabled: false, intervalSeconds: '3600' },
  });
  const scheduleEnabled = useWatch({ control, name: 'scheduleEnabled' });

  useEffect(() => {
    if (!source) return;
    reset({
      name: source.name,
      scheduleEnabled: source.interval_seconds != null,
      intervalSeconds: source.interval_seconds == null ? '3600' : String(source.interval_seconds),
    });
  }, [reset, source]);

  const syncSource = (updated: Source) => {
    queryClient.setQueryData(queryKeys.source(authEpoch, sourceId), updated);
    void queryClient.invalidateQueries({ queryKey: ['sources', authEpoch] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.overview(authEpoch) });
  };

  const updateMutation = useMutation({
    mutationFn: (body: SourceUpdate) => apiClient.updateSource(sourceId, body),
    onSuccess: (updated) => {
      syncSource(updated);
      setNotice('Настройки источника сохранены.');
    },
  });
  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => apiClient.updateSource(sourceId, { enabled }),
    onSuccess: (updated) => {
      syncSource(updated);
      setNotice(updated.enabled ? 'Источник возобновлён.' : 'Источник поставлен на паузу.');
    },
  });
  const runMutation = useMutation({
    mutationFn: () => apiClient.startRun(sourceId),
    onSuccess: (result) => {
      setNotice(`Задание ${shortId(result.job_id)} поставлено в очередь.`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sourceRuns(authEpoch, sourceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.overview(authEpoch) });
    },
  });
  const rotateMutation = useMutation({
    mutationFn: () => apiClient.rotateKey(sourceId),
    onSuccess: (result) => {
      setSecret(result.key);
      setCopied(false);
    },
  });

  const submitSettings = (values: EditSourceFormValues) => {
    if (!source) return;
    const nextInterval = source.kind === 'webhook' ? (source.interval_seconds ?? null) : values.scheduleEnabled ? Number(values.intervalSeconds) : null;
    const body: SourceUpdate = {};
    if (values.name.trim() !== source.name) body.name = values.name.trim();
    if (source.kind !== 'webhook' && nextInterval !== source.interval_seconds) body.interval_seconds = nextInterval;
    if (Object.keys(body).length === 0) {
      setNotice('Изменений для сохранения нет.');
      return;
    }
    updateMutation.mutate(body);
  };

  const closeKeyDialog = () => {
    setRotateDialogOpen(false);
    setSecret(null);
    setCopied(false);
    rotateMutation.reset();
  };

  if (sourceQuery.isPending) return <LoadingState label="Загружаем карточку источника…" />;
  if (sourceQuery.isError || !source) return <ErrorState message={getErrorMessage(sourceQuery.error ?? new Error('Источник не найден'))} onRetry={() => void sourceQuery.refetch()} />;

  const mutationError = updateMutation.error ?? toggleMutation.error ?? runMutation.error;
  const busy = updateMutation.isPending || toggleMutation.isPending || runMutation.isPending;

  return (
    <Box>
      <Button component={Link} to="/sources" variant="text" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>К источникам</Button>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'flex-end' }} spacing={2}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <SourceKindBadge kind={source.kind} />
            <SourceStateBadge source={source} />
          </Stack>
          <Typography component="h1" variant="h1" sx={{ mt: 2, overflowWrap: 'anywhere' }}>{source.name}</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, fontFamily: t.typography.mono }}>{source.id}</Typography>
        </Box>
        {isEditor && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            {source.kind === 'webhook' ? (
              <Button variant="outlined" startIcon={<KeyRoundedIcon />} onClick={() => setRotateDialogOpen(true)} disabled={busy}>Выпустить новый ключ</Button>
            ) : (
              <Button variant="contained" startIcon={runMutation.isPending ? <CircularProgress size={17} color="inherit" /> : <PlayArrowRoundedIcon />} onClick={() => runMutation.mutate()} disabled={!canStartManually(source) || busy}>Запустить вручную</Button>
            )}
            <Button
              variant="outlined"
              color={source.enabled ? 'warning' : 'primary'}
              startIcon={toggleMutation.isPending ? <CircularProgress size={17} color="inherit" /> : source.enabled ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
              onClick={() => toggleMutation.mutate(!source.enabled)}
              disabled={busy}
            >
              {source.enabled ? 'Поставить на паузу' : 'Возобновить'}
            </Button>
          </Stack>
        )}
      </Stack>

      {notice && <Alert severity="success" variant="outlined" onClose={() => setNotice(null)} sx={{ mt: 3 }}>{notice}</Alert>}
      {mutationError && <Alert severity="error" variant="outlined" sx={{ mt: 3 }}>{getErrorMessage(mutationError)}</Alert>}

      <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 380px' }, gap: 2.5, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}>
              <Typography variant="h2">Контур источника</Typography>
              <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
                <Fact label="Тип" value={sourceKindLabels[source.kind]} />
                <Fact label="Привязка" value={source.binding ?? 'Не требуется'} />
                <Fact label="Курсор" value={source.cursor} mono />
                <Fact label="Состояние" value={source.enabled ? 'Активен' : 'На паузе'} />
              </Box>
              <Divider sx={{ my: 3 }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                <Fact label="Режим запуска" value={formatSchedule(source)} />
                <Fact label="Следующий запуск" value={source.enabled ? formatUnixTime(source.next_at) : '—'} />
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ overflow: 'hidden' }}>
            <Box sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2.5 }}>
              <Typography variant="h2">Последние задания</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Выборка: до 5 последних заданий этого источника.</Typography>
            </Box>
            <Divider />
            {runsQuery.isPending ? <LoadingState label="Загружаем задания…" /> : runsQuery.isError ? <Box sx={{ p: 3 }}><ErrorState message={getErrorMessage(runsQuery.error)} onRetry={() => void runsQuery.refetch()} /></Box> : runsQuery.data.length === 0 ? (
              <Box sx={{ px: 3, py: 7, textAlign: 'center' }}><Typography variant="h3">Заданий пока нет</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Первое задание появится после запуска или входящего события.</Typography></Box>
            ) : (
              <>
              <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                <Table aria-label="Последние задания источника">
                  <TableHead><TableRow><TableCell>Задание</TableCell><TableCell>Причина</TableCell><TableCell>Статус</TableCell><TableCell align="right">Получено</TableCell><TableCell>Создано</TableCell></TableRow></TableHead>
                  <TableBody>{runsQuery.data.map((job) => (
                    <TableRow key={job.id} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                      <TableCell sx={{ fontFamily: t.typography.mono }}>{shortId(job.id)}</TableCell>
                      <TableCell>{jobCauseLabels[job.cause]}</TableCell>
                      <TableCell><StatusChip status={job.status} /></TableCell>
                      <TableCell align="right" sx={{ fontFamily: t.typography.mono }}>{job.received}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatUnixTime(job.created)}</TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table>
              </TableContainer>
              <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                {runsQuery.data.map((job) => (
                  <Box key={job.id} sx={{ p: 2.5, '&:not(:last-child)': { borderBottom: `1px solid ${t.colors.stone}` } }}>
                    <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="flex-start">
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: t.typography.mono }}>{shortId(job.id)}</Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>{jobCauseLabels[job.cause]}</Typography>
                      </Box>
                      <StatusChip status={job.status} />
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mt: 2 }}>
                      <Typography variant="caption" color="text.secondary">Получено <Box component="span" sx={{ color: 'text.primary', fontFamily: t.typography.mono }}>{job.received}</Box></Typography>
                      <Typography variant="caption" color="text.secondary">{formatUnixTime(job.created)}</Typography>
                    </Stack>
                  </Box>
                ))}
              </Box>
              </>
            )}
          </Card>
        </Stack>

        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Typography variant="h2">Настройки</Typography>
              {!isEditor && <Typography variant="caption" color="text.secondary">Только просмотр</Typography>}
            </Stack>
            <Box component="form" noValidate onSubmit={(event) => void handleSubmit(submitSettings)(event)} sx={{ mt: 3 }}>
              <Stack spacing={2.5}>
                <TextField label="Название источника" fullWidth disabled={!isEditor || updateMutation.isPending} error={Boolean(errors.name)} helperText={errors.name?.message} inputProps={{ maxLength: 200 }} {...register('name')} />
                {source.kind !== 'webhook' && (
                  <>
                    <Controller
                      name="scheduleEnabled"
                      control={control}
                      render={({ field }) => <FormControlLabel disabled={!isEditor || updateMutation.isPending} control={<Switch checked={field.value} onChange={(_, checked) => field.onChange(checked)} />} label="Автоматическое расписание" />}
                    />
                    {scheduleEnabled && <TextField label="Интервал, секунд" type="number" fullWidth disabled={!isEditor || updateMutation.isPending} error={Boolean(errors.intervalSeconds)} helperText={errors.intervalSeconds?.message ?? 'От 10 секунд до 7 суток'} inputProps={{ min: 10, max: 604800, step: 1 }} {...register('intervalSeconds')} />}
                  </>
                )}
                {isEditor && <Button type="submit" variant="contained" startIcon={updateMutation.isPending ? <CircularProgress size={17} color="inherit" /> : <SaveRoundedIcon />} disabled={!isDirty || updateMutation.isPending}>Сохранить настройки</Button>}
              </Stack>
            </Box>
            <Divider sx={{ my: 3 }} />
            <Typography variant="caption" color="text.secondary">
              Привязка и тип фиксируются при создании. Удаление не поддерживается backend — используйте паузу.
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Dialog open={rotateDialogOpen} onClose={rotateMutation.isPending ? undefined : closeKeyDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{secret ? 'Новый webhook-ключ' : 'Сменить webhook-ключ?'}</DialogTitle>
        <DialogContent>
          {rotateMutation.isError && <Alert severity="error" variant="outlined" sx={{ mb: 2 }}>{getErrorMessage(rotateMutation.error)}</Alert>}
          {secret ? (
            <>
              <Alert severity="warning" variant="outlined">Сохраните ключ сейчас. После закрытия он больше не будет показан.</Alert>
              <Box sx={{ mt: 3, p: 2, border: `1px solid ${t.colors.stone}`, bgcolor: t.colors.limestone, borderRadius: 1, fontFamily: t.typography.mono, overflowWrap: 'anywhere' }}>{secret}</Box>
            </>
          ) : (
            <Typography color="text.secondary">Предыдущий ключ будет немедленно отозван. Подключения с ним перестанут принимать события.</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          {secret ? (
            <>
              <Button
                variant="outlined"
                startIcon={<ContentCopyRoundedIcon />}
                onClick={() => void navigator.clipboard.writeText(secret).then(() => setCopied(true))}
              >
                {copied ? 'Скопировано' : 'Копировать ключ'}
              </Button>
              <Button variant="contained" onClick={closeKeyDialog}>Я сохранил ключ</Button>
            </>
          ) : (
            <>
              <Button onClick={closeKeyDialog} disabled={rotateMutation.isPending}>Отмена</Button>
              <Button color="error" variant="contained" onClick={() => rotateMutation.mutate()} disabled={rotateMutation.isPending} startIcon={rotateMutation.isPending ? <CircularProgress size={17} color="inherit" /> : <KeyRoundedIcon />}>Выпустить и отозвать старый</Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
