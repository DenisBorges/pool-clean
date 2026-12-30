import { expect, type Page } from '@playwright/test';

export const PRODUCTS = [
  ['Bicarbonato de sódio', '40', '2'],
  ['Redutor de pH', '31', '1'],
  ['Elevador de pH', '35', '1'],
  ['Cloro', '180', '10'],
  ['Clarificante', '28', '1'],
] as const;

/** O Intl usa espaço não separável; o `\s` cobre os dois. */
export const money = (value: string) => new RegExp(`R\\$\\s${value.replace('.', '\\.')}`);

export async function registerProducts(page: Page) {
  await page.goto('/produtos');
  for (const [name, price, size] of PRODUCTS) {
    const row = page.getByRole('group', { name });
    await row.getByLabel('Preço (R$)').fill(price);
    await row.getByLabel('Tamanho da embalagem').fill(size);
  }
  await expectSaved(page);
}

export const expectSaved = (page: Page) =>
  expect(page.getByText('Tudo salvo neste navegador.')).toBeVisible();

export const menu = (page: Page, name: 'Histórico' | 'Produtos') =>
  page.getByRole('navigation').getByRole('link', { name }).click();

export const openBackup = (page: Page) =>
  page.getByRole('button', { name: 'Backup dos dados' }).click();

export async function newCleaning(page: Page) {
  await menu(page, 'Histórico');
  await page.getByRole('button', { name: '+ Adicionar limpeza' }).click();
  await expect(page.getByLabel('Limpeza', { exact: true })).toBeVisible();
}

export async function fillQuantity(page: Page, name: string, quantity: string, unit: string) {
  await page.getByLabel(`Unidade de ${name}`).selectOption(unit);
  await page.getByLabel(`Quantidade de ${name}`).fill(quantity);
}

export const card = (page: Page) => page.getByRole('complementary', { name: 'Total' });
export const total = (page: Page) => card(page).locator('[aria-live]');
export const rows = (page: Page) => page.getByRole('main').getByRole('listitem');

export const newCycle = (page: Page) => page.getByRole('button', { name: '+ Novo ciclo' }).click();

/** A limpeza de quatro ciclos da seção 1.3. Total: R$ 219,61. */
export async function fourCycleCleaning(page: Page) {
  await newCleaning(page);
  await page.getByLabel('Limpeza', { exact: true }).fill('Casa do João');
  const ph = page.getByLabel('Produto de pH');

  await fillQuantity(page, 'Bicarbonato de sódio', '660', 'g');
  await ph.selectOption('phReducer');
  await fillQuantity(page, 'pH', '250', 'ml');
  await fillQuantity(page, 'Cloro', '247,5', 'g');

  await newCycle(page);
  await ph.selectOption('phIncreaser');
  await fillQuantity(page, 'pH', '100', 'ml');

  await newCycle(page);
  await fillQuantity(page, 'Clarificante', '500', 'ml');
  await page.getByLabel('Valor da mão de obra em reais').fill('150');

  await newCycle(page);
  await fillQuantity(page, 'Bicarbonato de sódio', '1', 'kg');
  await ph.selectOption('phReducer');
  await fillQuantity(page, 'pH', '100', 'ml');
  await fillQuantity(page, 'Cloro', '200', 'g');
}

export async function closeCleaning(page: Page) {
  await page.getByRole('button', { name: 'Encerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Histórico de limpezas' })).toBeVisible();
}
