import { expect, test, type Page } from '@playwright/test';

const credentials = {
  workspace: process.env.STRATUM_E2E_WORKSPACE,
  login: process.env.STRATUM_E2E_LOGIN,
  password: process.env.STRATUM_E2E_PASSWORD,
};

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Рабочее пространство').fill(credentials.workspace ?? '');
  await page.getByLabel('Логин').fill(credentials.login ?? '');
  await page.getByLabel('Пароль', { exact: true }).fill(credentials.password ?? '');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page).toHaveURL(/\/overview$/);
}

async function openNavigation(page: Page, name: 'Журнал загрузок' | 'Измерения') {
  const navigationLink = page.getByRole('link', { name }).first();
  if (!(await navigationLink.isVisible())) await page.getByRole('button', { name: 'Открыть меню' }).click();
  await navigationLink.click();
}

test('журнал, карточка, карантин и история измерения работают с реальным API', async ({ page }) => {
  test.skip(!credentials.workspace || !credentials.login || !credentials.password, 'Нужны временные demo credentials');
  await login(page);

  await openNavigation(page, 'Журнал загрузок');
  await expect(page.getByRole('heading', { name: 'Журнал загрузок' })).toBeVisible();
  await page.getByLabel('Статус').click();
  await page.getByRole('option', { name: 'Есть отклонения' }).click();
  await page.locator('a:visible').filter({ hasText: 'Протоколы лаборатории' }).first().click();
  await expect(page.getByRole('heading', { name: /Задание/ })).toBeVisible();
  await expect(page.getByText('Результат обработки')).toBeVisible();
  await page.getByRole('link', { name: /Открыть карантин/ }).click();
  await expect(page.getByRole('heading', { name: 'Карантин отклонённых строк' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Строка/ }).first()).toBeVisible();

  const measurementsNavigation = page.getByRole('link', { name: 'Измерения' }).first();
  if (!(await measurementsNavigation.isVisible())) await page.getByRole('button', { name: 'Открыть меню' }).click();
  await measurementsNavigation.click();
  await expect(page.getByRole('heading', { name: 'Измерения' })).toBeVisible();
  const readingLink = page.locator('a:visible[href*="/events/"]').first();
  await expect(readingLink).toBeVisible();
  await readingLink.click();
  await expect(page.getByRole('heading', { name: 'История измерения' })).toBeVisible();
  await expect(page.getByText('Ревизии')).toBeVisible();
});
