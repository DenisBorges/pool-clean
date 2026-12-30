import * as z from 'zod/mini';
import { DEFAULT_UNITS, emptyCatalog } from '../../domain/products';
import type { AppData, ProductId } from '../../domain/types';

// O modo JIT do Zod usa `new Function`, bloqueado pela CSP.
z.config({ jitless: true });

export const unitSchema = z.enum(['kg', 'g', 'L', 'ml']);

const packageSchema = z.object({ price: z.string(), size: z.string(), unit: unitSchema });

const productSchema = (id: ProductId) =>
  z._default(packageSchema, () => ({ price: '', size: '', unit: DEFAULT_UNITS[id] }));

const catalogSchema = z.catchall(
  z.object({
    bicarbonate: productSchema('bicarbonate'),
    phReducer: productSchema('phReducer'),
    phIncreaser: productSchema('phIncreaser'),
    chlorine: productSchema('chlorine'),
    clarifier: productSchema('clarifier'),
  }),
  packageSchema,
);

const entrySchema = z.object({ quantity: z.string(), unit: z.nullable(unitSchema) });

const cycleSchema = z.object({
  id: z.string(),
  cleaningId: z.string(),
  number: z.number(),
  name: z.string(),
  createdAt: z.number(),
  phProduct: z.nullable(z.enum(['phReducer', 'phIncreaser'])),
  entries: z.object({
    bicarbonate: entrySchema,
    ph: entrySchema,
    chlorine: entrySchema,
    clarifier: entrySchema,
  }),
  extras: z.record(z.string(), entrySchema),
  labor: z.string(),
  priceSnapshot: z.nullable(catalogSchema),
});

const cleaningSchema = z.object({
  id: z.string(),
  number: z.number(),
  name: z.string(),
  createdAt: z.number(),
  closedAt: z.nullable(z.number()),
});

const appDataSchema = z.object({
  products: z._default(catalogSchema, emptyCatalog),
  customProducts: z.array(z.object({ id: z.string(), name: z.string(), archived: z.boolean() })),
  cleanings: z.array(cleaningSchema),
  cycles: z.array(cycleSchema),
});

export const versionSchema = z.object({
  schemaVersion: z.int().check(z.gte(1)),
  data: z.unknown(),
});

export function parseAppData(input: unknown): AppData | null {
  const result = appDataSchema.safeParse(input);
  return result.success ? result.data : null;
}
