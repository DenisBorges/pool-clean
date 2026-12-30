import { compareCycles, hasAnyInput } from '../domain/factories';
import type { AppData, Cleaning, Cycle, CustomProduct, ProductPackage } from '../domain/types';

/** Guarda só o que a ação mexeu, para desfazer sem perder edições feitas depois. */
export type Memento =
  | { type: 'close'; cleaningId: string; frozenIds: string[] }
  | { type: 'deleteCycle'; cycle: Cycle; index: number; replacementId: string | null }
  | { type: 'deleteCleaning'; cleaning: Cleaning; index: number; cycles: Cycle[] }
  | { type: 'removeProduct'; product: CustomProduct; index: number; pack: ProductPackage }
  | { type: 'import'; data: AppData };

export interface UndoTarget {
  cleaningId: string;
  cycleId?: string;
}

function insertAt<T>(list: T[], index: number, item: T): T[] {
  return [...list.slice(0, index), item, ...list.slice(index)];
}

export function restore(
  data: AppData,
  memento: Memento,
): { data: AppData; target: UndoTarget | null } {
  switch (memento.type) {
    case 'import':
      return { data: memento.data, target: null };
    case 'removeProduct': {
      const { product, index, pack } = memento;
      const others = data.customProducts.filter((item) => item.id !== product.id);
      return {
        data: {
          ...data,
          customProducts: insertAt(others, index, product),
          products: { ...data.products, [product.id]: pack },
        },
        target: null,
      };
    }
    case 'close': {
      const frozen = new Set(memento.frozenIds);
      return {
        data: {
          ...data,
          cleanings: data.cleanings.map((cleaning) =>
            cleaning.id === memento.cleaningId ? { ...cleaning, closedAt: null } : cleaning,
          ),
          cycles: data.cycles.map((cycle) =>
            frozen.has(cycle.id) ? { ...cycle, priceSnapshot: null } : cycle,
          ),
        },
        target: { cleaningId: memento.cleaningId },
      };
    }
    case 'deleteCleaning':
      return {
        data: {
          ...data,
          cleanings: insertAt(data.cleanings, memento.index, memento.cleaning),
          cycles: [...data.cycles, ...memento.cycles].sort(compareCycles),
        },
        target: { cleaningId: memento.cleaning.id },
      };
    case 'deleteCycle': {
      // O ciclo vazio criado no lugar só sai se ninguém tiver mexido nele.
      const cycles = data.cycles.filter(
        (cycle) => cycle.id !== memento.replacementId || hasAnyInput([cycle]),
      );
      return {
        data: { ...data, cycles: insertAt(cycles, memento.index, memento.cycle) },
        target: { cleaningId: memento.cycle.cleaningId, cycleId: memento.cycle.id },
      };
    }
  }
}
