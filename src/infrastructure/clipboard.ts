import type { ClipboardWriter } from '../application/ports';

export const writeClipboard: ClipboardWriter = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
