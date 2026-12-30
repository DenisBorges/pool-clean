import { ITEM_NAMES } from '../../domain/products';
import type { CustomProduct, ItemId } from '../../domain/types';

const EXTRA_COLORS = 4;

export function itemColor(item: ItemId, custom: readonly CustomProduct[]): string {
  if (item in ITEM_NAMES) return `var(--item-${item})`;
  const index = Math.max(
    0,
    custom.findIndex((product) => product.id === item),
  );
  return `var(--item-extra-${(index % EXTRA_COLORS) + 1})`;
}
