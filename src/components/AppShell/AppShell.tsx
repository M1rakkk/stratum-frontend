import { useState, type ReactNode } from 'react';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloudQueueOutlinedIcon from '@mui/icons-material/CloudQueueOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SensorsOutlinedIcon from '@mui/icons-material/SensorsOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import {
  AppBar,
  Avatar,
  Box,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { designTokens as t } from '../../shared/theme/tokens';
import { BrandLogo } from '../BrandLogo/BrandLogo';

const navigation = [
  { label: 'Обзор', to: '/overview', icon: <AssessmentOutlinedIcon /> },
  { label: 'Источники данных', to: '/sources', icon: <CloudQueueOutlinedIcon /> },
  { label: 'Журнал загрузок', to: '/runs', icon: <ViewListOutlinedIcon /> },
  { label: 'Измерения', to: '/readings', icon: <SensorsOutlinedIcon /> },
];

const roleLabel = { editor: 'Редактор', viewer: 'Наблюдатель' } as const;

function Sidebar({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const { identity, expires, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    void navigate('/login', { replace: true });
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: t.colors.darkOlive, color: t.colors.ivory }}>
      <Box sx={{ height: 92, display: 'flex', alignItems: 'center', px: 3 }}>
        <BrandLogo light width={166} />
      </Box>
      <Divider sx={{ borderColor: 'rgba(252,251,247,.11)' }} />
      <Box sx={{ px: 2, pt: 3 }}>
        <Typography variant="overline" sx={{ color: 'rgba(252,251,247,.42)', px: 1.5 }}>
          Рабочая область
        </Typography>
        <List sx={{ mt: 1, display: 'grid', gap: 0.5 }}>
          {navigation.map((item) => {
            const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
            return (
              <ListItemButton
                key={item.to}
                component={Link}
                to={item.to}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                sx={{
                  minHeight: 46,
                  px: 1.5,
                  borderRadius: 1,
                  color: active ? t.colors.ivory : 'rgba(252,251,247,.68)',
                  bgcolor: active ? 'rgba(180,181,155,.14)' : 'transparent',
                  borderLeft: `2px solid ${active ? t.colors.dryMoss : 'transparent'}`,
                  '&:hover': { bgcolor: 'rgba(252,251,247,.07)', color: t.colors.ivory },
                  '&:focus-visible': { outline: `2px solid ${t.colors.dryMoss}`, outlineOffset: -2 },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: 'inherit', '& .MuiSvgIcon-root': { fontSize: 21 } }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 600 : 450 }} />
                {active && <ChevronRightRoundedIcon sx={{ fontSize: 18, opacity: 0.55 }} />}
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Box sx={{ mt: 'auto', p: 2 }}>
        <Divider sx={{ borderColor: 'rgba(252,251,247,.11)', mb: 2 }} />
        <Stack direction="row" spacing={1.5} sx={{ px: 1, mb: 1.5, alignItems: 'center', minWidth: 0 }}>
          <Avatar sx={{ width: 38, height: 38, bgcolor: t.colors.fieldOlive, color: t.colors.ivory, fontSize: 14, fontWeight: 700 }}>
            {identity?.login.slice(0, 2).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ color: t.colors.ivory, fontSize: 13, fontWeight: 600 }}>
              {identity?.login}
            </Typography>
            <Typography noWrap variant="caption" sx={{ color: 'rgba(252,251,247,.5)' }}>
              {identity ? `${identity.workspace} · ${roleLabel[identity.role]}` : '—'}
            </Typography>
          </Box>
        </Stack>
        <Tooltip title={expires ? `Сессия действует до ${new Date(expires * 1000).toLocaleString('ru-RU')}` : ''} placement="top">
          <ListItemButton
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            sx={{
              minHeight: 42,
              px: 1.5,
              borderRadius: 1,
              color: 'rgba(252,251,247,.65)',
              '&:hover': { color: t.colors.ivory, bgcolor: 'rgba(252,251,247,.07)' },
              '&.Mui-disabled': { color: 'rgba(252,251,247,.35)' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
              {isLoggingOut ? <CircularProgress size={18} color="inherit" /> : <LogoutRoundedIcon sx={{ fontSize: 20 }} />}
            </ListItemIcon>
            <ListItemText primary="Выйти" primaryTypographyProps={{ fontSize: 13 }} />
          </ListItemButton>
        </Tooltip>
      </Box>
    </Box>
  );
}

export function AppShell() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const drawer = (children: ReactNode) => (
    <Drawer
      variant={desktop ? 'permanent' : 'temporary'}
      open={desktop || mobileOpen}
      onClose={() => setMobileOpen(false)}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: t.sidebar.width,
        flexShrink: 0,
        '& .MuiDrawer-paper': { width: t.sidebar.width, boxSizing: 'border-box', border: 0 },
      }}
    >
      {children}
    </Drawer>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default', overflowX: 'clip' }}>
      {drawer(<Sidebar onNavigate={desktop ? undefined : () => setMobileOpen(false)} />)}
      {!desktop && (
        <AppBar position="fixed" elevation={0} sx={{ bgcolor: t.colors.ivory, color: t.colors.carbon, borderBottom: `1px solid ${t.colors.stone}` }}>
          <Toolbar sx={{ minHeight: '64px !important', px: { xs: 4, sm: 6 } }}>
            <IconButton aria-label="Открыть меню" edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 2 }}>
              <MenuRoundedIcon />
            </IconButton>
            <BrandLogo width={144} />
          </Toolbar>
        </AppBar>
      )}
      <Box component="main" sx={{ flex: 1, minWidth: 0, pt: desktop ? 0 : 16 }}>
        <Box sx={{ width: '100%', maxWidth: 1512, mx: 'auto', px: { xs: 4, sm: 6, lg: 10 }, py: { xs: 4, sm: 8, lg: 10 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
