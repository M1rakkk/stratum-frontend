import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';
import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center', textAlign: 'center', px: 3 }}>
      <Box>
        <SearchOffOutlinedIcon sx={{ fontSize: 42, color: 'text.secondary', mb: 2 }} />
        <Typography variant="overline" color="text.secondary">Ошибка 404</Typography>
        <Typography variant="h1" sx={{ mt: 1 }}>Страница не найдена</Typography>
        <Typography color="text.secondary" sx={{ mt: 2, mb: 4 }}>Проверьте адрес или вернитесь в рабочую область.</Typography>
        <Button component={Link} to="/overview" variant="contained">Перейти к обзору</Button>
      </Box>
    </Box>
  );
}
