import { expect, test, type Page } from '@playwright/test';

const credentials = {
  workspace: process.env.STRATUM_E2E_WORKSPACE,
  login: process.env.STRATUM_E2E_LOGIN,
  password: process.env.STRATUM_E2E_PASSWORD,
};

const viewerCredentials = {
  workspace: process.env.STRATUM_E2E_VIEWER_WORKSPACE,
  login: process.env.STRATUM_E2E_VIEWER_LOGIN,
  password: process.env.STRATUM_E2E_VIEWER_PASSWORD,
};

const emptyWorkspaceCredentials = {
  workspace: process.env.STRATUM_E2E_EMPTY_WORKSPACE,
  login: process.env.STRATUM_E2E_EMPTY_LOGIN,
  password: process.env.STRATUM_E2E_EMPTY_PASSWORD,
};

async function login(page: Page, account = credentials) {
  await page.goto('/login');
  await page.getByLabel('Рабочее пространство').fill(account.workspace ?? '');
  await page.getByLabel('Логин').fill(account.login ?? '');
  await page.getByLabel('Пароль', { exact: true }).fill(account.password ?? '');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page).toHaveURL(/\/overview$/);
}

async function openSources(page: Page) {
  const navigationLink = page.getByRole('link', { name: 'Источники данных' });
  if (!(await navigationLink.isVisible())) await page.getByRole('button', { name: 'Открыть меню' }).click();
  await navigationLink.click();
}

test('показывает ошибку при неверном пароле', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Рабочее пространство').fill('ural');
  await page.getByLabel('Логин').fill('editor');
  await page.getByLabel('Пароль', { exact: true }).fill('заведомо-неверный-пароль');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('alert')).toContainText('Не удалось войти');
});

test('editor входит, видит demo overview и выходит', async ({ page }) => {
  test.skip(!credentials.workspace || !credentials.login || !credentials.password, 'Нужны временные demo credentials');
  await login(page);

  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible();
  await expect(page.getByText('Актуальные измерения')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Журнал загрузок' })).toBeVisible();

  const logout = page.getByText('Выйти', { exact: true });
  if (!(await logout.isVisible())) {
    await page.getByRole('button', { name: 'Открыть меню' }).click();
  }
  await logout.click();
  await expect(page).toHaveURL(/\/login$/);
});

test('viewer видит источники без действий редактора', async ({ page }) => {
  test.skip(!viewerCredentials.workspace || !viewerCredentials.login || !viewerCredentials.password, 'Нужны временные viewer credentials');
  await login(page, viewerCredentials);
  await openSources(page);
  await expect(page.getByRole('heading', { name: 'Источники данных' })).toBeVisible();
  await expect(page.getByText('Режим просмотра')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Создать источник' })).toHaveCount(0);
  await page.locator('a:visible').filter({ hasText: 'Протоколы лаборатории' }).first().click();
  await expect(page.getByText('Только просмотр')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Сохранить настройки' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Запустить вручную' })).toHaveCount(0);
});

test('пустое рабочее пространство изолировано от demo данных', async ({ page }) => {
  test.skip(!emptyWorkspaceCredentials.workspace || !emptyWorkspaceCredentials.login || !emptyWorkspaceCredentials.password, 'Нужны временные credentials пустого workspace');
  await login(page, emptyWorkspaceCredentials);
  await expect(page.getByText('Рабочее пространство пока пусто')).toBeVisible();
  await expect(page.getByText('Протоколы лаборатории')).toHaveCount(0);
});
