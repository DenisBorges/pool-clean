import { emptyPackage, PRODUCT_IDS } from './products';
import type { AppData, Cleaning, Cycle, CustomProduct, Entry } from './types';

export const defaultCleaningName = (number: number): string => `Limpeza ${number}`;
export const defaultCycleName = (number: number): string => `Ciclo ${number}`;

const nextNumber = (items: { number: number }[]): number =>
  items.reduce((max, item) => Math.max(max, item.number), 0) + 1;

export const nextCleaningNumber = (cleanings: Cleaning[]): number => nextNumber(cleanings);
export const nextCycleNumber = (cycles: Cycle[], cleaningId: string): number =>
  nextNumber(cycles.filter((cycle) => cycle.cleaningId === cleaningId));

export function createCleaning(params: { id: string; number: number; now: number }): Cleaning {
  return {
    id: params.id,
    number: params.number,
    name: defaultCleaningName(params.number),
    createdAt: params.now,
    closedAt: null,
  };
}

const emptyEntry = (): Entry => ({ quantity: '', unit: null });

export function createCycle(params: {
  id: string;
  cleaningId: string;
  number: number;
  now: number;
}): Cycle {
  return {
    id: params.id,
    cleaningId: params.cleaningId,
    number: params.number,
    name: defaultCycleName(params.number),
    createdAt: params.now,
    phProduct: null,
    entries: {
      bicarbonate: emptyEntry(),
      ph: emptyEntry(),
      chlorine: emptyEntry(),
      clarifier: emptyEntry(),
    },
    extras: {},
    labor: '',
    priceSnapshot: null,
  };
}

export const compareCycles = (a: Cycle, b: Cycle): number =>
  a.createdAt - b.createdAt || a.number - b.number;

export const sortCycles = (cycles: Cycle[]): Cycle[] => [...cycles].sort(compareCycles);

export const cyclesOf = (cycles: Cycle[], cleaningId: string): Cycle[] =>
  sortCycles(cycles.filter((cycle) => cycle.cleaningId === cleaningId));

export const hasAnyInput = (cycles: Cycle[]): boolean =>
  cycles.some(
    (cycle) =>
      cycle.labor.trim() !== '' ||
      [...Object.values(cycle.entries), ...Object.values(cycle.extras)].some(
        (entry) => entry.quantity.trim() !== '',
      ),
  );

/** Garante os invariantes da seção 4.4 em dados lidos de fora. */
export function normalizeData(data: AppData, createId: () => string): AppData {
  const cleanings = [...data.cleanings];
  const known = new Set(cleanings.map((cleaning) => cleaning.id));
  const adopted = new Map<string, string>();

  const cycles = sortCycles(data.cycles).map((cycle) => {
    if (known.has(cycle.cleaningId)) return cycle;
    let cleaningId = adopted.get(cycle.cleaningId);
    if (!cleaningId) {
      cleaningId = createId();
      adopted.set(cycle.cleaningId, cleaningId);
      const number = nextCleaningNumber(cleanings);
      cleanings.push(createCleaning({ id: cleaningId, number, now: cycle.createdAt }));
    }
    return { ...cycle, cleaningId };
  });

  const withCycles = new Set(cycles.map((cycle) => cycle.cleaningId));
  for (const cleaning of cleanings) {
    if (withCycles.has(cleaning.id)) continue;
    cycles.push(
      createCycle({ id: createId(), cleaningId: cleaning.id, number: 1, now: cleaning.createdAt }),
    );
  }

  return { ...normalizeProducts(data, cycles), cleanings, cycles };
}

/** Todo produto criado tem preço no catálogo, e todo lançamento tem um produto. */
function normalizeProducts(data: AppData, cycles: Cycle[]) {
  const fixed = new Set<string>(PRODUCT_IDS);
  const customProducts: CustomProduct[] = data.customProducts.filter(({ id }) => !fixed.has(id));
  const known = new Set(customProducts.map((product) => product.id));
  for (const id of cycles.flatMap((cycle) => Object.keys(cycle.extras))) {
    if (known.has(id) || fixed.has(id)) continue;
    known.add(id);
    customProducts.push({ id, name: '', archived: true });
  }
  const products = { ...data.products };
  for (const { id } of customProducts) products[id] ??= emptyPackage();
  return { products, customProducts };
}
