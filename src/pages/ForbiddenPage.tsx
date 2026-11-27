import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function ForbiddenPage() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center', textAlign: 'center', px: 3 }}>
      <Box>
        <LockOutlinedIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 2 }} />
        <Typography variant="overline" color="text.secondary">Ошибка 403</Typography>
        <Typography variant="h1" sx={{ mt: 1 }}>Недостаточно прав</Typography>
        <Typography color="text.secondary" sx={{ mt: 2, mb: 4, maxWidth: 440 }}>
          Это действие доступно только пользователям с ролью editor.
        </Typography>
        <Button component={Link} to="/overview" variant="contained">Вернуться к обзору</Button>
      </Box>
    </Box>
  );
}
