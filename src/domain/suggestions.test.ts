import { describe, expect, it } from 'vitest';
import { cycleA, cycleB, testCatalog, testCycle } from '../test/domainFixtures';
import { previousCycles, suggestEntry, suggestLabor } from './suggestions';
import type { Cycle, EntryId } from './types';

const catalog = testCatalog();
const suggest = (field: EntryId, current: Cycle, all: Cycle[]) =>
  suggestEntry(field, current, previousCycles(current, all), catalog);
const labor = (current: Cycle, all: Cycle[]) =>
  suggestLabor(current, previousCycles(current, all), catalog);

describe('sugestões (seção 16.3)', () => {
  const all = [cycleA(), cycleB()];

  it('sugere do ciclo anterior da mesma limpeza', () => {
    expect(suggest('bicarbonate', cycleB(), all)).toMatchObject({
      kind: 'found',
      quantity: '660',
      unit: 'g',
      source: { cycle: { id: 'a' }, sameCleaning: true },
    });
  });

  it('não sugere quantidade zero', () => {
    expect(suggest('clarifier', cycleB(), all)).toEqual({ kind: 'none', reason: 'never-used' });
  });

  it('sugere a mão de obra igual aos produtos', () => {
    expect(labor(cycleB(), all)).toEqual({ kind: 'products', value: 14 });
  });

  it('avisa quando não há ciclo anterior', () => {
    expect(suggest('bicarbonate', cycleA(), all)).toEqual({ kind: 'none', reason: 'no-previous' });
    expect(labor(testCycle(), [])).toEqual({ kind: 'none', reason: 'no-previous' });
    expect(labor(testCycle({ id: 'n', createdAt: 5000 }), [testCycle()])).toEqual({
      kind: 'none',
      reason: 'never-used',
    });
  });

  it('pula ciclos sem uso e usa o último valor de mão de obra', () => {
    const first = testCycle({ id: '1', entries: { chlorine: ['1', null] }, labor: '80' });
    const empty = testCycle({ id: '2', number: 2, createdAt: 2000 });
    const current = testCycle({ id: '3', number: 3, createdAt: 3000 });
    const list = [current, empty, first];
    expect(suggest('chlorine', current, list)).toMatchObject({ quantity: '1', unit: 'kg' });
    expect(labor(current, list)).toMatchObject({ kind: 'found', value: '80' });
  });

  it('filtra o pH pelo produto escolhido', () => {
    const reducer = testCycle({
      id: '1',
      phProduct: 'phReducer',
      entries: { ph: ['500', 'ml'] },
    });
    const increaser = testCycle({
      id: '2',
      createdAt: 2000,
      phProduct: 'phIncreaser',
      entries: { ph: ['1', 'kg'] },
    });
    const list = [reducer, increaser];
    const current = testCycle({ id: '3', createdAt: 3000 });
    expect(suggest('ph', current, list)).toMatchObject({ phProduct: 'phIncreaser' });
    expect(suggest('ph', { ...current, phProduct: 'phReducer' }, list)).toMatchObject({
      quantity: '500',
      unit: 'ml',
    });
  });

  it('prefere a mesma limpeza e ignora ciclos mais novos de outras', () => {
    const current = testCycle({ id: 'cur', number: 2, createdAt: 3000 });
    const same = testCycle({ id: 'same', entries: { bicarbonate: ['1', 'kg'] } });
    const older = testCycle({
      id: 'older',
      cleaningId: 'l2',
      createdAt: 2000,
      entries: { bicarbonate: ['2', 'kg'], chlorine: ['3', 'kg'] },
    });
    const newer = testCycle({
      id: 'newer',
      cleaningId: 'l3',
      createdAt: 9000,
      entries: { chlorine: ['9', 'kg'] },
    });
    const list = [current, older, newer, same];
    expect(suggest('bicarbonate', current, list)).toMatchObject({ quantity: '1' });
    expect(suggest('chlorine', current, list)).toMatchObject({
      quantity: '3',
      source: { sameCleaning: false },
    });
  });
});
