import { sortCycles } from './factories';
import { displayName } from './products';
import { cleaningTotals, type CleaningTotals } from './totals';
import type { AppData, Cleaning } from './types';

export interface CleaningListItem {
  cleaning: Cleaning;
  cycleCount: number;
  totals: CleaningTotals;
}

/** Em andamento primeiro (mais nova antes); depois encerradas (encerrada mais recente antes). */
function compareCleanings(a: Cleaning, b: Cleaning): number {
  if ((a.closedAt === null) !== (b.closedAt === null)) return a.closedAt === null ? -1 : 1;
  if (a.closedAt !== null && b.closedAt !== null) return b.closedAt - a.closedAt;
  return b.createdAt - a.createdAt || b.number - a.number;
}

export function listCleanings({ cleanings, cycles, products }: AppData): CleaningListItem[] {
  const groups = new Map<string, AppData['cycles']>();
  for (const cycle of cycles) {
    const group = groups.get(cycle.cleaningId);
    if (group) group.push(cycle);
    else groups.set(cycle.cleaningId, [cycle]);
  }
  return [...cleanings].sort(compareCleanings).map((cleaning) => {
    const own = sortCycles(groups.get(cleaning.id) ?? []);
    return { cleaning, cycleCount: own.length, totals: cleaningTotals(own, products) };
  });
}

export const normalizeSearch = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

export function searchCleanings(
  items: CleaningListItem[],
  query: string,
  formatDate: (epoch: number) => string,
): CleaningListItem[] {
  const needle = normalizeSearch(query);
  if (!needle) return items;
  return items.filter(({ cleaning }) => {
    const dates = [cleaning.createdAt, ...(cleaning.closedAt === null ? [] : [cleaning.closedAt])];
    const haystack = [displayName(cleaning.name), ...dates.map(formatDate)].join(' ');
    return normalizeSearch(haystack).includes(needle);
  });
}
