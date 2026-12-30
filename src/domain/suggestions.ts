import { compareCycles } from './factories';
import { effectiveProduct } from './priceSnapshot';
import { getEntry, isPositive } from './products';
import { cycleTotals } from './totals';
import type { Cycle, PhProductId, ProductCatalog, Unit } from './types';

export type NoSuggestionReason = 'no-previous' | 'never-used';

export interface Source {
  cycle: Cycle;
  sameCleaning: boolean;
}

export type EntrySuggestion =
  | {
      kind: 'found';
      source: Source;
      quantity: string;
      unit: Unit;
      phProduct: PhProductId | null;
    }
  | { kind: 'none'; reason: NoSuggestionReason };

export type LaborSuggestion =
  | { kind: 'found'; source: Source; value: string }
  | { kind: 'products'; value: number }
  | { kind: 'none'; reason: NoSuggestionReason };

/** Primeiro os anteriores da mesma limpeza, depois os de outras; sempre do mais recente. */
export function previousCycles(current: Cycle, all: Cycle[]): Source[] {
  const same: Cycle[] = [];
  const others: Cycle[] = [];
  for (const cycle of all) {
    if (cycle.id === current.id) continue;
    if (cycle.cleaningId === current.cleaningId) {
      if (compareCycles(cycle, current) < 0) same.push(cycle);
    } else if (cycle.createdAt < current.createdAt) {
      others.push(cycle);
    }
  }
  const newestFirst = (cycles: Cycle[], sameCleaning: boolean): Source[] =>
    cycles.sort((a, b) => compareCycles(b, a)).map((cycle) => ({ cycle, sameCleaning }));
  return [...newestFirst(same, true), ...newestFirst(others, false)];
}

export function suggestEntry(
  /** linha fixa ou id de um produto criado */
  field: string,
  current: Cycle,
  previous: Source[],
  catalog: ProductCatalog,
): EntrySuggestion {
  const source = previous.find(({ cycle }) => {
    if (field === 'ph') {
      if (!cycle.phProduct) return false;
      if (current.phProduct && cycle.phProduct !== current.phProduct) return false;
    }
    return isPositive(getEntry(cycle, field).quantity);
  });
  if (!source) return { kind: 'none', reason: previous.length ? 'never-used' : 'no-previous' };

  const entry = getEntry(source.cycle, field);
  const phProduct = field === 'ph' ? source.cycle.phProduct : null;
  const productId = field === 'ph' ? (source.cycle.phProduct as PhProductId) : field;
  return {
    kind: 'found',
    source,
    quantity: entry.quantity.trim(),
    unit: entry.unit ?? effectiveProduct(source.cycle, productId, catalog).unit,
    phProduct,
  };
}

export function suggestLabor(
  current: Cycle,
  previous: Source[],
  catalog: ProductCatalog,
): LaborSuggestion {
  const source = previous.find(({ cycle }) => isPositive(cycle.labor));
  if (source) return { kind: 'found', source, value: source.cycle.labor.trim() };
  const { productsOnly } = cycleTotals(current, catalog);
  if (productsOnly > 0) return { kind: 'products', value: productsOnly };
  return { kind: 'none', reason: previous.length ? 'never-used' : 'no-previous' };
}
