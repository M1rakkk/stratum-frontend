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

async function openSources(page: Page) {
  const navigationLink = page.getByRole('link', { name: 'Источники данных' });
  if (!(await navigationLink.isVisible())) await page.getByRole('button', { name: 'Открыть меню' }).click();
  await navigationLink.click();
}

test('editor управляет источниками через реальный API', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Изменяющий сценарий выполняется один раз');
  test.skip(!credentials.workspace || !credentials.login || !credentials.password, 'Нужны временные demo credentials');
  await login(page);
  await openSources(page);
  await expect(page.getByRole('heading', { name: 'Источники данных' })).toBeVisible();
  for (const kind of ['CSV', 'SQLite', 'REST API', 'Webhook']) await expect(page.getByText(kind, { exact: true }).first()).toBeVisible();

  await page.getByRole('link', { name: 'Создать источник' }).first().click();
  await page.getByLabel('Название источника').fill('E2E входящий поток');
  await page.getByLabel('Тип источника').click();
  await page.getByRole('option', { name: 'Webhook' }).click();
  await page.getByRole('button', { name: 'Создать источник' }).click();
  await expect(page.getByRole('heading', { name: 'E2E входящий поток' })).toBeVisible();

  const nameField = page.getByLabel('Название источника');
  await nameField.fill('E2E webhook обновлён');
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await expect(page.getByText('Настройки источника сохранены.')).toBeVisible();

  await page.getByRole('button', { name: 'Выпустить новый ключ' }).click();
  await expect(page.getByRole('heading', { name: 'Сменить webhook-ключ?' })).toBeVisible();
  await page.getByRole('button', { name: 'Выпустить и отозвать старый' }).click();
  await expect(page.getByRole('heading', { name: 'Новый webhook-ключ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Копировать ключ' })).toBeVisible();
  await page.getByRole('button', { name: 'Я сохранил ключ' }).click();

  await page.getByRole('button', { name: 'Поставить на паузу' }).click();
  await expect(page.getByText('Источник поставлен на паузу.')).toBeVisible();
  await page.getByRole('button', { name: 'Возобновить' }).click();
  await expect(page.getByText('Источник возобновлён.')).toBeVisible();

  await page.getByRole('link', { name: 'К источникам' }).click();
  await page.getByText('Протоколы лаборатории', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Запустить вручную' }).click();
  await expect(page.getByText(/поставлено в очередь/)).toBeVisible();
});
