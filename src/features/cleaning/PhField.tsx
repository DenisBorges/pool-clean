import { useEffect, useRef } from 'react';
import { useAppStoreApi } from '../../application/storeContext';
import { suggestEntry } from '../../domain/suggestions';
import type { PhProductId } from '../../domain/types';
import { formatMoney } from '../../shared/lib/format';
import { Select } from '../../shared/ui/Select';
import type { FieldProps } from './fieldTypes';
import styles from './Line.module.css';
import { LineHint } from './LineHint';
import { QuantityControls } from './QuantityControls';
import { SuggestionButton } from './SuggestionButton';
import { NO_SUGGESTION } from './suggestionText';

const OPTIONS = [
  { value: '', label: 'Não usei' },
  { value: 'phReducer', label: 'Redutor (abaixa o pH)' },
  { value: 'phIncreaser', label: 'Elevador (aumenta o pH)' },
] as const;

const SHORT_NAMES: Record<PhProductId, string> = { phReducer: 'redutor', phIncreaser: 'elevador' };

export function PhField({ cycle, catalog, previous, line, label }: FieldProps) {
  const store = useAppStoreApi();
  const quantityRef = useRef<HTMLInputElement>(null);
  const focusQuantity = useRef(false);
  const suggestion = suggestEntry('ph', cycle, previous, catalog);
  // Sem produto, só há controles se algo já foi lançado, para o erro ficar visível.
  const productId = cycle.phProduct ?? (cycle.entries.ph.quantity ? 'phReducer' : null);

  useEffect(() => {
    if (!focusQuantity.current) return;
    focusQuantity.current = false;
    quantityRef.current?.focus();
  }, [cycle.phProduct]);

  const choose = (value: PhProductId | '') => {
    focusQuantity.current = value !== '';
    store.getState().setPhProduct(cycle.id, value || null);
  };

  const apply = () => {
    if (suggestion.kind !== 'found' || !suggestion.phProduct) return;
    const { quantity, unit, phProduct } = suggestion;
    store.getState().applyEntry(cycle.id, 'ph', { quantity, unit }, phProduct);
  };

  return (
    <div className={styles.line}>
      <div className={styles.head}>
        <label htmlFor="ph-product" className={styles.title}>
          pH
        </label>
        <span className={`${styles.cost} tabular`}>{formatMoney(line.cost)}</span>
      </div>
      <Select
        id="ph-product"
        label="Produto de pH"
        hideLabel
        value={cycle.phProduct ?? ''}
        options={OPTIONS}
        onChange={choose}
      />
      {productId && (
        <QuantityControls
          cycle={cycle}
          catalog={catalog}
          entryId="ph"
          productId={productId}
          line={line}
          suggestion={suggestion}
          name="pH"
          inputRef={quantityRef}
        />
      )}
      {suggestion.kind === 'found' && suggestion.phProduct ? (
        <SuggestionButton
          text={`Usar de ${label(suggestion.source)}`}
          value={`${cycle.phProduct ? '' : `${SHORT_NAMES[suggestion.phProduct]}, `}${suggestion.quantity} ${suggestion.unit}`}
          onApply={apply}
        />
      ) : (
        <p className={styles.hint}>
          {NO_SUGGESTION[suggestion.kind === 'none' ? suggestion.reason : 'never-used']}
        </p>
      )}
      <LineHint id="ph-hint" line={line} />
    </div>
  );
}
