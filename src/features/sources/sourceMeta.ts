import type { Source } from '../../api/client';

export const sourceKindLabels: Record<Source['kind'], string> = {
  csv: 'CSV',
  sqlite: 'SQLite',
  rest: 'REST API',
  webhook: 'Webhook',
};

export const sourceKindDescriptions: Record<Source['kind'], string> = {
  csv: 'Импорт строк из CSV-файла, доступного backend.',
  sqlite: 'Чтение новых записей из таблицы SQLite.',
  rest: 'Получение данных из настроенного REST API.',
  webhook: 'Приём событий по защищённому webhook-адресу.',
};

export function formatSchedule(source: Pick<Source, 'kind' | 'enabled' | 'interval_seconds'>) {
  if (source.kind === 'webhook') return 'По входящим событиям';
  if (!source.interval_seconds) return 'Без расписания';
  const seconds = source.interval_seconds;
  if (seconds % 86_400 === 0) return `Каждые ${seconds / 86_400} сут.`;
  if (seconds % 3_600 === 0) return `Каждые ${seconds / 3_600} ч.`;
  if (seconds % 60 === 0) return `Каждые ${seconds / 60} мин.`;
  return `Каждые ${seconds} сек.`;
}

export function sourceStateLabel(source: Pick<Source, 'kind' | 'enabled' | 'interval_seconds'>) {
  if (!source.enabled) return 'На паузе';
  if (source.kind === 'webhook') return 'Принимает события';
  if (source.interval_seconds) return 'По расписанию';
  return 'Готов к запуску';
}

export function canStartManually(source: Pick<Source, 'kind' | 'enabled'>) {
  return source.enabled && source.kind !== 'webhook';
}
