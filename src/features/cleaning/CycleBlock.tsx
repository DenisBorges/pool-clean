import { useAppStoreApi } from '../../application/storeContext';
import { displayName, itemName } from '../../domain/products';
import { cycleSummary } from '../../domain/summaryText';
import { cycleTotals } from '../../domain/totals';
import type { Cycle, CustomProduct, ItemId, ProductCatalog } from '../../domain/types';
import { formatDate, formatMoney, plural } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import { StackedBar } from '../../shared/ui/StackedBar';
import { itemColor } from './itemColor';
import styles from './TotalCard.module.css';

interface Props {
  cycle: Cycle;
  catalog: ProductCatalog;
  customProducts: CustomProduct[];
}

export function CycleBlock({ cycle, catalog, customProducts }: Props) {
  const store = useAppStoreApi();
  const totals = cycleTotals(cycle, catalog);
  const used = totals.lines.flatMap((line) =>
    line.item && line.cost > 0 ? [{ ...line, item: line.item as ItemId }] : [],
  );
  const products = used.filter((line) => line.item !== 'labor').length;
  const meta = [
    formatDate(cycle.createdAt),
    plural(products, 'produto', 'produtos'),
    ...(totals.labor > 0 ? ['mão de obra'] : []),
  ].join(' · ');

  const copy = () =>
    void store.getState().copyText(cycleSummary(cycle, catalog, formatMoney, customProducts));

  return (
    <details className={styles.block}>
      <summary>
        <span className={styles.summaryHead}>
          <strong className={styles.itemName}>{displayName(cycle.name)}</strong>
          <strong className="tabular">{formatMoney(totals.total)}</strong>
          <span className={styles.arrow} aria-hidden="true" />
        </span>
        <span className={styles.meta}>{meta}</span>
        <StackedBar
          thin
          segments={used.map((line) => ({
            id: line.item,
            value: line.cost,
            color: itemColor(line.item, customProducts),
          }))}
        />
      </summary>
      {used.length === 0 ? (
        <p>Nada lançado neste ciclo ainda.</p>
      ) : (
        <ul className={styles.list}>
          {used.map((line) => (
            <li key={line.line} className={styles.item}>
              <span
                className={styles.dot}
                style={{ background: itemColor(line.item, customProducts) }}
                aria-hidden="true"
              />
              <span className={styles.itemName}>
                {itemName(line.item, customProducts)}
                {line.item !== 'labor' && (
                  <span className={styles.meta}>
                    {line.quantity.trim()} {line.unit}
                  </span>
                )}
              </span>
              <span className="tabular">{formatMoney(line.cost)}</span>
            </li>
          ))}
        </ul>
      )}
      <Button variant="onPool" onClick={copy}>
        Copiar só este ciclo
      </Button>
    </details>
  );
}
