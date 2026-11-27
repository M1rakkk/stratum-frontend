import { describe, expect, it } from 'vitest';
import { loginSchema } from './loginSchema';

describe('loginSchema', () => {
  it('обрезает пробелы у workspace и login, но сохраняет пароль', () => {
    const result = loginSchema.parse({ workspace: '  ural ', login: ' editor  ', password: ' secret ' });
    expect(result).toEqual({ workspace: 'ural', login: 'editor', password: ' secret ' });
  });

  it('не принимает пустые поля', () => {
    expect(loginSchema.safeParse({ workspace: '', login: '', password: '' }).success).toBe(false);
  });
});
