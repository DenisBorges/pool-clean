import type {
  AppDataRepository,
  Clock,
  IdGenerator,
  LoadResult,
  SaveResult,
} from '../../application/ports';
import type { AppData } from '../../domain/types';
import { decodeEnvelope, encodeEnvelope, storedVersion } from './envelope';
import { CURRENT_SCHEMA_VERSION } from './migrations';

export const STORAGE_KEY = 'custo-piscina';
export const CORRUPTED_PREFIX = `${STORAGE_KEY}:corrompido:`;

interface Deps {
  clock: Clock;
  createId: IdGenerator;
  getStorage?: () => Storage;
}

const isQuotaError = (error: unknown): boolean =>
  error instanceof DOMException &&
  (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');

export class LocalStorageRepository implements AppDataRepository {
  private readonly deps: Deps;
  /** Verdadeiro quando gravar destruiria algo que não foi lido nem copiado. */
  private blocked = false;
  private askedToPersist = false;

  constructor(deps: Deps) {
    this.deps = deps;
  }

  private storage(): Storage {
    return this.deps.getStorage ? this.deps.getStorage() : window.localStorage;
  }

  load(): LoadResult {
    this.blocked = false;
    let raw: string | null;
    try {
      raw = this.storage().getItem(STORAGE_KEY);
    } catch {
      this.blocked = true;
      return { status: 'unavailable' };
    }
    if (raw === null) return { status: 'empty' };

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return this.quarantine(raw);
    }
    const decoded = decodeEnvelope(json, this.deps.createId);
    if (decoded.status === 'ok') return decoded;
    if (decoded.status === 'newer-version') {
      this.blocked = true;
      return decoded;
    }
    return this.quarantine(raw);
  }

  /** Guarda o texto ilegível à parte antes que qualquer gravação o substitua. */
  private quarantine(raw: string): LoadResult {
    try {
      const storage = this.storage();
      const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
      const copied = keys.some(
        (key) => key?.startsWith(CORRUPTED_PREFIX) && storage.getItem(key) === raw,
      );
      if (!copied) storage.setItem(`${CORRUPTED_PREFIX}${this.deps.clock()}`, raw);
    } catch {
      this.blocked = true;
    }
    return { status: 'corrupted', raw };
  }

  save(data: AppData): SaveResult {
    if (this.blocked) return { ok: false, reason: 'unavailable' };
    try {
      const storage = this.storage();
      const current = storage.getItem(STORAGE_KEY);
      if (current !== null && storedVersion(current) > CURRENT_SCHEMA_VERSION) {
        return { ok: false, reason: 'unavailable' };
      }
      storage.setItem(STORAGE_KEY, encodeEnvelope(data, this.deps.clock()));
    } catch (error) {
      return { ok: false, reason: isQuotaError(error) ? 'quota' : 'unavailable' };
    }
    this.requestPersistence();
    return { ok: true };
  }

  private requestPersistence(): void {
    if (this.askedToPersist) return;
    this.askedToPersist = true;
    navigator.storage?.persist?.().catch(() => undefined);
  }

  subscribe(onExternalChange: () => void): () => void {
    const listener = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) onExternalChange();
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }
}

/** Texto bruto para o download de emergência, sem depender da store. */
export function readRawStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
