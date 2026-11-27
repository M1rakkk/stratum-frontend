import { z } from 'zod';

export const readingFilterSchema = z.object({
  sourceId: z.string(),
  station: z.string().trim().max(100, 'Не более 100 символов'),
  metric: z.string().trim().max(100, 'Не более 100 символов'),
  since: z.string(),
  until: z.string(),
}).superRefine((value, context) => {
  if (value.since && value.until && new Date(value.since).getTime() >= new Date(value.until).getTime()) {
    context.addIssue({ code: 'custom', path: ['until'], message: 'Конец периода должен быть позже начала' });
  }
});

export type ReadingFilterValues = z.infer<typeof readingFilterSchema>;

export const localDateToIso = (value: string) => value ? new Date(value).toISOString() : undefined;
