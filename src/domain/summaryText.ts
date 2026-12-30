import { displayName, itemIds, itemName } from './products';
import { cleaningTotals, cycleTotals } from './totals';
import type { Cleaning, Cycle, CustomProduct, ItemId, ProductCatalog } from './types';

type FormatMoney = (value: number) => string;

export function cycleSummary(
  cycle: Cycle,
  catalog: ProductCatalog,
  formatMoney: FormatMoney,
  custom: readonly CustomProduct[] = [],
): string {
  const totals = cycleTotals(cycle, catalog);
  const order = itemIds(custom);
  const position = (item: ItemId | null) => order.indexOf(item ?? '');
  const lines = [...totals.lines].sort((a, b) => position(a.item) - position(b.item));
  const rows = lines.flatMap((line) => {
    if (!line.item || line.cost <= 0) return [];
    const amount = line.item === 'labor' ? '' : ` (${line.quantity.trim()} ${line.unit})`;
    return [`${itemName(line.item, custom)}${amount}: ${formatMoney(line.cost)}`];
  });
  return [displayName(cycle.name), ...rows, `Total: ${formatMoney(totals.total)}`].join('\n');
}

/** `cycles` já vem ordenado. */
export function cleaningSummary(
  cleaning: Cleaning,
  cycles: Cycle[],
  catalog: ProductCatalog,
  formatMoney: FormatMoney,
  custom: readonly CustomProduct[] = [],
): string {
  const { total } = cleaningTotals(cycles, catalog);
  return [
    displayName(cleaning.name),
    ...cycles.map((cycle) => cycleSummary(cycle, catalog, formatMoney, custom)),
    `Total da limpeza: ${formatMoney(total)}`,
  ].join('\n\n');
}
