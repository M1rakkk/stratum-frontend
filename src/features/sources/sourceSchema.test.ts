import { describe, expect, it } from 'vitest';
import { createSourceSchema, editSourceSchema } from './sourceSchema';

describe('source forms', () => {
  it('требует привязку для загружаемого источника', () => {
    const result = createSourceSchema.safeParse({ name: 'Пост', kind: 'csv', binding: '', scheduleEnabled: false, intervalSeconds: '' });
    expect(result.success).toBe(false);
  });

  it('разрешает webhook без привязки и расписания', () => {
    const result = createSourceSchema.safeParse({ name: 'Webhook', kind: 'webhook', binding: '', scheduleEnabled: false, intervalSeconds: '' });
    expect(result.success).toBe(true);
  });

  it('проверяет диапазон интервала', () => {
    expect(editSourceSchema.safeParse({ name: 'Пост', scheduleEnabled: true, intervalSeconds: '9' }).success).toBe(false);
    expect(editSourceSchema.safeParse({ name: 'Пост', scheduleEnabled: true, intervalSeconds: '60' }).success).toBe(true);
  });
});
