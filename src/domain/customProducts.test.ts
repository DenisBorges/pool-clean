import { describe, expect, it } from 'vitest';
import { cycleA, testCatalog, testCleaning, testCycle } from '../test/domainFixtures';
import { hasAnyInput, normalizeData } from './factories';
import { effectiveProduct, hasDifferentSnapshot, lockExtras } from './priceSnapshot';
import { emptyCatalog, getEntry, itemIds, itemName, withEntry } from './products';
import { previousCycles, suggestEntry } from './suggestions';
import { cycleSummary } from './summaryText';
import { cleaningTotals, extraLine } from './totals';

const algae = { price: '30', size: '1', unit: 'L' as const };
const catalog = { ...testCatalog(), x: algae };
const custom = [{ id: 'x', name: 'Algicida', archived: false }];
const used = () => testCycle({ extras: { x: { quantity: '100', unit: 'ml' } } });
const money = (value: number) => value.toFixed(2);

describe('produtos criados pela pessoa', () => {
  it('lê e grava o lançamento em linhas fixas e criadas', () => {
    const entry = { quantity: '2', unit: null };
    expect(getEntry(withEntry(testCycle(), 'x', entry), 'x')).toEqual(entry);
    expect(getEntry(withEntry(testCycle(), 'chlorine', entry), 'chlorine')).toEqual(entry);
    expect(getEntry(testCycle(), 'x')).toEqual({ quantity: '', unit: null });
  });

  it('entra nos totais, no resumo e conta como preenchido', () => {
    expect(extraLine('x', used(), catalog).cost).toBe(3);
    expect(cleaningTotals([used()], catalog).byItem.x).toBe(3);
    expect(hasAnyInput([used()])).toBe(true);
    const text = cycleSummary({ ...used(), labor: '10' }, catalog, money, custom);
    expect(text).toBe('Ciclo 1\nAlgicida (100 ml): 3.00\nMão de obra: 10.00\nTotal: 13.00');
  });

  it('nomeia e ordena os itens', () => {
    expect(itemName('x', custom)).toBe('Algicida');
    expect(itemName('sumiu', custom)).toBe('Sem nome');
    expect(itemName('labor', custom)).toBe('Mão de obra');
    expect(itemIds(custom).slice(-2)).toEqual(['x', 'labor']);
  });

  it('sugere o último uso', () => {
    const next = testCycle({ id: 'n', number: 2, createdAt: 2000 });
    expect(suggestEntry('x', next, previousCycles(next, [used()]), catalog)).toMatchObject({
      quantity: '100',
      unit: 'ml',
    });
  });

  it('guarda o preço ao lançar um produto criado depois da cópia', () => {
    const frozen = { ...used(), priceSnapshot: testCatalog() };
    expect(lockExtras(frozen, catalog).priceSnapshot?.x).toEqual(algae);
    expect(lockExtras(lockExtras(frozen, catalog), catalog).priceSnapshot?.x).toEqual(algae);
    expect(lockExtras(frozen, testCatalog())).toBe(frozen);
    expect(lockExtras(used(), catalog)).toEqual(used());
    const raised = { ...catalog, x: { ...algae, price: '90' } };
    expect(hasDifferentSnapshot(lockExtras(frozen, catalog), raised)).toBe(true);
    expect(hasDifferentSnapshot(frozen, raised)).toBe(false);
  });

  it('não quebra com produto que não está no catálogo', () => {
    expect(effectiveProduct(used(), 'x', testCatalog()).price).toBe('');
    expect(extraLine('x', used(), testCatalog()).result).toMatchObject({ ok: false });
  });

  it('completa o cadastro a partir dos lançamentos ao carregar', () => {
    const data = normalizeData(
      {
        products: emptyCatalog(),
        customProducts: [{ id: 'chlorine', name: 'intruso', archived: false }, ...custom],
        cleanings: [testCleaning()],
        cycles: [
          { ...cycleA(), extras: { orphan: { quantity: '1', unit: null } } },
          { ...used(), id: 'u' },
        ],
      },
      () => 'novo',
    );
    expect(data.customProducts.map((item) => [item.id, item.archived])).toEqual([
      ['x', false],
      ['orphan', true],
    ]);
    expect(data.products.x).toBeDefined();
    expect(data.products.orphan).toBeDefined();
  });
});
