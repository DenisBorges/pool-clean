import { useMemo } from 'react';
import { useAppStoreApi } from '../../application/storeContext';
import { hasDifferentSnapshot } from '../../domain/priceSnapshot';
import { displayName, ITEM_NAMES, NAME_MAX_LENGTH } from '../../domain/products';
import { previousCycles } from '../../domain/suggestions';
import { cycleTotals, extraLine } from '../../domain/totals';
import type { Cycle, CustomProduct, ProductCatalog } from '../../domain/types';
import { Button } from '../../shared/ui/Button';
import { TextField } from '../../shared/ui/TextField';
import styles from './Cleaning.module.css';
import { LaborField } from './LaborField';
import { PhField } from './PhField';
import { ProductField } from './ProductField';
import { sourceLabel } from './suggestionText';

interface Props {
  cycle: Cycle;
  allCycles: Cycle[];
  catalog: ProductCatalog;
  customProducts: CustomProduct[];
  cleaningNames: ReadonlyMap<string, string>;
  focusFirst: boolean;
  onDeleted: (nextCycleId: string) => void;
}

export function CycleForm(props: Props) {
  const { cycle, allCycles, catalog, customProducts, cleaningNames, focusFirst, onDeleted } = props;
  const store = useAppStoreApi();
  const previous = useMemo(() => previousCycles(cycle, allCycles), [cycle, allCycles]);
  const { lines } = cycleTotals(cycle, catalog);
  const [bicarbonate, ph, chlorine, clarifier] = lines;
  const labor = lines[lines.length - 1];
  // Produto excluído só aparece nos ciclos onde já foi lançado.
  const extras = customProducts.filter((item) => !item.archived || item.id in cycle.extras);
  if (!bicarbonate || !ph || !chlorine || !clarifier || !labor) return null;

  const shared = {
    cycle,
    catalog,
    previous,
    label: sourceLabel(cleaningNames),
  };

  const remove = () => {
    const next = store.getState().deleteCycle(cycle.id);
    if (next) onDeleted(next);
  };

  return (
    <div className={styles.form}>
      <div className={styles.cycleName}>
        <TextField
          id="cycle-name"
          className={styles.grow}
          label="Nome do ciclo"
          maxLength={NAME_MAX_LENGTH}
          value={cycle.name}
          onChange={(name) => store.getState().renameCycle(cycle.id, name)}
        />
        <Button variant="danger" onClick={remove}>
          Excluir ciclo
        </Button>
      </div>
      {hasDifferentSnapshot(cycle, catalog) && (
        <div className={styles.snapshot}>
          <p>Este ciclo guarda os preços da época.</p>
          <Button onClick={() => store.getState().useCurrentPrices(cycle.id)}>
            Usar preços atuais
          </Button>
        </div>
      )}
      <ProductField
        {...shared}
        entryId="bicarbonate"
        name={ITEM_NAMES.bicarbonate}
        line={bicarbonate}
        autoFocus={focusFirst}
      />
      <PhField {...shared} line={ph} />
      <ProductField {...shared} entryId="chlorine" name={ITEM_NAMES.chlorine} line={chlorine} />
      <ProductField {...shared} entryId="clarifier" name={ITEM_NAMES.clarifier} line={clarifier} />
      {extras.map((item) => (
        <ProductField
          key={item.id}
          {...shared}
          entryId={item.id}
          name={displayName(item.name)}
          line={extraLine(item.id, cycle, catalog)}
        />
      ))}
      <LaborField {...shared} line={labor} />
    </div>
  );
}
