import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';

export function LoadingState({ label = 'Загрузка данных…' }: { label?: string }) {
  return (
    <Box sx={{ minHeight: 260, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <Box>
        <CircularProgress size={30} thickness={3} />
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert
      severity="error"
      variant="outlined"
      icon={<ErrorOutlineRoundedIcon />}
      action={
        onRetry ? (
          <Button color="error" size="small" onClick={onRetry}>
            Повторить
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}
