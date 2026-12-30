import { parseDecimal } from './parseDecimal';
import { isProductComplete, pricePerKgOrLitre, unitFactor, unitFamily } from './products';
import type { LineId, ProductPackage, Unit } from './types';

export type LineError =
  'INVALID_NUMBER' | 'PH_PRODUCT_MISSING' | 'PRODUCT_INCOMPLETE' | 'UNIT_MISMATCH';

export type LineResult =
  | { ok: true; cost: number; unitPrice?: { value: number; per: 'kg' | 'litro' } }
  | { ok: false; cost: 0; error: LineError };

export interface LineInput {
  line: LineId;
  /** quantidade digitada ou, na mão de obra, o valor em reais */
  quantity: string;
  unit: Unit | null;
  /** null na mão de obra e no pH sem produto escolhido */
  product: ProductPackage | null;
}

const failure = (error: LineError): LineResult => ({ ok: false, cost: 0, error });

export function calculateLine({ line, quantity, unit, product }: LineInput): LineResult {
  const amount = parseDecimal(quantity);
  if (Number.isNaN(amount)) return failure('INVALID_NUMBER');
  if (line === 'labor') return { ok: true, cost: amount ?? 0 };
  if (!amount) return { ok: true, cost: 0 };
  if (!product) return failure(line === 'ph' ? 'PH_PRODUCT_MISSING' : 'PRODUCT_INCOMPLETE');
  if (!isProductComplete(product)) return failure('PRODUCT_INCOMPLETE');

  const usedUnit = unit ?? product.unit;
  if (unitFamily(usedUnit) !== unitFamily(product.unit)) return failure('UNIT_MISMATCH');

  const price = parseDecimal(product.price) as number;
  const size = parseDecimal(product.size) as number;
  // A ordem das operações define o arredondamento; não simplificar.
  const pricePerBase = price / (size * unitFactor(product.unit));
  const cost = pricePerBase * amount * unitFactor(usedUnit);

  const unitPrice = pricePerKgOrLitre(product);
  return unitPrice.status === 'ok'
    ? { ok: true, cost, unitPrice: { value: unitPrice.value, per: unitPrice.per } }
    : { ok: true, cost };
}
