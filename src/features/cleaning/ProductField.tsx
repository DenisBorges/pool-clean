import { useAppStoreApi } from '../../application/storeContext';
import { suggestEntry } from '../../domain/suggestions';
import { formatMoney } from '../../shared/lib/format';
import type { FieldProps } from './fieldTypes';
import styles from './Line.module.css';
import { LineHint } from './LineHint';
import { QuantityControls } from './QuantityControls';
import { SuggestionButton } from './SuggestionButton';
import { NO_SUGGESTION } from './suggestionText';

type Props = FieldProps & {
  /** linha fixa ou id de um produto criado */
  entryId: string;
  name: string;
  autoFocus?: boolean;
};

export function ProductField(props: Props) {
  const { cycle, catalog, previous, line, label, entryId, name, autoFocus } = props;
  const store = useAppStoreApi();
  const suggestion = suggestEntry(entryId, cycle, previous, catalog);

  return (
    <div className={styles.line}>
      <div className={styles.head}>
        <label htmlFor={entryId} className={styles.title}>
          {name}
        </label>
        <span className={`${styles.cost} tabular`}>{formatMoney(line.cost)}</span>
      </div>
      <QuantityControls
        cycle={cycle}
        catalog={catalog}
        entryId={entryId}
        productId={entryId}
        line={line}
        suggestion={suggestion}
        name={name}
        autoFocus={autoFocus}
      />
      {suggestion.kind === 'found' ? (
        <SuggestionButton
          text={`Usar de ${label(suggestion.source)}`}
          value={`${suggestion.quantity} ${suggestion.unit}`}
          onApply={() =>
            store.getState().applyEntry(cycle.id, entryId, {
              quantity: suggestion.quantity,
              unit: suggestion.unit,
            })
          }
        />
      ) : (
        <p className={styles.hint}>{NO_SUGGESTION[suggestion.reason]}</p>
      )}
      <LineHint id={`${entryId}-hint`} line={line} />
    </div>
  );
}
