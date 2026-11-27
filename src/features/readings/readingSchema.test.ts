import { describe, expect, it } from 'vitest';
import { localDateToIso, readingFilterSchema } from './readingSchema';

describe('reading filters', () => {
  it('проверяет порядок границ периода', () => {
    expect(readingFilterSchema.safeParse({ sourceId: '', station: '', metric: '', since: '2026-11-02T10:00', until: '2026-11-01T10:00' }).success).toBe(false);
    expect(readingFilterSchema.safeParse({ sourceId: '', station: '', metric: '', since: '2026-11-01T10:00', until: '2026-11-02T10:00' }).success).toBe(true);
  });

  it('не отправляет пустую дату в API', () => {
    expect(localDateToIso('')).toBeUndefined();
    expect(localDateToIso('2026-11-01T10:00')).toContain('2026-11-01T');
  });
});
