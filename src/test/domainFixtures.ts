import { createCleaning, createCycle } from '../domain/factories';
import { emptyCatalog } from '../domain/products';
import type { Cycle, EntryId, ProductCatalog, Unit } from '../domain/types';

/** Cadastro da seção 16.2 */
export function testCatalog(): ProductCatalog {
  return {
    ...emptyCatalog(),
    bicarbonate: { price: '40', size: '2', unit: 'kg' },
    phReducer: { price: '31', size: '1', unit: 'L' },
    phIncreaser: { price: '35', size: '', unit: 'kg' },
    chlorine: { price: '180', size: '10', unit: 'kg' },
    clarifier: { price: '28', size: '1', unit: 'L' },
  };
}

export function testCycle(
  overrides: Partial<Omit<Cycle, 'entries'>> & {
    entries?: Partial<Record<EntryId, [string, Unit | null]>>;
  } = {},
): Cycle {
  const { entries, ...rest } = overrides;
  const cycle = createCycle({ id: 'c1', cleaningId: 'l1', number: 1, now: 1000 });
  for (const [id, value] of Object.entries(entries ?? {})) {
    cycle.entries[id as EntryId] = { quantity: value[0], unit: value[1] };
  }
  return { ...cycle, ...rest };
}

/** Ciclo A da seção 16.2 */
export const cycleA = (): Cycle =>
  testCycle({
    id: 'a',
    name: 'Pré Decantação',
    entries: { bicarbonate: ['660', 'g'], chlorine: ['247,5', 'g'], clarifier: ['0', 'ml'] },
  });

export const cycleB = (): Cycle =>
  testCycle({ id: 'b', number: 2, createdAt: 2000, entries: { clarifier: ['500', 'ml'] } });

export const testCleaning = (number = 1) => createCleaning({ id: 'l1', number, now: 1000 });
