import { normalizeData } from '../../domain/factories';
import type { AppData } from '../../domain/types';
import { CURRENT_SCHEMA_VERSION, migrate } from './migrations';
import { parseAppData, versionSchema } from './schema';

export type DecodeResult =
  { status: 'ok'; data: AppData } | { status: 'invalid' } | { status: 'newer-version' };

/** `schemaVersion` precisa ser a primeira chave: a gravação confere só o começo do texto. */
export const encodeEnvelope = (data: AppData, savedAt: number): string =>
  JSON.stringify({ schemaVersion: CURRENT_SCHEMA_VERSION, savedAt, data });

export function storedVersion(raw: string): number {
  return Number(/^\{"schemaVersion":(\d+)/.exec(raw)?.[1] ?? 0);
}

export function decodeEnvelope(json: unknown, createId: () => string): DecodeResult {
  const envelope = versionSchema.safeParse(json);
  if (!envelope.success) return { status: 'invalid' };
  const { schemaVersion, data } = envelope.data;
  if (schemaVersion > CURRENT_SCHEMA_VERSION) return { status: 'newer-version' };
  try {
    const parsed = parseAppData(migrate(data, schemaVersion));
    return parsed ? { status: 'ok', data: normalizeData(parsed, createId) } : { status: 'invalid' };
  } catch {
    return { status: 'invalid' };
  }
}
