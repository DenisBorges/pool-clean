import { describe, expect, it } from 'vitest';
import { cycleA, cycleB, testCatalog, testCycle } from '../test/domainFixtures';
import { calculateLine } from './calculateLine';
import { freezeCycle, freezeCycles, hasDifferentSnapshot } from './priceSnapshot';
import { emptyCatalog, pricePerKgOrLitre } from './products';
import { cleaningTotals, cycleTotals } from './totals';

const catalog = testCatalog();

describe('cálculo (seção 16.2)', () => {
  it('calcula o ciclo A', () => {
    const totals = cycleTotals(cycleA(), catalog);
    const [bicarbonate, , chlorine, clarifier] = totals.lines;
    expect(bicarbonate?.cost).toBe(13.2);
    expect(bicarbonate?.result).toMatchObject({ unitPrice: { value: 20, per: 'kg' } });
    expect(chlorine?.cost).toBe(4.46);
    expect(clarifier).toMatchObject({ cost: 0, result: { ok: true } });
    expect(totals).toMatchObject({ total: 17.66, pendingCount: 0 });
  });

  it('calcula o ciclo B e a limpeza com A e B', () => {
    expect(cycleTotals(cycleB(), catalog).total).toBe(14);
    const totals = cleaningTotals([cycleA(), cycleB()], catalog);
    expect(totals).toMatchObject({ total: 31.66, productsOnly: 31.66, labor: 0 });
    expect(totals.byItem).toMatchObject({ bicarbonate: 13.2, chlorine: 4.46, clarifier: 14 });
  });

  it('soma redutor e mão de obra', () => {
    const cycle = testCycle({
      phProduct: 'phReducer',
      entries: { ph: ['250', 'ml'] },
      labor: '150',
    });
    expect(cycleTotals(cycle, catalog)).toMatchObject({
      total: 157.75,
      productsOnly: 7.75,
      labor: 150,
    });
  });

  it.each([
    [{ phProduct: 'phIncreaser', entries: { ph: ['1', 'kg'] } }, 'PRODUCT_INCOMPLETE'],
    [{ entries: { ph: ['1', null] } }, 'PH_PRODUCT_MISSING'],
    [{ entries: { bicarbonate: ['1', 'ml'] } }, 'UNIT_MISMATCH'],
    [{ entries: { bicarbonate: ['abc', 'g'] } }, 'INVALID_NUMBER'],
    [{ labor: 'x' }, 'INVALID_NUMBER'],
  ] as const)('%o gera %s', (overrides, error) => {
    const totals = cycleTotals(testCycle(overrides as never), catalog);
    expect(totals.pendingCount).toBe(1);
    expect(totals.total).toBe(0);
    expect(totals.lines.find((line) => !line.result.ok)?.result).toMatchObject({ error });
  });

  it('usa a unidade da embalagem quando nenhuma foi escolhida', () => {
    const product = catalog.bicarbonate;
    const result = calculateLine({ line: 'bicarbonate', quantity: '1', unit: null, product });
    expect(result.cost).toBe(20);
  });

  it('trata produto ausente como incompleto', () => {
    const result = calculateLine({ line: 'chlorine', quantity: '1', unit: null, product: null });
    expect(result).toMatchObject({ error: 'PRODUCT_INCOMPLETE' });
  });

  it('descreve o preço por unidade do cadastro', () => {
    expect(pricePerKgOrLitre(catalog.clarifier)).toEqual({
      status: 'ok',
      value: 28,
      per: 'litro',
    });
    expect(pricePerKgOrLitre(catalog.phIncreaser).status).toBe('incomplete');
    expect(pricePerKgOrLitre(emptyCatalog().chlorine).status).toBe('incomplete');
    expect(pricePerKgOrLitre({ price: 'a', size: '1', unit: 'kg' }).status).toBe('invalid');
  });
});

describe('preços da época (seção 7)', () => {
  const raised = { ...catalog, bicarbonate: { price: '60', size: '2', unit: 'kg' as const } };

  it('mantém o custo antigo até usar os preços atuais', () => {
    const frozen = freezeCycle(cycleA(), catalog);
    expect(cycleTotals(frozen, raised).total).toBe(17.66);
    expect(hasDifferentSnapshot(frozen, raised)).toBe(true);
    expect(cycleTotals({ ...frozen, priceSnapshot: null }, raised).total).toBe(24.26);
  });

  it('copia em profundidade e não sobrescreve cópia existente', () => {
    const prices = testCatalog();
    const frozen = freezeCycle(cycleA(), prices);
    prices.bicarbonate.price = '999';
    expect(frozen.priceSnapshot?.bicarbonate.price).toBe('40');
    expect(freezeCycle(frozen, raised)).toBe(frozen);
  });

  it('usa o cadastro atual para produto incompleto na cópia', () => {
    const cycle = testCycle({ phProduct: 'phIncreaser', entries: { ph: ['1', 'kg'] } });
    const frozen = freezeCycle(cycle, catalog);
    const completed = { ...catalog, phIncreaser: { price: '35', size: '1', unit: 'kg' as const } };
    expect(cycleTotals(frozen, completed).total).toBe(35);
    expect(hasDifferentSnapshot(frozen, completed)).toBe(false);
  });

  it('só considera o produto de pH escolhido', () => {
    const changed = { ...catalog, phReducer: { price: '99', size: '1', unit: 'L' as const } };
    expect(hasDifferentSnapshot(freezeCycle(cycleA(), catalog), changed)).toBe(false);
    const withPh = freezeCycle(testCycle({ phProduct: 'phReducer' }), catalog);
    expect(hasDifferentSnapshot(withPh, changed)).toBe(true);
    expect(hasDifferentSnapshot(cycleA(), changed)).toBe(false);
  });

  it('congela só as limpezas pedidas', () => {
    const other = testCycle({ id: 'z', cleaningId: 'l2' });
    const [mine, theirs] = freezeCycles([cycleA(), other], new Set(['l1']), catalog);
    expect(mine?.priceSnapshot).not.toBeNull();
    expect(theirs?.priceSnapshot).toBeNull();
  });
});
