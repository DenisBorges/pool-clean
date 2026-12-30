import { calculateLine, type LineResult } from './calculateLine';
import { effectiveProduct } from './priceSnapshot';
import { ENTRY_IDS, getEntry, PRODUCT_IDS } from './products';
import type { Cycle, ItemId, LineId, ProductCatalog, Unit } from './types';

export interface CycleLine {
  line: LineId;
  /** null no pH sem produto */
  item: ItemId | null;
  quantity: string;
  unit: Unit | null;
  result: LineResult;
  /** já arredondado para centavos */
  cost: number;
}

export interface CycleTotals {
  lines: CycleLine[];
  total: number;
  labor: number;
  productsOnly: number;
  pendingCount: number;
}

export interface CleaningTotals {
  total: number;
  labor: number;
  productsOnly: number;
  pendingCount: number;
  byItem: Record<string, number>;
}

export const roundCents = (value: number): number => Math.round(value * 100) / 100;

function buildLine(
  line: LineId,
  item: ItemId | null,
  quantity: string,
  unit: Unit | null,
  cycle: Cycle,
  catalog: ProductCatalog,
): CycleLine {
  const product = item && item !== 'labor' ? effectiveProduct(cycle, item, catalog) : null;
  const result = calculateLine({ line, quantity, unit, product });
  return {
    line,
    item,
    quantity,
    unit: unit ?? product?.unit ?? null,
    result,
    cost: roundCents(result.cost),
  };
}

/** Linha de um produto criado pela pessoa, mesmo ainda sem lançamento. */
export function extraLine(id: string, cycle: Cycle, catalog: ProductCatalog): CycleLine {
  const { quantity, unit } = getEntry(cycle, id);
  return buildLine(id, id, quantity, unit, cycle, catalog);
}

export function cycleTotals(cycle: Cycle, catalog: ProductCatalog): CycleTotals {
  const lines = ENTRY_IDS.map((id) => {
    const { quantity, unit } = cycle.entries[id];
    const item = id === 'ph' ? cycle.phProduct : id;
    return buildLine(id, item, quantity, unit, cycle, catalog);
  });
  lines.push(...Object.keys(cycle.extras).map((id) => extraLine(id, cycle, catalog)));
  lines.push(buildLine('labor', 'labor', cycle.labor, null, cycle, catalog));

  const total = roundCents(lines.reduce((sum, line) => sum + line.cost, 0));
  const labor = lines[lines.length - 1]?.cost ?? 0;
  return {
    lines,
    total,
    labor,
    productsOnly: roundCents(total - labor),
    pendingCount: lines.filter((line) => !line.result.ok).length,
  };
}

export function cleaningTotals(cycles: Cycle[], catalog: ProductCatalog): CleaningTotals {
  const byItem: Record<string, number> = Object.fromEntries(
    [...PRODUCT_IDS, 'labor'].map((id) => [id, 0]),
  );
  let total = 0;
  let pendingCount = 0;
  for (const cycle of cycles) {
    const totals = cycleTotals(cycle, catalog);
    total += totals.total;
    pendingCount += totals.pendingCount;
    for (const line of totals.lines) {
      if (line.item) byItem[line.item] = roundCents((byItem[line.item] ?? 0) + line.cost);
    }
  }
  total = roundCents(total);
  const labor = byItem.labor ?? 0;
  return {
    total,
    labor,
    productsOnly: roundCents(total - labor),
    pendingCount,
    byItem,
  };
}
