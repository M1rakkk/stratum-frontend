import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient, type NewSource } from '../../api/client';
import { getErrorMessage } from '../../api/errors';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../auth/useAuth';
import { ErrorState } from '../../components/AsyncState/AsyncState';
import { designTokens as t } from '../../shared/theme/tokens';
import { SourceKindBadge } from './SourceBadges';
import { sourceKindDescriptions, sourceKindLabels } from './sourceMeta';
import { createSourceSchema, type CreateSourceFormValues } from './sourceSchema';

const sourceKinds = ['csv', 'sqlite', 'rest', 'webhook'] as const;

export function NewSourcePage() {
  const { authEpoch } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const bindingsQuery = useQuery({
    queryKey: queryKeys.bindings(authEpoch),
    queryFn: ({ signal }) => apiClient.bindings(signal),
  });
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateSourceFormValues>({
    resolver: zodResolver(createSourceSchema),
    defaultValues: { name: '', kind: 'csv', binding: '', scheduleEnabled: false, intervalSeconds: '3600' },
  });
  const kind = useWatch({ control, name: 'kind' });
  const scheduleEnabled = useWatch({ control, name: 'scheduleEnabled' });
  const compatibleBindings = bindingsQuery.data?.filter((binding) => binding.kind === kind) ?? [];

  useEffect(() => {
    setValue('binding', '');
    if (kind === 'webhook') setValue('scheduleEnabled', false);
  }, [kind, setValue]);

  const createMutation = useMutation({
    mutationFn: (body: NewSource) => apiClient.createSource(body),
    onSuccess: (source) => {
      void queryClient.invalidateQueries({ queryKey: ['sources', authEpoch] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.overview(authEpoch) });
      void navigate(`/sources/${source.id}`, { replace: true, state: { created: true } });
    },
  });

  const submit = (values: CreateSourceFormValues) => {
    const body: NewSource = values.kind === 'webhook'
      ? { name: values.name.trim(), kind: values.kind }
      : {
          name: values.name.trim(),
          kind: values.kind,
          binding: values.binding,
          interval_seconds: values.scheduleEnabled ? Number(values.intervalSeconds) : null,
        };
    createMutation.mutate(body);
  };

  return (
    <Box>
      <Button component={Link} to="/sources" variant="text" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>К источникам</Button>
      <Box>
        <Typography variant="overline" color="text.secondary">Новая конфигурация</Typography>
        <Typography component="h1" variant="h1" sx={{ mt: 0.75 }}>Создание источника</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>Выберите способ получения данных и доступную серверную привязку.</Typography>
      </Box>

      <Box sx={{ mt: 4, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' }, gap: 2.5, alignItems: 'start' }}>
        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 }, '&:last-child': { pb: { xs: 2.5, sm: 4 } } }}>
            {bindingsQuery.isError && <Box sx={{ mb: 3 }}><ErrorState message={getErrorMessage(bindingsQuery.error)} onRetry={() => void bindingsQuery.refetch()} /></Box>}
            {createMutation.isError && <Alert severity="error" variant="outlined" sx={{ mb: 3 }}>{getErrorMessage(createMutation.error)}</Alert>}
            <Box component="form" noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
              <Typography variant="h2">Основные параметры</Typography>
              <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 220px' }, gap: 2.5 }}>
                <TextField
                  label="Название источника"
                  fullWidth
                  autoFocus
                  error={Boolean(errors.name)}
                  helperText={errors.name?.message ?? 'Будет видно в таблицах и журнале загрузок'}
                  inputProps={{ maxLength: 200 }}
                  {...register('name')}
                />
                <Controller
                  name="kind"
                  control={control}
                  render={({ field }) => (
                    <TextField select label="Тип источника" fullWidth {...field}>
                      {sourceKinds.map((value) => <MenuItem key={value} value={value}>{sourceKindLabels[value]}</MenuItem>)}
                    </TextField>
                  )}
                />
              </Box>

              <Divider sx={{ my: 4 }} />
              <Typography variant="h2">Подключение</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>{sourceKindDescriptions[kind]}</Typography>
              {kind === 'webhook' ? (
                <Alert severity="info" variant="outlined" sx={{ mt: 3 }}>
                  После создания выпустите ключ на странице источника. Ключ будет показан только один раз.
                </Alert>
              ) : (
                <Controller
                  name="binding"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      select
                      label="Серверная привязка"
                      fullWidth
                      sx={{ mt: 3, maxWidth: 520 }}
                      disabled={bindingsQuery.isPending}
                      error={Boolean(errors.binding)}
                      helperText={errors.binding?.message ?? (compatibleBindings.length ? 'Доступны только привязки выбранного типа' : 'Для этого типа нет доступных привязок')}
                      {...field}
                    >
                      {compatibleBindings.map((binding) => <MenuItem key={binding.name} value={binding.name}>{binding.name}</MenuItem>)}
                    </TextField>
                  )}
                />
              )}

              {kind !== 'webhook' && (
                <>
                  <Divider sx={{ my: 4 }} />
                  <Typography variant="h2">Расписание</Typography>
                  <Controller
                    name="scheduleEnabled"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        sx={{ mt: 2 }}
                        control={<Switch checked={field.value} onChange={(_, checked) => field.onChange(checked)} />}
                        label="Запускать источник автоматически"
                      />
                    )}
                  />
                  {scheduleEnabled && (
                    <TextField
                      label="Интервал, секунд"
                      type="number"
                      fullWidth
                      sx={{ mt: 2, maxWidth: 280 }}
                      error={Boolean(errors.intervalSeconds)}
                      helperText={errors.intervalSeconds?.message ?? 'От 10 секунд до 7 суток'}
                      inputProps={{ min: 10, max: 604800, step: 1 }}
                      {...register('intervalSeconds')}
                    />
                  )}
                </>
              )}

              <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1.5} sx={{ mt: 5 }}>
                <Button component={Link} to="/sources" variant="outlined" disabled={createMutation.isPending}>Отмена</Button>
                <Button type="submit" variant="contained" startIcon={createMutation.isPending ? <CircularProgress size={17} color="inherit" /> : <CheckRoundedIcon />} disabled={createMutation.isPending || bindingsQuery.isError || (kind !== 'webhook' && compatibleBindings.length === 0)}>
                  {createMutation.isPending ? 'Создаём…' : 'Создать источник'}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ bgcolor: t.colors.darkOlive, color: t.colors.ivory, borderColor: t.colors.darkOlive }}>
          <CardContent sx={{ p: 3.5, '&:last-child': { pb: 3.5 } }}>
            <SourceKindBadge kind={kind} />
            <Typography variant="h2" sx={{ mt: 3, color: t.colors.ivory }}>{sourceKindLabels[kind]}</Typography>
            <Typography variant="body2" sx={{ mt: 1.5, color: 'rgba(252,251,247,.68)' }}>{sourceKindDescriptions[kind]}</Typography>
            <Divider sx={{ my: 3, borderColor: 'rgba(252,251,247,.14)' }} />
            <Stack spacing={2}>
              {['Проверка конфигурации сервером', 'Изоляция в текущем рабочем пространстве', 'История загрузок после первого запуска'].map((label) => (
                <Stack key={label} direction="row" spacing={1.5} alignItems="flex-start">
                  <CheckRoundedIcon sx={{ mt: 0.25, color: t.colors.dryMoss, fontSize: 18 }} />
                  <Typography variant="body2" sx={{ color: 'rgba(252,251,247,.72)' }}>{label}</Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
