import { createAppStore } from '../application/createAppStore';
import { writeClipboard } from '../infrastructure/clipboard';
import { saveFile } from '../infrastructure/download';
import { createBackupCodec } from '../infrastructure/storage/backup';
import { LocalStorageRepository } from '../infrastructure/storage/LocalStorageRepository';

export function createBrowserStore() {
  const clock = () => Date.now();
  const createId = () =>
    // randomUUID só existe em contexto seguro; o acesso pela rede local é http.
    crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const repository = new LocalStorageRepository({ clock, createId });
  const store = createAppStore({
    repository,
    clock,
    createId,
    backup: createBackupCodec({ clock, createId }),
    writeClipboard,
    saveFile,
  });
  return { store, repository };
}
