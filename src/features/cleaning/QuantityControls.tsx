import type { Ref } from 'react';
import { effectiveProduct } from '../../domain/priceSnapshot';
import { getEntry, unitFamily, unitsOfFamily } from '../../domain/products';
import type { EntrySuggestion } from '../../domain/suggestions';
import type { CycleLine } from '../../domain/totals';
import type { Cycle, ProductCatalog, Unit } from '../../domain/types';
import { useAppStoreApi } from '../../application/storeContext';
import { Select } from '../../shared/ui/Select';
import { TextField } from '../../shared/ui/TextField';
import styles from './Line.module.css';

interface Props {
  cycle: Cycle;
  catalog: ProductCatalog;
  entryId: string;
  productId: string;
  line: CycleLine;
  suggestion: EntrySuggestion;
  /** nome do campo para leitores de tela, ex.: "Cloro" */
  name: string;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean | undefined;
}

export function QuantityControls(props: Props) {
  const { cycle, catalog, entryId, productId, line, suggestion, name, inputRef, autoFocus } = props;
  const store = useAppStoreApi();
  const entry = getEntry(cycle, entryId);
  const packageUnit = effectiveProduct(cycle, productId, catalog).unit;
  const family = unitFamily(packageUnit);

  // A unidade sugerida só vale enquanto o campo está vazio e é da mesma família.
  const suggested =
    !entry.quantity && suggestion.kind === 'found' && unitFamily(suggestion.unit) === family
      ? suggestion.unit
      : null;
  const unit = entry.unit ?? suggested ?? packageUnit;

  const units: Unit[] = unitsOfFamily(family);
  if (!units.includes(unit)) units.push(unit);
  const hintId = `${entryId}-hint`;

  return (
    <div className={styles.controls}>
      <TextField
        ref={inputRef}
        autoFocus={autoFocus}
        id={entryId}
        className={styles.quantity}
        label={`Quantidade de ${name}`}
        hideLabel
        inputMode="decimal"
        value={entry.quantity}
        invalid={!line.result.ok}
        aria-describedby={hintId}
        onChange={(quantity) => store.getState().setEntry(cycle.id, entryId, { quantity, unit })}
      />
      <Select
        id={`${entryId}-unit`}
        className={styles.unit}
        label={`Unidade de ${name}`}
        hideLabel
        value={unit}
        options={units.map((value) => ({ value, label: value }))}
        onChange={(value) => store.getState().setEntry(cycle.id, entryId, { unit: value })}
      />
    </div>
  );
}
