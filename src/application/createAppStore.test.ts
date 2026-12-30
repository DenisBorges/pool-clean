import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyCatalog } from '../domain/products';
import { cleaningTotals } from '../domain/totals';
import type { AppData } from '../domain/types';
import { testCatalog } from '../test/domainFixtures';
import { createMemoryStore } from '../test/memoryStore';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const seeded = (): AppData => ({
  products: testCatalog(),
  customProducts: [],
  cleanings: [],
  cycles: [],
});

function withCleaning() {
  const context = createMemoryStore(seeded());
  const { store } = context;
  const id = store.getState().startCleaning();
  const cycleId = store.getState().draft?.cycle.id ?? '';
  store.getState().setEntry(cycleId, 'bicarbonate', { quantity: '660', unit: 'g' });
  return { ...context, id, cycleId };
}

const total = (data: AppData) => cleaningTotals(data.cycles, data.products).total;

describe('rascunho e salvamento', () => {
  it('não grava limpeza nova sem edição e reaproveita o rascunho', () => {
    const { store, repository } = createMemoryStore();
    const id = store.getState().startCleaning();
    expect(store.getState().startCleaning()).toBe(id);
    vi.runAllTimers();
    expect(repository.saves).toBe(0);
    expect(store.getState().data.cleanings).toHaveLength(0);
  });

  it('grava 300 ms depois da última edição', () => {
    const { store, repository } = withCleaning();
    expect(store.getState().saveStatus).toBe('saving');
    vi.advanceTimersByTime(299);
    expect(repository.saves).toBe(0);
    vi.advanceTimersByTime(1);
    expect(repository.saves).toBe(1);
    expect(store.getState()).toMatchObject({ saveStatus: 'saved', draft: null });
  });

  it('grava na hora ao descarregar e reporta falha', () => {
    const { store, repository } = withCleaning();
    repository.failSave = true;
    store.getState().flush();
    expect(repository.saves).toBe(1);
    expect(store.getState().saveStatus).toBe('error');
  });
});

describe('ações', () => {
  it('congela preços ao criar ciclo e ao encerrar; desfaz o encerramento', () => {
    const { store, id } = withCleaning();
    const second = store.getState().addCycle(id);
    expect(store.getState().data.cycles.map((c) => c.priceSnapshot !== null)).toEqual([
      true,
      false,
    ]);
    expect(store.getState().closeCleaning(id)).toBe(true);
    expect(store.getState().toast?.message).toBe('Limpeza 1 encerrada.');
    expect(store.getState().data.cycles.every((c) => c.priceSnapshot)).toBe(true);
    expect(store.getState().undo()).toEqual({ cleaningId: id });
    expect(store.getState().data.cleanings[0]?.closedAt).toBeNull();
    expect(store.getState().data.cycles.find((c) => c.id === second)?.priceSnapshot).toBeNull();
  });

  it('não encerra sem nada preenchido', () => {
    const { store } = createMemoryStore();
    const id = store.getState().startCleaning();
    expect(store.getState().closeCleaning(id)).toBe(false);
    expect(store.getState().toast?.message).toBe('Preencha algum campo antes de encerrar.');
  });

  it('exclui ciclo e limpeza e desfaz sem diferença', () => {
    const { store, id, cycleId } = withCleaning();
    const before = store.getState().data;

    const replacement = store.getState().deleteCycle(cycleId);
    expect(replacement).not.toBe(cycleId);
    expect(store.getState().toast?.message).toBe('Ciclo 1 excluído.');
    store.getState().undo();
    expect(store.getState().data).toEqual(before);

    store.getState().deleteCleaning(id);
    expect(store.getState().data.cycles).toHaveLength(0);
    store.getState().undo();
    expect(store.getState().data).toEqual(before);
  });

  it('abre o ciclo à esquerda ao excluir', () => {
    const { store, id, cycleId } = withCleaning();
    const second = store.getState().addCycle(id) ?? '';
    expect(store.getState().deleteCycle(second)).toBe(cycleId);
  });

  it('não muda o custo de limpeza encerrada quando o preço muda', () => {
    const { store, id, cycleId } = withCleaning();
    store.getState().closeCleaning(id);
    store.getState().setProduct('bicarbonate', { price: '60' });
    expect(total(store.getState().data)).toBe(13.2);
    store.getState().useCurrentPrices(cycleId);
    expect(total(store.getState().data)).toBe(19.8);
    store.getState().leaveCleaning(id);
    store.getState().setProduct('bicarbonate', { price: '80' });
    expect(total(store.getState().data)).toBe(19.8);
  });

  it('importa e desfaz', () => {
    const { store } = withCleaning();
    const before = store.getState().data;
    store
      .getState()
      .importData({ products: emptyCatalog(), customProducts: [], cleanings: [], cycles: [] });
    expect(store.getState().toast?.message).toBe('Backup importado.');
    store.getState().undo();
    expect(store.getState().data).toEqual(before);
  });
});

describe('produtos criados pela pessoa', () => {
  function withProduct() {
    const context = withCleaning();
    const { store, cycleId } = context;
    const productId = store.getState().addProduct();
    store.getState().renameProduct(productId, 'Algicida');
    store.getState().setProduct(productId, { price: '30', size: '1', unit: 'L' });
    store.getState().setEntry(cycleId, productId, { quantity: '100', unit: 'ml' });
    return { ...context, productId };
  }

  it('entra no total e mantém o preço da limpeza encerrada', () => {
    const { store, id, productId } = withProduct();
    expect(total(store.getState().data)).toBe(16.2);
    store.getState().closeCleaning(id);
    store.getState().setProduct(productId, { price: '90' });
    expect(total(store.getState().data)).toBe(16.2);
  });

  it('não muda o custo quando o produto é criado depois do encerramento', () => {
    const { store, id, cycleId } = withCleaning();
    store.getState().closeCleaning(id);
    const productId = store.getState().addProduct();
    store.getState().setProduct(productId, { price: '30', size: '1', unit: 'L' });
    store.getState().setEntry(cycleId, productId, { quantity: '1', unit: 'L' });
    store.getState().setProduct(productId, { price: '90' });
    expect(total(store.getState().data)).toBe(43.2);
  });

  it('arquiva o produto usado sem mudar o histórico, e desfaz', () => {
    const { store, productId } = withProduct();
    const before = store.getState().data;
    store.getState().removeProduct(productId);
    expect(store.getState().data.customProducts[0]?.archived).toBe(true);
    expect(total(store.getState().data)).toBe(16.2);
    store.getState().undo();
    expect(store.getState().data).toEqual(before);
  });

  it('apaga de vez o produto nunca usado', () => {
    const { store } = withCleaning();
    const productId = store.getState().addProduct();
    store.getState().removeProduct(productId);
    expect(store.getState().data.customProducts).toEqual([]);
    expect(store.getState().data.products[productId]).toBeUndefined();
    store.getState().undo();
    expect(store.getState().data.customProducts).toHaveLength(1);
  });
});
