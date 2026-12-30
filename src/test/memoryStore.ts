import { createAppStore } from '../application/createAppStore';
import type { AppDataRepository, LoadResult, SaveResult } from '../application/ports';
import type { AppData } from '../domain/types';
import { createBackupCodec } from '../infrastructure/storage/backup';

export class MemoryRepository implements AppDataRepository {
  saves = 0;
  failSave = false;
  private data: AppData | null;

  constructor(data: AppData | null = null) {
    this.data = data;
  }
  load(): LoadResult {
    return this.data ? { status: 'ok', data: structuredClone(this.data) } : { status: 'empty' };
  }
  save(data: AppData): SaveResult {
    this.saves += 1;
    if (this.failSave) return { ok: false, reason: 'quota' };
    this.data = structuredClone(data);
    return { ok: true };
  }
  subscribe(): () => void {
    return () => undefined;
  }
}

export function createMemoryStore(data: AppData | null = null) {
  let ids = 0;
  let now = 1_000;
  const clock = () => (now += 1_000);
  const createId = () => `id${(ids += 1)}`;
  const repository = new MemoryRepository(data);
  const store = createAppStore({
    repository,
    clock,
    createId,
    backup: createBackupCodec({ clock, createId }),
    writeClipboard: () => Promise.resolve(true),
    saveFile: () => undefined,
  });
  return { store, repository };
}
