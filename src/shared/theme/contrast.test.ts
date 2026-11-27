import { describe, expect, it } from 'vitest';
import { designTokens as t } from './tokens';

const channel = (value: number) => {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string) => {
  const normalized = hex.replace('#', '');
  const values = [0, 2, 4].map((offset) => Number.parseInt(normalized.slice(offset, offset + 2), 16));
  return 0.2126 * channel(values[0] ?? 0) + 0.7152 * channel(values[1] ?? 0) + 0.0722 * channel(values[2] ?? 0);
};

const contrast = (foreground: string, background: string) => {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};

describe('контраст дизайн-токенов', () => {
  it.each([
    ['основной текст', t.colors.carbon, t.colors.limestone],
    ['светлый логотип', t.colors.ivory, t.colors.darkOlive],
    ['primary button', t.colors.white, t.colors.fieldOliveDark],
    ['error text', t.colors.errorDark, t.colors.errorBackground],
    ['warning text', t.colors.warning, t.colors.warningBackground],
    ['success text', t.colors.success, t.colors.successBackground],
    ['processing text', t.colors.processing, t.colors.processingBackground],
  ])('%s соответствует WCAG AA', (_label, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
