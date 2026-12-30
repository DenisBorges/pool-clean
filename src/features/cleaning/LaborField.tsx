import { useAppStoreApi } from '../../application/storeContext';
import { parseDecimal } from '../../domain/parseDecimal';
import { suggestLabor } from '../../domain/suggestions';
import { formatMoney } from '../../shared/lib/format';
import { TextField } from '../../shared/ui/TextField';
import type { FieldProps } from './fieldTypes';
import styles from './Line.module.css';
import { LineHint } from './LineHint';
import { SuggestionButton } from './SuggestionButton';
import { NO_SUGGESTION } from './suggestionText';

const asInput = (value: number) => value.toFixed(2).replace('.', ',');

export function LaborField({ cycle, catalog, previous, line, label }: FieldProps) {
  const store = useAppStoreApi();
  const suggestion = suggestLabor(cycle, previous, catalog);
  const apply = (value: string) => store.getState().setLabor(cycle.id, value);

  return (
    <div className={styles.line}>
      <div className={styles.head}>
        <label htmlFor="labor" className={styles.title}>
          Mão de obra (visita, aspiração)
        </label>
        <span className={`${styles.cost} tabular`}>{formatMoney(line.cost)}</span>
      </div>
      <TextField
        id="labor"
        label="Valor da mão de obra em reais"
        hideLabel
        prefix="R$"
        inputMode="decimal"
        value={cycle.labor}
        invalid={!line.result.ok}
        aria-describedby="labor-hint"
        onChange={apply}
      />
      {suggestion.kind === 'found' && (
        <SuggestionButton
          text={`Usar de ${label(suggestion.source)}`}
          value={formatMoney(parseDecimal(suggestion.value) ?? 0)}
          onApply={() => apply(suggestion.value)}
        />
      )}
      {suggestion.kind === 'products' && (
        <SuggestionButton
          text="Igual ao gasto com produtos"
          value={formatMoney(suggestion.value)}
          onApply={() => apply(asInput(suggestion.value))}
        />
      )}
      {suggestion.kind === 'none' && (
        <p className={styles.hint}>
          {suggestion.reason === 'no-previous'
            ? 'A sugestão aparece quando houver gasto com produtos'
            : NO_SUGGESTION[suggestion.reason]}
        </p>
      )}
      <LineHint id="labor-hint" line={line} />
    </div>
  );
}
