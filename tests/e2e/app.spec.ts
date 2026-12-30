import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import {
  card,
  closeCleaning,
  expectSaved,
  fillQuantity,
  fourCycleCleaning,
  menu,
  money,
  newCleaning,
  newCycle,
  openBackup,
  PRODUCTS,
  registerProducts,
  rows,
  total,
} from './helpers';

const errors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const found: string[] = [];
  errors.set(page, found);
  page.on('pageerror', (error) => found.push(error.message));
  // Inclui violações de CSP, que o preview aplica como na produção.
  page.on('console', (message) => {
    if (message.type() === 'error') found.push(message.text());
  });
});
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

test('1. primeiro acesso abre em Produtos e os preços persistem', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/produtos$/);
  await registerProducts(page);
  await page.reload();
  for (const [name, price, size] of PRODUCTS) {
    const row = page.getByRole('group', { name });
    await expect(row.getByLabel('Preço (R$)')).toHaveValue(price);
    await expect(row.getByLabel('Tamanho da embalagem')).toHaveValue(size);
  }
  await page.goto('/');
  await expect(page).toHaveURL(/\/historico$/);
});

test('2 a 4. quatro ciclos, encerramento, edição e preço da época', async ({ page }) => {
  await registerProducts(page);
  await fourCycleCleaning(page);
  await expect(total(page)).toHaveText(money('219,61'));
  await closeCleaning(page);
  await expect(page.getByRole('status')).toContainText('Casa do João encerrada.');
  await expect(rows(page)).toContainText('4 ciclos');
  await expect(rows(page)).toContainText(money('219,61'));

  await rows(page).getByRole('heading').dblclick();
  await expect(page.getByText(/Encerrada em .* é salvo no histórico\./)).toBeVisible();
  await page.getByLabel('Valor da mão de obra em reais').fill('100');
  await page.getByRole('link', { name: '‹ Voltar ao histórico' }).click();
  await expect(rows(page)).toContainText(money('319,61'));

  await menu(page, 'Produtos');
  const bicarbonate = page.getByRole('group', { name: 'Bicarbonato de sódio' });
  await bicarbonate.getByLabel('Preço (R$)').fill('400');
  await menu(page, 'Histórico');
  await expect(rows(page)).toContainText(money('319,61'));
});

test('5. ciclo novo nasce vazio e a sugestão preenche', async ({ page }) => {
  await registerProducts(page);
  await newCleaning(page);
  await expect(page.getByLabel('Limpeza', { exact: true })).toBeFocused();
  await fillQuantity(page, 'Bicarbonato de sódio', '660', 'g');
  await newCycle(page);

  const bicarbonate = page.getByLabel('Quantidade de Bicarbonato de sódio');
  await expect(bicarbonate).toHaveValue('');
  await expect(bicarbonate).toBeFocused();
  await expect(page.getByText('Sem uso anterior para sugerir').first()).toBeVisible();
  await page.getByRole('button', { name: 'Usar de Ciclo 1: 660 g' }).click();
  await expect(bicarbonate).toHaveValue('660');
  await expect(page.getByLabel('Unidade de Bicarbonato de sódio')).toHaveValue('g');
  await expect(total(page)).toHaveText(money('26,40'));
});

test('6. desfaz encerramento e exclusões', async ({ page }) => {
  await registerProducts(page);
  await fourCycleCleaning(page);
  const undo = page.getByRole('button', { name: 'Desfazer' });
  const tabs = page.getByRole('tab');

  await closeCleaning(page);
  await undo.click();
  await expect(page.getByRole('button', { name: 'Encerrar' })).toBeVisible();

  await tabs.nth(2).click();
  await page.getByRole('button', { name: 'Excluir ciclo' }).click();
  await expect(tabs).toHaveCount(3);
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await undo.click();
  await expect(tabs).toHaveCount(4);
  await expect(total(page)).toHaveText(money('219,61'));

  await page.getByRole('button', { name: 'Excluir limpeza' }).click();
  await expect(page.getByText('Nenhuma limpeza ainda.')).toBeVisible();
  await undo.click();
  await expect(tabs).toHaveCount(4);
  await expect(total(page)).toHaveText(money('219,61'));
});

test('7. bloco de ciclo continua aberto durante a edição', async ({ page }) => {
  await registerProducts(page);
  await newCleaning(page);
  await fillQuantity(page, 'Cloro', '1', 'kg');
  await page.getByRole('button', { name: 'Por ciclo' }).click();
  const block = card(page).locator('details');
  await block.locator('summary').click();
  await page.getByLabel('Quantidade de Cloro').fill('2');
  await expect(block).toHaveAttribute('open', '');
  await expect(block).toContainText(money('36,00'));
});

test('8. grava mesmo fechando antes dos 300 ms', async ({ page }) => {
  await registerProducts(page);
  await newCleaning(page);
  await page.getByLabel('Valor da mão de obra em reais').fill('77');
  await page.reload();
  await expect(page.getByLabel('Valor da mão de obra em reais')).toHaveValue('77');
});

test('9. exporta, limpa o navegador e importa', async ({ page }) => {
  await registerProducts(page);
  await fourCycleCleaning(page);
  await menu(page, 'Produtos');
  await openBackup(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^custo-piscina-\d{4}-\d{2}-\d{2}\.json$/);
  const content = await readFile(await file.path());

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await openBackup(page);
  const input = page.getByLabel('Arquivo de backup');
  await input.setInputFiles({
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  await expect(page.getByRole('alert')).toContainText('não é um backup válido');

  await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: content });
  const dialog = page.getByRole('dialog').filter({ hasText: 'Importar 1' }).last();
  await expect(dialog).toContainText('Importar 1 limpeza?');
  await dialog.getByRole('button', { name: 'Importar' }).click();
  await expect(page.getByRole('status')).toContainText('Backup importado.');
  await menu(page, 'Histórico');
  await expect(rows(page)).toContainText(money('219,61'));
});

test('10. recarregar rotas internas não dá 404', async ({ page }) => {
  await registerProducts(page);
  await newCleaning(page);
  await fillQuantity(page, 'Cloro', '1', 'kg');
  await expectSaved(page);
  await page.reload();
  await expect(page.getByLabel('Quantidade de Cloro')).toHaveValue('1');
  await menu(page, 'Histórico');
  await page.reload();
  await expect(rows(page)).toHaveCount(1);
  await page.goto('/limpezas/nao-existe');
  await expect(page).toHaveURL(/\/historico$/);
  await page.goto('/qualquer');
  await expect(page.getByRole('heading', { name: 'Página não encontrada.' })).toBeVisible();
});

test('11. card não cobre o formulário nem há rolagem horizontal', async ({ page }) => {
  await registerProducts(page);
  await fourCycleCleaning(page);
  await page.getByLabel('Limpeza', { exact: true }).fill('Condomínio Residencial das Palmeiras');

  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  for (const width of [360, page.viewportSize()?.width ?? 1280]) {
    await page.setViewportSize({ width, height: 700 });
    for (const view of ['Por ciclo', 'Por produto']) {
      await page.getByRole('button', { name: view }).click();
      const aside = await card(page).boundingBox();
      const form = await page.getByRole('tabpanel').boundingBox();
      if (!aside || !form) throw new Error('layout ausente');
      const apart = aside.x >= form.x + form.width || aside.y + aside.height <= form.y;
      expect(apart).toBe(true);
      expect(await overflow()).toBeLessThanOrEqual(0);
    }
    await menu(page, 'Histórico');
    expect(await overflow()).toBeLessThanOrEqual(0);
    await menu(page, 'Produtos');
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.goBack();
    await page.goBack();
  }
});

test('12. adicionar e voltar sem digitar não cria item', async ({ page }) => {
  await registerProducts(page);
  await newCleaning(page);
  await page.goBack();
  await expect(page.getByText('Nenhuma limpeza ainda.')).toBeVisible();
});

test('13. funciona sem internet depois do primeiro acesso', async ({ page, context }) => {
  await registerProducts(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.goto('/historico');
  await expect(page.getByRole('heading', { name: 'Histórico de limpezas' })).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`14. sem falhas graves de acessibilidade (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    };

    await registerProducts(page);
    await check();
    await openBackup(page);
    await check();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await menu(page, 'Histórico');
    await check();
    await fourCycleCleaning(page);
    await check();
    await page.getByRole('button', { name: 'Por ciclo' }).click();
    await card(page).locator('summary').first().click();
    await check();
    await closeCleaning(page);
    await check();
  });
}
