import { z } from 'zod';

export const loginSchema = z.object({
  workspace: z.string().trim().min(1, 'Укажите рабочее пространство').max(100, 'Не более 100 символов'),
  login: z.string().trim().min(1, 'Укажите логин').max(100, 'Не более 100 символов'),
  password: z.string().min(1, 'Введите пароль').max(256, 'Не более 256 символов'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
