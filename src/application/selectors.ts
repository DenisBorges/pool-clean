import { isProductComplete, PRODUCT_IDS } from '../domain/products';
import type { AppData, Cleaning, Cycle } from '../domain/types';
import type { Draft } from './createAppStore';

export const selectCleaning = (
  data: AppData,
  draft: Draft | null,
  cleaningId: string,
): Cleaning | undefined =>
  draft?.cleaning.id === cleaningId
    ? draft.cleaning
    : data.cleanings.find((cleaning) => cleaning.id === cleaningId);

export const selectAllCycles = (data: AppData, draft: Draft | null): Cycle[] =>
  draft ? [...data.cycles, draft.cycle] : data.cycles;

export const selectHasCompleteProduct = (data: AppData): boolean =>
  [...PRODUCT_IDS, ...data.customProducts.filter((item) => !item.archived).map((item) => item.id)]
    .map((id) => data.products[id])
    .some((pack) => pack !== undefined && isProductComplete(pack));
