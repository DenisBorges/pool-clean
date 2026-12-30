import { parseDecimal } from './parseDecimal';
import type {
  CustomProduct,
  Cycle,
  Entry,
  EntryId,
  ItemId,
  ProductCatalog,
  ProductId,
  ProductPackage,
  Unit,
} from './types';

export const PRODUCT_IDS: readonly ProductId[] = [
  'bicarbonate',
  'phReducer',
  'phIncreaser',
  'chlorine',
  'clarifier',
];
export const ENTRY_IDS: readonly EntryId[] = ['bicarbonate', 'ph', 'chlorine', 'clarifier'];
export const UNITS: readonly Unit[] = ['kg', 'g', 'L', 'ml'];
export const NAME_MAX_LENGTH = 60;

export const ITEM_NAMES: Record<ProductId | 'labor', string> = {
  bicarbonate: 'Bicarbonato de sódio',
  phReducer: 'Redutor de pH',
  phIncreaser: 'Elevador de pH',
  chlorine: 'Cloro',
  clarifier: 'Clarificante',
  labor: 'Mão de obra',
};

export const DEFAULT_UNITS: Record<ProductId, Unit> = {
  bicarbonate: 'kg',
  phReducer: 'L',
  phIncreaser: 'L',
  chlorine: 'kg',
  clarifier: 'L',
};

export type UnitFamily = 'mass' | 'volume';

const UNIT_INFO: Record<Unit, { family: UnitFamily; factor: number }> = {
  kg: { family: 'mass', factor: 1000 },
  g: { family: 'mass', factor: 1 },
  L: { family: 'volume', factor: 1000 },
  ml: { family: 'volume', factor: 1 },
};

export const unitFamily = (unit: Unit): UnitFamily => UNIT_INFO[unit].family;
export const unitFactor = (unit: Unit): number => UNIT_INFO[unit].factor;
export const unitsOfFamily = (family: UnitFamily): Unit[] =>
  UNITS.filter((unit) => unitFamily(unit) === family);

export const displayName = (name: string): string => name.trim() || 'Sem nome';

export function emptyCatalog(): ProductCatalog {
  const pack = (id: ProductId): ProductPackage => ({
    price: '',
    size: '',
    unit: DEFAULT_UNITS[id],
  });
  return {
    bicarbonate: pack('bicarbonate'),
    phReducer: pack('phReducer'),
    phIncreaser: pack('phIncreaser'),
    chlorine: pack('chlorine'),
    clarifier: pack('clarifier'),
  };
}

export function cloneCatalog(catalog: ProductCatalog): ProductCatalog {
  return Object.fromEntries(
    Object.entries(catalog).map(([id, pack]) => [id, { ...pack }]),
  ) as ProductCatalog;
}

export const emptyPackage = (): ProductPackage => ({ price: '', size: '', unit: 'kg' });

const isFixedEntry = (id: string): id is EntryId => (ENTRY_IDS as readonly string[]).includes(id);

/** Lançamento de uma linha do ciclo, fixa ou criada pela pessoa. */
export const getEntry = (cycle: Cycle, id: string): Entry =>
  (isFixedEntry(id) ? cycle.entries[id] : cycle.extras[id]) ?? { quantity: '', unit: null };

export function withEntry(cycle: Cycle, id: string, entry: Entry): Cycle {
  return isFixedEntry(id)
    ? { ...cycle, entries: { ...cycle.entries, [id]: entry } }
    : { ...cycle, extras: { ...cycle.extras, [id]: entry } };
}

export function itemName(id: ItemId, custom: readonly CustomProduct[]): string {
  if (id in ITEM_NAMES) return ITEM_NAMES[id as ProductId | 'labor'];
  return displayName(custom.find((product) => product.id === id)?.name ?? '');
}

/** Fixos, criados (na ordem do cadastro) e mão de obra por último. */
export const itemIds = (custom: readonly CustomProduct[]): ItemId[] => [
  ...PRODUCT_IDS,
  ...custom.map((product) => product.id),
  'labor',
];

/** NaN e null são reprovados pela comparação. */
export const isPositive = (text: string): boolean => (parseDecimal(text) ?? 0) > 0;

export const isProductComplete = (pack: ProductPackage): boolean =>
  isPositive(pack.price) && isPositive(pack.size);

export type UnitPrice =
  | { status: 'ok'; value: number; per: 'kg' | 'litro' }
  | { status: 'incomplete' }
  | { status: 'invalid' };

export function pricePerKgOrLitre(pack: ProductPackage): UnitPrice {
  const price = parseDecimal(pack.price);
  const size = parseDecimal(pack.size);
  if (Number.isNaN(price) || Number.isNaN(size)) return { status: 'invalid' };
  if (!price || !size) return { status: 'incomplete' };
  return {
    status: 'ok',
    value: (price / (size * unitFactor(pack.unit))) * 1000,
    per: unitFamily(pack.unit) === 'mass' ? 'kg' : 'litro',
  };
}
