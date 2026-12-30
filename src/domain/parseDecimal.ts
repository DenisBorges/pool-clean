/** null para vazio, NaN para inválido. "1.500" é mil e quinhentos; "1.5" é um e meio. */
export function parseDecimal(input: string | null | undefined): number | null {
  let s = String(input ?? '').replace(/R\$|\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
}
