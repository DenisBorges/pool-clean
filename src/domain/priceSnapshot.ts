import { parseDecimal } from './parseDecimal';
import { cloneCatalog, emptyPackage, isProductComplete } from './products';
import type { Cycle, ProductCatalog, ProductPackage } from './types';

/** Preço que vale para o ciclo: o da época, se completo; senão o atual. */
export function effectiveProduct(
  cycle: Cycle,
  productId: string,
  current: ProductCatalog,
): ProductPackage {
  const saved = cycle.priceSnapshot?.[productId];
  if (saved && isProductComplete(saved)) return saved;
  return current[productId] ?? saved ?? emptyPackage();
}

export function freezeCycle(cycle: Cycle, current: ProductCatalog): Cycle {
  return cycle.priceSnapshot ? cycle : { ...cycle, priceSnapshot: cloneCatalog(current) };
}

export function freezeCycles(
  cycles: Cycle[],
  cleaningIds: ReadonlySet<string>,
  current: ProductCatalog,
): Cycle[] {
  return cycles.map((cycle) =>
    cleaningIds.has(cycle.cleaningId) ? freezeCycle(cycle, current) : cycle,
  );
}

/**
 * Produto criado depois da cópia entra nela quando é lançado, para as próximas mudanças de preço
 * não alterarem o custo do ciclo.
 */
export function lockExtras(cycle: Cycle, current: ProductCatalog): Cycle {
  const saved = cycle.priceSnapshot;
  if (!saved) return cycle;
  const added: Record<string, ProductPackage> = {};
  for (const id of Object.keys(cycle.extras)) {
    const pack = current[id];
    const old = saved[id];
    if (pack && isProductComplete(pack) && !(old && isProductComplete(old)))
      added[id] = { ...pack };
  }
  if (!Object.keys(added).length) return cycle;
  return { ...cycle, priceSnapshot: { ...saved, ...added } };
}

const samePackage = (a: ProductPackage, b: ProductPackage): boolean =>
  Object.is(parseDecimal(a.price), parseDecimal(b.price)) &&
  Object.is(parseDecimal(a.size), parseDecimal(b.size)) &&
  a.unit === b.unit;

export function hasDifferentSnapshot(cycle: Cycle, current: ProductCatalog): boolean {
  const snapshot = cycle.priceSnapshot;
  if (!snapshot) return false;
  const relevant: string[] = ['bicarbonate', 'chlorine', 'clarifier', ...Object.keys(cycle.extras)];
  if (cycle.phProduct) relevant.push(cycle.phProduct);
  return relevant.some((id) => {
    const saved = snapshot[id];
    const now = current[id];
    return Boolean(saved && now && isProductComplete(saved) && !samePackage(saved, now));
  });
}
