import type { Job, JobStatus } from '../../api/client';

export const jobStatusLabels: Record<JobStatus, string> = {
  queued: 'В очереди',
  running: 'Выполняется',
  succeeded: 'Завершено',
  partial: 'Есть отклонения',
  failed: 'Не удалось',
};

export const jobCauseLabels: Record<Job['cause'], string> = {
  manual: 'Ручной запуск',
  schedule: 'По расписанию',
  webhook: 'Webhook',
  continuation: 'Продолжение',
  retry: 'Повтор',
};

export const formatUnixTime = (seconds: number | null | undefined) => {
  if (seconds == null) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(seconds * 1000));
};

export const formatNumber = (value: number) => new Intl.NumberFormat('ru-RU').format(value);

export const formatDecimal = (value: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 6 }).format(value);

export const formatIsoTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const shortId = (value: string) => `${value.slice(0, 8)}…`;
