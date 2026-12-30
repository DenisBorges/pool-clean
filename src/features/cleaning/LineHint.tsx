import { Link, useLocation } from 'react-router';
import type { LineError } from '../../domain/calculateLine';
import type { CycleLine } from '../../domain/totals';
import { formatMoney } from '../../shared/lib/format';
import styles from './Line.module.css';

const ERRORS: Record<LineError, string> = {
  INVALID_NUMBER: 'Digite só números, por exemplo 1,5.',
  PH_PRODUCT_MISSING: 'Escolha se usou redutor ou elevador.',
  PRODUCT_INCOMPLETE: 'Falta o preço ou o tamanho deste produto.',
  UNIT_MISMATCH: 'A unidade não combina com a do cadastro. Escolha outra.',
};

/** Erro da linha ou, se preenchida, o preço por quilo ou litro. */
export function LineHint({ id, line }: { id: string; line: CycleLine }) {
  const location = useLocation();
  const { result } = line;

  if (!result.ok) {
    return (
      <p id={id} className={styles.error}>
        {ERRORS[result.error]}
        {result.error === 'PRODUCT_INCOMPLETE' && (
          <>
            {' '}
            <Link to="/produtos" state={{ from: location.pathname + location.search }}>
              Cadastrar
            </Link>
          </>
        )}
      </p>
    );
  }
  if (!line.quantity.trim() || !result.unitPrice) return null;
  return (
    <p id={id} className={styles.hint}>
      {formatMoney(result.unitPrice.value)} por {result.unitPrice.per}
    </p>
  );
}
