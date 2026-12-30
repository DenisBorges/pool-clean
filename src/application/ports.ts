import type { AppData } from '../domain/types';

export type LoadResult =
  | { status: 'ok'; data: AppData }
  | { status: 'empty' }
  | { status: 'corrupted'; raw: string }
  | { status: 'newer-version' }
  | { status: 'unavailable' };

export type SaveResult = { ok: true } | { ok: false; reason: 'quota' | 'unavailable' };

export interface AppDataRepository {
  load(): LoadResult;
  save(data: AppData): SaveResult;
  subscribe(onExternalChange: () => void): () => void;
}

/** epoch em ms */
export type Clock = () => number;
export type IdGenerator = () => string;

export interface BackupCodec {
  /** null quando o arquivo não é um backup válido. */
  parse(text: string): AppData | null;
  serialize(data: AppData, savedAt: number): string;
}

export type ClipboardWriter = (text: string) => Promise<boolean>;
export type FileSaver = (fileName: string, content: string) => void;
