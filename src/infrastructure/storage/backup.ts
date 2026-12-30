import type { BackupCodec, Clock, IdGenerator } from '../../application/ports';
import { decodeEnvelope, encodeEnvelope } from './envelope';
import { importLegacy } from './legacyImport';

export function createBackupCodec(deps: { clock: Clock; createId: IdGenerator }): BackupCodec {
  return {
    serialize: encodeEnvelope,
    parse(text) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        return null;
      }
      if (typeof json !== 'object' || json === null) return null;
      if (!('schemaVersion' in json)) return importLegacy(json, deps.clock(), deps.createId);
      const decoded = decodeEnvelope(json, deps.createId);
      return decoded.status === 'ok' ? decoded.data : null;
    },
  };
}
