import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  card,
  expectSaved,
  fillQuantity,
  menu,
  money,
  newCleaning,
  openBackup,
  registerProducts,
  total,
} from './helpers';

test('dados corrompidos: avisa, guarda cópia e oferece o download', async ({ page }) => {
  await page.goto('/produtos');
  await page.evaluate(() => localStorage.setItem('custo-piscina', '{quebrado'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Guardei uma cópia');
  const copies = await page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([key]) => key.startsWith('custo-piscina:corrompido:'))
      .map(([, value]) => value),
  );
  expect(copies).toEqual(['{quebrado']);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar cópia' }).click();
  expect((await download).suggestedFilename()).toContain('corrompido');
});

test('cancelar a importação mantém o modal de backup aberto', async ({ page }) => {
  await page.goto('/produtos');
  await openBackup(page);
  await page.getByLabel('Arquivo de backup').setInputFiles({
    name: 'b.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"cycles":[]}'),
  });
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('heading', { name: 'Backup dos dados' })).toBeVisible();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByRole('button', { name: 'Backup dos dados' })).toBeFocused();
});

test('outra aba enxerga a mudança', async ({ page, context }) => {
  await registerProducts(page);
  const other = await context.newPage();
  await other.goto('/historico');
  await newCleaning(page);
  await page.getByLabel('Limpeza', { exact: true }).fill('Vinda da outra aba');
  await expectSaved(page);
  await expect(other.getByRole('heading', { name: /Vinda da outra aba/ })).toBeVisible();
});

test('copia o resumo da limpeza', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await registerProducts(page);
  await newCleaning(page);
  await fillQuantity(page, 'Cloro', '1', 'kg');
  await card(page).getByRole('button', { name: 'Copiar resumo' }).click();
  await expect(page.getByRole('status')).toContainText('Resumo copiado.');
  // A área de transferência do Windows devolve \r\n.
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  const text = copied.replace(/\r/g, '');
  expect(text).toMatch(/^Limpeza 1\n\nCiclo 1\nCloro \(1 kg\): R\$\s18,00/);
  expect(text).toMatch(/Total da limpeza: R\$\s18,00$/);
});

test('trocar o produto de pH limpa e foca a quantidade; erros aparecem', async ({ page }) => {
  await page.goto('/produtos');
  await newCleaning(page);
  const ph = page.getByLabel('Produto de pH');
  await ph.selectOption('phReducer');
  const quantity = page.getByLabel('Quantidade de pH');
  await expect(quantity).toBeFocused();
  await quantity.fill('250');
  await expect(page.getByText('Falta o preço ou o tamanho deste produto.')).toBeVisible();
  await expect(card(page)).toContainText('Total incompleto: 1 campo precisa de correção.');
  await ph.selectOption('phIncreaser');
  await expect(quantity).toHaveValue('');

  await quantity.fill('1');
  await page.getByRole('link', { name: 'Cadastrar' }).click();
  await page.getByRole('button', { name: 'Voltar à limpeza' }).click();
  await expect(quantity).toHaveValue('1');
  await expect(total(page)).toHaveText(money('0,00'));
});

test('produto novo aparece no ciclo, no total e sobrevive ao recarregar', async ({ page }) => {
  await page.goto('/produtos');
  await page.getByRole('button', { name: '+ Adicionar produto' }).click();
  const name = page.getByLabel('Nome do produto');
  await expect(name).toBeFocused();
  await name.fill('Algicida');
  const row = page.getByRole('group', { name: 'Algicida' });
  await row.getByLabel('Preço (R$)').fill('30');
  await row.getByLabel('Tamanho da embalagem').fill('1');
  await row.getByLabel('Unidade').selectOption('L');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

  await newCleaning(page);
  await fillQuantity(page, 'Algicida', '100', 'ml');
  await expect(total(page)).toHaveText(money('3,00'));
  await expect(card(page)).toContainText('Algicida');
  await expectSaved(page);
  await page.reload();
  await expect(page.getByLabel('Quantidade de Algicida')).toHaveValue('100');

  await menu(page, 'Produtos');
  await page.getByRole('button', { name: 'Excluir produto' }).click();
  await expect(page.getByRole('group', { name: 'Algicida' })).toHaveCount(0);
  await menu(page, 'Histórico');
  await expect(page.getByRole('main').getByRole('listitem')).toContainText(money('3,00'));
});
