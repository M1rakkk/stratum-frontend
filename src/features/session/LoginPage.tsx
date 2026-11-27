import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiNetworkError, isApiError } from '../../api/errors';
import { useAuth } from '../../auth/useAuth';
import { BrandLogo } from '../../components/BrandLogo/BrandLogo';
import { designTokens as t } from '../../shared/theme/tokens';
import { loginSchema, type LoginFormValues } from './loginSchema';

type LocationState = { from?: string };

function LayerGraphic() {
  return (
    <Box
      component="img"
      src="/brand/stratum-layers.svg"
      alt=""
      aria-hidden
      sx={{ display: 'block', width: 'min(100%, 620px)', height: 'auto', mt: { md: 5, lg: 7 } }}
    />
  );
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { workspace: '', login: '', password: '' },
  });

  if (isAuthenticated) return <Navigate to="/overview" replace />;

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.workspace, values.login, values.password);
      const state = location.state as LocationState | null;
      void navigate(state?.from ?? '/overview', { replace: true });
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        setServerError('Не удалось войти. Проверьте рабочее пространство, логин и пароль.');
      } else if (error instanceof ApiNetworkError) {
        setServerError('Сервер Stratum недоступен. Проверьте подключение и повторите попытку.');
      } else if (isApiError(error)) {
        setServerError(error.detail);
      } else {
        setServerError('Не удалось выполнить вход. Повторите попытку.');
      }
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(420px, 1.1fr) minmax(480px, .9fr)' } }}>
      <Box
        component="section"
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'relative',
          overflow: 'hidden',
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: t.colors.darkOlive,
          color: t.colors.ivory,
          p: { md: 6, lg: 8 },
          minHeight: '100vh',
        }}
      >
        <BrandLogo light width={206} />
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 590, my: 'auto', py: 6 }}>
          <Typography variant="overline" sx={{ color: t.colors.dryMoss }}>
            Платформа экологического мониторинга
          </Typography>
          <Typography component="h1" sx={{ mt: 2, maxWidth: 560, fontSize: { md: '2.5rem', lg: '3rem' }, lineHeight: 1.08, fontWeight: 620, letterSpacing: '-0.04em' }}>
            Данные из разных источников. В едином рабочем слое.
          </Typography>
          <Typography sx={{ mt: 3, maxWidth: 500, color: 'rgba(252,251,247,.72)', fontSize: '1rem', lineHeight: 1.7 }}>
            Stratum объединяет потоки измерений, контролирует загрузки и сохраняет историю изменений для промышленной площадки.
          </Typography>
          <LayerGraphic />
        </Box>
      </Box>

      <Box component="main" sx={{ display: 'grid', alignItems: 'center', bgcolor: t.colors.ivory, py: { xs: 4, sm: 7 }, minWidth: 0 }}>
        <Container maxWidth="sm" sx={{ px: { xs: 6, sm: 6 } }}>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 7 }}>
            <BrandLogo width={184} />
            <Box sx={{ mt: 3, width: 72, height: 3, bgcolor: t.colors.fieldOlive }} />
          </Box>
          <Box sx={{ maxWidth: 430, mx: 'auto' }}>
            <Typography component="h2" variant="h1">
              Вход в Stratum
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4 }}>
              Используйте учётные данные вашего рабочего пространства.
            </Typography>

            <Box component="form" noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
              <Stack spacing={2.5}>
                {serverError && (
                  <Alert severity="error" variant="outlined" role="alert" aria-live="polite">
                    {serverError}
                  </Alert>
                )}
                <TextField
                  label="Рабочее пространство"
                  autoComplete="organization"
                  autoFocus
                  fullWidth
                  error={Boolean(errors.workspace)}
                  helperText={errors.workspace?.message ?? 'Например, ural'}
                  inputProps={{ maxLength: 100 }}
                  {...register('workspace')}
                />
                <TextField
                  label="Логин"
                  autoComplete="username"
                  fullWidth
                  error={Boolean(errors.login)}
                  helperText={errors.login?.message}
                  inputProps={{ maxLength: 100 }}
                  {...register('login')}
                />
                <TextField
                  label="Пароль"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  fullWidth
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message}
                  inputProps={{ maxLength: 256 }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                          edge="end"
                          onClick={() => setShowPassword((value) => !value)}
                        >
                          {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  {...register('password')}
                />
                <Button type="submit" variant="contained" size="large" fullWidth disabled={isSubmitting} sx={{ mt: 1, minHeight: 48 }}>
                  {isSubmitting ? <CircularProgress color="inherit" size={22} aria-label="Выполняется вход" /> : 'Войти'}
                </Button>
              </Stack>
            </Box>

            <Box sx={{ mt: 5, pt: 3, borderTop: `1px solid ${t.colors.stone}` }}>
              <Typography variant="caption" color="text.secondary">
                После обновления страницы потребуется войти повторно.
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
