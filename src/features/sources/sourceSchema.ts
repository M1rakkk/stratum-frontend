import { z } from 'zod';

const intervalField = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d+$/.test(value), 'Укажите целое количество секунд')
  .refine((value) => value === '' || Number(value) >= 10, 'Минимальный интервал — 10 секунд')
  .refine((value) => value === '' || Number(value) <= 604_800, 'Максимальный интервал — 7 суток');

export const createSourceSchema = z
  .object({
    name: z.string().trim().min(1, 'Введите название').max(200, 'Не более 200 символов'),
    kind: z.enum(['csv', 'sqlite', 'rest', 'webhook']),
    binding: z.string(),
    scheduleEnabled: z.boolean(),
    intervalSeconds: intervalField,
  })
  .superRefine((value, context) => {
    if (value.kind !== 'webhook' && !value.binding) {
      context.addIssue({ code: 'custom', path: ['binding'], message: 'Выберите доступную привязку' });
    }
    if (value.kind !== 'webhook' && value.scheduleEnabled && value.intervalSeconds === '') {
      context.addIssue({ code: 'custom', path: ['intervalSeconds'], message: 'Укажите интервал запуска' });
    }
  });

export type CreateSourceFormValues = z.infer<typeof createSourceSchema>;

export const editSourceSchema = z
  .object({
    name: z.string().trim().min(1, 'Введите название').max(200, 'Не более 200 символов'),
    scheduleEnabled: z.boolean(),
    intervalSeconds: intervalField,
  })
  .superRefine((value, context) => {
    if (value.scheduleEnabled && value.intervalSeconds === '') {
      context.addIssue({ code: 'custom', path: ['intervalSeconds'], message: 'Укажите интервал запуска' });
    }
  });

export type EditSourceFormValues = z.infer<typeof editSourceSchema>;
