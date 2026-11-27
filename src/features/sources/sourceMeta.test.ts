import { describe, expect, it } from 'vitest';
import { canStartManually, formatSchedule, sourceStateLabel } from './sourceMeta';

describe('source metadata', () => {
  it('форматирует расписание без выдуманных дат', () => {
    expect(formatSchedule({ kind: 'csv', enabled: true, interval_seconds: 3600 })).toBe('Каждые 1 ч.');
    expect(formatSchedule({ kind: 'webhook', enabled: true, interval_seconds: null })).toBe('По входящим событиям');
    expect(formatSchedule({ kind: 'rest', enabled: true, interval_seconds: null })).toBe('Без расписания');
  });

  it('учитывает ограничения ручного запуска', () => {
    expect(canStartManually({ kind: 'csv', enabled: true })).toBe(true);
    expect(canStartManually({ kind: 'webhook', enabled: true })).toBe(false);
    expect(canStartManually({ kind: 'sqlite', enabled: false })).toBe(false);
    expect(sourceStateLabel({ kind: 'sqlite', enabled: false, interval_seconds: 60 })).toBe('На паузе');
  });
});
