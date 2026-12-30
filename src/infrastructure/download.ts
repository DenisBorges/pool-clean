import type { FileSaver } from '../application/ports';

export const saveFile: FileSaver = (fileName, content) => {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Alguns navegadores só leem o blob depois do clique retornar.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
