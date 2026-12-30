import * as z from 'zod/mini';
import {
  createCleaning,
  createCycle,
  nextCleaningNumber,
  nextCycleNumber,
  normalizeData,
} from '../../domain/factories';
import { DEFAULT_UNITS, emptyCatalog } from '../../domain/products';
import type { AppData, Entry, PhProductId, ProductCatalog, ProductId } from '../../domain/types';
import { unitSchema } from './schema';

const text = z.nullish(z.union([z.string(), z.number()]));
const stamp = z.nullish(z.number());

const packageSchema = z.object({ price: text, size: text, unit: text });
const catalogSchema = z.object({
  bic: z.nullish(packageSchema),
  down: z.nullish(packageSchema),
  up: z.nullish(packageSchema),
  clo: z.nullish(packageSchema),
  cla: z.nullish(packageSchema),
});
const entrySchema = z.object({ q: text, u: text });
const jobSchema = z.object({ id: text, n: stamp, name: text, at: stamp, closed: stamp });
const cycleSchema = z.object({
  id: text,
  job: text,
  n: stamp,
  name: text,
  at: stamp,
  phType: text,
  bic: z.nullish(entrySchema),
  ph: z.nullish(entrySchema),
  clo: z.nullish(entrySchema),
  cla: z.nullish(entrySchema),
  mao: z.nullish(entrySchema),
  frozen: z.nullish(catalogSchema),
});
const legacySchema = z.object({
  cfg: z.optional(catalogSchema),
  jobs: z.optional(z.array(jobSchema)),
  cycles: z.optional(z.array(cycleSchema)),
});

type LegacyCatalog = z.infer<typeof catalogSchema>;

const LEGACY_PRODUCTS = {
  bic: 'bicarbonate',
  down: 'phReducer',
  up: 'phIncreaser',
  clo: 'chlorine',
  cla: 'clarifier',
} as const satisfies Record<keyof LegacyCatalog, ProductId>;

const PH_TYPES: Record<string, PhProductId> = { down: 'phReducer', up: 'phIncreaser' };

const asText = (value: string | number | null | undefined): string => String(value ?? '');

function asUnit(value: unknown) {
  const result = unitSchema.safeParse(value);
  return result.success ? result.data : null;
}

function convertCatalog(legacy: LegacyCatalog): ProductCatalog {
  const catalog = emptyCatalog();
  for (const [oldId, id] of Object.entries(LEGACY_PRODUCTS)) {
    const pack = legacy[oldId as keyof LegacyCatalog];
    if (!pack) continue;
    catalog[id] = {
      price: asText(pack.price),
      size: asText(pack.size),
      unit: asUnit(pack.unit) ?? DEFAULT_UNITS[id],
    };
  }
  return catalog;
}

const convertEntry = (entry: z.infer<typeof entrySchema> | null | undefined): Entry => ({
  quantity: asText(entry?.q),
  unit: asUnit(entry?.u),
});

/** Arquivo `dados-piscina.json` da versão de computador (seção 9.1). */
export function importLegacy(input: unknown, now: number, createId: () => string): AppData | null {
  const parsed = legacySchema.safeParse(input);
  if (!parsed.success) return null;
  const { cfg, jobs, cycles } = parsed.data;
  if (!cfg && !jobs && !cycles) return null;

  const data: AppData = {
    products: convertCatalog(cfg ?? {}),
    customProducts: [],
    cleanings: [],
    cycles: [],
  };

  for (const job of jobs ?? []) {
    const number = job.n ?? nextCleaningNumber(data.cleanings);
    const base = createCleaning({
      id: asText(job.id) || createId(),
      number,
      now: job.at ?? now,
    });
    data.cleanings.push({
      ...base,
      name: job.name == null ? base.name : asText(job.name),
      closedAt: job.closed ?? null,
    });
  }

  for (const old of cycles ?? []) {
    const cleaningId = asText(old.job);
    const base = createCycle({
      id: asText(old.id) || createId(),
      cleaningId,
      number: old.n ?? nextCycleNumber(data.cycles, cleaningId),
      now: old.at ?? now,
    });
    data.cycles.push({
      ...base,
      name: old.name == null ? base.name : asText(old.name),
      phProduct: PH_TYPES[asText(old.phType)] ?? null,
      entries: {
        bicarbonate: convertEntry(old.bic),
        ph: convertEntry(old.ph),
        chlorine: convertEntry(old.clo),
        clarifier: convertEntry(old.cla),
      },
      labor: asText(old.mao?.q),
      priceSnapshot: old.frozen ? convertCatalog(old.frozen) : null,
    });
  }

  return normalizeData(data, createId);
}
